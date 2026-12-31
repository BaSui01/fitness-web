import { useEffect, useRef } from 'react';
import type { ToastItem, ToastTone } from '../types/fitness';

interface ToastRegionProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onPauseChange: (paused: boolean) => void;
}

const TONE_STYLES: Record<ToastTone, { border: string; dot: string }> = {
  success: {
    border: 'border-[var(--malachite)]/35 bg-[#FBF8F1]',
    dot: 'bg-[var(--malachite)]',
  },
  error: {
    border: 'border-[var(--cinnabar)]/40 bg-[#FBF8F1]',
    dot: 'bg-[var(--cinnabar)]',
  },
  warning: {
    border: 'border-[var(--ochre)]/40 bg-[#FBF8F1]',
    dot: 'bg-[var(--ochre)]',
  },
  info: {
    border: 'border-[var(--indigo)]/35 bg-[#FBF8F1]',
    dot: 'bg-[var(--indigo)]',
  },
};

export function ToastRegion({ toasts, onDismiss, onPauseChange }: ToastRegionProps) {
  const lastAnnouncedRef = useRef<string>('');
  const latestToast = toasts.at(-1);

  useEffect(() => {
    if (!latestToast || latestToast.id === lastAnnouncedRef.current) return;
    lastAnnouncedRef.current = latestToast.id;

    const docWithNotify = document as Document & {
      ariaNotify?: (announcement: string, options?: { priority?: 'normal' | 'high' }) => void;
    };
    if (typeof docWithNotify.ariaNotify === 'function') {
      docWithNotify.ariaNotify(latestToast.message, {
        priority: latestToast.tone === 'error' ? 'high' : 'normal',
      });
    }
  }, [latestToast]);

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {latestToast ? latestToast.message : ''}
      </div>

      <div
        role="region"
        aria-label="状态通知"
        onMouseEnter={() => onPauseChange(true)}
        onMouseLeave={() => onPauseChange(false)}
        onFocus={() => onPauseChange(true)}
        onBlur={() => onPauseChange(false)}
        className="pointer-events-none fixed inset-x-0 bottom-18 z-50 mx-auto flex max-w-md flex-col gap-2 px-3 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const { border, dot } = TONE_STYLES[toast.tone];
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-[0_10px_24px_-8px_rgba(31,29,26,0.22)] ${border}`}
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
              <p className="m-0 flex-1 text-sm leading-snug text-[var(--ink-primary)]">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="关闭通知"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm text-[var(--ink-muted)] transition-colors hover:bg-[var(--paper-subtle)] hover:text-[var(--ink-primary)]"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
