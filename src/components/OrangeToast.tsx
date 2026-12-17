import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export type OrangeToastTone = 'info' | 'success' | 'warning' | 'destructive';

export interface OrangeToastAction {
  label: string;
  onClick: () => void;
}

export interface OrangeToastOptions {
  tone?: OrangeToastTone;
  action?: OrangeToastAction;
  durationMs?: number;
}

export interface OrangeToastItem {
  id: number;
  message: string;
  tone: OrangeToastTone;
  action?: OrangeToastAction;
}

interface OrangeToastContextValue {
  showToast: (
    message: string,
    toneOrOptions?: OrangeToastTone | OrangeToastOptions,
    options?: Omit<OrangeToastOptions, 'tone'>,
  ) => void;
}

const OrangeToastContext = createContext<OrangeToastContextValue | null>(null);

export function OrangeToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<OrangeToastItem[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());
  const nextIdRef = useRef(1);

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const showToast = useCallback(
    (
      message: string,
      toneOrOptions?: OrangeToastTone | OrangeToastOptions,
      extraOptions?: Omit<OrangeToastOptions, 'tone'>,
    ) => {
      const resolved: OrangeToastOptions =
        typeof toneOrOptions === 'string'
          ? { tone: toneOrOptions, ...extraOptions }
          : (toneOrOptions ?? extraOptions ?? {});
      const tone = resolved.tone ?? 'info';
      const durationMs = resolved.durationMs ?? (resolved.action ? 4200 : 2600);

      const id = nextIdRef.current++;
      setToasts((prev) => {
        const overflowCount = Math.max(0, prev.length - 2);
        if (overflowCount > 0) {
          for (const old of prev.slice(0, overflowCount)) {
            const oldTimer = timersRef.current.get(old.id);
            if (oldTimer !== undefined) {
              window.clearTimeout(oldTimer);
              timersRef.current.delete(old.id);
            }
          }
        }
        return [...prev.slice(-2), { id, message, tone, action: resolved.action }];
      });
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast],
  );

  return (
    <OrangeToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-16 z-50 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((item) => {
          const Icon =
            item.tone === 'success'
              ? CheckCircle2
              : item.tone === 'warning'
                ? AlertTriangle
                : item.tone === 'destructive'
                  ? AlertCircle
                  : Info;
          const iconColor =
            item.tone === 'success'
              ? 'text-[var(--orange-success)]'
              : item.tone === 'warning'
                ? 'text-[var(--orange-warning)]'
                : item.tone === 'destructive'
                  ? 'text-[var(--orange-destructive)]'
                  : 'text-[var(--orange-primary)]';
          return (
            <OrangeGlassSurface
              key={item.id}
              level="L5"
              className={cn(
                'pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-[14px] font-medium text-[var(--orange-text-primary)]',
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', iconColor)} />
              <span>{item.message}</span>
              {item.action && (
                <button
                  type="button"
                  onClick={() => {
                    item.action?.onClick();
                    dismissToast(item.id);
                  }}
                  className="orange-press-button ml-0.5 rounded-full bg-[var(--orange-primary)]/14 px-2.5 py-0.5 text-[12px] font-semibold text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/22"
                >
                  {item.action.label}
                </button>
              )}
            </OrangeGlassSurface>
          );
        })}
      </div>
    </OrangeToastContext.Provider>
  );
}

export function useOrangeToast(): OrangeToastContextValue {
  const ctx = useContext(OrangeToastContext);
  if (!ctx) {
    throw new Error('useOrangeToast 必须在 OrangeToastProvider 内调用');
  }
  return ctx;
}
