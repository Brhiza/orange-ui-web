import React from 'react';
import { cn } from './cn.js';

export interface OrangeCardProps extends React.HTMLAttributes<HTMLDivElement> {
  clickable?: boolean;
}

export function OrangeCard({ clickable = false, className, children, ...props }: OrangeCardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--orange-radius-card)] bg-[var(--orange-card-surface)]',
        'px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
        'border border-black/[0.04] dark:border-white/[0.06]',
        clickable && 'orange-press-card cursor-pointer hover:bg-[var(--orange-card-pressed)]/55',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface OrangeMetricCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  className?: string;
}

export function OrangeMetricCard({
  label,
  value,
  delta,
  trend = 'neutral',
  icon,
  className,
}: OrangeMetricCardProps) {
  const deltaClass =
    trend === 'up'
      ? 'bg-[var(--orange-success)]/14 text-[var(--orange-success)]'
      : trend === 'down'
        ? 'bg-[var(--orange-destructive)]/14 text-[var(--orange-destructive)]'
        : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]';

  return (
    <OrangeCard className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--orange-text-secondary)]">
          {label}
        </span>
        {icon && <span className="text-[var(--orange-primary)]">{icon}</span>}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[24px] font-semibold leading-tight tracking-tight text-[var(--orange-text-primary)]">
          {value}
        </span>
        {delta && (
          <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', deltaClass)}>
            {delta}
          </span>
        )}
      </div>
    </OrangeCard>
  );
}

export function OrangeDivider({ className }: { className?: string }) {
  return <div role="separator" className={cn('h-px w-full bg-[var(--orange-divider)]', className)} />;
}

export interface OrangeBadgeProps {
  count?: number;
  dot?: boolean;
  className?: string;
}

export function OrangeBadge({ count, dot = false, className }: OrangeBadgeProps) {
  if (dot) {
    return (
      <span
        className={cn('inline-block h-2 w-2 rounded-full bg-[var(--orange-badge)]', className)}
      />
    );
  }
  if (!count || count <= 0) return null;
  return (
    <span
      className={cn(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--orange-badge)] px-1.5 text-[10px] font-semibold text-white',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
