import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveAndCloudView } from './components/ArchiveAndCloudView';
import { InkLandscapeBackdrop } from './components/InkLandscapeBackdrop';
import { LockScreen } from './components/LockScreen';
import { NutritionWeightView } from './components/NutritionWeightView';
import { ProfileModal } from './components/ProfileModal';
import { ToastRegion } from './components/ToastRegion';
import { TopBar } from './components/TopBar';
import { WorkoutView } from './components/WorkoutView';
import {
  getBeijingClockDisplay,
  getBeijingTimeHHMM,
  getBeijingTimestamp,
} from './lib/beijingTime';
import { playRestCompleteChime } from './lib/chime';
import { launchGuofengConfetti } from './lib/confetti';
import {
  computeWorkoutCompletion,
  resolveDailyWorkoutState,
  SPLIT_META,
} from './lib/defaults';
import { GitHubApiError, pullFitnessData, pushFitnessData } from './lib/githubApi';
import {
  clearRememberedToken,
  exportFitnessDataAsJson,
  loadCachedSha,
  loadGitHubConfig,
  loadLastSyncBeijing,
  loadLocalFitnessData,
  loadRememberedToken,
  saveCachedSha,
  saveGitHubConfig,
  saveLastSyncBeijing,
  saveLocalFitnessData,
  saveRememberedToken,
} from './lib/storage';
import type {
  CardioSession,
  ExerciseItem,
  FitnessData,
  GitHubSyncConfig,
  NavTab,
  PresetMeal,
  RestPresetSeconds,
  SplitKey,
  SyncStatus,
  ToastItem,
  ToastTone,
  UserProfile,
  WorkoutHistoryRecord,
} from './types/fitness';

const NAV_ITEMS: Array<{ key: NavTab; label: string }> = [
  { key: 'workout', label: '今日修练' },
  { key: 'nutrition', label: '膳饮体重' },
  { key: 'archive', label: '历次卷宗' },
];

export default function App() {
  // Live Beijing clock locked strictly to Asia/Shanghai (UTC+8)
  const [clock, setClock] = useState(() => getBeijingClockDisplay());

  // Persistent app data & GitHub configuration
  const [data, setData] = useState<FitnessData>(() => loadLocalFitnessData());
  const [ghConfig, setGhConfig] = useState<GitHubSyncConfig>(() => loadGitHubConfig());
  const [token, setToken] = useState<string>(() => {
    const cfg = loadGitHubConfig();
    return cfg.rememberToken ? loadRememberedToken() : '';
  });
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const cfg = loadGitHubConfig();
    const remembered = cfg.rememberToken ? loadRememberedToken() : '';
    return !remembered;
  });
  const [lockError, setLockError] = useState<string | null>(null);
  const [remoteSha, setRemoteSha] = useState<string | null>(() => loadCachedSha());
  const [lastSyncBeijing, setLastSyncBeijing] = useState<string | null>(() =>
    loadLastSyncBeijing(),
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    const cfg = loadGitHubConfig();
    const remembered = cfg.rememberToken ? loadRememberedToken() : '';
    return remembered ? 'synced' : 'local';
  });

  // UI state
  const [activeTab, setActiveTab] = useState<NavTab>('workout');
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Toast state
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastPausedRef = useRef(false);

  // Rest timer state
  const [timerTotal, setTimerTotal] = useState<number>(() => data.timerPrefs.defaultSeconds);
  const [timerRemaining, setTimerRemaining] = useState<number>(() => data.timerPrefs.defaultSeconds);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerDeadlineRef = useRef<number | null>(null);

  const pushToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-1), { id, message, tone }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Auto-dismiss toasts after 3.6s unless user hovers/focuses toast region
  useEffect(() => {
    if (toasts.length === 0) return;
    const interval = window.setInterval(() => {
      if (toastPausedRef.current) return;
      setToasts((prev) => (prev.length > 0 ? prev.slice(1) : prev));
    }, 3600);
    return () => window.clearInterval(interval);
  }, [toasts.length]);

  // Live Beijing clock ticker (1s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(getBeijingClockDisplay());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Rest timer countdown ticker (high accuracy via deadline timestamp)
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      if (timerDeadlineRef.current === null) return;
      const left = Math.max(0, (timerDeadlineRef.current - Date.now()) / 1000);
      setTimerRemaining(left);
      if (left <= 0) {
        timerDeadlineRef.current = null;
        setTimerRunning(false);
        playRestCompleteChime();
        pushToast('调息完成，可开启下一组修练', 'success');
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [timerRunning, pushToast]);

  // Auto-pull on mount when user opted into remembered token
  const autoPulledRef = useRef(false);
  useEffect(() => {
    if (autoPulledRef.current) return;
    autoPulledRef.current = true;
    if (!isLocked && token.trim()) {
      setSyncStatus('syncing');
      pullFitnessData(ghConfig, token, data)
        .then((res) => {
          setData(res.data);
          saveLocalFitnessData(res.data);
          setRemoteSha(res.sha);
          saveCachedSha(res.sha);
          const nowBj = getBeijingTimestamp();
          setLastSyncBeijing(nowBj);
          saveLastSyncBeijing(nowBj);
          setSyncStatus('synced');
          if (res.initialized) {
            pushToast('云端首次同步，已自动初始化 fitness-data.json', 'success');
          }
        })
        .catch((err) => {
          setSyncStatus('error');
          const msg = err instanceof Error ? err.message : '自动同步失败，已使用本地数据';
          pushToast(msg, 'warning');
        });
    }
  }, [isLocked, token, ghConfig, data, pushToast]);

  // Helper to mutate data, persist locally immediately, and mark dirty if connected
  const updateData = useCallback(
    (updater: (prev: FitnessData) => FitnessData) => {
      setData((prev) => {
        const next: FitnessData = {
          ...updater(prev),
          updatedAtBeijing: getBeijingTimestamp(),
        };
        saveLocalFitnessData(next);
        return next;
      });
      setSyncStatus((prev) => (token.trim() && prev !== 'syncing' ? 'dirty' : prev));
    },
    [token],
  );

  // Cloud Pull handler
  const handlePullCloud = useCallback(
    async (overrideConfig?: GitHubSyncConfig, overrideToken?: string): Promise<boolean> => {
      const cfg = overrideConfig ?? ghConfig;
      const tk = (overrideToken ?? token).trim();
      if (!tk) {
        setSyncStatus('local');
        pushToast('当前为本地模式，请在「历次卷宗」中配置 PAT 以同步云端。', 'info');
        return false;
      }

      setSyncStatus('syncing');
      try {
        const result = await pullFitnessData(cfg, tk, data);
        setData(result.data);
        saveLocalFitnessData(result.data);
        setRemoteSha(result.sha);
        saveCachedSha(result.sha);
        const nowBj = getBeijingTimestamp();
        setLastSyncBeijing(nowBj);
        saveLastSyncBeijing(nowBj);
        setSyncStatus('synced');
        pushToast(
          result.initialized
            ? '云端未检测到数据文件（404），已自动初始化 fitness-data.json'
            : '已从 GitHub 私有库同步最新数据',
          'success',
        );
        return true;
      } catch (err) {
        setSyncStatus('error');
        const msg =
          err instanceof GitHubApiError || err instanceof Error
            ? err.message
            : '拉取云端数据失败';
        pushToast(msg, 'error');
        return false;
      }
    },
    [ghConfig, token, data, pushToast],
  );

  // Cloud Push handler (with automatic 409 SHA retry inside pushFitnessData)
  const handlePushCloud = useCallback(
    async (
      overrideConfig?: GitHubSyncConfig,
      overrideToken?: string,
      dataOverride?: FitnessData,
    ): Promise<boolean> => {
      const cfg = overrideConfig ?? ghConfig;
      const tk = (overrideToken ?? token).trim();
      const payload = dataOverride ?? data;

      if (!tk) {
        setSyncStatus('local');
        return false;
      }

      setSyncStatus('syncing');
      try {
        const result = await pushFitnessData(cfg, tk, payload, remoteSha);
        setRemoteSha(result.sha);
        saveCachedSha(result.sha);
        const nowBj = getBeijingTimestamp();
        setLastSyncBeijing(nowBj);
        saveLastSyncBeijing(nowBj);
        setSyncStatus('synced');
        pushToast(
          result.retried
            ? '检测到云端 SHA 冲突（409），已自动拉取最新 SHA 并重试推送成功'
            : '已推送最新记录至 GitHub 私有库',
          'success',
        );
        return true;
      } catch (err) {
        setSyncStatus('error');
        const msg =
          err instanceof GitHubApiError || err instanceof Error
            ? err.message
            : '推送云端数据失败';
        pushToast(msg, 'error');
        return false;
      }
    },
    [ghConfig, token, data, remoteSha, pushToast],
  );

  // Lock screen unlock handler
  const handleUnlockWithToken = useCallback(
    async (nextToken: string, nextConfig: GitHubSyncConfig) => {
      setLockError(null);
      setSyncStatus('syncing');
      try {
        const result = await pullFitnessData(nextConfig, nextToken, data);
        setGhConfig(nextConfig);
        saveGitHubConfig(nextConfig);
        setToken(nextToken);
        if (nextConfig.rememberToken) {
          saveRememberedToken(nextToken);
        } else {
          clearRememberedToken();
        }
        setData(result.data);
        saveLocalFitnessData(result.data);
        setRemoteSha(result.sha);
        saveCachedSha(result.sha);
        const nowBj = getBeijingTimestamp();
        setLastSyncBeijing(nowBj);
        saveLastSyncBeijing(nowBj);
        setSyncStatus('synced');
        setIsLocked(false);
        pushToast(
          result.initialized
            ? '解锁成功，已自动在私有库初始化 fitness-data.json'
            : '解锁成功，云端记录已同步',
          'success',
        );
      } catch (err) {
        setSyncStatus('error');
        const msg =
          err instanceof GitHubApiError || err instanceof Error
            ? err.message
            : '解锁失败，请检查 Token 权限与网络';
        setLockError(msg);
      }
    },
    [data, pushToast],
  );

  const handleEnterLocalMode = useCallback(() => {
    setLockError(null);
    setToken('');
    clearRememberedToken();
    setSyncStatus('local');
    setIsLocked(false);
    pushToast('已进入本地模式，数据将自动保存于本机浏览器', 'info');
  }, [pushToast]);

  const handleLockApp = useCallback(() => {
    const hadRemembered = ghConfig.rememberToken;
    setToken('');
    clearRememberedToken();
    setRemoteSha(null);
    saveCachedSha(null);
    setSyncStatus('local');
    setLockError(null);
    setIsLocked(true);
    pushToast(
      hadRemembered ? '已锁定应用并清除内存与本机缓存 Token' : '已锁定应用并清除内存 Token',
      'info',
    );
  }, [ghConfig.rememberToken, pushToast]);

  // TopBar sync button behavior
  const handleTopBarSync = useCallback(() => {
    if (!token.trim()) {
      setActiveTab('archive');
      pushToast('当前为本地模式，请在下方填写 PAT 连接云端同步', 'info');
      return;
    }
    if (syncStatus === 'dirty' || syncStatus === 'error') {
      void handlePushCloud();
    } else {
      void handlePullCloud();
    }
  }, [token, syncStatus, handlePushCloud, handlePullCloud, pushToast]);

  // Rest timer actions
  const startRestCountdown = useCallback((seconds: number) => {
    setTimerTotal(seconds);
    setTimerRemaining(seconds);
    timerDeadlineRef.current = Date.now() + seconds * 1000;
    setTimerRunning(true);
  }, []);

  const handleSelectPreset = useCallback(
    (seconds: RestPresetSeconds) => {
      updateData((prev) => ({
        ...prev,
        timerPrefs: { ...prev.timerPrefs, defaultSeconds: seconds },
      }));
      startRestCountdown(seconds);
    },
    [updateData, startRestCountdown],
  );

  const handleToggleTimerRun = useCallback(() => {
    if (timerRunning) {
      setTimerRunning(false);
      timerDeadlineRef.current = null;
    } else {
      const startFrom = timerRemaining > 0.5 ? timerRemaining : timerTotal;
      timerDeadlineRef.current = Date.now() + startFrom * 1000;
      setTimerRemaining(startFrom);
      setTimerRunning(true);
    }
  }, [timerRunning, timerRemaining, timerTotal]);

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    timerDeadlineRef.current = null;
    setTimerTotal(data.timerPrefs.defaultSeconds);
    setTimerRemaining(data.timerPrefs.defaultSeconds);
  }, [data.timerPrefs.defaultSeconds]);

  const handleAddTimerSeconds = useCallback(
    (delta: number) => {
      const nextRemaining = Math.max(0, timerRemaining + delta);
      const nextTotal = Math.max(timerTotal, nextRemaining);
      setTimerTotal(nextTotal);
      setTimerRemaining(nextRemaining);
      if (timerRunning) {
        timerDeadlineRef.current = Date.now() + nextRemaining * 1000;
      }
    },
    [timerRemaining, timerTotal, timerRunning],
  );

  const handleToggleAutoStart = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      timerPrefs: {
        ...prev.timerPrefs,
        autoStartOnCheck: !prev.timerPrefs.autoStartOnCheck,
      },
    }));
  }, [updateData]);

  // Derived today state (strictly Beijing date)
  const todayDateKey = clock.dateKey;
  const activeSplit = data.activeSplit;
  const activeExercises = data.templates[activeSplit];

  const todayDailyState = useMemo(
    () => resolveDailyWorkoutState(data, todayDateKey, activeSplit),
    [data, todayDateKey, activeSplit],
  );

  const workoutCompletion = useMemo(
    () => computeWorkoutCompletion(activeExercises, todayDailyState),
    [activeExercises, todayDailyState],
  );

  const todayMeals = useMemo(
    () => data.meals.filter((meal) => meal.date === todayDateKey),
    [data.meals, todayDateKey],
  );

  const todayCalories = useMemo(
    () => todayMeals.reduce((sum, item) => sum + item.calories, 0),
    [todayMeals],
  );

  const todayProteinG = useMemo(
    () => Math.round(todayMeals.reduce((sum, item) => sum + item.proteinG, 0) * 10) / 10,
    [todayMeals],
  );

  const latestWeight = data.weights.at(-1) ?? null;
  const previousWeight = data.weights.length >= 2 ? data.weights[data.weights.length - 2] : null;

  // Workout handlers
  const handleSwitchSplit = useCallback(
    (split: SplitKey) => {
      updateData((prev) => ({ ...prev, activeSplit: split }));
    },
    [updateData],
  );

  const handleAdjustWeight = useCallback(
    (exerciseId: string, deltaKg: number) => {
      updateData((prev) => ({
        ...prev,
        templates: {
          ...prev.templates,
          [prev.activeSplit]: prev.templates[prev.activeSplit].map((ex) =>
            ex.id === exerciseId
              ? {
                  ...ex,
                  weightKg: Math.max(0, Math.round((ex.weightKg + deltaKg) * 10) / 10),
                }
              : ex,
          ),
        },
      }));
    },
    [updateData],
  );

  const handleToggleSet = useCallback(
    (exerciseId: string, setIndex: number) => {
      const currentFlags = todayDailyState.completedSets[exerciseId] ?? [];
      const nextChecked = !currentFlags[setIndex];
      const wasAllDone = workoutCompletion.allSetsDone;

      const updatedCompletedSets: Record<string, boolean[]> = {
        ...todayDailyState.completedSets,
        [exerciseId]: currentFlags.map((flag, i) => (i === setIndex ? nextChecked : flag)),
      };

      const nextDailyState = {
        ...todayDailyState,
        completedSets: updatedCompletedSets,
      };
      const nextCompletion = computeWorkoutCompletion(activeExercises, nextDailyState);

      updateData((prev) => ({
        ...prev,
        dailyProgress: {
          ...prev.dailyProgress,
          [todayDateKey]: {
            ...prev.dailyProgress[todayDateKey],
            [prev.activeSplit]: nextDailyState,
          },
        },
      }));

      if (nextChecked && data.timerPrefs.autoStartOnCheck) {
        startRestCountdown(data.timerPrefs.defaultSeconds);
      }

      if (!wasAllDone && nextCompletion.allSetsDone) {
        launchGuofengConfetti();
        pushToast(`「${SPLIT_META[activeSplit].label}」全部力量组已落印达成！`, 'success');
      }
    },
    [
      todayDailyState,
      workoutCompletion.allSetsDone,
      activeExercises,
      updateData,
      todayDateKey,
      data.timerPrefs.autoStartOnCheck,
      data.timerPrefs.defaultSeconds,
      startRestCountdown,
      activeSplit,
      pushToast,
    ],
  );

  const handleSaveExercise = useCallback(
    (draft: Omit<ExerciseItem, 'id'>, existingId?: string) => {
      updateData((prev) => {
        const list = prev.templates[prev.activeSplit];
        const nextList = existingId
          ? list.map((item) => (item.id === existingId ? { ...draft, id: existingId } : item))
          : [...list, { ...draft, id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }];
        return {
          ...prev,
          templates: {
            ...prev.templates,
            [prev.activeSplit]: nextList,
          },
        };
      });
      pushToast(existingId ? `已更新动作「${draft.name}」` : `已新增动作「${draft.name}」`, 'success');
    },
    [updateData, pushToast],
  );

  const handleDeleteExercise = useCallback(
    (exerciseId: string) => {
      updateData((prev) => ({
        ...prev,
        templates: {
          ...prev.templates,
          [prev.activeSplit]: prev.templates[prev.activeSplit].filter((ex) => ex.id !== exerciseId),
        },
      }));
      pushToast('已移除该训练动作', 'info');
    },
    [updateData, pushToast],
  );

  const handleUpdateCardio = useCallback(
    (patch: Partial<CardioSession>) => {
      const was100 = workoutCompletion.completionPct === 100;
      const nextCardio: CardioSession = { ...todayDailyState.cardio, ...patch };
      const nextDaily = { ...todayDailyState, cardio: nextCardio };
      const nextComp = computeWorkoutCompletion(activeExercises, nextDaily);

      updateData((prev) => ({
        ...prev,
        dailyProgress: {
          ...prev.dailyProgress,
          [todayDateKey]: {
            ...prev.dailyProgress[todayDateKey],
            [prev.activeSplit]: nextDaily,
          },
        },
      }));

      if (!was100 && nextComp.completionPct === 100) {
        launchGuofengConfetti();
        pushToast('今日力量与有氧收功已全部达成！', 'success');
      }
    },
    [
      workoutCompletion.completionPct,
      todayDailyState,
      activeExercises,
      updateData,
      todayDateKey,
      pushToast,
    ],
  );

  const handleSaveTodayWorkout = useCallback(() => {
    const savedAt = getBeijingTimestamp();
    const record: WorkoutHistoryRecord = {
      id: `hist-${todayDateKey}-${activeSplit}`,
      date: todayDateKey,
      savedAt,
      split: activeSplit,
      splitLabel: SPLIT_META[activeSplit].label,
      completionPct: workoutCompletion.completionPct,
      totalSetsCompleted: workoutCompletion.completedSets,
      totalSetsTarget: workoutCompletion.targetSets,
      totalVolumeKg: workoutCompletion.totalVolumeKg,
      exercises: activeExercises.map((ex) => {
        const flags = todayDailyState.completedSets[ex.id] ?? [];
        return {
          id: ex.id,
          name: ex.name,
          weightKg: ex.weightKg,
          reps: ex.reps,
          unit: ex.unit,
          completedSets: flags.slice(0, ex.sets).filter(Boolean).length,
          targetSets: ex.sets,
        };
      }),
      cardio: { ...todayDailyState.cardio },
    };

    const nextHistory = [
      record,
      ...data.workoutHistory.filter((item) => item.id !== record.id),
    ].toSorted((a, b) => b.savedAt.localeCompare(a.savedAt));

    const nextData: FitnessData = {
      ...data,
      updatedAtBeijing: savedAt,
      dailyProgress: {
        ...data.dailyProgress,
        [todayDateKey]: {
          ...data.dailyProgress[todayDateKey],
          [activeSplit]: {
            ...todayDailyState,
            savedAtBeijing: savedAt,
          },
        },
      },
      workoutHistory: nextHistory,
    };

    setData(nextData);
    saveLocalFitnessData(nextData);

    if (workoutCompletion.completionPct >= 100) {
      launchGuofengConfetti();
    }

    if (token.trim()) {
      void handlePushCloud(ghConfig, token, nextData);
    } else {
      pushToast(`今日「${SPLIT_META[activeSplit].label}」已归档至本机卷宗`, 'success');
    }
  }, [
    todayDateKey,
    activeSplit,
    workoutCompletion,
    activeExercises,
    todayDailyState,
    data,
    token,
    ghConfig,
    handlePushCloud,
    pushToast,
  ]);

  // Nutrition & Weight handlers
  const handleQuickAddMeal = useCallback(
    (preset: PresetMeal) => {
      const time = getBeijingTimeHHMM();
      updateData((prev) => ({
        ...prev,
        meals: [
          ...prev.meals,
          {
            id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            date: todayDateKey,
            time,
            name: preset.name,
            calories: preset.calories,
            proteinG: preset.proteinG,
          },
        ],
      }));
      pushToast(`已累加「${preset.name}」+${preset.calories} kcal / +${preset.proteinG}g 蛋白`, 'success');
    },
    [todayDateKey, updateData, pushToast],
  );

  const handleAddCustomMeal = useCallback(
    (name: string, calories: number, proteinG: number) => {
      const time = getBeijingTimeHHMM();
      updateData((prev) => ({
        ...prev,
        meals: [
          ...prev.meals,
          {
            id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            date: todayDateKey,
            time,
            name,
            calories,
            proteinG,
          },
        ],
      }));
      pushToast(`已记录「${name}」`, 'success');
    },
    [todayDateKey, updateData, pushToast],
  );

  const handleDeleteMeal = useCallback(
    (mealId: string) => {
      updateData((prev) => ({
        ...prev,
        meals: prev.meals.filter((item) => item.id !== mealId),
      }));
      pushToast('已删除该条饮食记录', 'info');
    },
    [updateData, pushToast],
  );

  const handleAddWeight = useCallback(
    (weightKg: number, note?: string) => {
      const recordedAt = getBeijingTimestamp();
      const hasToday = data.weights.some((w) => w.date === todayDateKey);
      updateData((prev) => {
        const filtered = prev.weights.filter((w) => w.date !== todayDateKey);
        const nextWeights = [
          ...filtered,
          {
            id: `wt-${todayDateKey}`,
            date: todayDateKey,
            recordedAt,
            weightKg,
            note,
          },
        ].toSorted((a, b) => a.date.localeCompare(b.date));
        return { ...prev, weights: nextWeights };
      });
      pushToast(
        hasToday
          ? `已更新今日体重为 ${weightKg.toFixed(1)} kg`
          : `已记录今日体重 ${weightKg.toFixed(1)} kg`,
        'success',
      );
    },
    [data.weights, todayDateKey, updateData, pushToast],
  );

  const handleDeleteWeight = useCallback(
    (weightId: string) => {
      updateData((prev) => ({
        ...prev,
        weights: prev.weights.filter((w) => w.id !== weightId),
      }));
      pushToast('已删除该条体重记录', 'info');
    },
    [updateData, pushToast],
  );

  // Archive, Profile & Cloud config handlers
  const handleDeleteHistory = useCallback(
    (recordId: string) => {
      updateData((prev) => ({
        ...prev,
        workoutHistory: prev.workoutHistory.filter((item) => item.id !== recordId),
      }));
      pushToast('已删除该条训练卷宗', 'info');
    },
    [updateData, pushToast],
  );

  const handleSaveProfile = useCallback(
    (nextProfile: UserProfile) => {
      updateData((prev) => ({ ...prev, profile: nextProfile }));
      pushToast('个人基线与热量/蛋白目标已更新', 'success');
    },
    [updateData, pushToast],
  );

  const handleUpdateCloudSettings = useCallback(
    (nextConfig: GitHubSyncConfig, nextToken: string) => {
      setGhConfig(nextConfig);
      saveGitHubConfig(nextConfig);
      setToken(nextToken);
      if (nextConfig.rememberToken && nextToken) {
        saveRememberedToken(nextToken);
      } else {
        clearRememberedToken();
      }
      if (!nextToken) {
        setSyncStatus('local');
      }
    },
    [],
  );

  const handleExportJson = useCallback(() => {
    const filename = exportFitnessDataAsJson(data);
    pushToast(`已导出备份文件 ${filename}`, 'success');
  }, [data, pushToast]);

  const handleImportData = useCallback(
    (imported: FitnessData) => {
      const next: FitnessData = {
        ...imported,
        updatedAtBeijing: getBeijingTimestamp(),
      };
      setData(next);
      saveLocalFitnessData(next);
      setSyncStatus(token.trim() ? 'dirty' : 'local');
      pushToast('备份数据已导入本地', 'success');
    },
    [token, pushToast],
  );

  // Render startup lock screen when locked
  if (isLocked) {
    return (
      <>
        <LockScreen
          clock={clock}
          config={ghConfig}
          isBusy={syncStatus === 'syncing'}
          errorMessage={lockError}
          onUnlockWithToken={handleUnlockWithToken}
          onEnterLocalMode={handleEnterLocalMode}
        />
        <ToastRegion
          toasts={toasts}
          onDismiss={dismissToast}
          onPauseChange={(paused) => {
            toastPausedRef.current = paused;
          }}
        />
      </>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <InkLandscapeBackdrop />

      {/* Minimal TopBar: Seal + Live Beijing Clock + Sync Pill + Sync/Lock Buttons */}
      <TopBar
        clock={clock}
        syncStatus={syncStatus}
        lastSyncBeijing={lastSyncBeijing}
        hasCloudToken={Boolean(token.trim())}
        onSync={handleTopBarSync}
        onLock={handleLockApp}
        onSealClick={() => {
          setActiveTab('workout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Desktop Compact Section Navigation (Single Row, Text Only) */}
      <nav
        aria-label="主功能导航"
        className="relative z-10 mx-auto hidden w-full max-w-4xl px-5 pt-4 sm:block"
      >
        <div className="inline-flex rounded-xl border border-[var(--ink-border)] bg-[var(--paper-card)]/90 p-1 shadow-xs">
          {NAV_ITEMS.map(({ key, label }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(key)}
                className={`relative min-h-10 rounded-lg px-4 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--cinnabar-soft)] text-[var(--cinnabar)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-3 pt-4 pb-24 sm:px-5 sm:pb-10">
        {activeTab === 'workout' && (
          <WorkoutView
            activeSplit={activeSplit}
            exercises={activeExercises}
            dailyState={todayDailyState}
            completion={workoutCompletion}
            latestWeight={latestWeight}
            previousWeight={previousWeight}
            profile={data.profile}
            todayCalories={todayCalories}
            todayProteinG={todayProteinG}
            hasCloudToken={Boolean(token.trim())}
            isSyncing={syncStatus === 'syncing'}
            timer={{
              selectedPreset: data.timerPrefs.defaultSeconds,
              totalSeconds: timerTotal,
              remainingSeconds: timerRemaining,
              isRunning: timerRunning,
              autoStartOnCheck: data.timerPrefs.autoStartOnCheck,
              onSelectPreset: handleSelectPreset,
              onToggleRun: handleToggleTimerRun,
              onReset: handleResetTimer,
              onAddSeconds: handleAddTimerSeconds,
              onToggleAutoStart: handleToggleAutoStart,
            }}
            onSwitchSplit={handleSwitchSplit}
            onAdjustWeight={handleAdjustWeight}
            onToggleSet={handleToggleSet}
            onSaveExercise={handleSaveExercise}
            onDeleteExercise={handleDeleteExercise}
            onUpdateCardio={handleUpdateCardio}
            onSaveTodayWorkout={handleSaveTodayWorkout}
            onEditProfile={() => setProfileModalOpen(true)}
            onGoToWeight={() => setActiveTab('nutrition')}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionWeightView
            todayDateKey={todayDateKey}
            profile={data.profile}
            todayMeals={todayMeals}
            weights={data.weights}
            onQuickAddMeal={handleQuickAddMeal}
            onAddCustomMeal={handleAddCustomMeal}
            onDeleteMeal={handleDeleteMeal}
            onAddWeight={handleAddWeight}
            onDeleteWeight={handleDeleteWeight}
            onEditProfile={() => setProfileModalOpen(true)}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveAndCloudView
            history={data.workoutHistory}
            profile={data.profile}
            config={ghConfig}
            token={token}
            remoteSha={remoteSha}
            syncStatus={syncStatus}
            lastSyncBeijing={lastSyncBeijing}
            onDeleteHistory={handleDeleteHistory}
            onEditProfile={() => setProfileModalOpen(true)}
            onUpdateCloudSettings={handleUpdateCloudSettings}
            onPullCloud={async (cfg, tk) => {
              await handlePullCloud(cfg, tk);
            }}
            onPushCloud={async (cfg, tk) => {
              await handlePushCloud(cfg, tk);
            }}
            onLockApp={handleLockApp}
            onExportJson={handleExportJson}
            onImportData={handleImportData}
            onToast={pushToast}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Pure Serif Typography, No Icons) */}
      <nav
        aria-label="移动端底部导航"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--ink-border)] bg-[var(--paper-card)]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          {NAV_ITEMS.map(({ key, label }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(key)}
                className={`relative flex min-h-12 items-center justify-center text-sm font-medium transition-colors focus-visible:outline-offset-[-3px] ${
                  active ? 'text-[var(--cinnabar)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-7 top-0 border-t-2 border-[var(--cinnabar)]"
                  />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Profile Baseline Modal */}
      <ProfileModal
        open={profileModalOpen}
        profile={data.profile}
        onSave={handleSaveProfile}
        onClose={() => setProfileModalOpen(false)}
      />

      {/* Accessible Non-Blocking Toast Region */}
      <ToastRegion
        toasts={toasts}
        onDismiss={dismissToast}
        onPauseChange={(paused) => {
          toastPausedRef.current = paused;
        }}
      />
    </div>
  );
}
