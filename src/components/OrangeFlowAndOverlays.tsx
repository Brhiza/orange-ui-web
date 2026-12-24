import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, Check, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { OrangeButton } from './OrangeButton.js';
import { OrangePortalProvider } from './OrangePortalContext.js';
import { OrangeProgress } from './OrangeFeedback.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';
import { useModalDialogSync } from './useModalDialogSync.js';
import {
  useFoldSafeOverlay,
  type OrangeAnchorPoint,
  type OrangeHingeStrategy,
} from './useFoldSafeOverlay.js';

const localOverlayStack: symbol[] = [];

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

export type OrangeTimelineStatus = 'completed' | 'current' | 'pending' | 'warning' | 'destructive';

export interface OrangeTimelineItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  status?: OrangeTimelineStatus;
  extra?: React.ReactNode;
}

export interface OrangeTimelineProps extends React.HTMLAttributes<HTMLOListElement> {
  items: OrangeTimelineItem[];
}

export const OrangeTimeline = /*#__PURE__*/ React.forwardRef<HTMLOListElement, OrangeTimelineProps>(
  ({ items, className, ...props }, ref) => {
    return (
      <ol ref={ref} className={cn('flex flex-col', className)} {...props}>
        {items.map((item, idx) => {
          const status = item.status ?? 'pending';
          const isLast = idx === items.length - 1;
          return (
            <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="absolute left-[11px] top-6 bottom-0 w-[1.5px] bg-[var(--orange-divider)]"
                />
              )}
              <div className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
                {status === 'completed' ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-success)] text-[var(--orange-on-success)]">
                    <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                  </span>
                ) : status === 'current' ? (
                  <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-primary)]/18">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--orange-primary)]" />
                  </span>
                ) : status === 'warning' ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-warning)] text-[var(--orange-on-warning)]">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  </span>
                ) : status === 'destructive' ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-destructive)] text-[var(--orange-on-destructive)]">
                    <X className="h-3 w-3 stroke-[2.6]" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--orange-text-tertiary)] bg-[var(--orange-card-surface)]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[var(--orange-text-primary)]">
                    {item.title}
                  </span>
                  {item.time && (
                    <span className="text-[11px] tabular-nums text-[var(--orange-text-tertiary)]">
                      {item.time}
                    </span>
                  )}
                </div>
                {item.description && (
                  <p className="mt-0.5 text-[13px] leading-[19px] text-[var(--orange-text-secondary)]">
                    {item.description}
                  </p>
                )}
                {item.extra && <div className="mt-2">{item.extra}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    );
  },
);
OrangeTimeline.displayName = 'OrangeTimeline';

export interface OrangeStepItem {
  id: string;
  label: string;
  description?: string;
}

export interface OrangeStepIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  steps: OrangeStepItem[];
  currentStep: number;
  onStepClick?: (index: number) => void;
}

export const OrangeStepIndicator = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeStepIndicatorProps>(
  ({ steps, currentStep, onStepClick, className, style, 'aria-label': ariaLabel, ...props }, forwardedRef) => {
    const locale = useOrangeLocale();
    const listRef = useRef<HTMLDivElement | null>(null);
    const fade = useScrollEdgeFade(listRef, [steps.length]);

    const setMergedRef = (el: HTMLDivElement | null) => {
      listRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    return (
      <div
        ref={setMergedRef}
        style={{ ...fade.style, ...style }}
        role="list"
        aria-label={ariaLabel ?? locale.stepper.stepsLabel}
        className={cn('orange-no-scrollbar flex w-full items-start overflow-x-auto pb-1', className)}
        {...props}
      >
        {steps.map((step, idx) => {
          const completed = idx < currentStep;
          const current = idx === currentStep;
          const isLast = idx === steps.length - 1;
          const clickable = Boolean(onStepClick);
          const inner = (
            <>
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold transition-colors',
                  completed
                    ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
                    : current
                      ? 'border-2 border-[var(--orange-primary)] bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]'
                      : 'border border-[var(--orange-divider)] bg-[var(--orange-input-surface)] text-[var(--orange-text-secondary)]',
                )}
              >
                {completed ? <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" /> : idx + 1}
              </span>
              <span
                title={step.label}
                className={cn(
                  'max-w-[84px] truncate text-[12px] font-medium',
                  current || completed
                    ? 'text-[var(--orange-text-primary)]'
                    : 'text-[var(--orange-text-tertiary)]',
                )}
              >
                {step.label}
              </span>
              {step.description && (
                <span
                  title={step.description}
                  className="max-w-[92px] truncate text-[10px] text-[var(--orange-text-tertiary)]"
                >
                  {step.description}
                </span>
              )}
            </>
          );

          return (
            <div
              key={step.id}
              role="listitem"
              aria-current={current ? 'step' : undefined}
              className={cn('flex min-w-0 shrink-0 items-start', !isLast && 'flex-1')}
            >
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(idx)}
                  className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg text-center"
                >
                  {inner}
                </button>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-center">{inner}</div>
              )}
              {!isLast && (
                <div className="mx-2 mt-3.5 h-[2px] min-w-[20px] flex-1 overflow-hidden rounded-full bg-[var(--orange-divider)]">
                  <div
                    className={cn(
                      'h-full rounded-full bg-[var(--orange-primary)] transition-[width] duration-200',
                      completed ? 'w-full' : 'w-0',
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  },
);
OrangeStepIndicator.displayName = 'OrangeStepIndicator';

export type OrangeResultTone = 'success' | 'destructive' | 'warning' | 'info';

export interface OrangeResultStateProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: OrangeResultTone;
  title: string;
  description?: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export const OrangeResultState = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeResultStateProps>(
  ({ tone = 'success', title, description, primaryAction, secondaryAction, className, ...props }, ref) => {
    const Icon =
      tone === 'success'
        ? CheckCircle2
        : tone === 'destructive'
          ? AlertCircle
          : tone === 'warning'
            ? AlertTriangle
            : Info;

    const badgeTone =
      tone === 'success'
        ? 'bg-[var(--orange-success)]/14 text-[var(--orange-success)]'
        : tone === 'destructive'
          ? 'bg-[var(--orange-destructive)]/14 text-[var(--orange-destructive)]'
          : tone === 'warning'
            ? 'bg-[var(--orange-warning)]/14 text-[var(--orange-warning)]'
            : 'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)]';

    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] px-6 py-8 text-center',
          className,
        )}
        {...props}
      >
        <div className={cn('flex h-14 w-14 items-center justify-center rounded-full', badgeTone)}>
          <Icon className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="text-[17px] font-semibold text-[var(--orange-text-primary)]">{title}</div>
        {description && (
          <p className="max-w-[320px] text-[13px] leading-[19px] text-[var(--orange-text-secondary)]">
            {description}
          </p>
        )}
        {(primaryAction || secondaryAction) && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
            {secondaryAction}
            {primaryAction}
          </div>
        )}
      </div>
    );
  },
);
OrangeResultState.displayName = 'OrangeResultState';

export interface OrangeLoadingOverlayProps {
  open: boolean;
  message?: string;
  cancellable?: boolean;
  onCancel?: () => void;
  fullscreen?: boolean;
  hingeStrategy?: OrangeHingeStrategy;
  anchorPoint?: OrangeAnchorPoint | null;
  className?: string;
  style?: React.CSSProperties;
}

export const OrangeLoadingOverlay = /*#__PURE__*/ React.forwardRef<
  HTMLDialogElement | HTMLDivElement,
  OrangeLoadingOverlayProps
>(({ open, message, cancellable = false, onCancel, fullscreen = true, hingeStrategy, anchorPoint, className, style }, forwardedRef) => {
  const locale = useOrangeLocale();
  const foldLayout = useFoldSafeOverlay({
    strategy: hingeStrategy,
    anchorPoint,
    enabled: fullscreen && open,
  });
  const resolvedMessage = message ?? locale.dialog.loading;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const localRef = useRef<HTMLDivElement | null>(null);
  const [portalEl, setPortalEl] = useState<Element | null>(null);
  const titleId = useId();
  const stackTokenRef = useRef<symbol | null>(null);
  if (stackTokenRef.current === null) {
    stackTokenRef.current = Symbol('orange-loading-overlay');
  }
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  const setDialogRef = useCallback(
    (el: HTMLDialogElement | null) => {
      dialogRef.current = el;
      if (fullscreen) setPortalEl(el);
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [forwardedRef, fullscreen],
  );

  const setLocalRef = useCallback(
    (el: HTMLDivElement | null) => {
      localRef.current = el;
      if (!fullscreen) setPortalEl(el);
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [forwardedRef, fullscreen],
  );

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open: fullscreen && open,
    onOpenChange: (next) => {
      if (!next && cancellable) onCancelRef.current?.();
    },
    lightDismiss: false,
  });

  useEffect(() => {
    if (fullscreen || !open) return;
    const token = stackTokenRef.current!;
    localOverlayStack.push(token);
    const prevFocused =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const container = localRef.current;
    if (container && !container.contains(document.activeElement)) {
      const firstFocusable = container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (firstFocusable ?? container).focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (localOverlayStack[localOverlayStack.length - 1] !== token) return;
      if (e.key === 'Escape' && cancellable) {
        e.preventDefault();
        e.stopPropagation();
        onCancelRef.current?.();
        return;
      }
      if (e.key === 'Tab' && container) {
        const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (nodes.length === 0) {
          e.preventDefault();
          container.focus();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === container)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const idx = localOverlayStack.lastIndexOf(token);
      if (idx >= 0) localOverlayStack.splice(idx, 1);
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus();
      }
    };
  }, [fullscreen, open, cancellable]);

  const card = (
    <OrangeGlassSurface
      level="L4"
      className="flex min-w-[200px] max-w-[280px] flex-col items-center gap-3 rounded-[22px] px-6 py-5 text-center"
    >
      <OrangeProgress variant="circular" size={34} aria-label={resolvedMessage} />
      <div id={titleId} className="text-[14px] font-medium text-[var(--orange-text-primary)]">
        {resolvedMessage}
      </div>
      {cancellable && (
        <OrangeButton size="sm" variant="secondary" onClick={onCancel}>
          {locale.common.cancel}
        </OrangeButton>
      )}
    </OrangeGlassSurface>
  );

  if (fullscreen) {
    return (
      <dialog
        ref={setDialogRef}
        aria-labelledby={titleId}
        onClose={handleClose}
        onCancel={(e) => {
          e.preventDefault();
          if (cancellable) {
            handleCancel(e);
          }
        }}
        style={{ ...foldLayout.style, ...style }}
        {...({ closedby: cancellable ? 'closerequest' : 'none' } as Record<string, string>)}
        className={cn(
          'orange-dialog m-auto border-none bg-transparent p-0 shadow-none',
          className,
        )}
      >
        <OrangePortalProvider value={portalEl}>{card}</OrangePortalProvider>
      </dialog>
    );
  }

  if (!open) return null;

  return (
    <div
      ref={setLocalRef}
      role="status"
      tabIndex={-1}
      aria-live="polite"
      aria-busy="true"
      aria-labelledby={titleId}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={style}
      className={cn(
        'pointer-events-auto absolute inset-0 z-30 flex items-center justify-center rounded-[inherit] bg-[var(--orange-scrim)] p-4 backdrop-blur-xs focus:outline-none',
        className,
      )}
    >
      <OrangePortalProvider value={portalEl}>{card}</OrangePortalProvider>
    </div>
  );
});
OrangeLoadingOverlay.displayName = 'OrangeLoadingOverlay';

export interface OrangeActionSheetItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  selected?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface OrangeActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  actions: OrangeActionSheetItem[];
  cancelLabel?: string;
  hingeStrategy?: OrangeHingeStrategy;
  anchorPoint?: OrangeAnchorPoint | null;
  className?: string;
  style?: React.CSSProperties;
}

export const OrangeActionSheet = /*#__PURE__*/ React.forwardRef<HTMLDialogElement, OrangeActionSheetProps>(
  ({ open, onOpenChange, title, description, actions, cancelLabel, hingeStrategy, anchorPoint, className, style }, forwardedRef) => {
    const locale = useOrangeLocale();
    const foldLayout = useFoldSafeOverlay({
      strategy: hingeStrategy,
      anchorPoint,
      enabled: open,
    });
    const resolvedCancelLabel = cancelLabel ?? locale.common.cancel;
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const [portalEl, setPortalEl] = useState<HTMLDialogElement | null>(null);
    const titleId = useId();
    const descId = useId();

    const setDialogRef = useCallback(
      (el: HTMLDialogElement | null) => {
        dialogRef.current = el;
        setPortalEl(el);
        if (typeof forwardedRef === 'function') forwardedRef(el);
        else if (forwardedRef) forwardedRef.current = el;
      },
      [forwardedRef],
    );

    const { handleClose, handleCancel } = useModalDialogSync({
      dialogRef,
      open,
      onOpenChange,
      lightDismiss: true,
    });

    return (
      <dialog
        ref={setDialogRef}
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        aria-label={title ? undefined : locale.contextMenu.mobileTitle}
        onClose={handleClose}
        onCancel={handleCancel}
        style={{ ...foldLayout.style, ...style }}
        {...({ closedby: 'any' } as Record<string, string>)}
        className={cn('orange-action-sheet', className)}
      >
        <OrangePortalProvider value={portalEl}>
          <div className="flex min-h-0 max-h-full flex-col gap-2.5">
            <OrangeGlassSurface level="L4" className="flex min-h-0 flex-col overflow-hidden rounded-[var(--orange-radius-action-sheet,22px)]">
              {(title || description) && (
                <div className="shrink-0 border-b border-[var(--orange-divider)] px-4 py-3 text-center">
                  {title && (
                    <div
                      id={titleId}
                      className="text-[12px] font-medium text-[var(--orange-text-secondary)]"
                    >
                      {title}
                    </div>
                  )}
                  {description && (
                    <div
                      id={descId}
                      className="mt-0.5 text-[12px] text-[var(--orange-text-tertiary)]"
                    >
                      {description}
                    </div>
                  )}
                </div>
              )}
              <div className="min-h-0 flex-1 divide-y divide-[var(--orange-divider)] overflow-y-auto overscroll-contain">
                {actions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={action.disabled}
                    onClick={() => {
                      action.onSelect();
                      onOpenChange(false);
                    }}
                    className={cn(
                      'orange-press-button flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left',
                      'disabled:pointer-events-none disabled:opacity-40',
                      'hover:bg-[var(--orange-button-gray-fill)]',
                      action.destructive
                        ? 'text-[var(--orange-destructive)]'
                        : 'text-[var(--orange-text-primary)]',
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {action.icon && <span className="shrink-0">{action.icon}</span>}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-medium">{action.label}</div>
                        {action.description && (
                          <div className="truncate text-[11px] text-[var(--orange-text-secondary)]">
                            {action.description}
                          </div>
                        )}
                      </div>
                    </div>
                    {action.selected && <Check className="h-4 w-4 shrink-0 text-[var(--orange-primary)]" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </OrangeGlassSurface>

            <OrangeGlassSurface level="L4" className="shrink-0 overflow-hidden rounded-[var(--orange-radius-action-sheet,22px)]">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="orange-press-button flex h-[52px] w-full items-center justify-center text-[15px] font-semibold text-[var(--orange-primary)] hover:bg-[var(--orange-button-gray-fill)]"
              >
                {resolvedCancelLabel}
              </button>
            </OrangeGlassSurface>
          </div>
        </OrangePortalProvider>
      </dialog>
    );
  },
);
OrangeActionSheet.displayName = 'OrangeActionSheet';
