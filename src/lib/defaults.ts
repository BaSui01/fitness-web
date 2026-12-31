import type {
  CardioSession,
  DailyWorkoutState,
  ExerciseItem,
  FitnessData,
  GitHubSyncConfig,
  MealEntry,
  PresetMeal,
  RestPresetSeconds,
  SplitKey,
  UserProfile,
  WeightEntry,
  WorkoutHistoryRecord,
} from '../types/fitness';
import { getBeijingDateKey, getBeijingTimestamp } from './beijingTime';

export const SPLIT_META: Record<SplitKey, { label: string; shortLabel: string; sealChar: string }> = {
  upper: { label: '上肢日', shortLabel: '上肢', sealChar: '上' },
  lower: { label: '下肢核心日', shortLabel: '下肢核心', sealChar: '下' },
};

export const DEFAULT_PROFILE: UserProfile = {
  heightCm: 172,
  goal: '减脂增肌',
  dailyCaloriesTarget: 1850,
  dailyProteinTargetG: 130,
};

export const DEFAULT_CARDIO: CardioSession = {
  durationMin: 20,
  inclinePct: 10,
  speedKmh: 4.5,
  completed: false,
};

export const DEFAULT_TEMPLATES: Record<SplitKey, ExerciseItem[]> = {
  upper: [
    {
      id: 'ex-upper-chest-press',
      name: '坐姿器械推胸',
      weightKg: 35,
      sets: 4,
      reps: 10,
      unit: 'reps',
    },
    {
      id: 'ex-upper-lat-pulldown',
      name: '高位下拉',
      weightKg: 40,
      sets: 4,
      reps: 10,
      unit: 'reps',
    },
    {
      id: 'ex-upper-seated-row',
      name: '坐姿器械划船',
      weightKg: 35,
      sets: 4,
      reps: 12,
      unit: 'reps',
    },
    {
      id: 'ex-upper-shoulder-press',
      name: '坐姿器械推肩',
      weightKg: 25,
      sets: 4,
      reps: 10,
      unit: 'reps',
    },
  ],
  lower: [
    {
      id: 'ex-lower-leg-press',
      name: '倒蹬机/腿举',
      weightKg: 80,
      sets: 4,
      reps: 12,
      unit: 'reps',
    },
    {
      id: 'ex-lower-leg-ext',
      name: '坐姿腿屈伸',
      weightKg: 35,
      sets: 4,
      reps: 12,
      unit: 'reps',
    },
    {
      id: 'ex-lower-leg-curl',
      name: '坐姿/俯卧腿弯举',
      weightKg: 30,
      sets: 4,
      reps: 12,
      unit: 'reps',
    },
    {
      id: 'ex-lower-plank',
      name: '平板支撑',
      weightKg: 0,
      sets: 3,
      reps: 60,
      unit: 'sec',
    },
  ],
};

export const PRESET_MEALS: PresetMeal[] = [
  { id: 'meal-eggs', name: '水煮蛋×2', calories: 145, proteinG: 13, tag: '快手蛋白' },
  { id: 'meal-whey', name: '乳清蛋白粉 1 勺', calories: 120, proteinG: 24, tag: '练后补剂' },
  { id: 'meal-chicken-leg', name: '去皮鸡腿饭', calories: 560, proteinG: 38, tag: '日常正餐' },
  { id: 'meal-chicken-steak', name: '煎鸡排+米饭', calories: 590, proteinG: 44, tag: '高蛋主餐' },
  { id: 'meal-steak-pasta', name: '牛排意面', calories: 640, proteinG: 42, tag: '碳蛋双补' },
];

export const DEFAULT_GITHUB_CONFIG: GitHubSyncConfig = {
  owner: 'BaSui01',
  repo: 'fitness-data',
  branch: 'main',
  path: 'fitness-data.json',
  rememberToken: false,
  autoSync: true,
  agentEnabled: true,
};

export function createEmptyDailyState(
  split: SplitKey,
  exercises: ExerciseItem[],
): DailyWorkoutState {
  const completedSets: Record<string, boolean[]> = {};
  for (const ex of exercises) {
    completedSets[ex.id] = Array.from({ length: ex.sets }, () => false);
  }
  return {
    split,
    completedSets,
    cardio: { ...DEFAULT_CARDIO },
  };
}

export function createDefaultFitnessData(): FitnessData {
  const today = getBeijingDateKey();
  const templates = structuredClone(DEFAULT_TEMPLATES);
  return {
    version: 1,
    updatedAtBeijing: getBeijingTimestamp(),
    profile: { ...DEFAULT_PROFILE },
    activeSplit: 'upper',
    timerPrefs: {
      defaultSeconds: 90,
      autoStartOnCheck: true,
    },
    templates,
    dailyProgress: {
      [today]: {
        upper: createEmptyDailyState('upper', templates.upper),
        lower: createEmptyDailyState('lower', templates.lower),
      },
    },
    workoutHistory: [],
    meals: [],
    weights: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number, min = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(min, value);
  }
  return fallback;
}

function sanitizeExercise(raw: unknown, index: number): ExerciseItem | null {
  if (!isRecord(raw) || typeof raw.name !== 'string' || !raw.name.trim()) {
    return null;
  }
  const sets = Math.min(12, Math.max(1, Math.round(finiteNumber(raw.sets, 4, 1))));
  const reps = Math.max(1, Math.round(finiteNumber(raw.reps, 10, 1)));
  const unit = raw.unit === 'sec' ? 'sec' : 'reps';
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `ex-custom-${index}-${Date.now()}`,
    name: raw.name.trim(),
    weightKg: Math.round(finiteNumber(raw.weightKg, 0, 0) * 10) / 10,
    sets,
    reps,
    unit,
    note: typeof raw.note === 'string' && raw.note.trim() ? raw.note.trim() : undefined,
  };
}

function sanitizeCardio(raw: unknown): CardioSession {
  if (!isRecord(raw)) return { ...DEFAULT_CARDIO };
  return {
    durationMin: Math.round(finiteNumber(raw.durationMin, DEFAULT_CARDIO.durationMin, 0)),
    inclinePct: Math.round(finiteNumber(raw.inclinePct, DEFAULT_CARDIO.inclinePct, 0) * 10) / 10,
    speedKmh: Math.round(finiteNumber(raw.speedKmh, DEFAULT_CARDIO.speedKmh, 0) * 10) / 10,
    completed: Boolean(raw.completed),
  };
}

function sanitizeMeal(raw: unknown, idx: number): MealEntry | null {
  if (!isRecord(raw) || typeof raw.name !== 'string' || !raw.name.trim()) return null;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `meal-${idx}-${Date.now()}`,
    date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : getBeijingDateKey(),
    time: typeof raw.time === 'string' && /^\d{2}:\d{2}$/.test(raw.time) ? raw.time : '12:00',
    name: raw.name.trim(),
    calories: Math.round(finiteNumber(raw.calories, 0, 0)),
    proteinG: Math.round(finiteNumber(raw.proteinG, 0, 0) * 10) / 10,
  };
}

function sanitizeWeight(raw: unknown, idx: number): WeightEntry | null {
  if (!isRecord(raw)) return null;
  const weightKg = Math.round(finiteNumber(raw.weightKg, 0, 0) * 10) / 10;
  if (weightKg <= 0) return null;
  const date =
    typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
      ? raw.date
      : getBeijingDateKey();
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `wt-${idx}-${Date.now()}`,
    date,
    recordedAt:
      typeof raw.recordedAt === 'string' && raw.recordedAt.trim()
        ? raw.recordedAt
        : `${date} 08:00:00`,
    weightKg,
    note: typeof raw.note === 'string' && raw.note.trim() ? raw.note.trim() : undefined,
  };
}

function sanitizeHistory(raw: unknown, idx: number): WorkoutHistoryRecord | null {
  if (!isRecord(raw)) return null;
  const split: SplitKey = raw.split === 'lower' ? 'lower' : 'upper';
  const date =
    typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
      ? raw.date
      : getBeijingDateKey();
  const exercisesRaw = Array.isArray(raw.exercises) ? raw.exercises : [];
  const exercises = exercisesRaw
    .filter(isRecord)
    .map((ex, eIdx) => ({
      id: typeof ex.id === 'string' ? ex.id : `h-ex-${eIdx}`,
      name: typeof ex.name === 'string' && ex.name.trim() ? ex.name.trim() : '未命名动作',
      weightKg: Math.round(finiteNumber(ex.weightKg, 0, 0) * 10) / 10,
      reps: Math.max(1, Math.round(finiteNumber(ex.reps, 10, 1))),
      unit: (ex.unit === 'sec' ? 'sec' : 'reps') as 'reps' | 'sec',
      completedSets: Math.max(0, Math.round(finiteNumber(ex.completedSets, 0, 0))),
      targetSets: Math.max(1, Math.round(finiteNumber(ex.targetSets, 4, 1))),
    }));
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `hist-${idx}-${Date.now()}`,
    date,
    savedAt:
      typeof raw.savedAt === 'string' && raw.savedAt.trim() ? raw.savedAt : `${date} 20:00:00`,
    split,
    splitLabel:
      typeof raw.splitLabel === 'string' && raw.splitLabel.trim()
        ? raw.splitLabel
        : SPLIT_META[split].label,
    completionPct: Math.min(100, Math.max(0, Math.round(finiteNumber(raw.completionPct, 0, 0)))),
    totalSetsCompleted: Math.max(0, Math.round(finiteNumber(raw.totalSetsCompleted, 0, 0))),
    totalSetsTarget: Math.max(0, Math.round(finiteNumber(raw.totalSetsTarget, 0, 0))),
    totalVolumeKg: Math.round(finiteNumber(raw.totalVolumeKg, 0, 0)),
    exercises,
    cardio: sanitizeCardio(raw.cardio),
  };
}

/**
 * Validates and normalizes external JSON (localStorage, imported file, or GitHub remote JSON)
 * into a guaranteed well-formed FitnessData object.
 */
export function normalizeFitnessData(raw: unknown): FitnessData {
  const base = createDefaultFitnessData();
  if (!isRecord(raw)) {
    throw new Error('数据格式无效：根节点必须为 JSON 对象');
  }

  const profileRaw = isRecord(raw.profile) ? raw.profile : {};
  const profile: UserProfile = {
    heightCm: Math.round(finiteNumber(profileRaw.heightCm, DEFAULT_PROFILE.heightCm, 100)),
    goal:
      typeof profileRaw.goal === 'string' && profileRaw.goal.trim()
        ? profileRaw.goal.trim()
        : DEFAULT_PROFILE.goal,
    dailyCaloriesTarget: Math.round(
      finiteNumber(profileRaw.dailyCaloriesTarget, DEFAULT_PROFILE.dailyCaloriesTarget, 500),
    ),
    dailyProteinTargetG: Math.round(
      finiteNumber(profileRaw.dailyProteinTargetG, DEFAULT_PROFILE.dailyProteinTargetG, 20),
    ),
  };

  const templatesRaw = isRecord(raw.templates) ? raw.templates : {};
  const parseSplitTemplate = (split: SplitKey): ExerciseItem[] => {
    const arr = templatesRaw[split];
    if (!Array.isArray(arr)) return structuredClone(DEFAULT_TEMPLATES[split]);
    const sanitized = arr
      .map((item, idx) => sanitizeExercise(item, idx))
      .filter((item): item is ExerciseItem => item !== null);
    return sanitized;
  };

  const templates: Record<SplitKey, ExerciseItem[]> = {
    upper: parseSplitTemplate('upper'),
    lower: parseSplitTemplate('lower'),
  };

  const timerRaw = isRecord(raw.timerPrefs) ? raw.timerPrefs : {};
  const defaultSeconds: RestPresetSeconds =
    timerRaw.defaultSeconds === 60 ||
    timerRaw.defaultSeconds === 90 ||
    timerRaw.defaultSeconds === 120
      ? timerRaw.defaultSeconds
      : 90;

  const dailyProgress: FitnessData['dailyProgress'] = {};
  if (isRecord(raw.dailyProgress)) {
    for (const [dateKey, splitMap] of Object.entries(raw.dailyProgress)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !isRecord(splitMap)) continue;
      dailyProgress[dateKey] = {};
      for (const split of ['upper', 'lower'] as const) {
        const stateRaw = splitMap[split];
        if (!isRecord(stateRaw)) continue;
        const completedSets: Record<string, boolean[]> = {};
        if (isRecord(stateRaw.completedSets)) {
          for (const [exId, flags] of Object.entries(stateRaw.completedSets)) {
            if (Array.isArray(flags)) {
              completedSets[exId] = flags.map(Boolean);
            }
          }
        }
        dailyProgress[dateKey][split] = {
          split,
          completedSets,
          cardio: sanitizeCardio(stateRaw.cardio),
          savedAtBeijing:
            typeof stateRaw.savedAtBeijing === 'string' ? stateRaw.savedAtBeijing : undefined,
        };
      }
    }
  }

  const meals = Array.isArray(raw.meals)
    ? raw.meals.map((m, i) => sanitizeMeal(m, i)).filter((m): m is MealEntry => m !== null)
    : [];

  const weights = Array.isArray(raw.weights)
    ? raw.weights
        .map((w, i) => sanitizeWeight(w, i))
        .filter((w): w is WeightEntry => w !== null)
        .toSorted((a, b) => a.date.localeCompare(b.date) || a.recordedAt.localeCompare(b.recordedAt))
    : [];

  const workoutHistory = Array.isArray(raw.workoutHistory)
    ? raw.workoutHistory
        .map((h, i) => sanitizeHistory(h, i))
        .filter((h): h is WorkoutHistoryRecord => h !== null)
        .toSorted((a, b) => b.savedAt.localeCompare(a.savedAt))
    : [];

  return {
    version: 1,
    updatedAtBeijing:
      typeof raw.updatedAtBeijing === 'string' && raw.updatedAtBeijing.trim()
        ? raw.updatedAtBeijing
        : base.updatedAtBeijing,
    profile,
    activeSplit: raw.activeSplit === 'lower' ? 'lower' : 'upper',
    timerPrefs: {
      defaultSeconds,
      autoStartOnCheck:
        typeof timerRaw.autoStartOnCheck === 'boolean' ? timerRaw.autoStartOnCheck : true,
    },
    templates,
    dailyProgress,
    workoutHistory,
    meals,
    weights,
  };
}

/** Ensures a DailyWorkoutState has arrays aligned with the current template exercises. */
export function resolveDailyWorkoutState(
  data: FitnessData,
  dateKey: string,
  split: SplitKey,
): DailyWorkoutState {
  const existing = data.dailyProgress[dateKey]?.[split];
  const exercises = data.templates[split];
  const completedSets: Record<string, boolean[]> = {};

  for (const ex of exercises) {
    const prev = existing?.completedSets[ex.id] ?? [];
    completedSets[ex.id] = Array.from({ length: ex.sets }, (_, i) => Boolean(prev[i]));
  }

  return {
    split,
    completedSets,
    cardio: existing?.cardio ? { ...existing.cardio } : { ...DEFAULT_CARDIO },
    savedAtBeijing: existing?.savedAtBeijing,
  };
}

/** Computes completion metrics for the active workout day (sets + optional cardio). */
export function computeWorkoutCompletion(
  exercises: ExerciseItem[],
  dailyState: DailyWorkoutState,
): {
  completedSets: number;
  targetSets: number;
  completionPct: number;
  totalVolumeKg: number;
  allSetsDone: boolean;
} {
  let completedSets = 0;
  let targetSets = 0;
  let totalVolumeKg = 0;

  for (const ex of exercises) {
    const flags = dailyState.completedSets[ex.id] ?? [];
    const done = flags.slice(0, ex.sets).filter(Boolean).length;
    completedSets += done;
    targetSets += ex.sets;
    if (ex.unit === 'reps' && ex.weightKg > 0) {
      totalVolumeKg += ex.weightKg * ex.reps * done;
    }
  }

  const totalUnits = targetSets + 1; // +1 for cardio finisher
  const completedUnits = completedSets + (dailyState.cardio.completed ? 1 : 0);
  const completionPct = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  return {
    completedSets,
    targetSets,
    completionPct,
    totalVolumeKg: Math.round(totalVolumeKg),
    allSetsDone: targetSets > 0 && completedSets === targetSets,
  };
}
