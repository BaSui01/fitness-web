import { useRef, useState } from 'react';
import { SPLIT_META } from '../lib/defaults';
import type {
  CardioSession,
  DailyWorkoutState,
  ExerciseItem,
  RestPresetSeconds,
  SplitKey,
  UserProfile,
  WeightEntry,
} from '../types/fitness';
import { ExerciseModal } from './ExerciseModal';
import { ConfirmDialog } from './ModalDialog';
import { RestTimerBar } from './RestTimerBar';
import { SummaryMetricsStrip } from './SummaryMetricsStrip';

interface WorkoutViewProps {
  activeSplit: SplitKey;
  exercises: ExerciseItem[];
  dailyState: DailyWorkoutState;
  completion: {
    completedSets: number;
    targetSets: number;
    completionPct: number;
    totalVolumeKg: number;
    allSetsDone: boolean;
  };
  latestWeight: WeightEntry | null;
  previousWeight: WeightEntry | null;
  profile: UserProfile;
  todayCalories: number;
  todayProteinG: number;
  hasCloudToken: boolean;
  isSyncing: boolean;
  timer: {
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
  };
  onSwitchSplit: (split: SplitKey) => void;
  onAdjustWeight: (exerciseId: string, deltaKg: number) => void;
  onToggleSet: (exerciseId: string, setIndex: number) => void;
  onCheckNextSet: () => void;
  onCompleteExerciseSets: (exerciseId: string) => void;
  onSaveExercise: (exercise: Omit<ExerciseItem, 'id'>, existingId?: string) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onUpdateCardio: (patch: Partial<CardioSession>) => void;
  onSaveTodayWorkout: () => void;
  onEditProfile: () => void;
  onGoToWeight: () => void;
}

const SPLITS: SplitKey[] = ['upper', 'lower'];

function formatWeight(weightKg: number): string {
  if (weightKg <= 0) return '自重';
  return Number.isInteger(weightKg) ? `${weightKg} kg` : `${weightKg.toFixed(1)} kg`;
}

export function WorkoutView({
  activeSplit,
  exercises,
  dailyState,
  completion,
  latestWeight,
  previousWeight,
  profile,
  todayCalories,
  todayProteinG,
  hasCloudToken,
  isSyncing,
  timer,
  onSwitchSplit,
  onAdjustWeight,
  onToggleSet,
  onCheckNextSet,
  onCompleteExerciseSets,
  onSaveExercise,
  onDeleteExercise,
  onUpdateCardio,
  onSaveTodayWorkout,
  onEditProfile,
  onGoToWeight,
}: WorkoutViewProps) {
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    target: ExerciseItem | null;
  }>({ open: false, mode: 'create', target: null });
  const [deleteTarget, setDeleteTarget] = useState<ExerciseItem | null>(null);
  const splitTabRefs = useRef<Record<SplitKey, HTMLButtonElement | null>>({
    upper: null,
    lower: null,
  });

  const handleSplitKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }
    e.preventDefault();
    const currentIndex = SPLITS.indexOf(activeSplit);
    let nextIndex = currentIndex;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % SPLITS.length;
    if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + SPLITS.length) % SPLITS.length;
    if (e.key === 'Home') nextIndex = 0;
    if (e.key === 'End') nextIndex = SPLITS.length - 1;
    const nextSplit = SPLITS[nextIndex];
    onSwitchSplit(nextSplit);
    splitTabRefs.current[nextSplit]?.focus();
  };

  return (
    <div className="space-y-3.5">
      {/* Top 3 Core Metric Cards */}
      <SummaryMetricsStrip
        completionPct={completion.completionPct}
        completedSets={completion.completedSets}
        targetSets={completion.targetSets}
        cardioCompleted={dailyState.cardio.completed}
        latestWeight={latestWeight}
        previousWeight={previousWeight}
        profile={profile}
        todayCalories={todayCalories}
        todayProteinG={todayProteinG}
        onEditProfile={onEditProfile}
        onGoToWeight={onGoToWeight}
      />

      {/* Split Switcher + Quick Next-Set & Add Exercise Control Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="训练部位切换"
          onKeyDown={handleSplitKeyDown}
          className="inline-flex rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-subtle)] p-1"
        >
          {SPLITS.map((split) => {
            const selected = activeSplit === split;
            return (
              <button
                key={split}
                ref={(el) => {
                  splitTabRefs.current[split] = el;
                }}
                type="button"
                role="tab"
                data-agent-action={`split-${split}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSwitchSplit(split)}
                className={`tab-item min-h-11 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-4 ${
                  selected
                    ? 'bg-[var(--paper-card)] text-[var(--cinnabar)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {SPLIT_META[split].label}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!completion.allSetsDone && exercises.length > 0 && (
            <button
              type="button"
              onClick={onCheckNextSet}
              data-agent-action="check-next-set"
              className="seal-carved min-h-11 rounded-xl px-3.5 text-xs font-semibold transition-opacity hover:opacity-95 active:scale-[0.97] sm:text-sm"
            >
              下一组
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalState({ open: true, mode: 'create', target: null })}
            data-agent-action="add-exercise"
            className="min-h-11 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-hover)] active:scale-[0.98] sm:px-3.5 sm:text-sm"
          >
            + 动作
          </button>
        </div>
      </div>

      {/* Built-in Rest Timer */}
      <RestTimerBar {...timer} />

      {/* Exercise Cards */}
      {exercises.length === 0 ? (
        <div className="xuan-card flex items-center justify-between gap-3 px-4 py-6">
          <span className="text-sm text-[var(--ink-secondary)]">暂无动作</span>
          <button
            type="button"
            onClick={() => setModalState({ open: true, mode: 'create', target: null })}
            className="seal-carved min-h-11 rounded-xl px-4 text-sm font-medium"
          >
            + 动作
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {exercises.map((exercise) => {
            const flags =
              dailyState.completedSets[exercise.id] ??
              Array.from({ length: exercise.sets }, () => false);
            const doneCount = flags.slice(0, exercise.sets).filter(Boolean).length;
            const isComplete = doneCount === exercise.sets && exercise.sets > 0;

            return (
              <article
                key={exercise.id}
                data-agent-exercise={exercise.id}
                className={`xuan-card flex flex-col justify-between px-3.5 py-3.5 transition-colors sm:px-4 ${
                  isComplete ? 'border-[var(--malachite)]/40' : ''
                }`}
              >
                {/* Top row: Exercise name + sets×reps + quick full-stamp / edit / delete */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h2 className="m-0 text-base font-semibold text-[var(--ink-primary)]">
                      {exercise.name}
                    </h2>
                    <span className="font-num rounded-md bg-[var(--paper-subtle)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]">
                      {exercise.sets}×{exercise.reps}
                      {exercise.unit === 'sec' ? '秒' : '次'}
                    </span>
                    {isComplete && (
                      <span className="rounded-full bg-[var(--malachite-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--malachite)]">
                        已毕
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onCompleteExerciseSets(exercise.id)}
                      aria-label={`${isComplete ? '清空' : '全印'} ${exercise.name}`}
                      className={`min-h-9 rounded-lg px-2 text-xs font-medium transition-colors ${
                        isComplete
                          ? 'text-[var(--malachite)] hover:bg-[var(--malachite-soft)]'
                          : 'text-[var(--cinnabar)] hover:bg-[var(--cinnabar-soft)]'
                      }`}
                    >
                      {isComplete ? '重置' : '全印'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setModalState({ open: true, mode: 'edit', target: exercise })
                      }
                      aria-label={`编辑 ${exercise.name}`}
                      className="min-h-9 rounded-lg px-2 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--paper-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exercise)}
                      aria-label={`删除 ${exercise.name}`}
                      className="min-h-9 rounded-lg px-2 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--cinnabar-soft)] hover:text-[var(--cinnabar)]"
                    >
                      删除
                    </button>
                  </div>
                </div>

                {/* Inline +/-2.5 kg quick weight adjuster */}
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--ink-border)] bg-[var(--paper-subtle)]/65 px-2 py-1.5">
                  <button
                    type="button"
                    disabled={exercise.weightKg <= 0}
                    onClick={() => onAdjustWeight(exercise.id, -2.5)}
                    aria-label={`${exercise.name} 减轻 2.5 kg`}
                    className="font-num min-h-11 rounded-lg border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-hover)] active:scale-95 disabled:opacity-45"
                  >
                    −2.5 kg
                  </button>

                  <span className="font-num text-base font-bold text-[var(--ink-primary)]">
                    {formatWeight(exercise.weightKg)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onAdjustWeight(exercise.id, 2.5)}
                    aria-label={`${exercise.name} 加重 2.5 kg`}
                    className="font-num min-h-11 rounded-lg border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-hover)] active:scale-95"
                  >
                    +2.5 kg
                  </button>
                </div>

                {/* Set Stamp Buttons Grid */}
                <div
                  className={`mt-2.5 grid gap-2 ${
                    exercise.sets === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {Array.from({ length: exercise.sets }, (_, setIdx) => {
                    const checked = Boolean(flags[setIdx]);
                    return (
                      <button
                        key={`${exercise.id}-set-${setIdx + 1}`}
                        type="button"
                        data-agent-set={`${exercise.id}:${setIdx}`}
                        aria-pressed={checked}
                        onClick={() => onToggleSet(exercise.id, setIdx)}
                        className={`flex min-h-12 flex-col items-center justify-center rounded-xl border px-2 py-1.5 transition-all active:scale-[0.96] ${
                          checked
                            ? 'set-stamped'
                            : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)] hover:border-[var(--cinnabar)]/45 hover:bg-[var(--paper-hover)]'
                        }`}
                      >
                        <span className="flex items-center gap-1 text-xs font-semibold">
                          <span>第 {setIdx + 1} 组</span>
                          {checked && (
                            <span className="rounded border border-[#FBF8F1]/60 px-1 text-[10px] leading-tight">
                              印
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-num mt-0.5 text-[11px] ${
                            checked ? 'text-[#FBF8F1]/90' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {exercise.reps}
                          {exercise.unit === 'sec' ? '秒' : '次'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cardio Finisher Card */}
      <section aria-label="有氧收功" className="xuan-card px-3.5 py-3.5 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--ink-primary)]">有氧收功</span>

          <button
            type="button"
            data-agent-action="toggle-cardio"
            aria-pressed={dailyState.cardio.completed}
            onClick={() => onUpdateCardio({ completed: !dailyState.cardio.completed })}
            className={`min-h-10 rounded-xl border px-4 text-xs font-semibold transition-all active:scale-95 ${
              dailyState.cardio.completed
                ? 'border-[var(--malachite-deep)] bg-[var(--malachite)] text-[#FBF8F1]'
                : 'border-[var(--indigo)]/35 bg-[var(--indigo-soft)] text-[var(--indigo)] hover:bg-[var(--indigo)]/15'
            }`}
          >
            {dailyState.cardio.completed ? '已收功 · 印' : '完成收功'}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <div>
            <label
              htmlFor="cardio-duration"
              className="mb-1 block text-[11px] text-[var(--ink-muted)]"
            >
              时长 (分)
            </label>
            <input
              id="cardio-duration"
              type="number"
              inputMode="numeric"
              min={0}
              max={180}
              step={5}
              value={dailyState.cardio.durationMin}
              onChange={(e) => {
                const v = Math.max(0, Math.min(180, Number(e.target.value) || 0));
                onUpdateCardio({ durationMin: Math.round(v) });
              }}
              className="xuan-input font-num h-11 w-full px-3 text-sm font-medium"
            />
          </div>

          <div>
            <label
              htmlFor="cardio-incline"
              className="mb-1 block text-[11px] text-[var(--ink-muted)]"
            >
              坡度 (%)
            </label>
            <input
              id="cardio-incline"
              type="number"
              inputMode="decimal"
              min={0}
              max={30}
              step={0.5}
              value={dailyState.cardio.inclinePct}
              onChange={(e) => {
                const v = Math.max(0, Math.min(30, Number(e.target.value) || 0));
                onUpdateCardio({ inclinePct: Math.round(v * 10) / 10 });
              }}
              className="xuan-input font-num h-11 w-full px-3 text-sm font-medium"
            />
          </div>

          <div>
            <label
              htmlFor="cardio-speed"
              className="mb-1 block text-[11px] text-[var(--ink-muted)]"
            >
              速度 (km/h)
            </label>
            <input
              id="cardio-speed"
              type="number"
              inputMode="decimal"
              min={0}
              max={20}
              step={0.1}
              value={dailyState.cardio.speedKmh}
              onChange={(e) => {
                const v = Math.max(0, Math.min(20, Number(e.target.value) || 0));
                onUpdateCardio({ speedKmh: Math.round(v * 10) / 10 });
              }}
              className="xuan-input font-num h-11 w-full px-3 text-sm font-medium"
            />
          </div>
        </div>
      </section>

      {/* Bottom Save & Sync Bar */}
      <div className="xuan-card flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="font-num flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)]">
          <span className="font-semibold text-[var(--ink-primary)]">
            {SPLIT_META[activeSplit].label}
          </span>
          <span>完成 {completion.completionPct}%</span>
          <span>容量 {completion.totalVolumeKg.toLocaleString()} kg</span>
          {dailyState.savedAtBeijing && (
            <span className="text-[var(--malachite)]">已归档 {dailyState.savedAtBeijing.slice(11)}</span>
          )}
        </div>

        <button
          type="button"
          disabled={isSyncing}
          onClick={onSaveTodayWorkout}
          data-agent-action="save-workout"
          className="seal-carved min-h-12 shrink-0 rounded-xl px-5 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
        >
          {isSyncing
            ? '同步中…'
            : hasCloudToken
              ? '保存打卡并同步'
              : '保存今日打卡'}
        </button>
      </div>

      {/* Add / Edit Exercise Modal */}
      <ExerciseModal
        open={modalState.open}
        mode={modalState.mode}
        initialExercise={modalState.target}
        onSave={onSaveExercise}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
      />

      {/* Delete Exercise Confirmation Modal */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除动作"
        description={deleteTarget ? `确认移除「${deleteTarget.name}」？` : ''}
        confirmLabel="删除"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteExercise(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
