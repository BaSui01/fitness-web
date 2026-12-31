import type { FitnessData, GitHubSyncConfig } from '../types/fitness';
import { decodeBase64ToUtf8, encodeUtf8ToBase64 } from './base64';
import { getBeijingTimestamp } from './beijingTime';
import { normalizeFitnessData } from './defaults';

export type GitHubErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'INVALID_DATA'
  | 'UNKNOWN';

export class GitHubApiError extends Error {
  readonly status: number;
  readonly code: GitHubErrorCode;

  constructor(message: string, status: number, code: GitHubErrorCode, options?: ErrorOptions) {
    super(message, options);
    this.name = 'GitHubApiError';
    this.status = status;
    this.code = code;
  }
}

interface GitHubFileResponse {
  sha: string;
  content?: string;
  encoding?: string;
}

interface GitHubPutResponse {
  content?: {
    sha?: string;
  };
}

export interface PullResult {
  data: FitnessData;
  sha: string;
  initialized: boolean;
}

export interface PushResult {
  sha: string;
  retried: boolean;
}

const REQUEST_TIMEOUT_MS = 15_000;

function buildContentsUrl(config: GitHubSyncConfig, withRef: boolean): string {
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const encodedPath = config.path
    .trim()
    .replace(/^\/+/, '')
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const base = `https://api.github.com/repos/${owner}/${repo}/contents/${encodedPath}`;
  if (!withRef) return base;
  const params = new URLSearchParams({ ref: config.branch.trim() || 'main' });
  return `${base}?${params.toString()}`;
}

function buildHeaders(token: string, includeContentType = false): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const json = (await response.json()) as { message?: string };
    if (typeof json.message === 'string' && json.message.trim()) {
      return json.message.trim();
    }
  } catch {
    // Ignore non-JSON error responses
  }
  return response.statusText || `HTTP ${response.status}`;
}

function mapHttpError(status: number, remoteMessage: string): GitHubApiError {
  if (status === 401) {
    return new GitHubApiError(
      'Token 无效或已过期，请检查 Fine-grained PAT 是否填写正确。',
      status,
      'UNAUTHORIZED',
    );
  }
  if (status === 403) {
    return new GitHubApiError(
      '权限不足：请确保 PAT 已授权目标仓库的 Contents: Read and write 权限。',
      status,
      'FORBIDDEN',
    );
  }
  if (status === 404) {
    return new GitHubApiError(
      '未找到仓库或文件，请检查仓库名、分支名或 PAT 仓库授权范围。',
      status,
      'NOT_FOUND',
    );
  }
  if (status === 409) {
    return new GitHubApiError(
      '云端版本冲突（409），自动合并 SHA 重试仍未成功，请先拉取云端后再推送。',
      status,
      'CONFLICT',
    );
  }
  return new GitHubApiError(`GitHub 接口异常 (${status}): ${remoteMessage}`, status, 'UNKNOWN');
}

async function safeFetch(
  input: string,
  init: RequestInit,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  try {
    return await fetchImpl(input, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new GitHubApiError('连接 GitHub 超时，请检查网络或代理设置后重试。', 0, 'TIMEOUT', {
        cause: err,
      });
    }
    throw new GitHubApiError('网络请求失败，已保留本地数据，请稍后重试同步。', 0, 'NETWORK', {
      cause: err,
    });
  }
}

async function fetchRemoteFile(
  config: GitHubSyncConfig,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ status: number; file?: GitHubFileResponse; message?: string }> {
  const url = buildContentsUrl(config, true);
  const response = await safeFetch(
    url,
    {
      method: 'GET',
      headers: buildHeaders(token),
    },
    fetchImpl,
  );
  if (response.status === 404) {
    return { status: 404, message: await parseErrorMessage(response) };
  }
  if (!response.ok) {
    throw mapHttpError(response.status, await parseErrorMessage(response));
  }
  const file = (await response.json()) as GitHubFileResponse;
  return { status: response.status, file };
}

/**
 * Pulls fitness-data.json from the private GitHub repository.
 * When GitHub responds with 404, automatically initializes the remote file
 * with `fallbackData` and returns the created SHA.
 */
export async function pullFitnessData(
  config: GitHubSyncConfig,
  token: string,
  fallbackData: FitnessData,
  fetchImpl: typeof fetch = fetch,
): Promise<PullResult> {
  const res = await fetchRemoteFile(config, token, fetchImpl);

  if (res.status === 404) {
    const seeded: FitnessData = {
      ...fallbackData,
      updatedAtBeijing: getBeijingTimestamp(),
    };
    const pushRes = await pushFitnessData(
      config,
      token,
      seeded,
      null,
      `chore: 初始化 ${config.path} (${getBeijingTimestamp()} UTC+8)`,
      fetchImpl,
    );
    return {
      data: seeded,
      sha: pushRes.sha,
      initialized: true,
    };
  }

  const file = res.file;
  if (!file || typeof file.sha !== 'string' || typeof file.content !== 'string') {
    throw new GitHubApiError('云端返回的文件结构异常，缺少内容或 SHA。', 200, 'INVALID_DATA');
  }

  try {
    const decoded = decodeBase64ToUtf8(file.content);
    const parsed: unknown = JSON.parse(decoded);
    const normalized = normalizeFitnessData(parsed);
    return {
      data: normalized,
      sha: file.sha,
      initialized: false,
    };
  } catch (err) {
    throw new GitHubApiError(
      '云端 fitness-data.json 解析失败，请检查文件是否为有效 JSON。',
      200,
      'INVALID_DATA',
      { cause: err },
    );
  }
}

async function putRemoteFile(
  config: GitHubSyncConfig,
  token: string,
  data: FitnessData,
  sha: string | null,
  message: string,
  fetchImpl: typeof fetch,
): Promise<Response> {
  const url = buildContentsUrl(config, false);
  const serialized = `${JSON.stringify(data, null, 2)}\n`;
  const payload: Record<string, string> = {
    message,
    content: encodeUtf8ToBase64(serialized),
    branch: config.branch.trim() || 'main',
  };
  if (sha) {
    payload.sha = sha;
  }
  return safeFetch(
    url,
    {
      method: 'PUT',
      headers: buildHeaders(token, true),
      body: JSON.stringify(payload),
    },
    fetchImpl,
  );
}

/**
 * Pushes FitnessData to GitHub Contents API with UTF-8 safe Base64 encoding.
 * On HTTP 409 SHA conflict (or missing SHA 422), automatically fetches the latest
 * remote SHA and retries the PUT request once.
 */
export async function pushFitnessData(
  config: GitHubSyncConfig,
  token: string,
  data: FitnessData,
  currentSha: string | null,
  customMessage?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PushResult> {
  const commitMessage =
    customMessage ?? `sync: 更新修练与饮食记录 (${getBeijingTimestamp()} UTC+8)`;

  const firstResponse = await putRemoteFile(
    config,
    token,
    data,
    currentSha,
    commitMessage,
    fetchImpl,
  );

  if (firstResponse.ok) {
    const json = (await firstResponse.json()) as GitHubPutResponse;
    return {
      sha: json.content?.sha ?? currentSha ?? '',
      retried: false,
    };
  }

  // Handle 409 SHA conflict (and 422 when pushing without sha to an already existing file)
  if (firstResponse.status === 409 || (firstResponse.status === 422 && !currentSha)) {
    const latest = await fetchRemoteFile(config, token, fetchImpl);
    const freshSha = latest.file?.sha ?? null;
    if (freshSha) {
      const retryResponse = await putRemoteFile(
        config,
        token,
        data,
        freshSha,
        commitMessage,
        fetchImpl,
      );
      if (retryResponse.ok) {
        const json = (await retryResponse.json()) as GitHubPutResponse;
        return {
          sha: json.content?.sha ?? freshSha,
          retried: true,
        };
      }
      throw mapHttpError(retryResponse.status, await parseErrorMessage(retryResponse));
    }
  }

  throw mapHttpError(firstResponse.status, await parseErrorMessage(firstResponse));
}
