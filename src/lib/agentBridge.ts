import type {
  CardioSession,
  ExerciseItem,
  FitnessData,
  GitHubSyncConfig,
  NavTab,
  SplitKey,
  SyncStatus,
  UserProfile,
} from '../types/fitness';

export interface AgentSummary {
  beijingDate: string;
  beijingTime: string;
  timezone: 'Asia/Shanghai';
  locked: boolean;
  cloudConnected: boolean;
  syncStatus: SyncStatus;
  activeTab: NavTab;
  activeSplit: SplitKey;
  completionPct: number;
  completedSets: number;
  targetSets: number;
  totalVolumeKg: number;
  cardio: CardioSession;
  todayCalories: number;
  todayProteinG: number;
  profile: UserProfile;
  latestWeightKg: number | null;
  exercises: Array<ExerciseItem & { completedSets: number }>;
  todayMealsCount: number;
  historyCount: number;
}

export interface AgentActionResult {
  ok: boolean;
  message: string;
  data?: unknown;
}

export interface FitnessAgentBridge {
  readonly version: '1.0.0';
  getCapabilities: () => Record<string, unknown>;
  getSummary: () => AgentSummary;
  navigate: (tab: NavTab) => AgentActionResult;
  switchSplit: (split: SplitKey) => AgentActionResult;
  checkNextSet: () => AgentActionResult;
  checkSet: (exerciseIdOrName: string, setIndex?: number, checked?: boolean) => AgentActionResult;
  completeAllSets: (exerciseIdOrName?: string) => AgentActionResult;
  adjustWeight: (exerciseIdOrName: string, deltaKg: number) => AgentActionResult;
  addExercise: (exercise: Omit<ExerciseItem, 'id'>) => AgentActionResult;
  deleteExercise: (exerciseIdOrName: string) => AgentActionResult;
  setCardio: (patch: Partial<CardioSession>) => AgentActionResult;
  saveWorkout: () => AgentActionResult;
  quickAddMeal: (presetIdOrName: string) => AgentActionResult;
  addMeal: (meal: { name: string; calories: number; proteinG: number }) => AgentActionResult;
  logWeight: (weightKg: number, note?: string) => AgentActionResult;
  updateProfile: (patch: Partial<UserProfile>) => AgentActionResult;
  startTimer: (seconds?: number) => AgentActionResult;
  pauseTimer: () => AgentActionResult;
  resetTimer: () => AgentActionResult;
  syncNow: () => Promise<AgentActionResult>;
  exportData: () => FitnessData;
}

export type ParsedUrlAction =
  | { kind: 'meal'; name: string; calories: number; proteinG: number }
  | { kind: 'preset'; meal: string }
  | { kind: 'weight'; weightKg: number; note?: string }
  | { kind: 'split'; split: SplitKey }
  | { kind: 'tab'; tab: NavTab }
  | { kind: 'next-set' }
  | { kind: 'save-workout' }
  | { kind: 'sync' };

export function parseAgentUrlAction(search: string): ParsedUrlAction | null {
  const params = new URLSearchParams(search);
  const action = params.get('action')?.trim().toLowerCase();
  if (!action) return null;

  if (action === 'preset') {
    const meal = params.get('meal')?.trim();
    return meal ? { kind: 'preset', meal } : null;
  }

  if (action === 'meal') {
    const name = params.get('name')?.trim();
    const calories = Number(params.get('kcal') ?? params.get('calories') ?? '0');
    const proteinG = Number(params.get('protein') ?? params.get('proteinG') ?? '0');
    if (!name || !Number.isFinite(calories) || !Number.isFinite(proteinG)) return null;
    return {
      kind: 'meal',
      name,
      calories: Math.max(0, Math.round(calories)),
      proteinG: Math.max(0, Math.round(proteinG * 10) / 10),
    };
  }

  if (action === 'weight') {
    const weightKg = Number(params.get('kg') ?? params.get('weight') ?? '');
    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 250) return null;
    const note = params.get('note')?.trim() || undefined;
    return { kind: 'weight', weightKg: Math.round(weightKg * 10) / 10, note };
  }

  if (action === 'split') {
    const split = params.get('split')?.trim().toLowerCase();
    if (split === 'upper' || split === 'lower') {
      return { kind: 'split', split };
    }
    return null;
  }

  if (action === 'tab') {
    const tab = params.get('tab')?.trim().toLowerCase();
    if (tab === 'workout' || tab === 'nutrition' || tab === 'archive') {
      return { kind: 'tab', tab };
    }
    return null;
  }

  if (action === 'next-set') return { kind: 'next-set' };
  if (action === 'save-workout') return { kind: 'save-workout' };
  if (action === 'sync') return { kind: 'sync' };

  return null;
}

export const AGENT_TOOL_DESCRIPTORS = [
  {
    name: 'fitness_get_summary',
    description: '获取当前北京时间下的今日修练进度、动作列表、热量蛋白摄入、最新体重与同步状态。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'fitness_check_next_set',
    description: '将当前训练日中下一个未完成的动作组落印打卡，并按设置自动启动调息计时。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'fitness_adjust_weight',
    description: '按动作 ID 或中文名称增减负重（kg）。',
    inputSchema: {
      type: 'object',
      properties: {
        exercise: { type: 'string' },
        deltaKg: { type: 'number' },
      },
      required: ['exercise', 'deltaKg'],
    },
  },
  {
    name: 'fitness_switch_split',
    description: '切换上肢日 (upper) 或下肢核心日 (lower)。',
    inputSchema: {
      type: 'object',
      properties: { split: { type: 'string', enum: ['upper', 'lower'] } },
      required: ['split'],
    },
  },
  {
    name: 'fitness_add_meal',
    description: '按当前北京时间记录一笔饮食摄入（热量 kcal 与蛋白质 g）。',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        calories: { type: 'number' },
        proteinG: { type: 'number' },
      },
      required: ['name', 'calories', 'proteinG'],
    },
  },
  {
    name: 'fitness_quick_add_meal',
    description: '按常用餐名称或 ID 一键累加（水煮蛋×2、乳清蛋白粉 1 勺、去皮鸡腿饭、煎鸡排+米饭、牛排意面）。',
    inputSchema: {
      type: 'object',
      properties: { preset: { type: 'string' } },
      required: ['preset'],
    },
  },
  {
    name: 'fitness_log_weight',
    description: '按当前北京时间记录今日体重（kg）及可选备注。',
    inputSchema: {
      type: 'object',
      properties: {
        weightKg: { type: 'number' },
        note: { type: 'string' },
      },
      required: ['weightKg'],
    },
  },
  {
    name: 'fitness_save_workout',
    description: '将今日训练归档至历次卷宗，并在连接云端时推送至 GitHub 私有库。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'fitness_sync_now',
    description: '立即与 GitHub 私有库同步 fitness-data.json。',
    inputSchema: { type: 'object', properties: {} },
  },
] as const;

interface ModelContextToolSpec {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => unknown | Promise<unknown>;
}

interface NavigatorWithModelContext extends Navigator {
  modelContext?: {
    registerTool?: (tool: ModelContextToolSpec) => void;
    unregisterTool?: (name: string) => void;
  };
}

declare global {
  interface Window {
    fitnessAgent?: FitnessAgentBridge;
    __FITNESS_AGENT__?: FitnessAgentBridge;
  }
}

/**
 * Registers both window.fitnessAgent (browser automation / script bridge) and
 * WebMCP navigator.modelContext tools when supported by the browser.
 * Returns a cleanup callback that cleanly unregisters all hooks.
 */
export function mountAgentBridge(bridge: FitnessAgentBridge): () => void {
  window.fitnessAgent = bridge;
  window.__FITNESS_AGENT__ = bridge;
  window.dispatchEvent(new CustomEvent('fitness:agent-ready', { detail: { version: bridge.version } }));

  const nav = navigator as NavigatorWithModelContext;
  const registeredNames: string[] = [];

  if (nav.modelContext && typeof nav.modelContext.registerTool === 'function') {
    const executors: Record<string, (args: Record<string, unknown>) => unknown> = {
      fitness_get_summary: () => bridge.getSummary(),
      fitness_check_next_set: () => bridge.checkNextSet(),
      fitness_adjust_weight: (args) =>
        bridge.adjustWeight(String(args.exercise ?? ''), Number(args.deltaKg ?? 0)),
      fitness_switch_split: (args) =>
        bridge.switchSplit(args.split === 'lower' ? 'lower' : 'upper'),
      fitness_add_meal: (args) =>
        bridge.addMeal({
          name: String(args.name ?? ''),
          calories: Number(args.calories ?? 0),
          proteinG: Number(args.proteinG ?? 0),
        }),
      fitness_quick_add_meal: (args) => bridge.quickAddMeal(String(args.preset ?? '')),
      fitness_log_weight: (args) =>
        bridge.logWeight(
          Number(args.weightKg ?? 0),
          typeof args.note === 'string' ? args.note : undefined,
        ),
      fitness_save_workout: () => bridge.saveWorkout(),
      fitness_sync_now: () => bridge.syncNow(),
    };

    for (const descriptor of AGENT_TOOL_DESCRIPTORS) {
      const execute = executors[descriptor.name];
      if (!execute) continue;
      try {
        nav.modelContext.registerTool({
          name: descriptor.name,
          description: descriptor.description,
          inputSchema: descriptor.inputSchema,
          execute,
        });
        registeredNames.push(descriptor.name);
      } catch {
        // Ignore duplicate/unsupported registration errors gracefully
      }
    }
  }

  return () => {
    delete window.fitnessAgent;
    delete window.__FITNESS_AGENT__;
    if (nav.modelContext && typeof nav.modelContext.unregisterTool === 'function') {
      for (const name of registeredNames) {
        try {
          nav.modelContext.unregisterTool(name);
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  };
}

export function buildAgentHandoffPrompt(config: GitHubSyncConfig, pageOriginUrl: string): string {
  const cleanUrl = pageOriginUrl.replace(/[?#].*$/, '');
  return [
    `# 健身记录 Agent 接入指南`,
    `- 线上应用: ${cleanUrl}`,
    `- 协议清单: ${cleanUrl.replace(/\/?$/, '/')}agent.json`,
    `- 云端数据: GitHub 私有库 ${config.owner}/${config.repo} (分支 ${config.branch}, 文件 ${config.path})`,
    `- 时区约束: 所有日期与时间均锁定 Asia/Shanghai (UTC+8)`,
    `- 浏览器直接调用: window.fitnessAgent (支持 getSummary / checkNextSet / adjustWeight / addMeal / quickAddMeal / logWeight / saveWorkout / syncNow) 与 WebMCP navigator.modelContext`,
    `- URL 快捷指令示例:`,
    `  - 记蛋白粉: ${cleanUrl}?action=preset&meal=乳清蛋白粉%201%20勺`,
    `  - 记体重: ${cleanUrl}?action=weight&kg=68.0&note=晨起`,
    `  - 推进下一组: ${cleanUrl}?action=next-set`,
  ].join('\n');
}
