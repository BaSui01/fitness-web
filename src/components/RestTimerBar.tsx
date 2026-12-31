import type { RestPresetSeconds } from '../types/fitness';

interface RestTimerBarProps {
  selectedPreset: RestPresetSeconds;
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  autoStartOnCheck: boolean;
  onSelectPreset: (seconds: RestPresetSeconds) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onAddSeconds: (delta: number) => void;
  onToggleAutoStart: () => void;
}

const PRESETS: RestPresetSeconds[] = [60, 90, 120];

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function RestTimerBar({
  selectedPreset,
  totalSeconds,
  remainingSeconds,
  isRunning,
  autoStartOnCheck,
  onSelectPreset,
  onToggleRun,
  onReset,
  onAddSeconds,
  onToggleAutoStart,
}: RestTimerBarProps) {
  const progressPct =
    totalSeconds > 0 ? Math.min(100, Math.max(0, (remainingSeconds / totalSeconds) * 100)) : 0;
  const isFinalStretch = isRunning && remainingSeconds > 0 && remainingSeconds <= 10;

  return (
    <section aria-label="调息倒计时" className="xuan-card px-3.5 py-3 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Countdown + Presets */}
        <div className="flex items-center gap-2.5">
          <span
            className={`font-num text-xl font-bold tracking-tight ${
              isFinalStretch ? 'text-[var(--cinnabar)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {formatCountdown(remainingSeconds)}
          </span>

          <div className="flex items-center gap-1" role="group" aria-label="调息时长">
            {PRESETS.map((sec) => {
              const active = selectedPreset === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPreset(sec)}
                  className={`font-num min-h-9 rounded-lg border px-2 text-xs font-medium transition-colors sm:px-2.5 ${
                    active
                      ? 'border-[var(--indigo)] bg-[var(--indigo-soft)] text-[var(--indigo)]'
                      : 'border-[var(--ink-border)] bg-[var(--paper-subtle)]/70 text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)]'
                  }`}
                >
                  {sec}s
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls + inline auto-start */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleRun}
            aria-label={isRunning ? '暂停倒计时' : '开始倒计时'}
            className={`min-h-10 rounded-xl px-3.5 text-xs font-medium transition-colors ${
              isRunning
                ? 'border border-[var(--ochre)]/40 bg-[var(--ochre-soft)] text-[var(--ochre)] hover:bg-[var(--ochre)]/15'
                : 'bg-[var(--indigo)] text-[#FBF8F1] hover:bg-[var(--indigo-deep)]'
            }`}
          >
            {isRunning ? '暂停' : '调息'}
          </button>

          <button
            type="button"
            onClick={() => onAddSeconds(15)}
            aria-label="增加 15 秒"
            className="font-num min-h-10 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-subtle)]"
          >
            +15s
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="重置倒计时"
            className="min-h-10 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-subtle)]"
          >
            重置
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={autoStartOnCheck}
            onClick={onToggleAutoStart}
            className={`min-h-10 rounded-xl border px-2.5 text-xs font-medium transition-colors ${
              autoStartOnCheck
                ? 'border-[var(--malachite)]/40 bg-[var(--malachite-soft)] text-[var(--malachite)]'
                : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-muted)]'
            }`}
          >
            自动计时
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--paper-subtle)]"
        role="progressbar"
        aria-label="调息剩余进度"
        aria-valuemin={0}
        aria-valuemax={totalSeconds}
        aria-valuenow={Math.ceil(remainingSeconds)}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            isFinalStretch ? 'bg-[var(--cinnabar)]' : 'bg-[var(--indigo)]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </section>
  );
}
