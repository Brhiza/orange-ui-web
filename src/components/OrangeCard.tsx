import React from 'react';
import { cn } from './cn.js';

export interface OrangeCardProps extends React.HTMLAttributes<HTMLDivElement> {
  clickable?: boolean;
}

export const OrangeCard = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeCardProps>(
  ({ clickable = false, className, children, onClick, onKeyDown, role, tabIndex, ...props }, ref) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || !clickable || !onClick) return;
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
      }
    };

    return (
      <div
        ref={ref}
        role={role ?? (clickable ? 'button' : undefined)}
        tabIndex={tabIndex ?? (clickable ? 0 : undefined)}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        className={cn(
          'min-w-0 max-w-full rounded-[var(--orange-radius-card)] bg-[var(--orange-card-surface)]',
          'px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
          'border border-[var(--orange-card-border)]',
          clickable && 'orange-press-card cursor-pointer hover:bg-[var(--orange-card-hover)]',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);
OrangeCard.displayName = 'OrangeCard';

export interface OrangeMetricCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  density?: 'default' | 'compact';
  valueTone?: 'default' | 'primary';
  clickable?: boolean;
}

export const OrangeMetricCard = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeMetricCardProps>(
  (
    {
      label,
      value,
      delta,
      trend = 'neutral',
      icon,
      density = 'default',
      valueTone = 'default',
      clickable = false,
      className,
      ...props
    },
    ref,
  ) => {
    const deltaClass =
      trend === 'up'
        ? 'bg-[var(--orange-success)]/14 text-[var(--orange-success)]'
        : trend === 'down'
          ? 'bg-[var(--orange-destructive)]/14 text-[var(--orange-destructive)]'
          : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]';
    const valueColorClass =
      valueTone === 'primary'
        ? 'text-[var(--orange-primary)]'
        : 'text-[var(--orange-text-primary)]';

    if (density === 'compact') {
      return (
        <OrangeCard
          ref={ref}
          clickable={clickable}
          className={cn('flex flex-row items-baseline justify-between gap-2 px-3.5 py-2.5', className)}
          {...props}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
            <span className="min-w-0 truncate text-[12px] font-medium text-[var(--orange-text-secondary)]">
              {label}
            </span>
          </div>
          <div className="flex min-w-0 shrink-0 items-baseline gap-1.5">
            <span className={cn('truncate text-[17px] font-bold leading-tight tracking-tight tabular-nums sm:text-[18px]', valueColorClass)}>
              {value}
            </span>
            {delta && (
              <span className={cn('shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums', deltaClass)}>
                {delta}
              </span>
            )}
          </div>
        </OrangeCard>
      );
    }

    return (
      <OrangeCard ref={ref} clickable={clickable} className={cn('flex flex-col gap-2', className)} {...props}>
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-[12px] font-medium text-[var(--orange-text-secondary)]">
            {label}
          </span>
          {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <span className={cn('min-w-0 break-words text-[20px] font-semibold leading-tight tracking-tight tabular-nums sm:text-[24px]', valueColorClass)}>
            {value}
          </span>
          {delta && (
            <span className={cn('max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums', deltaClass)}>
              {delta}
            </span>
          )}
        </div>
      </OrangeCard>
    );
  },
);
OrangeMetricCard.displayName = 'OrangeMetricCard';

export interface OrangeDividerProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
}

export const OrangeDivider = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeDividerProps>(
  ({ orientation = 'horizontal', className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="separator"
        aria-orientation={orientation}
        className={cn(
          'shrink-0 bg-[var(--orange-divider)]',
          orientation === 'vertical' ? 'w-px self-stretch min-h-[14px]' : 'h-px w-full',
          className,
        )}
        {...props}
      />
    );
  },
);
OrangeDivider.displayName = 'OrangeDivider';

export interface OrangeBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  count?: number;
  max?: number;
  showZero?: boolean;
  dot?: boolean;
}

export const OrangeBadge = /*#__PURE__*/ React.forwardRef<HTMLSpanElement, OrangeBadgeProps>(
  ({ count, max = 99, showZero = false, dot = false, className, ...props }, ref) => {
    if (dot) {
      return (
        <span
          ref={ref}
          aria-hidden="true"
          className={cn('inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--orange-badge)]', className)}
          {...props}
        />
      );
    }
    if (count === undefined || (!showZero && count <= 0) || count < 0) return null;
    const display = count > max ? `${max}+` : String(count);
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[var(--orange-badge)] px-1.5 text-[10px] font-semibold leading-none tabular-nums text-white',
          className,
        )}
        {...props}
      >
        {display}
      </span>
    );
  },
);
OrangeBadge.displayName = 'OrangeBadge';
