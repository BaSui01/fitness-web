import { useEffect, useState, type FormEvent } from 'react';
import type { UserProfile } from '../types/fitness';
import { ModalDialog } from './ModalDialog';

interface ProfileModalProps {
  open: boolean;
  profile: UserProfile;
  onSave: (nextProfile: UserProfile) => void;
  onClose: () => void;
}

export function ProfileModal({ open, profile, onSave, onClose }: ProfileModalProps) {
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [goal, setGoal] = useState(profile.goal);
  const [dailyCaloriesTarget, setDailyCaloriesTarget] = useState(
    String(profile.dailyCaloriesTarget),
  );
  const [dailyProteinTargetG, setDailyProteinTargetG] = useState(
    String(profile.dailyProteinTargetG),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setHeightCm(String(profile.heightCm));
    setGoal(profile.goal);
    setDailyCaloriesTarget(String(profile.dailyCaloriesTarget));
    setDailyProteinTargetG(String(profile.dailyProteinTargetG));
    setError(null);
  }, [open, profile]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const h = Number(heightCm);
    const kcal = Number(dailyCaloriesTarget);
    const prot = Number(dailyProteinTargetG);

    if (!Number.isFinite(h) || h < 100 || h > 250) {
      setError('身高请填写 100–250 cm 之间的有效数值。');
      return;
    }
    if (!Number.isFinite(kcal) || kcal < 800 || kcal > 6000) {
      setError('每日热量目标请填写 800–6000 kcal 之间的有效数值。');
      return;
    }
    if (!Number.isFinite(prot) || prot < 30 || prot > 400) {
      setError('每日蛋白质目标请填写 30–400 g 之间的有效数值。');
      return;
    }

    onSave({
      heightCm: Math.round(h),
      goal: goal.trim() || '减脂增肌',
      dailyCaloriesTarget: Math.round(kcal),
      dailyProteinTargetG: Math.round(prot),
    });
    onClose();
  };

  return (
    <ModalDialog open={open} title="编辑个人基线" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-height" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              身高 (cm)
            </label>
            <input
              id="profile-height"
              type="number"
              inputMode="numeric"
              min={100}
              max={250}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              autoFocus
              className="xuan-input font-num h-11 w-full px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-goal" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              阶段目标
            </label>
            <input
              id="profile-goal"
              type="text"
              maxLength={24}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="减脂增肌"
              className="xuan-input h-11 w-full px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-kcal" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              每日热量目标 (kcal)
            </label>
            <input
              id="profile-kcal"
              type="number"
              inputMode="numeric"
              min={800}
              max={6000}
              step={10}
              value={dailyCaloriesTarget}
              onChange={(e) => setDailyCaloriesTarget(e.target.value)}
              className="xuan-input font-num h-11 w-full px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-protein" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              每日蛋白质目标 (g)
            </label>
            <input
              id="profile-protein"
              type="number"
              inputMode="numeric"
              min={30}
              max={400}
              step={1}
              value={dailyProteinTargetG}
              onChange={(e) => setDailyProteinTargetG(e.target.value)}
              className="xuan-input font-num h-11 w-full px-3 text-sm"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="m-0 text-xs text-[var(--cinnabar)]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-[var(--ink-border-strong)] bg-[var(--paper-card)] px-4 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--paper-subtle)]"
          >
            取消
          </button>
          <button
            type="submit"
            className="seal-carved min-h-11 rounded-xl px-5 text-sm font-medium transition-opacity hover:opacity-95"
          >
            保存基线
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
