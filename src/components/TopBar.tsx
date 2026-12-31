import type { BeijingClockDisplay } from '../lib/beijingTime';
import type { SyncStatus } from '../types/fitness';
import { SealMark } from './SealMark';

interface TopBarProps {
  clock: BeijingClockDisplay;
  syncStatus: SyncStatus;
  lastSyncBeijing: string | null;
  hasCloudToken: boolean;
  onSync: () => void;
  onLock: () => void;
  onSealClick: () => void;
}

const SYNC_STATUS_META: Record<
  SyncStatus,
  { label: string; shortLabel: string; dotClass: string; badgeClass: string }
> = {
  synced: {
    label: '已同步',
    shortLabel: '已同步',
    dotClass: 'bg-[var(--malachite)]',
    badgeClass: 'border-[var(--malachite)]/30 bg-[var(--malachite-soft)] text-[var(--malachite)]',
  },
  syncing: {
    label: '同步中',
    shortLabel: '同步中',
    dotClass: 'bg-[var(--indigo)] animate-pulse',
    badgeClass: 'border-[var(--indigo)]/30 bg-[var(--indigo-soft)] text-[var(--indigo)]',
  },
  dirty: {
    label: '待同步',
    shortLabel: '待同步',
    dotClass: 'bg-[var(--ochre)]',
    badgeClass: 'border-[var(--ochre)]/35 bg-[var(--ochre-soft)] text-[var(--ochre)]',
  },
  error: {
    label: '异常',
    shortLabel: '异常',
    dotClass: 'bg-[var(--cinnabar)]',
    badgeClass: 'border-[var(--cinnabar)]/35 bg-[var(--cinnabar-soft)] text-[var(--cinnabar)]',
  },
  local: {
    label: '本地',
    shortLabel: '本地',
    dotClass: 'bg-[var(--ink-muted)]',
    badgeClass: 'border-[var(--ink-border-strong)] bg-[var(--paper-subtle)] text-[var(--ink-secondary)]',
  },
};

export function TopBar({
  clock,
  syncStatus,
  lastSyncBeijing,
  hasCloudToken,
  onSync,
  onLock,
  onSealClick,
}: TopBarProps) {
  const statusMeta = SYNC_STATUS_META[syncStatus];
  const syncTitle = lastSyncBeijing
    ? `北京时间 ${lastSyncBeijing}`
    : hasCloudToken
      ? '同步云端'
      : '本地模式';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ink-border)] bg-[var(--paper-bg)]/94 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-3 sm:h-15 sm:px-5">
        {/* Left: Seal + Live Beijing Clock only */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onSealClick}
            aria-label="回到今日修练"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform active:scale-95"
          >
            <SealMark char="健" size="md" />
          </button>

          <div className="flex min-w-0 flex-col leading-tight sm:flex-row sm:items-baseline sm:gap-2.5">
            <time
              dateTime={`${clock.dateKey}T${clock.timeStr}+08:00`}
              className="font-num text-[15px] font-semibold tracking-tight text-[var(--ink-primary)] sm:text-base"
            >
              {clock.timeStr}
            </time>
            <span className="font-num truncate text-[11px] text-[var(--ink-muted)] sm:text-xs">
              <span className="sm:hidden">
                {clock.shortDate} {clock.weekday}
              </span>
              <span className="hidden sm:inline">
                {clock.dateDot} {clock.weekday}
              </span>
            </span>
          </div>
        </div>

        {/* Right: Status Pill + Text-only Sync / Lock buttons (no icons) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            title={syncTitle}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap sm:text-xs ${statusMeta.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} aria-hidden="true" />
            <span>{statusMeta.label}</span>
          </span>

          <button
            type="button"
            onClick={onSync}
            disabled={syncStatus === 'syncing'}
            aria-label="同步云端"
            className="inline-flex h-11 min-w-12 items-center justify-center rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-subtle)] active:scale-[0.98] disabled:opacity-60"
          >
            同步
          </button>

          <button
            type="button"
            onClick={onLock}
            aria-label="锁定应用"
            className="inline-flex h-11 min-w-12 items-center justify-center rounded-xl border border-[var(--cinnabar)]/30 bg-[var(--cinnabar-soft)] px-3 text-xs font-medium text-[var(--cinnabar)] transition-colors hover:bg-[var(--cinnabar)] hover:text-[#FBF8F1] active:scale-[0.98]"
          >
            锁定
          </button>
        </div>
      </div>
    </header>
  );
}
