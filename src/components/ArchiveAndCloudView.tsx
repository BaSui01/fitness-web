import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { formatChineseBeijingDate } from '../lib/beijingTime';
import { parseImportedFitnessJson } from '../lib/storage';
import type {
  FitnessData,
  GitHubSyncConfig,
  SyncStatus,
  UserProfile,
  WorkoutHistoryRecord,
} from '../types/fitness';
import { ConfirmDialog } from './ModalDialog';

interface ArchiveAndCloudViewProps {
  history: WorkoutHistoryRecord[];
  profile: UserProfile;
  config: GitHubSyncConfig;
  token: string;
  remoteSha: string | null;
  syncStatus: SyncStatus;
  lastSyncBeijing: string | null;
  onDeleteHistory: (recordId: string) => void;
  onEditProfile: () => void;
  onUpdateCloudSettings: (nextConfig: GitHubSyncConfig, nextToken: string) => void;
  onPullCloud: (overrideConfig?: GitHubSyncConfig, overrideToken?: string) => Promise<void>;
  onPushCloud: (overrideConfig?: GitHubSyncConfig, overrideToken?: string) => Promise<void>;
  onLockApp: () => void;
  onExportJson: () => void;
  onImportData: (imported: FitnessData) => void;
  onToast: (message: string, tone: 'info' | 'success' | 'warning' | 'error') => void;
}

const QUICK_LINKS = [
  { href: 'https://github.com/new', label: '新建私有仓库' },
  { href: 'https://github.com/settings/personal-access-tokens/new', label: '创建 Fine-grained PAT' },
  { href: 'https://docs.github.com/en/pages', label: 'GitHub Pages 文档' },
];

export function ArchiveAndCloudView({
  history,
  profile,
  config,
  token,
  remoteSha,
  syncStatus,
  lastSyncBeijing,
  onDeleteHistory,
  onEditProfile,
  onUpdateCloudSettings,
  onPullCloud,
  onPushCloud,
  onLockApp,
  onExportJson,
  onImportData,
  onToast,
}: ArchiveAndCloudViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutHistoryRecord | null>(null);

  const [owner, setOwner] = useState(config.owner);
  const [repo, setRepo] = useState(config.repo);
  const [branch, setBranch] = useState(config.branch);
  const [path, setPath] = useState(config.path);
  const [patInput, setPatInput] = useState(token);
  const [showPat, setShowPat] = useState(false);
  const [rememberToken, setRememberToken] = useState(config.rememberToken);

  const [pendingImport, setPendingImport] = useState<FitnessData | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalSessions = history.length;
  const totalVolumeAll = history.reduce((sum, item) => sum + item.totalVolumeKg, 0);

  const buildDraftConfig = (): GitHubSyncConfig => ({
    owner: owner.trim() || 'BaSui01',
    repo: repo.trim() || 'fitness-data',
    branch: branch.trim() || 'main',
    path: path.trim() || 'fitness-data.json',
    rememberToken,
  });

  const handleSaveAndPull = async (e: FormEvent) => {
    e.preventDefault();
    const nextConfig = buildDraftConfig();
    const nextToken = patInput.trim();
    onUpdateCloudSettings(nextConfig, nextToken);
    if (!nextToken) {
      onToast('已保存仓库配置', 'info');
      return;
    }
    await onPullCloud(nextConfig, nextToken);
  };

  const handlePushNow = async () => {
    const nextConfig = buildDraftConfig();
    const nextToken = patInput.trim();
    onUpdateCloudSettings(nextConfig, nextToken);
    if (!nextToken) {
      onToast('请先输入 PAT 令牌', 'warning');
      return;
    }
    await onPushCloud(nextConfig, nextToken);
  };

  const handlePersistenceSwitch = (remember: boolean) => {
    setRememberToken(remember);
    const nextConfig: GitHubSyncConfig = { ...buildDraftConfig(), rememberToken: remember };
    onUpdateCloudSettings(nextConfig, patInput.trim());
    onToast(remember ? '已设为本机记住 Token' : '已设为仅本次会话', 'info');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedFitnessJson(text);
      setPendingImport(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导入失败';
      onToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Workout History Archive */}
      <section aria-label="历次卷宗" className="xuan-card px-3.5 py-3.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--ink-primary)]">历次卷宗</span>
          <div className="font-num flex items-center gap-3 text-xs text-[var(--ink-muted)]">
            <span>{totalSessions} 次</span>
            <span>{totalVolumeAll.toLocaleString()} kg</span>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-[var(--ink-border-strong)] bg-[var(--paper-subtle)]/45 px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
            暂无训练记录
          </div>
        ) : (
          <ul className="mt-3 mb-0 list-none space-y-2 p-0">
            {history.map((record) => {
              const isExpanded = expandedId === record.id;
              return (
                <li
                  key={record.id}
                  className="overflow-hidden rounded-xl border border-[var(--ink-border)] bg-[var(--paper-subtle)]/40"
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedId(isExpanded ? null : record.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                          record.split === 'upper'
                            ? 'bg-[var(--cinnabar-soft)] text-[var(--cinnabar)]'
                            : 'bg-[var(--indigo-soft)] text-[var(--indigo)]'
                        }`}
                      >
                        {record.splitLabel}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <span className="text-sm font-medium text-[var(--ink-primary)]">
                            {formatChineseBeijingDate(record.date)}
                          </span>
                          <span className="font-num text-xs text-[var(--malachite)]">
                            {record.completionPct}%
                          </span>
                        </div>
                        <div className="font-num mt-0.5 text-xs text-[var(--ink-muted)]">
                          {record.totalSetsCompleted}/{record.totalSetsTarget} 组 ·{' '}
                          {record.totalVolumeKg.toLocaleString()} kg
                          {record.cardio.completed ? ` · 爬坡 ${record.cardio.durationMin}分` : ''}
                        </div>
                      </div>

                      <span className="shrink-0 text-xs text-[var(--ink-muted)]">
                        {isExpanded ? '收起' : '展开'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(record)}
                      aria-label={`删除 ${record.date} ${record.splitLabel} 记录`}
                      className="min-h-9 shrink-0 rounded-lg px-2 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--cinnabar-soft)] hover:text-[var(--cinnabar)]"
                    >
                      删除
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[var(--ink-border)] bg-[var(--paper-card)] px-3.5 py-2.5 text-xs">
                      <div className="space-y-1.5">
                        {record.exercises.map((ex) => (
                          <div
                            key={`${record.id}-${ex.id}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-[var(--ink-primary)]">{ex.name}</span>
                            <span className="font-num text-[var(--ink-secondary)]">
                              {ex.weightKg > 0 ? `${ex.weightKg} kg` : '自重'} ·{' '}
                              {ex.completedSets}/{ex.targetSets}×{ex.reps}
                              {ex.unit === 'sec' ? '秒' : '次'}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="font-num mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink-border)] pt-2 text-[11px] text-[var(--ink-muted)]">
                        <span>
                          有氧 {record.cardio.completed ? '已完' : '未完'} ·{' '}
                          {record.cardio.durationMin}分 / {record.cardio.inclinePct}% /{' '}
                          {record.cardio.speedKmh} km/h
                        </span>
                        <span>{record.savedAt}</span>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Personal Baseline */}
      <section aria-label="个人基线" className="xuan-card px-3.5 py-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs">
            <span className="text-sm font-semibold text-[var(--ink-primary)]">基线</span>
            <span className="font-num text-[var(--ink-secondary)]">{profile.heightCm} cm</span>
            <span className="text-[var(--ink-secondary)]">{profile.goal}</span>
            <span className="font-num text-[var(--ochre)]">{profile.dailyCaloriesTarget} kcal</span>
            <span className="font-num text-[var(--malachite)]">{profile.dailyProteinTargetG} g</span>
          </div>

          <button
            type="button"
            onClick={onEditProfile}
            className="min-h-10 shrink-0 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-subtle)]"
          >
            编辑
          </button>
        </div>
      </section>

      {/* GitHub Cloud Sync Configuration */}
      <section aria-label="云端同步配置" className="xuan-card px-3.5 py-3.5 sm:px-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--ink-primary)]">云端同步</span>
          <span className="font-num text-[11px] text-[var(--ink-muted)]">
            {lastSyncBeijing ? lastSyncBeijing : '未同步'}
            {remoteSha ? ` · ${remoteSha.slice(0, 7)}` : ''}
          </span>
        </div>

        <form onSubmit={handleSaveAndPull} className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <label htmlFor="gh-owner" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                Owner
              </label>
              <input
                id="gh-owner"
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="xuan-input font-num h-11 w-full px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="gh-repo" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                Repo
              </label>
              <input
                id="gh-repo"
                type="text"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                className="xuan-input font-num h-11 w-full px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="gh-branch" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                Branch
              </label>
              <input
                id="gh-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="xuan-input font-num h-11 w-full px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="gh-path" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                Path
              </label>
              <input
                id="gh-path"
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                className="xuan-input font-num h-11 w-full px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="gh-pat" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
              Fine-grained PAT
            </label>
            <div className="relative">
              <input
                id="gh-pat"
                type={showPat ? 'text' : 'password'}
                value={patInput}
                onChange={(e) => setPatInput(e.target.value)}
                placeholder="github_pat_..."
                autoComplete="off"
                spellCheck={false}
                className="xuan-input font-num h-11 w-full pr-14 pl-3 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPat((prev) => !prev)}
                aria-label={showPat ? '隐藏 Token' : '显示 Token'}
                className="absolute inset-y-0 right-1.5 my-auto inline-flex h-8 items-center justify-center rounded-lg px-2 text-xs text-[var(--ink-muted)] hover:bg-[var(--paper-subtle)]"
              >
                {showPat ? '隐藏' : '显示'}
              </button>
            </div>
          </div>

          {/* Persistence toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={!rememberToken}
              onClick={() => handlePersistenceSwitch(false)}
              className={`min-h-10 rounded-xl border px-3 text-xs font-medium transition-colors ${
                !rememberToken
                  ? 'border-[var(--cinnabar)] bg-[var(--cinnabar-soft)] text-[var(--cinnabar)]'
                  : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
              }`}
            >
              仅本次会话
            </button>
            <button
              type="button"
              aria-pressed={rememberToken}
              onClick={() => handlePersistenceSwitch(true)}
              className={`min-h-10 rounded-xl border px-3 text-xs font-medium transition-colors ${
                rememberToken
                  ? 'border-[var(--malachite)] bg-[var(--malachite-soft)] text-[var(--malachite)]'
                  : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
              }`}
            >
              本机记住 Token
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="submit"
              disabled={syncStatus === 'syncing'}
              className="min-h-11 rounded-xl bg-[var(--indigo)] px-3.5 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[var(--indigo-deep)] disabled:opacity-60"
            >
              拉取云端
            </button>

            <button
              type="button"
              disabled={syncStatus === 'syncing'}
              onClick={handlePushNow}
              className="min-h-11 rounded-xl bg-[var(--malachite)] px-3.5 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[var(--malachite-deep)] disabled:opacity-60"
            >
              推送云端
            </button>

            <button
              type="button"
              onClick={onLockApp}
              className="min-h-11 rounded-xl border border-[var(--cinnabar)]/35 bg-[var(--cinnabar-soft)] px-3.5 text-xs font-semibold text-[var(--cinnabar)] transition-colors hover:bg-[var(--cinnabar)] hover:text-[#FBF8F1]"
            >
              锁定清除 Token
            </button>
          </div>
        </form>

        {/* Local JSON Backup */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--ink-border)] pt-3.5">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">JSON 备份</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="min-h-10 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-subtle)]"
            >
              导出
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="选择 JSON 备份文件导入"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-10 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-subtle)]"
            >
              导入
            </button>
          </div>
        </div>
      </section>

      {/* Quick GitHub Links (Clean, no icons, no explanatory paragraphs) */}
      <section aria-label="GitHub 快捷入口" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {QUICK_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="xuan-card flex min-h-11 items-center justify-center px-3.5 text-xs font-medium text-[var(--indigo)] no-underline transition-colors hover:border-[var(--indigo)]/40 hover:bg-[var(--paper-hover)]"
          >
            {item.label}
          </a>
        ))}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除卷宗"
        description={
          deleteTarget
            ? `确认删除 ${formatChineseBeijingDate(deleteTarget.date)}「${deleteTarget.splitLabel}」？`
            : ''
        }
        confirmLabel="删除"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteHistory(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={pendingImport !== null}
        title="确认导入"
        description={
          pendingImport
            ? `将覆盖本机数据（${pendingImport.workoutHistory.length} 条卷宗 · ${pendingImport.meals.length} 条饮食 · ${pendingImport.weights.length} 条体重）。`
            : ''
        }
        confirmLabel="确认导入"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) onImportData(pendingImport);
          setPendingImport(null);
        }}
      />
    </div>
  );
}
