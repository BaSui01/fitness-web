import type { FitnessData, GitHubSyncConfig } from '../types/fitness';
import { getBeijingDateKey } from './beijingTime';
import {
  createDefaultFitnessData,
  DEFAULT_GITHUB_CONFIG,
  normalizeFitnessData,
} from './defaults';

const LOCAL_DATA_KEY = 'guofeng_fitness_data_v1';
const LOCAL_CONFIG_KEY = 'guofeng_fitness_gh_config_v1';
const LOCAL_TOKEN_KEY = 'guofeng_fitness_gh_token_v1';
const LOCAL_SHA_KEY = 'guofeng_fitness_gh_sha_v1';
const LOCAL_LAST_SYNC_KEY = 'guofeng_fitness_last_sync_beijing_v1';

export function loadLocalFitnessData(): FitnessData {
  try {
    const raw = window.localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) return createDefaultFitnessData();
    const parsed: unknown = JSON.parse(raw);
    return normalizeFitnessData(parsed);
  } catch {
    return createDefaultFitnessData();
  }
}

export function saveLocalFitnessData(data: FitnessData): void {
  try {
    window.localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

export function loadGitHubConfig(): GitHubSyncConfig {
  try {
    const raw = window.localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_GITHUB_CONFIG };
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      owner:
        typeof parsed.owner === 'string' && parsed.owner.trim()
          ? parsed.owner.trim()
          : DEFAULT_GITHUB_CONFIG.owner,
      repo:
        typeof parsed.repo === 'string' && parsed.repo.trim()
          ? parsed.repo.trim()
          : DEFAULT_GITHUB_CONFIG.repo,
      branch:
        typeof parsed.branch === 'string' && parsed.branch.trim()
          ? parsed.branch.trim()
          : DEFAULT_GITHUB_CONFIG.branch,
      path:
        typeof parsed.path === 'string' && parsed.path.trim()
          ? parsed.path.trim()
          : DEFAULT_GITHUB_CONFIG.path,
      rememberToken: Boolean(parsed.rememberToken),
      autoSync: typeof parsed.autoSync === 'boolean' ? parsed.autoSync : true,
      agentEnabled: typeof parsed.agentEnabled === 'boolean' ? parsed.agentEnabled : true,
    };
  } catch {
    return { ...DEFAULT_GITHUB_CONFIG };
  }
}

export function saveGitHubConfig(config: GitHubSyncConfig): void {
  try {
    window.localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function loadRememberedToken(): string {
  try {
    return window.localStorage.getItem(LOCAL_TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveRememberedToken(token: string): void {
  try {
    if (token.trim()) {
      window.localStorage.setItem(LOCAL_TOKEN_KEY, token.trim());
    } else {
      window.localStorage.removeItem(LOCAL_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearRememberedToken(): void {
  try {
    window.localStorage.removeItem(LOCAL_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadCachedSha(): string | null {
  try {
    return window.localStorage.getItem(LOCAL_SHA_KEY);
  } catch {
    return null;
  }
}

export function saveCachedSha(sha: string | null): void {
  try {
    if (sha) {
      window.localStorage.setItem(LOCAL_SHA_KEY, sha);
    } else {
      window.localStorage.removeItem(LOCAL_SHA_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadLastSyncBeijing(): string | null {
  try {
    return window.localStorage.getItem(LOCAL_LAST_SYNC_KEY);
  } catch {
    return null;
  }
}

export function saveLastSyncBeijing(timestamp: string | null): void {
  try {
    if (timestamp) {
      window.localStorage.setItem(LOCAL_LAST_SYNC_KEY, timestamp);
    } else {
      window.localStorage.removeItem(LOCAL_LAST_SYNC_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportFitnessDataAsJson(data: FitnessData): string {
  const filename = `fitness-data-${getBeijingDateKey()}.json`;
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export function parseImportedFitnessJson(rawText: string): FitnessData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error('所选文件不是合法的 JSON 格式，请确认后重试。', { cause: err });
  }
  return normalizeFitnessData(parsed);
}
