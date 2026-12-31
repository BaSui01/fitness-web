import { formatShortBeijingDate } from '../lib/beijingTime';
import type { UserProfile, WeightEntry } from '../types/fitness';

interface SummaryMetricsStripProps {
  completionPct: number;
  completedSets: number;
  targetSets: number;
  cardioCompleted: boolean;
  latestWeight: WeightEntry | null;
  previousWeight: WeightEntry | null;
  profile: UserProfile;
  todayCalories: number;
  todayProteinG: number;
  onEditProfile: () => void;
  onGoToWeight: () => void;
}

export function SummaryMetricsStrip({
  completionPct,
  completedSets,
  targetSets,
  cardioCompleted,
  latestWeight,
  previousWeight,
  profile,
  todayCalories,
  todayProteinG,
  onEditProfile,
  onGoToWeight,
}: SummaryMetricsStripProps) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, completionPct)) / 100);
  const ringColor = completionPct >= 100 ? 'var(--malachite)' : 'var(--cinnabar)';

  const weightDelta =
    latestWeight && previousWeight
      ? Math.round((latestWeight.weightKg - previousWeight.weightKg) * 10) / 10
      : null;
  const heightM = profile.heightCm / 100;
  const bmi =
    latestWeight && heightM > 0
      ? (latestWeight.weightKg / (heightM * heightM)).toFixed(1)
      : null;

  const proteinPct =
    profile.dailyProteinTargetG > 0
      ? Math.min(100, Math.round((todayProteinG / profile.dailyProteinTargetG) * 100))
      : 0;
  const caloriesPct =
    profile.dailyCaloriesTarget > 0
      ? Math.min(100, Math.round((todayCalories / profile.dailyCaloriesTarget) * 100))
      : 0;
  const isCalorieOver = todayCalories > profile.dailyCaloriesTarget;

  return (
    <section
      aria-label="今日核心指标"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
    >
      {/* Metric 1: Completion Ring */}
      <div className="xuan-card flex items-center gap-3 px-3.5 py-3">
        <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
          <svg viewBox="0 0 56 56" className="h-13 w-13 -rotate-90" aria-hidden="true">
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              stroke="rgba(54, 44, 32, 0.1)"
              strokeWidth="4.5"
            />
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 280ms ease, stroke 220ms ease' }}
            />
          </svg>
          <span className="font-num absolute text-xs font-bold text-[var(--ink-primary)]">
            {completionPct}%
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="font-num text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
            {completedSets}
            <span className="text-xs font-normal text-[var(--ink-muted)]"> / {targetSets} 组</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px]">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                cardioCompleted ? 'bg-[var(--malachite)]' : 'bg-[var(--ink-border-strong)]'
              }`}
              aria-hidden="true"
            />
            <span className={cardioCompleted ? 'text-[var(--malachite)]' : 'text-[var(--ink-muted)]'}>
              {cardioCompleted ? '有氧已完' : '有氧未完'}
            </span>
          </div>
        </div>
      </div>

      {/* Metric 2: Latest Weight */}
      <button
        type="button"
        onClick={onGoToWeight}
        className="xuan-card flex flex-col justify-between px-3.5 py-3 text-left transition-colors hover:bg-[var(--paper-hover)]"
      >
        <div className="flex items-center justify-between gap-1 text-[11px]">
          <span className="text-[var(--ink-muted)]">体重</span>
          <span className="font-num text-[var(--indigo)]">
            {latestWeight ? formatShortBeijingDate(latestWeight.date) : '记录'}
          </span>
        </div>

        <div className="mt-0.5 flex items-baseline gap-1">
          {latestWeight ? (
            <>
              <span className="font-num text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
                {latestWeight.weightKg.toFixed(1)}
              </span>
              <span className="font-num text-[11px] text-[var(--ink-muted)]">kg</span>
              {weightDelta !== null && (
                <span
                  className={`font-num ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                    weightDelta <= 0
                      ? 'bg-[var(--malachite-soft)] text-[var(--malachite)]'
                      : 'bg-[var(--ochre-soft)] text-[var(--ochre)]'
                  }`}
                >
                  {weightDelta > 0 ? `+${weightDelta.toFixed(1)}` : weightDelta.toFixed(1)}
                </span>
              )}
            </>
          ) : (
            <span className="font-num text-xl font-semibold text-[var(--ink-muted)]">—</span>
          )}
        </div>

        <div className="font-num mt-0.5 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
          <span>{profile.heightCm} cm</span>
          <span>{bmi ? `BMI ${bmi}` : profile.goal}</span>
        </div>
      </button>

      {/* Metric 3: Today Protein & Calories (spans 2 cols on mobile for breathing room) */}
      <div className="xuan-card col-span-2 flex flex-col justify-between px-3.5 py-3 sm:col-span-1">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[var(--ink-muted)]">蛋白 · 热量</span>
          <button
            type="button"
            onClick={onEditProfile}
            aria-label="编辑个人基线与热量蛋白目标"
            className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--indigo)] transition-colors hover:bg-[var(--paper-subtle)]"
          >
            基线
          </button>
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-3 sm:grid-cols-1 sm:gap-2">
          <div>
            <div className="mb-1 flex items-baseline justify-between text-[11px]">
              <span className="text-[var(--malachite)]">蛋白</span>
              <span className="font-num font-medium text-[var(--ink-primary)]">
                {Math.round(todayProteinG)}
                <span className="font-normal text-[var(--ink-muted)]">
                  /{profile.dailyProteinTargetG}g
                </span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--paper-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--malachite)] transition-[width] duration-300"
                style={{ width: `${proteinPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between text-[11px]">
              <span className={isCalorieOver ? 'text-[var(--cinnabar)]' : 'text-[var(--ochre)]'}>
                热量
              </span>
              <span className="font-num font-medium text-[var(--ink-primary)]">
                {Math.round(todayCalories)}
                <span className="font-normal text-[var(--ink-muted)]">
                  /{profile.dailyCaloriesTarget}
                </span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--paper-subtle)]">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  isCalorieOver ? 'bg-[var(--cinnabar)]' : 'bg-[var(--ochre)]'
                }`}
                style={{ width: `${caloriesPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
