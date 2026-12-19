import React, { useEffect, useId, useRef } from 'react';
import { AlertCircle, AlertTriangle, Check, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { OrangeButton } from './OrangeButton.js';
import { OrangeProgress } from './OrangeFeedback.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';
import { useModalDialogSync } from './useModalDialogSync.js';

export type OrangeTimelineStatus = 'completed' | 'current' | 'pending' | 'warning' | 'destructive';

export interface OrangeTimelineItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  status?: OrangeTimelineStatus;
  extra?: React.ReactNode;
}

export interface OrangeTimelineProps {
  items: OrangeTimelineItem[];
  className?: string;
}

export function OrangeTimeline({ items, className }: OrangeTimelineProps) {
  return (
    <ol className={cn('flex flex-col', className)}>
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
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-success)] text-white">
                  <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                </span>
              ) : status === 'current' ? (
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-primary)]/18">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--orange-primary)]" />
                </span>
              ) : status === 'warning' ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-warning)] text-white">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                </span>
              ) : status === 'destructive' ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--orange-destructive)] text-white">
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
}

export interface OrangeStepItem {
  id: string;
  label: string;
  description?: string;
}

export interface OrangeStepIndicatorProps {
  steps: OrangeStepItem[];
  currentStep: number;
  onStepClick?: (index: number) => void;
  className?: string;
}

export function OrangeStepIndicator({
  steps,
  currentStep,
  onStepClick,
  className,
}: OrangeStepIndicatorProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const fade = useScrollEdgeFade(listRef, [steps.length]);
  return (
    <div
      ref={listRef}
      style={fade.style}
      role="list"
      className={cn('orange-no-scrollbar flex w-full items-start overflow-x-auto pb-1', className)}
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
}

export type OrangeResultTone = 'success' | 'destructive' | 'warning' | 'info';

export interface OrangeResultStateProps {
  tone?: OrangeResultTone;
  title: string;
  description?: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export function OrangeResultState({
  tone = 'success',
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: OrangeResultStateProps) {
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
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] px-6 py-8 text-center',
        className,
      )}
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
}

export interface OrangeLoadingOverlayProps {
  open: boolean;
  message?: string;
  cancellable?: boolean;
  onCancel?: () => void;
  fullscreen?: boolean;
  className?: string;
}

export function OrangeLoadingOverlay({
  open,
  message = '正在处理…',
  cancellable = false,
  onCancel,
  fullscreen = true,
  className,
}: OrangeLoadingOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open: fullscreen && open,
    onOpenChange: (next) => {
      if (!next && cancellable) onCancel?.();
    },
    lightDismiss: false,
  });

  useEffect(() => {
    if (fullscreen || !open || !cancellable) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen, open, cancellable, onCancel]);

  const card = (
    <OrangeGlassSurface
      level="L4"
      className="flex min-w-[200px] max-w-[280px] flex-col items-center gap-3 rounded-[22px] px-6 py-5 text-center"
    >
      <OrangeProgress variant="circular" size={34} aria-label={message} />
      <div id={titleId} className="text-[14px] font-medium text-[var(--orange-text-primary)]">
        {message}
      </div>
      {cancellable && (
        <OrangeButton size="sm" variant="secondary" onClick={onCancel}>
          取消
        </OrangeButton>
      )}
    </OrangeGlassSurface>
  );

  if (fullscreen) {
    return (
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={handleClose}
        onCancel={(e) => {
          e.preventDefault();
          if (cancellable) {
            handleCancel(e);
          }
        }}
        {...({ closedby: cancellable ? 'closerequest' : 'none' } as Record<string, string>)}
        className={cn(
          'orange-dialog m-auto border-none bg-transparent p-0 shadow-none',
          className,
        )}
      >
        {card}
      </dialog>
    );
  }

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-labelledby={titleId}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={cn(
        'pointer-events-auto absolute inset-0 z-30 flex items-center justify-center rounded-[inherit] bg-[var(--orange-scrim)] p-4 backdrop-blur-xs',
        className,
      )}
    >
      {card}
    </div>
  );
}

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
  className?: string;
}

export function OrangeActionSheet({
  open,
  onOpenChange,
  title,
  description,
  actions,
  cancelLabel = '取消',
  className,
}: OrangeActionSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange,
    lightDismiss: true,
  });

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : '操作菜单'}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={cn('orange-action-sheet', className)}
    >
      <div className="flex max-h-full flex-col gap-2.5">
        <OrangeGlassSurface level="L4" className="flex flex-col overflow-hidden rounded-[var(--orange-radius-action-sheet,22px)]">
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
                <div className="mt-0.5 text-[12px] text-[var(--orange-text-tertiary)]">
                  {description}
                </div>
              )}
            </div>
          )}
          <div className="max-h-[65dvh] divide-y divide-[var(--orange-divider)] overflow-y-auto overscroll-contain">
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
            {cancelLabel}
          </button>
        </OrangeGlassSurface>
      </div>
    </dialog>
  );
}
