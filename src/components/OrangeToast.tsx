import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import { useFoldSafeOverlay } from './useFoldSafeOverlay.js';

export type OrangeToastTone = 'info' | 'success' | 'warning' | 'destructive';
export type OrangeToastPlacement = 'auto' | 'top-center' | 'top-end' | 'bottom-center' | 'bottom-end';

export interface OrangeToastAction {
  label: string;
  onClick: () => void;
}

export interface OrangeToastOptions {
  tone?: OrangeToastTone;
  action?: OrangeToastAction;
  /** 自动消失毫秒数；传入 `<= 0` 则常驻直到手动关闭 */
  durationMs?: number;
}

export interface OrangeToastItem {
  id: number;
  message: string;
  tone: OrangeToastTone;
  action?: OrangeToastAction;
}

export interface OrangeToastContextValue {
  showToast: (
    message: string,
    toneOrOptions?: OrangeToastTone | OrangeToastOptions,
    options?: Omit<OrangeToastOptions, 'tone'>,
  ) => number;
  dismissToast: (id: number) => void;
  clearToasts: () => void;
}

const OrangeToastContext = createContext<OrangeToastContextValue | null>(null);

let activeToastApi: OrangeToastContextValue | null = null;

const isDevEnv = (): boolean => {
  const metaEnv = (import.meta as unknown as { env?: { DEV?: boolean } }).env;
  if (metaEnv && typeof metaEnv.DEV === 'boolean') return metaEnv.DEV;
  const g = globalThis as unknown as { process?: { env?: { NODE_ENV?: string } } };
  return Boolean(g.process?.env && g.process.env.NODE_ENV !== 'production');
};

/**
 * 命令式 Toast 入口（可在 Zustand / 工具函数等非 React 组件内直接调用）。
 */
export const orangeToast = {
  show(
    message: string,
    toneOrOptions?: OrangeToastTone | OrangeToastOptions,
    extraOptions?: Omit<OrangeToastOptions, 'tone'>,
  ): number {
    if (!activeToastApi) {
      if (isDevEnv()) {
        console.warn('[orange-ui-web] orangeToast.show() 必须在 OrangeToastProvider 内调用，当前提示已忽略。');
      }
      return -1;
    }
    return activeToastApi.showToast(message, toneOrOptions, extraOptions);
  },
  dismiss(id: number): void {
    activeToastApi?.dismissToast(id);
  },
  clear(): void {
    activeToastApi?.clearToasts();
  },
};

export interface OrangeToastProviderProps {
  children: React.ReactNode;
  /** `'auto'`：桌面端（>=900px）右上角避开子页签栏，手机/折叠屏底部居中避开悬浮底栏 */
  placement?: OrangeToastPlacement;
}

interface ToastTimerMeta {
  timerId: number | null;
  remainingMs: number;
  startedAt: number;
  hovered: boolean;
  focused: boolean;
}

export function OrangeToastProvider({ children, placement = 'auto' }: OrangeToastProviderProps) {
  const locale = useOrangeLocale();
  const win = useOrangeWindow();
  const foldLayout = useFoldSafeOverlay({ strategy: 'auto', enabled: true });
  const resolvedPlacement: Exclude<OrangeToastPlacement, 'auto'> =
    placement === 'auto'
      ? win.posture === 'book'
        ? 'top-center'
        : win.posture === 'tabletop'
          ? 'bottom-center'
          : win.formFactor === 'desktop' ||
              win.formFactor === 'ultrawide' ||
              (win.formFactor === 'fold-inner' && win.posture === 'flat')
            ? 'top-end'
            : 'bottom-center'
      : placement;

  const [toasts, setToasts] = useState<OrangeToastItem[]>([]);
  const [promoteSeq, setPromoteSeq] = useState(0);
  const timersRef = useRef<Map<number, ToastTimerMeta>>(new Map());
  const nextIdRef = useRef(1);
  const layerRef = useRef<HTMLDivElement | null>(null);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';

  const clearTimerMeta = useCallback((id: number) => {
    const meta = timersRef.current.get(id);
    if (meta?.timerId !== null && meta?.timerId !== undefined) {
      window.clearTimeout(meta.timerId);
    }
    timersRef.current.delete(id);
  }, []);

  const dismissToast = useCallback(
    (id: number) => {
      clearTimerMeta(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimerMeta],
  );

  const scheduleToastTimer = useCallback(
    (id: number, meta: ToastTimerMeta) => {
      if (meta.timerId !== null) {
        window.clearTimeout(meta.timerId);
        meta.timerId = null;
      }
      if (meta.remainingMs <= 0 || meta.hovered || meta.focused || typeof window === 'undefined') {
        return;
      }
      meta.startedAt = Date.now();
      meta.timerId = window.setTimeout(() => {
        dismissToast(id);
      }, meta.remainingMs);
    },
    [dismissToast],
  );

  const setToastHold = useCallback(
    (id: number, kind: 'hovered' | 'focused', active: boolean) => {
      const meta = timersRef.current.get(id);
      if (!meta || meta.remainingMs <= 0) return;
      const wasPaused = meta.hovered || meta.focused;
      meta[kind] = active;
      const isPaused = meta.hovered || meta.focused;
      if (isPaused && !wasPaused) {
        if (meta.timerId !== null) {
          window.clearTimeout(meta.timerId);
          meta.timerId = null;
          meta.remainingMs = Math.max(0, meta.remainingMs - (Date.now() - meta.startedAt));
        }
      } else if (!isPaused && wasPaused) {
        scheduleToastTimer(id, meta);
      }
    },
    [scheduleToastTimer],
  );

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((meta) => {
      if (meta.timerId !== null) window.clearTimeout(meta.timerId);
    });
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((meta) => {
        if (meta.timerId !== null) window.clearTimeout(meta.timerId);
      });
      timers.clear();
    };
  }, []);

  // Re-sync native Popover Top Layer so every new toast floats above newly opened <dialog>:modal
  useEffect(() => {
    const el = layerRef.current;
    if (!el || !supportsPopover) return;
    try {
      if (toasts.length > 0) {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
        el.showPopover();
      } else if (el.matches(':popover-open')) {
        el.hidePopover();
      }
    } catch {
      // Fallback gracefully in environments with partial popover support
    }
  }, [toasts.length, promoteSeq, supportsPopover]);

  useEffect(() => {
    const activeIds = new Set(toasts.map((item) => item.id));
    timersRef.current.forEach((meta, id) => {
      if (!activeIds.has(id)) {
        if (meta.timerId !== null) window.clearTimeout(meta.timerId);
        timersRef.current.delete(id);
      }
    });
  }, [toasts]);

  const showToast = useCallback(
    (
      message: string,
      toneOrOptions?: OrangeToastTone | OrangeToastOptions,
      extraOptions?: Omit<OrangeToastOptions, 'tone'>,
    ): number => {
      const resolved: OrangeToastOptions =
        typeof toneOrOptions === 'string'
          ? { tone: toneOrOptions, ...extraOptions }
          : (toneOrOptions ?? extraOptions ?? {});
      const tone = resolved.tone ?? 'info';
      // Pause auto-dismiss when toast has an action unless caller explicitly specifies durationMs
      const durationMs =
        resolved.durationMs !== undefined ? resolved.durationMs : resolved.action ? 0 : 2600;

      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone, action: resolved.action }]);
      setPromoteSeq((n) => n + 1);
      if (durationMs > 0 && typeof window !== 'undefined') {
        const meta: ToastTimerMeta = {
          timerId: null,
          remainingMs: durationMs,
          startedAt: Date.now(),
          hovered: false,
          focused: false,
        };
        timersRef.current.set(id, meta);
        scheduleToastTimer(id, meta);
      }
      return id;
    },
    [scheduleToastTimer],
  );

  const contextValue = useMemo<OrangeToastContextValue>(
    () => ({ showToast, dismissToast, clearToasts }),
    [showToast, dismissToast, clearToasts],
  );

  useEffect(() => {
    activeToastApi = contextValue;
    return () => {
      if (activeToastApi === contextValue) {
        activeToastApi = null;
      }
    };
  }, [contextValue]);

  const fallbackPositionClass =
    resolvedPlacement === 'top-end'
      ? 'top-[calc(var(--orange-overlay-inset-top,0px)+64px+env(safe-area-inset-top,0px))] right-[calc(var(--orange-overlay-inset-right,0px)+16px+env(safe-area-inset-right,0px))] items-end'
      : resolvedPlacement === 'bottom-end'
        ? 'bottom-[calc(var(--orange-overlay-inset-bottom,0px)+16px+env(safe-area-inset-bottom,0px))] right-[calc(var(--orange-overlay-inset-right,0px)+16px+env(safe-area-inset-right,0px))] items-end'
        : resolvedPlacement === 'bottom-center'
          ? 'bottom-[calc(var(--orange-overlay-inset-bottom,0px)+var(--orange-toast-bottom-offset,84px)+env(safe-area-inset-bottom,0px))] left-[var(--orange-overlay-inset-left,0px)] right-[var(--orange-overlay-inset-right,0px)] items-center px-4'
          : 'top-[calc(var(--orange-overlay-inset-top,0px)+12px+env(safe-area-inset-top,0px))] left-[var(--orange-overlay-inset-left,0px)] right-[var(--orange-overlay-inset-right,0px)] items-center px-4';

  return (
    <OrangeToastContext.Provider value={contextValue}>
      {children}
      <div
        ref={layerRef}
        role="region"
        aria-label={locale.toast.regionLabel}
        data-placement={resolvedPlacement}
        style={foldLayout.style}
        {...(supportsPopover ? ({ popover: 'manual' } as Record<string, string>) : {})}
        className={cn(
          supportsPopover
            ? 'orange-toast-layer'
            : cn('pointer-events-none fixed z-[60] flex flex-col gap-2', fallbackPositionClass),
          !supportsPopover && toasts.length === 0 && 'hidden',
        )}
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
          const isDestructive = item.tone === 'destructive';
          return (
            <OrangeGlassSurface
              key={item.id}
              role={isDestructive ? 'alert' : 'status'}
              aria-live={isDestructive ? 'assertive' : 'polite'}
              aria-atomic="true"
              level="L4"
              onMouseEnter={() => setToastHold(item.id, 'hovered', true)}
              onMouseLeave={() => setToastHold(item.id, 'hovered', false)}
              onFocus={() => setToastHold(item.id, 'focused', true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setToastHold(item.id, 'focused', false);
                }
              }}
              className="orange-toast-item pointer-events-auto flex max-w-[min(calc(var(--orange-overlay-avail-w,100vw)-24px),420px)] items-center gap-2.5 rounded-[20px] px-4 py-2.5 text-[14px] font-medium text-[var(--orange-text-primary)]"
            >
              <Icon className={cn('h-4 w-4 shrink-0', iconColor)} aria-hidden="true" />
              <span className="min-w-0 break-words">{item.message}</span>
              {item.action && (
                <button
                  type="button"
                  onClick={() => {
                    item.action?.onClick();
                    dismissToast(item.id);
                  }}
                  className="orange-press-button ml-0.5 shrink-0 whitespace-nowrap rounded-full bg-[var(--orange-primary)]/14 px-2.5 py-0.5 text-[12px] font-semibold text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/22"
                >
                  {item.action.label}
                </button>
              )}
              <button
                type="button"
                aria-label={locale.toast.close}
                onClick={() => dismissToast(item.id)}
                className="orange-hit-expand orange-press-toolbar ml-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-[var(--orange-hover-subtle)] hover:text-[var(--orange-text-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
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
