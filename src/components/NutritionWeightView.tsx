import { useState, type FormEvent } from 'react';
import { PRESET_MEALS } from '../lib/defaults';
import type { MealEntry, PresetMeal, UserProfile, WeightEntry } from '../types/fitness';
import { ConfirmDialog } from './ModalDialog';
import { WeightTrendChart } from './WeightTrendChart';

interface NutritionWeightViewProps {
  todayDateKey: string;
  profile: UserProfile;
  todayMeals: MealEntry[];
  weights: WeightEntry[];
  onQuickAddMeal: (preset: PresetMeal) => void;
  onAddCustomMeal: (name: string, calories: number, proteinG: number) => void;
  onDeleteMeal: (mealId: string) => void;
  onAddWeight: (weightKg: number, note?: string) => void;
  onDeleteWeight: (weightId: string) => void;
  onEditProfile: () => void;
}

export function NutritionWeightView({
  todayDateKey,
  profile,
  todayMeals,
  weights,
  onQuickAddMeal,
  onAddCustomMeal,
  onDeleteMeal,
  onAddWeight,
  onDeleteWeight,
  onEditProfile,
}: NutritionWeightViewProps) {
  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const [mealError, setMealError] = useState<string | null>(null);

  const latestWeight = weights.at(-1) ?? null;
  const [weightInput, setWeightInput] = useState(
    latestWeight ? latestWeight.weightKg.toFixed(1) : '68.0',
  );
  const [weightNote, setWeightNote] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);

  const [pendingDeleteMeal, setPendingDeleteMeal] = useState<MealEntry | null>(null);
  const [pendingDeleteWeight, setPendingDeleteWeight] = useState<WeightEntry | null>(null);

  const totalCalories = todayMeals.reduce((sum, item) => sum + item.calories, 0);
  const totalProtein = Math.round(
    todayMeals.reduce((sum, item) => sum + item.proteinG, 0) * 10,
  ) / 10;

  const caloriesPct =
    profile.dailyCaloriesTarget > 0
      ? Math.min(100, Math.round((totalCalories / profile.dailyCaloriesTarget) * 100))
      : 0;
  const proteinPct =
    profile.dailyProteinTargetG > 0
      ? Math.min(100, Math.round((totalProtein / profile.dailyProteinTargetG) * 100))
      : 0;
  const remainingKcal = profile.dailyCaloriesTarget - Math.round(totalCalories);
  const remainingProtein = Math.round((profile.dailyProteinTargetG - totalProtein) * 10) / 10;

  const handleMealSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = mealName.trim();
    const kcal = Number(mealCalories);
    const prot = Number(mealProtein);

    if (!trimmed) {
      setMealError('请填写食物名称');
      return;
    }
    if (!Number.isFinite(kcal) || kcal < 0 || kcal > 5000) {
      setMealError('热量需在 0–5000 kcal');
      return;
    }
    if (!Number.isFinite(prot) || prot < 0 || prot > 300) {
      setMealError('蛋白需在 0–300 g');
      return;
    }

    onAddCustomMeal(trimmed, Math.round(kcal), Math.round(prot * 10) / 10);
    setMealName('');
    setMealCalories('');
    setMealProtein('');
    setMealError(null);
  };

  const stepWeight = (delta: number) => {
    const base = Number(weightInput);
    const current = Number.isFinite(base) && base > 0 ? base : (latestWeight?.weightKg ?? 68);
    const next = Math.min(250, Math.max(30, Math.round((current + delta) * 10) / 10));
    setWeightInput(next.toFixed(1));
    if (weightError) setWeightError(null);
  };

  const handleWeightSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 250) {
      setWeightError('体重需在 30–250 kg');
      return;
    }
    onAddWeight(Math.round(val * 10) / 10, weightNote.trim() || undefined);
    setWeightNote('');
    setWeightError(null);
  };

  const recentWeightsDesc = weights.toReversed().slice(0, 8);
  const heightM = profile.heightCm / 100;

  return (
    <div className="space-y-3.5">
      {/* Daily Calories & Protein Progress */}
      <section aria-label="今日热量与蛋白质" className="xuan-card px-3.5 py-3.5 sm:px-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-num text-xs text-[var(--ink-muted)]">{todayDateKey}</span>
          <button
            type="button"
            onClick={onEditProfile}
            className="min-h-9 rounded-lg border border-[var(--ink-border)] bg-[var(--paper-subtle)]/75 px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-subtle)] hover:text-[var(--ink-primary)]"
          >
            编辑目标
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
          <div className="rounded-xl border border-[var(--ink-border)] bg-[var(--paper-subtle)]/45 p-3">
            <div className="flex items-baseline justify-between gap-1 text-xs">
              <span className="font-medium text-[var(--ochre)]">热量</span>
              <span className="font-num text-[11px] text-[var(--ink-muted)]">
                {remainingKcal >= 0 ? `余 ${remainingKcal}` : `超 ${Math.abs(remainingKcal)}`}
              </span>
            </div>
            <div className="font-num mt-1 flex items-baseline gap-1">
              <span className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                {Math.round(totalCalories)}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                / {profile.dailyCaloriesTarget} kcal
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--paper-subtle)]">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  remainingKcal < 0 ? 'bg-[var(--cinnabar)]' : 'bg-[var(--ochre)]'
                }`}
                style={{ width: `${caloriesPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--ink-border)] bg-[var(--paper-subtle)]/45 p-3">
            <div className="flex items-baseline justify-between gap-1 text-xs">
              <span className="font-medium text-[var(--malachite)]">蛋白</span>
              <span className="font-num text-[11px] text-[var(--ink-muted)]">
                {remainingProtein > 0 ? `差 ${remainingProtein}g` : '达标'}
              </span>
            </div>
            <div className="font-num mt-1 flex items-baseline gap-1">
              <span className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                {totalProtein}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                / {profile.dailyProteinTargetG} g
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--paper-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--malachite)] transition-[width] duration-300"
                style={{ width: `${proteinPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Preset Meals + Custom Input + Log */}
      <section aria-label="饮食记录" className="xuan-card px-3.5 py-3.5 sm:px-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {PRESET_MEALS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-agent-preset={preset.id}
              onClick={() => onQuickAddMeal(preset)}
              className="flex min-h-14 flex-col justify-center rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-3 py-2 text-left transition-all hover:border-[var(--malachite)]/45 hover:bg-[var(--paper-hover)] active:scale-[0.97]"
            >
              <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                + {preset.name}
              </span>
              <span className="font-num mt-0.5 text-[11px] text-[var(--ink-muted)]">
                {preset.calories} kcal · {preset.proteinG}g
              </span>
            </button>
          ))}
        </div>

        {/* Custom Meal Form */}
        <form
          onSubmit={handleMealSubmit}
          className="mt-3.5 border-t border-[var(--ink-border)] pt-3.5"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label htmlFor="custom-meal-name" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                食物名称
              </label>
              <input
                id="custom-meal-name"
                type="text"
                maxLength={32}
                value={mealName}
                onChange={(e) => {
                  setMealName(e.target.value);
                  if (mealError) setMealError(null);
                }}
                placeholder="食物名称"
                className="xuan-input h-11 w-full px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:col-span-5">
              <div>
                <label htmlFor="custom-meal-kcal" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                  热量 (kcal)
                </label>
                <input
                  id="custom-meal-kcal"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={5000}
                  value={mealCalories}
                  onChange={(e) => setMealCalories(e.target.value)}
                  placeholder="0"
                  className="xuan-input font-num h-11 w-full px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="custom-meal-prot" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
                  蛋白 (g)
                </label>
                <input
                  id="custom-meal-prot"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={300}
                  step={0.5}
                  value={mealProtein}
                  onChange={(e) => setMealProtein(e.target.value)}
                  placeholder="0"
                  className="xuan-input font-num h-11 w-full px-3 text-sm"
                />
              </div>
            </div>
            <div className="flex items-end sm:col-span-2">
              <button
                type="submit"
                data-agent-action="add-custom-meal"
                className="seal-carved h-11 w-full rounded-xl px-3 text-sm font-medium transition-opacity hover:opacity-95"
              >
                录入
              </button>
            </div>
          </div>
          {mealError && (
            <p role="alert" className="mt-2 mb-0 text-xs text-[var(--cinnabar)]">
              {mealError}
            </p>
          )}
        </form>

        {/* Today's Meals Log */}
        <div className="mt-3.5 border-t border-[var(--ink-border)] pt-3">
          {todayMeals.length === 0 ? (
            <p className="m-0 py-2 text-center text-xs text-[var(--ink-muted)]">暂无饮食记录</p>
          ) : (
            <ul className="m-0 list-none space-y-1.5 p-0">
              {todayMeals.toReversed().map((meal) => (
                <li
                  key={meal.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ink-border)] bg-[var(--paper-subtle)]/40 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-num text-xs text-[var(--ink-muted)]">{meal.time}</span>
                      <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {meal.name}
                      </span>
                    </div>
                    <div className="font-num mt-0.5 text-xs">
                      <span className="text-[var(--ochre)]">{meal.calories} kcal</span>
                      <span className="mx-1.5 text-[var(--ink-border-strong)]">·</span>
                      <span className="text-[var(--malachite)]">{meal.proteinG} g</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteMeal(meal)}
                    aria-label={`删除 ${meal.name}`}
                    className="min-h-10 shrink-0 rounded-lg px-2.5 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--cinnabar-soft)] hover:text-[var(--cinnabar)]"
                  >
                    删除
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Weight Entry & Trend Chart */}
      <section aria-label="体重与趋势图" className="xuan-card px-3.5 py-3.5 sm:px-4">
        <form onSubmit={handleWeightSubmit} className="mb-3.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="weight-kg-input" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
              体重 (kg)
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepWeight(-0.1)}
                aria-label="体重减 0.1 kg"
                className="font-num min-h-11 shrink-0 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-2.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-subtle)] active:scale-95"
              >
                −0.1
              </button>
              <input
                id="weight-kg-input"
                type="number"
                inputMode="decimal"
                min={30}
                max={250}
                step={0.1}
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  if (weightError) setWeightError(null);
                }}
                placeholder="68.0"
                className="xuan-input font-num h-11 min-w-0 flex-1 px-3 text-center text-sm font-semibold"
              />
              <button
                type="button"
                onClick={() => stepWeight(0.1)}
                aria-label="体重加 0.1 kg"
                className="font-num min-h-11 shrink-0 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-2.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--paper-subtle)] active:scale-95"
              >
                +0.1
              </button>
            </div>
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="weight-note-input" className="mb-1 block text-[11px] text-[var(--ink-muted)]">
              备注
            </label>
            <input
              id="weight-note-input"
              type="text"
              maxLength={32}
              value={weightNote}
              onChange={(e) => setWeightNote(e.target.value)}
              placeholder="晨起"
              className="xuan-input h-11 w-full px-3 text-sm"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              data-agent-action="log-weight"
              className="h-11 w-full rounded-xl bg-[var(--indigo)] px-4 text-sm font-medium text-[#FBF8F1] transition-colors hover:bg-[var(--indigo-deep)]"
            >
              记录体重
            </button>
          </div>
        </form>

        {weightError && (
          <p role="alert" className="mb-3 text-xs text-[var(--cinnabar)]">
            {weightError}
          </p>
        )}

        <WeightTrendChart weights={weights} heightCm={profile.heightCm} />

        {recentWeightsDesc.length > 0 && (
          <ul className="mt-3.5 mb-0 list-none space-y-1 border-t border-[var(--ink-border)] p-0 pt-2.5">
            {recentWeightsDesc.map((entry) => {
              const bmi =
                heightM > 0 ? (entry.weightKg / (heightM * heightM)).toFixed(1) : '—';
              return (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs hover:bg-[var(--paper-subtle)]/55"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-num text-[var(--ink-muted)]">{entry.date}</span>
                    <span className="font-num font-semibold text-[var(--ink-primary)]">
                      {entry.weightKg.toFixed(1)} kg
                    </span>
                    <span className="font-num text-[var(--indigo)]">BMI {bmi}</span>
                    {entry.note && <span className="text-[var(--ink-secondary)]">{entry.note}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteWeight(entry)}
                    aria-label={`删除 ${entry.date} 体重记录`}
                    className="min-h-9 shrink-0 rounded-lg px-2 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--cinnabar-soft)] hover:text-[var(--cinnabar)]"
                  >
                    删除
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={pendingDeleteMeal !== null}
        title="删除饮食记录"
        description={
          pendingDeleteMeal
            ? `确认删除「${pendingDeleteMeal.name}」（${pendingDeleteMeal.calories} kcal / ${pendingDeleteMeal.proteinG} g）？`
            : ''
        }
        confirmLabel="删除"
        destructive
        onCancel={() => setPendingDeleteMeal(null)}
        onConfirm={() => {
          if (pendingDeleteMeal) onDeleteMeal(pendingDeleteMeal.id);
          setPendingDeleteMeal(null);
        }}
      />

      <ConfirmDialog
        open={pendingDeleteWeight !== null}
        title="删除体重记录"
        description={
          pendingDeleteWeight
            ? `确认删除 ${pendingDeleteWeight.date} 的体重（${pendingDeleteWeight.weightKg.toFixed(1)} kg）？`
            : ''
        }
        confirmLabel="删除"
        destructive
        onCancel={() => setPendingDeleteWeight(null)}
        onConfirm={() => {
          if (pendingDeleteWeight) onDeleteWeight(pendingDeleteWeight.id);
          setPendingDeleteWeight(null);
        }}
      />
    </div>
  );
}
