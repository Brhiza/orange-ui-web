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
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

export type OrangeToastTone = 'info' | 'success' | 'warning' | 'destructive';
export type OrangeToastPlacement = 'auto' | 'top-center' | 'top-end' | 'bottom-center';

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

/**
 * 命令式 Toast 入口（可在 Zustand / 工具函数等非 React 组件内直接调用）。
 */
export const orangeToast = {
  show(
    message: string,
    toneOrOptions?: OrangeToastTone | OrangeToastOptions,
    extraOptions?: Omit<OrangeToastOptions, 'tone'>,
  ): number {
    return activeToastApi ? activeToastApi.showToast(message, toneOrOptions, extraOptions) : -1;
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

export function OrangeToastProvider({ children, placement = 'auto' }: OrangeToastProviderProps) {
  const win = useOrangeWindow();
  const resolvedPlacement: Exclude<OrangeToastPlacement, 'auto'> =
    placement === 'auto' ? (win.usePermanentSidebar ? 'top-end' : 'bottom-center') : placement;

  const [toasts, setToasts] = useState<OrangeToastItem[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());
  const nextIdRef = useRef(1);
  const layerRef = useRef<HTMLDivElement | null>(null);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Re-sync native Popover Top Layer so toasts float above <dialog>:modal
  useEffect(() => {
    const el = layerRef.current;
    if (!el || !supportsPopover) return;
    try {
      if (toasts.length > 0) {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
      } else if (el.matches(':popover-open')) {
        el.hidePopover();
      }
    } catch {
      // Fallback gracefully in environments with partial popover support
    }
  }, [toasts.length, supportsPopover]);

  useEffect(() => {
    const activeIds = new Set(toasts.map((item) => item.id));
    timersRef.current.forEach((timer, id) => {
      if (!activeIds.has(id)) {
        window.clearTimeout(timer);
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
      const durationMs = resolved.durationMs ?? (resolved.action ? 4200 : 2600);

      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone, action: resolved.action }]);
      if (durationMs > 0 && typeof window !== 'undefined') {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast],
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
      ? 'top-[calc(64px+env(safe-area-inset-top,0px))] right-[calc(16px+env(safe-area-inset-right,0px))] items-end'
      : resolvedPlacement === 'bottom-center'
        ? 'bottom-[calc(var(--orange-toast-bottom-offset,84px)+env(safe-area-inset-bottom,0px))] inset-x-0 items-center px-4'
        : 'top-[calc(12px+env(safe-area-inset-top,0px))] inset-x-0 items-center px-4';

  return (
    <OrangeToastContext.Provider value={contextValue}>
      {children}
      <div
        ref={layerRef}
        data-placement={resolvedPlacement}
        {...(supportsPopover ? ({ popover: 'manual' } as Record<string, string>) : {})}
        aria-live="polite"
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
          return (
            <OrangeGlassSurface
              key={item.id}
              role={item.tone === 'destructive' ? 'alert' : 'status'}
              level="L4"
              className="orange-toast-item pointer-events-auto flex max-w-[min(calc(100vw-24px),420px)] items-center gap-2.5 rounded-[20px] px-4 py-2.5 text-[14px] font-medium text-[var(--orange-text-primary)]"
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
                aria-label="关闭提示"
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
