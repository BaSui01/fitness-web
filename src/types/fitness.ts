export type SplitKey = 'upper' | 'lower';

export type NavTab = 'workout' | 'nutrition' | 'archive';

export type ExerciseUnit = 'reps' | 'sec';

export interface ExerciseItem {
  id: string;
  name: string;
  weightKg: number;
  sets: number;
  reps: number;
  unit: ExerciseUnit;
  note?: string;
}

export interface CardioSession {
  durationMin: number;
  inclinePct: number;
  speedKmh: number;
  completed: boolean;
}

export interface DailyWorkoutState {
  split: SplitKey;
  completedSets: Record<string, boolean[]>;
  cardio: CardioSession;
  savedAtBeijing?: string;
}

export interface WorkoutHistoryExercise {
  id: string;
  name: string;
  weightKg: number;
  reps: number;
  unit: ExerciseUnit;
  completedSets: number;
  targetSets: number;
}

export interface WorkoutHistoryRecord {
  id: string;
  date: string; // YYYY-MM-DD (Asia/Shanghai)
  savedAt: string; // YYYY-MM-DD HH:mm:ss (Asia/Shanghai)
  split: SplitKey;
  splitLabel: string;
  completionPct: number;
  totalSetsCompleted: number;
  totalSetsTarget: number;
  totalVolumeKg: number;
  exercises: WorkoutHistoryExercise[];
  cardio: CardioSession;
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD (Asia/Shanghai)
  time: string; // HH:mm (Asia/Shanghai)
  name: string;
  calories: number;
  proteinG: number;
}

export interface PresetMeal {
  id: string;
  name: string;
  calories: number;
  proteinG: number;
  tag: string;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD (Asia/Shanghai)
  recordedAt: string; // YYYY-MM-DD HH:mm:ss (Asia/Shanghai)
  weightKg: number;
  note?: string;
}

export interface UserProfile {
  heightCm: number;
  goal: string;
  dailyCaloriesTarget: number;
  dailyProteinTargetG: number;
}

export type RestPresetSeconds = 60 | 90 | 120;

export interface TimerPreferences {
  defaultSeconds: RestPresetSeconds;
  autoStartOnCheck: boolean;
}

export interface FitnessData {
  version: 1;
  updatedAtBeijing: string;
  profile: UserProfile;
  activeSplit: SplitKey;
  timerPrefs: TimerPreferences;
  templates: Record<SplitKey, ExerciseItem[]>;
  dailyProgress: Record<string, Partial<Record<SplitKey, DailyWorkoutState>>>;
  workoutHistory: WorkoutHistoryRecord[];
  meals: MealEntry[];
  weights: WeightEntry[];
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  rememberToken: boolean;
  autoSync: boolean;
  agentEnabled: boolean;
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'dirty' | 'error';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}
