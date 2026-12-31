import { describe, expect, it, vi } from 'vitest';
import { buildAgentHandoffPrompt, parseAgentUrlAction } from '../agentBridge';
import { decodeBase64ToUtf8, encodeUtf8ToBase64 } from '../base64';
import {
  getBeijingClockDisplay,
  getBeijingDateKey,
  getBeijingTimestamp,
} from '../beijingTime';
import {
  computeWorkoutCompletion,
  createDefaultFitnessData,
  DEFAULT_GITHUB_CONFIG,
  DEFAULT_PROFILE,
  DEFAULT_TEMPLATES,
  PRESET_MEALS,
  resolveDailyWorkoutState,
} from '../defaults';
import { GitHubApiError, pullFitnessData, pushFitnessData } from '../githubApi';

describe('Beijing Timezone (Asia/Shanghai UTC+8)', () => {
  it('locks cross-year UTC instants strictly to Asia/Shanghai', () => {
    const utcInstant = new Date('2026-12-31T16:30:05.000Z');
    expect(getBeijingDateKey(utcInstant)).toBe('2027-01-01');
    expect(getBeijingTimestamp(utcInstant)).toBe('2027-01-01 00:30:05');

    const clock = getBeijingClockDisplay(utcInstant);
    expect(clock.dateDot).toBe('2027.01.01');
    expect(clock.timeStr).toBe('00:30:05');
    expect(clock.weekday).toBe('周五');
  });

  it('handles 23:59:59 -> 00:00:00 Beijing midnight boundary accurately', () => {
    const beforeMidnight = new Date('2026-06-15T15:59:59.000Z');
    const atMidnight = new Date('2026-06-15T16:00:00.000Z');
    expect(getBeijingTimestamp(beforeMidnight)).toBe('2026-06-15 23:59:59');
    expect(getBeijingTimestamp(atMidnight)).toBe('2026-06-16 00:00:00');
  });
});

describe('UTF-8 Safe Base64 Codec', () => {
  it('round-trips CJK, punctuation, emoji, and multi-line GitHub Base64', () => {
    const sample = JSON.stringify({
      title: '坐姿器械推胸 · 去皮鸡腿饭 · 朱砂阳文印章',
      emoji: '🏋️‍♂️🔥',
      note: '减脂增肌 1850 kcal / 130 g',
    });
    const encoded = encodeUtf8ToBase64(sample);
    // Simulate GitHub API inserting line breaks every 60 characters
    const wrapped = encoded.replace(/(.{60})/g, '$1\n');
    expect(decodeBase64ToUtf8(wrapped)).toBe(sample);
  });

  it('handles payloads > 100 KB without call stack overflow', () => {
    const largeText = '水墨宣纸修练记录_'.repeat(6000);
    const encoded = encodeUtf8ToBase64(largeText);
    expect(decodeBase64ToUtf8(encoded)).toBe(largeText);
  });
});

describe('Default Preset Data & Completion Metrics', () => {
  it('matches required baseline, splits, and preset meals', () => {
    expect(DEFAULT_PROFILE).toEqual({
      heightCm: 172,
      goal: '减脂增肌',
      dailyCaloriesTarget: 1850,
      dailyProteinTargetG: 130,
    });
    expect(DEFAULT_TEMPLATES.upper.map((e) => e.name)).toEqual([
      '坐姿器械推胸',
      '高位下拉',
      '坐姿器械划船',
      '坐姿器械推肩',
    ]);
    expect(DEFAULT_TEMPLATES.lower.map((e) => e.name)).toEqual([
      '倒蹬机/腿举',
      '坐姿腿屈伸',
      '坐姿/俯卧腿弯举',
      '平板支撑',
    ]);
    expect(PRESET_MEALS.map((m) => m.name)).toEqual([
      '水煮蛋×2',
      '乳清蛋白粉 1 勺',
      '去皮鸡腿饭',
      '煎鸡排+米饭',
      '牛排意面',
    ]);
  });

  it('computes sets completion percentage and total volume accurately', () => {
    const data = createDefaultFitnessData();
    const today = getBeijingDateKey();
    const state = resolveDailyWorkoutState(data, today, 'upper');
    // Check 2 sets of first exercise (35 kg x 10 reps x 2 = 700 kg)
    state.completedSets['ex-upper-chest-press'] = [true, true, false, false];
    const metrics = computeWorkoutCompletion(data.templates.upper, state);
    expect(metrics.completedSets).toBe(2);
    expect(metrics.targetSets).toBe(16);
    expect(metrics.totalVolumeKg).toBe(700);
    expect(metrics.allSetsDone).toBe(false);
  });
});

describe('GitHub Contents API Sync Robustness', () => {
  it('auto-initializes fitness-data.json when pull encounters HTTP 404', async () => {
    const seed = createDefaultFitnessData();
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ content: { sha: 'init-sha-001' } }), { status: 201 }),
      );

    const res = await pullFitnessData(DEFAULT_GITHUB_CONFIG, 'github_pat_test', seed, mockFetch);
    expect(res.initialized).toBe(true);
    expect(res.sha).toBe('init-sha-001');
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1]?.[1]?.method).toBe('PUT');
  });

  it('fetches latest SHA and retries once when push encounters HTTP 409 conflict', async () => {
    const data = createDefaultFitnessData();
    const mockFetch = vi
      .fn<typeof fetch>()
      // 1. Initial PUT returns 409 SHA conflict
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'does not match' }), { status: 409 }),
      )
      // 2. GET fetches latest SHA
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            sha: 'fresh-remote-sha-222',
            content: encodeUtf8ToBase64(JSON.stringify(data)),
          }),
          { status: 200 },
        ),
      )
      // 3. Retried PUT succeeds with fresh SHA
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ content: { sha: 'final-sha-333' } }), { status: 200 }),
      );

    const res = await pushFitnessData(
      DEFAULT_GITHUB_CONFIG,
      'github_pat_test',
      data,
      'stale-sha-111',
      undefined,
      mockFetch,
    );

    expect(res.retried).toBe(true);
    expect(res.sha).toBe('final-sha-333');
    expect(mockFetch).toHaveBeenCalledTimes(3);

    const retryBody = JSON.parse(String(mockFetch.mock.calls[2]?.[1]?.body)) as { sha?: string };
    expect(retryBody.sha).toBe('fresh-remote-sha-222');
  });

  it('throws typed UNAUTHORIZED GitHubApiError on HTTP 401', async () => {
    const data = createDefaultFitnessData();
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 }),
    );

    await expect(
      pullFitnessData(DEFAULT_GITHUB_CONFIG, 'bad-token', data, mockFetch),
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof GitHubApiError && err.code === 'UNAUTHORIZED',
    );
  });
});

describe('Agent URL Action Protocol & Handoff Prompt', () => {
  it('parses valid preset, meal, weight, split, and quick actions cleanly', () => {
    expect(parseAgentUrlAction('?action=preset&meal=%E6%B0%B4%E7%85%AE%E8%9B%8B%C3%972')).toEqual({
      kind: 'preset',
      meal: '水煮蛋×2',
    });
    expect(parseAgentUrlAction('?action=meal&name=豆浆&kcal=120&protein=8.5')).toEqual({
      kind: 'meal',
      name: '豆浆',
      calories: 120,
      proteinG: 8.5,
    });
    expect(parseAgentUrlAction('?action=weight&kg=68.25&note=晨起')).toEqual({
      kind: 'weight',
      weightKg: 68.3,
      note: '晨起',
    });
    expect(parseAgentUrlAction('?action=split&split=lower')).toEqual({
      kind: 'split',
      split: 'lower',
    });
    expect(parseAgentUrlAction('?action=next-set')).toEqual({ kind: 'next-set' });
    expect(parseAgentUrlAction('?action=sync')).toEqual({ kind: 'sync' });
  });

  it('rejects out-of-range weights and unknown actions safely', () => {
    expect(parseAgentUrlAction('?action=weight&kg=999')).toBeNull();
    expect(parseAgentUrlAction('?action=unknown')).toBeNull();
    expect(parseAgentUrlAction('')).toBeNull();
  });

  it('generates concise Agent handoff instructions with repo and agent.json', () => {
    const prompt = buildAgentHandoffPrompt(
      DEFAULT_GITHUB_CONFIG,
      'https://basui01.github.io/fitness-web/?action=sync',
    );
    expect(prompt).toContain('https://basui01.github.io/fitness-web/agent.json');
    expect(prompt).toContain('BaSui01/fitness-data');
    expect(prompt).toContain('window.fitnessAgent');
    expect(prompt).toContain('Asia/Shanghai');
  });
});
