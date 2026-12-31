import { useEffect, useState, type FormEvent } from 'react';
import type { ExerciseItem, ExerciseUnit } from '../types/fitness';
import { ModalDialog } from './ModalDialog';

interface ExerciseModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialExercise?: ExerciseItem | null;
  onSave: (exercise: Omit<ExerciseItem, 'id'>, existingId?: string) => void;
  onClose: () => void;
}

export function ExerciseModal({
  open,
  mode,
  initialExercise,
  onSave,
  onClose,
}: ExerciseModalProps) {
  const [name, setName] = useState('');
  const [weightKg, setWeightKg] = useState('30');
  const [sets, setSets] = useState('4');
  const [reps, setReps] = useState('10');
  const [unit, setUnit] = useState<ExerciseUnit>('reps');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialExercise) {
      setName(initialExercise.name);
      setWeightKg(String(initialExercise.weightKg));
      setSets(String(initialExercise.sets));
      setReps(String(initialExercise.reps));
      setUnit(initialExercise.unit);
      setNote(initialExercise.note ?? '');
    } else {
      setName('');
      setWeightKg('30');
      setSets('4');
      setReps('10');
      setUnit('reps');
      setNote('');
    }
    setError(null);
  }, [open, mode, initialExercise]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('请输入动作名称。');
      return;
    }
    const w = Number(weightKg);
    const s = Number(sets);
    const r = Number(reps);

    if (!Number.isFinite(w) || w < 0 || w > 500) {
      setError('负重请填写 0–500 kg 之间的数值（自重填 0）。');
      return;
    }
    if (!Number.isFinite(s) || s < 1 || s > 12) {
      setError('组数请填写 1–12 之间的整数。');
      return;
    }
    if (!Number.isFinite(r) || r < 1 || r > 600) {
      setError(unit === 'sec' ? '每组时长请填写 1–600 秒。' : '每组次数请填写 1–600 次。');
      return;
    }

    onSave(
      {
        name: trimmedName,
        weightKg: Math.round(w * 10) / 10,
        sets: Math.round(s),
        reps: Math.round(r),
        unit,
        note: note.trim() || undefined,
      },
      mode === 'edit' ? initialExercise?.id : undefined,
    );
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      title={mode === 'edit' ? '编辑训练动作' : '新增训练动作'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="ex-name" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
            动作名称
          </label>
          <input
            id="ex-name"
            type="text"
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="动作名称"
            autoFocus
            className="xuan-input h-11 w-full px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="ex-weight" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              负重 (kg)
            </label>
            <input
              id="ex-weight"
              type="number"
              inputMode="decimal"
              min={0}
              max={500}
              step={0.5}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="xuan-input font-num h-11 w-full px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ex-sets" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              目标组数
            </label>
            <input
              id="ex-sets"
              type="number"
              inputMode="numeric"
              min={1}
              max={12}
              value={sets}
              onChange={(e) => setSets(e.target.value)}
              className="xuan-input font-num h-11 w-full px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ex-reps" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              {unit === 'sec' ? '每组秒数' : '每组次数'}
            </label>
            <input
              id="ex-reps"
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              className="xuan-input font-num h-11 w-full px-3 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">计量方式：</span>
          <button
            type="button"
            aria-pressed={unit === 'reps'}
            onClick={() => setUnit('reps')}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
              unit === 'reps'
                ? 'border-[var(--cinnabar)] bg-[var(--cinnabar-soft)] text-[var(--cinnabar)]'
                : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
            }`}
          >
            按次数 (次)
          </button>
          <button
            type="button"
            aria-pressed={unit === 'sec'}
            onClick={() => setUnit('sec')}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
              unit === 'sec'
                ? 'border-[var(--indigo)] bg-[var(--indigo-soft)] text-[var(--indigo)]'
                : 'border-[var(--ink-border-strong)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
            }`}
          >
            按时长 (秒)
          </button>
        </div>

        <div>
          <label htmlFor="ex-note" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
            备注
          </label>
          <input
            id="ex-note"
            type="text"
            maxLength={60}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="可选"
            className="xuan-input h-11 w-full px-3 text-sm"
          />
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
            {mode === 'edit' ? '保存修改' : '加入动作'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
