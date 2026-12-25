import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Inbox, X } from 'lucide-react';
import { cn } from './cn.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

export type OrangeSemanticTone = 'neutral' | 'primary' | 'success' | 'warning' | 'destructive';

const TAG_FILLED: Record<OrangeSemanticTone, string> = {
  neutral: 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]',
  primary: 'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)]',
  success: 'bg-[var(--orange-success)]/14 text-[var(--orange-success)]',
  warning: 'bg-[var(--orange-warning)]/14 text-[var(--orange-warning)]',
  destructive: 'bg-[var(--orange-destructive)]/14 text-[var(--orange-destructive)]',
};

const TAG_OUTLINE: Record<OrangeSemanticTone, string> = {
  neutral: 'border border-[var(--orange-divider)] text-[var(--orange-text-secondary)]',
  primary: 'border border-[var(--orange-primary)]/45 text-[var(--orange-primary)]',
  success: 'border border-[var(--orange-success)]/45 text-[var(--orange-success)]',
  warning: 'border border-[var(--orange-warning)]/45 text-[var(--orange-warning)]',
  destructive: 'border border-[var(--orange-destructive)]/45 text-[var(--orange-destructive)]',
};

export interface OrangeTagProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  tone?: OrangeSemanticTone;
  variant?: 'filled' | 'outline';
  size?: 'sm' | 'md';
}

export const OrangeTag = /*#__PURE__*/ React.forwardRef<HTMLSpanElement, OrangeTagProps>(
  ({ children, tone = 'neutral', variant = 'filled', size = 'sm', className, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex min-w-0 max-w-full shrink-0 items-center gap-1 overflow-hidden rounded-full font-medium leading-tight whitespace-nowrap text-ellipsis select-none',
          size === 'sm' ? 'min-h-5 px-2 py-0.5 text-[11px]' : 'min-h-6 px-2.5 py-1 text-[12px]',
          variant === 'filled' ? TAG_FILLED[tone] : TAG_OUTLINE[tone],
          className,
        )}
        {...props}
      >
        {children}
      </span>
    );
  },
);
OrangeTag.displayName = 'OrangeTag';

const DOT_COLOR: Record<OrangeSemanticTone, string> = {
  neutral: 'bg-[var(--orange-text-tertiary)]',
  primary: 'bg-[var(--orange-primary)]',
  success: 'bg-[var(--orange-success)]',
  warning: 'bg-[var(--orange-warning)]',
  destructive: 'bg-[var(--orange-destructive)]',
};

export interface OrangeStatusDotProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: OrangeSemanticTone;
  pulsing?: boolean;
  label?: string;
}

export const OrangeStatusDot = /*#__PURE__*/ React.forwardRef<HTMLSpanElement, OrangeStatusDotProps>(
  ({ tone = 'success', pulsing = false, label, className, ...props }, ref) => {
    return (
      <span ref={ref} className={cn('inline-flex items-center gap-1.5', className)} {...props}>
        <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center" aria-hidden="true">
          {pulsing && (
            <span
              className={cn(
                'absolute inline-flex h-full w-full animate-ping rounded-full opacity-60',
                DOT_COLOR[tone],
              )}
            />
          )}
          <span className={cn('relative inline-flex h-2 w-2 rounded-full', DOT_COLOR[tone])} />
        </span>
        {label && <span className="text-[12px] text-[var(--orange-text-secondary)]">{label}</span>}
      </span>
    );
  },
);
OrangeStatusDot.displayName = 'OrangeStatusDot';

const PROGRESS_FILL: Record<OrangeSemanticTone, string> = {
  neutral: 'var(--orange-text-secondary)',
  primary: 'var(--orange-primary)',
  success: 'var(--orange-success)',
  warning: 'var(--orange-warning)',
  destructive: 'var(--orange-destructive)',
};

export interface OrangeProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  variant?: 'linear' | 'circular';
  tone?: OrangeSemanticTone;
  size?: number;
  showValue?: boolean;
}

export const OrangeProgress = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeProgressProps>(
  (
    {
      value,
      variant = 'linear',
      tone = 'primary',
      size = 32,
      showValue = false,
      'aria-label': ariaLabel,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const clamped =
      value === undefined
        ? undefined
        : Number.isFinite(value)
          ? Math.min(100, Math.max(0, value))
          : 0;
    const fillColor = PROGRESS_FILL[tone];

    if (variant === 'circular') {
      const safeSize = Number.isFinite(size) && size > 8 ? size : 32;
      const stroke = Math.min(3.5, safeSize / 5);
      const radius = Math.max(1, (safeSize - stroke) / 2);
      const circumference = 2 * Math.PI * radius;
      const dashOffset =
        clamped === undefined ? circumference * 0.72 : circumference * (1 - clamped / 100);
      return (
        <div
          ref={ref}
          role="progressbar"
          aria-label={ariaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          style={{ width: safeSize, height: safeSize, ...style }}
          className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
          {...props}
        >
          <svg
            aria-hidden="true"
            width={safeSize}
            height={safeSize}
            viewBox={`0 0 ${safeSize} ${safeSize}`}
            className={cn('-rotate-90', clamped === undefined && 'animate-spin')}
          >
            <circle
              cx={safeSize / 2}
              cy={safeSize / 2}
              r={radius}
              fill="none"
              stroke="var(--orange-slider-track)"
              strokeWidth={stroke}
            />
            {clamped !== 0 && (
              <circle
                cx={safeSize / 2}
                cy={safeSize / 2}
                r={radius}
                fill="none"
                stroke={fillColor}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-200"
              />
            )}
          </svg>
          {showValue && clamped !== undefined && (
            <span className="absolute text-[10px] font-semibold tabular-nums text-[var(--orange-text-primary)]">
              {Math.round(clamped)}
            </span>
          )}
        </div>
      );
    }

    return (
      <div ref={ref} className={cn('flex items-center gap-2.5', className)} style={style} {...props}>
        <div
          role="progressbar"
          aria-label={ariaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--orange-slider-track)]"
        >
          <div
            style={{
              width: clamped === undefined ? '38%' : `${clamped}%`,
              backgroundColor: fillColor,
            }}
            className={cn(
              'h-full rounded-full transition-[width] duration-200',
              clamped === undefined && 'animate-pulse',
            )}
          />
        </div>
        {showValue && clamped !== undefined && (
          <span className="shrink-0 text-[12px] font-medium tabular-nums text-[var(--orange-text-secondary)]">
            {Math.round(clamped)}%
          </span>
        )}
      </div>
    );
  },
);
OrangeProgress.displayName = 'OrangeProgress';

export const OrangeSkeleton = /*#__PURE__*/ React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[10px] bg-[var(--orange-button-gray-fill)]',
        className,
      )}
      {...props}
    />
  );
});
OrangeSkeleton.displayName = 'OrangeSkeleton';

export interface OrangeSkeletonCardProps extends React.HTMLAttributes<HTMLDivElement> {
  lines?: number;
}

export const OrangeSkeletonCard = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeSkeletonCardProps>(
  ({ lines = 3, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(
          'flex flex-col gap-2.5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
          className,
        )}
        {...props}
      >
        <OrangeSkeleton className="h-4 w-1/3" />
        {Array.from({ length: Math.max(0, lines) }).map((_, idx) => (
          <OrangeSkeleton
            key={idx}
            className={cn('h-3.5', idx === lines - 1 ? 'w-2/3' : 'w-full')}
          />
        ))}
      </div>
    );
  },
);
OrangeSkeletonCard.displayName = 'OrangeSkeletonCard';

export interface OrangeEmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const OrangeEmptyState = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeEmptyStateProps>(
  ({ icon, title, description, action, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] px-6 py-10 text-center',
          className,
        )}
        {...props}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]">
          {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
        </div>
        <div className="text-[15px] font-semibold text-[var(--orange-text-primary)]">{title}</div>
        {description && (
          <p className="max-w-[300px] text-[13px] text-[var(--orange-text-secondary)]">
            {description}
          </p>
        )}
        {action && <div className="mt-1.5">{action}</div>}
      </div>
    );
  },
);
OrangeEmptyState.displayName = 'OrangeEmptyState';

export type OrangeBannerTone = 'info' | 'success' | 'warning' | 'destructive';

const BANNER_TONE: Record<OrangeBannerTone, string> = {
  info: 'bg-[var(--orange-banner-surface)] text-[var(--orange-text-primary)]',
  success: 'bg-[var(--orange-success)]/12 text-[var(--orange-text-primary)]',
  warning: 'bg-[var(--orange-warning)]/14 text-[var(--orange-text-primary)]',
  destructive: 'bg-[var(--orange-destructive)]/12 text-[var(--orange-text-primary)]',
};

export interface OrangeBannerTipProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: OrangeBannerTone;
  title: string;
  action?: React.ReactNode;
  dismissible?: boolean;
  open?: boolean;
  onDismiss?: () => void;
}

export const OrangeBannerTip = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeBannerTipProps>(
  (
    {
      tone = 'info',
      title,
      action,
      dismissible = false,
      open,
      onDismiss,
      role,
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const [dismissed, setDismissed] = useState(false);
    const isVisible = open !== undefined ? open : !dismissed;
    if (!isVisible) return null;

    const Icon =
      tone === 'success'
        ? CheckCircle2
        : tone === 'warning'
          ? AlertTriangle
          : tone === 'destructive'
            ? AlertCircle
            : Info;
    const iconColor =
      tone === 'success'
        ? 'text-[var(--orange-success)]'
        : tone === 'warning'
          ? 'text-[var(--orange-warning)]'
          : tone === 'destructive'
            ? 'text-[var(--orange-destructive)]'
            : 'text-[var(--orange-primary)]';

    return (
      <div
        ref={ref}
        role={role}
        className={cn(
          'orange-container-inline rounded-[14px] px-3.5 py-2.5 text-[13px]',
          BANNER_TONE[tone],
          className,
        )}
        {...props}
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5 @[420px]:flex-nowrap @[420px]:items-center @[420px]:gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2 @[420px]:items-center">
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0 @[420px]:mt-0', iconColor)} aria-hidden="true" />
            <span className="min-w-0 break-words font-medium leading-[1.45]">{title}</span>
          </div>
          {(action || dismissible) && (
            <div className="flex shrink-0 items-center gap-2 self-end @[420px]:self-auto">
              {action}
              {dismissible && (
                <button
                  type="button"
                  aria-label={locale.common.dismiss}
                  onClick={() => {
                    if (open === undefined) setDismissed(true);
                    onDismiss?.();
                  }}
                  className="orange-hit-expand flex h-6 w-6 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-[var(--orange-hover-subtle)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  },
);
OrangeBannerTip.displayName = 'OrangeBannerTip';
