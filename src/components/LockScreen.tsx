import { useState, type FormEvent } from 'react';
import type { BeijingClockDisplay } from '../lib/beijingTime';
import type { GitHubSyncConfig } from '../types/fitness';
import { InkLandscapeBackdrop } from './InkLandscapeBackdrop';
import { SealMark } from './SealMark';

interface LockScreenProps {
  clock: BeijingClockDisplay;
  config: GitHubSyncConfig;
  isBusy: boolean;
  errorMessage: string | null;
  onUnlockWithToken: (token: string, nextConfig: GitHubSyncConfig) => Promise<void>;
  onEnterLocalMode: () => void;
}

export function LockScreen({
  clock,
  config,
  isBusy,
  errorMessage,
  onUnlockWithToken,
  onEnterLocalMode,
}: LockScreenProps) {
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [rememberToken, setRememberToken] = useState(config.rememberToken);
  const [owner, setOwner] = useState(config.owner);
  const [repo, setRepo] = useState(config.repo);
  const [branch, setBranch] = useState(config.branch);
  const [path, setPath] = useState(config.path);
  const [localError, setLocalError] = useState<string | null>(null);

  const buildNextConfig = (): GitHubSyncConfig => ({
    ...config,
    owner: owner.trim() || 'BaSui01',
    repo: repo.trim() || 'fitness-data',
    branch: branch.trim() || 'main',
    path: path.trim() || 'fitness-data.json',
    rememberToken,
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = token.trim();
    if (!trimmed) {
      setLocalError('请输入 PAT 令牌，或选择本地模式。');
      return;
    }
    setLocalError(null);
    await onUnlockWithToken(trimmed, buildNextConfig());
  };

  const handlePasteAndUnlock = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        setLocalError('剪贴板为空，请先复制 PAT 令牌。');
        return;
      }
      setToken(text);
      setLocalError(null);
      await onUnlockWithToken(text, buildNextConfig());
    } catch {
      setLocalError('无法读取剪贴板，请直接粘贴至输入框。');
    }
  };

  const displayError = localError ?? errorMessage;

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-8">
      <InkLandscapeBackdrop />

      <main className="xuan-card relative z-10 w-full max-w-sm p-6 sm:p-7">
        {/* Seal + Live Beijing Clock */}
        <div className="flex flex-col items-center gap-2.5 pb-5 text-center">
          <SealMark char="健" size="lg" />
          <div className="flex items-baseline gap-2">
            <time
              dateTime={`${clock.dateKey}T${clock.timeStr}+08:00`}
              className="font-num text-lg font-semibold tracking-tight text-[var(--ink-primary)]"
            >
              {clock.timeStr}
            </time>
            <span className="font-num text-xs text-[var(--ink-muted)]">
              {clock.dateDot} {clock.weekday}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="lock-pat-input"
              className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)]"
            >
              <span>GitHub PAT</span>
              <span className="font-num text-[11px] text-[var(--ink-muted)]">
                {owner}/{repo}
              </span>
            </label>
            <div className="relative">
              <input
                id="lock-pat-input"
                type={showToken ? 'text' : 'password'}
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="github_pat_..."
                autoComplete="current-password"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                className="xuan-input font-num h-12 w-full pr-14 pl-3.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? '隐藏令牌' : '显示令牌'}
                className="absolute inset-y-0 right-1.5 my-auto inline-flex h-9 items-center justify-center rounded-lg px-2 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--paper-subtle)] hover:text-[var(--ink-primary)]"
              >
                {showToken ? '隐藏' : '显示'}
              </button>
            </div>
          </div>

          {/* Session vs Local persistence toggle */}
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="令牌保存方式">
            <button
              type="button"
              aria-pressed={!rememberToken}
              onClick={() => setRememberToken(false)}
              className={`min-h-11 rounded-xl border px-3 text-xs font-medium transition-colors ${
                !rememberToken
                  ? 'border-[var(--cinnabar)] bg-[var(--cinnabar-soft)] text-[var(--cinnabar)]'
                  : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)]'
              }`}
            >
              仅本次会话
            </button>
            <button
              type="button"
              aria-pressed={rememberToken}
              onClick={() => setRememberToken(true)}
              className={`min-h-11 rounded-xl border px-3 text-xs font-medium transition-colors ${
                rememberToken
                  ? 'border-[var(--malachite)] bg-[var(--malachite-soft)] text-[var(--malachite)]'
                  : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)]'
              }`}
            >
              本机记住 Token
            </button>
          </div>

          {/* Collapsible repo override */}
          <details className="rounded-xl border border-[var(--ink-border)] bg-[var(--paper-subtle)]/55 px-3.5 py-2.5">
            <summary className="cursor-pointer text-xs font-medium text-[var(--ink-secondary)] select-none">
              仓库配置
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="lock-owner" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                  Owner
                </label>
                <input
                  id="lock-owner"
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="xuan-input font-num h-10 w-full px-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="lock-repo" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                  Repo
                </label>
                <input
                  id="lock-repo"
                  type="text"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  className="xuan-input font-num h-10 w-full px-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="lock-branch" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                  Branch
                </label>
                <input
                  id="lock-branch"
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="xuan-input font-num h-10 w-full px-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="lock-path" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                  Path
                </label>
                <input
                  id="lock-path"
                  type="text"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  className="xuan-input font-num h-10 w-full px-2.5 text-xs"
                />
              </div>
            </div>
          </details>

          {displayError && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--cinnabar)]/35 bg-[var(--cinnabar-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--cinnabar)]"
            >
              {displayError}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-5 gap-2">
              <button
                type="submit"
                disabled={isBusy}
                data-agent-action="unlock-cloud"
                className="seal-carved col-span-3 inline-flex min-h-12 items-center justify-center rounded-xl px-3 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
              >
                {isBusy ? '同步中…' : '解锁并同步'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={handlePasteAndUnlock}
                data-agent-action="paste-unlock"
                className="col-span-2 inline-flex min-h-12 items-center justify-center rounded-xl border border-[var(--indigo)]/35 bg-[var(--indigo-soft)] px-3 text-xs font-semibold text-[var(--indigo)] transition-colors hover:bg-[var(--indigo)] hover:text-[#FBF8F1] active:scale-[0.99] disabled:opacity-60"
              >
                粘贴解锁
              </button>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={onEnterLocalMode}
              data-agent-action="unlock-local"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-4 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-60"
            >
              本地模式进入
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
