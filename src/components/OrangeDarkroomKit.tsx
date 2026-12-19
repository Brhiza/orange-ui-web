import React from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export interface OrangeChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  selected?: boolean;
  size?: 'xs' | 'sm' | 'md';
  leadingIcon?: React.ReactNode;
  swatchColor?: string;
  modifiedDot?: boolean;
  trailingContent?: React.ReactNode;
}

const CHIP_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-[var(--orange-control-h-xs)] px-2.5 text-[11px] rounded-[10px]',
  sm: 'h-[var(--orange-control-h-sm)] px-3 text-[12px] rounded-[11px]',
  md: 'h-[var(--orange-control-h-md)] px-3.5 text-[13px] rounded-[14px]',
};

/**
 * OriginOS 7 交互标签胶囊（支持色块、图标、修改点指示与液体按压）。
 */
export const OrangeChip = React.forwardRef<HTMLButtonElement, OrangeChipProps>(
  (
    {
      label,
      selected = false,
      size = 'sm',
      leadingIcon,
      swatchColor,
      modifiedDot = false,
      trailingContent,
      className,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        aria-pressed={selected}
        className={cn(
          'orange-press-toolbar inline-flex shrink-0 items-center justify-center gap-1.5 border font-medium whitespace-nowrap select-none',
          'disabled:pointer-events-none disabled:opacity-45',
          CHIP_SIZE[size],
          selected
            ? 'border-[var(--orange-primary)]/70 bg-[var(--orange-primary)]/14 font-semibold text-[var(--orange-primary)]'
            : 'border-[var(--orange-divider)] bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
          className,
        )}
        {...props}
      >
        {swatchColor && (
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-[var(--orange-hairline)]"
            style={{ backgroundColor: swatchColor }}
          />
        )}
        {leadingIcon}
        <span className="truncate">{label}</span>
        {modifiedDot && (
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--orange-primary)]" />
        )}
        {trailingContent}
      </button>
    );
  },
);
OrangeChip.displayName = 'OrangeChip';

export interface OrangeSplitButtonProps {
  text: string;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  secondaryLabel?: string;
  secondaryIcon?: React.ReactNode;
  className?: string;
}

/**
 * OriginOS 7 分裂胶囊操作按钮（左侧主操作 + 分割竖线 + 右侧选项下拉触发区）。
 */
export function OrangeSplitButton({
  text,
  onPrimaryClick,
  onSecondaryClick,
  loading = false,
  loadingText,
  disabled = false,
  size = 'sm',
  secondaryLabel = '更多选项',
  secondaryIcon,
  className,
}: OrangeSplitButtonProps) {
  const active = !disabled && !loading;
  const display = loading ? (loadingText ?? text) : text;
  const hCls =
    size === 'sm'
      ? 'h-[var(--orange-control-h-sm)] rounded-[10px] text-[12px]'
      : 'h-[var(--orange-control-h-md)] rounded-[12px] text-[14px]';

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center overflow-hidden select-none font-semibold',
        active && 'orange-press-button',
        hCls,
        active || loading
          ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
          : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-tertiary)]',
        className,
      )}
    >
      <button
        type="button"
        disabled={!active}
        aria-busy={loading || undefined}
        onClick={onPrimaryClick}
        className="inline-flex h-full items-center gap-1.5 pl-3 pr-2.5 whitespace-nowrap transition-colors hover:bg-white/15 disabled:pointer-events-none"
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        <span>{display}</span>
      </button>
      <span
        aria-hidden="true"
        className={cn('h-3.5 w-px shrink-0', active ? 'bg-current/30' : 'bg-current/15')}
      />
      <button
        type="button"
        disabled={!active}
        aria-label={secondaryLabel}
        onClick={onSecondaryClick}
        className="inline-flex h-full items-center justify-center pl-1.5 pr-2 transition-colors hover:bg-white/15 disabled:pointer-events-none"
      >
        {secondaryIcon ?? <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
    </div>
  );
}

export interface OrangeHudPillProps {
  children: React.ReactNode;
  onClick?: () => void;
  useGlass?: boolean;
  className?: string;
}

/**
 * 视口悬浮状态胶囊（L2 液态玻璃或紧凑底色）。
 */
export const OrangeHudPill = React.forwardRef<HTMLElement, OrangeHudPillProps>(
  ({ children, onClick, useGlass = true, className }, ref) => {
    const surfaceClass = cn(
      'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--orange-text-primary)]',
      !onClick && className,
    );
    if (onClick) {
      return (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          onClick={onClick}
          className={cn('orange-press-toolbar inline-flex rounded-full', className)}
        >
          <OrangeGlassSurface
            level="L2"
            tier={useGlass ? 'real' : 'off'}
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--orange-text-primary)]"
          >
            {children}
          </OrangeGlassSurface>
        </button>
      );
    }
    return (
      <OrangeGlassSurface
        ref={ref as React.Ref<HTMLDivElement>}
        level="L2"
        tier={useGlass ? 'real' : 'off'}
        className={surfaceClass}
      >
        {children}
      </OrangeGlassSurface>
    );
  },
);
OrangeHudPill.displayName = 'OrangeHudPill';

export interface OrangeLoadingPillProps {
  text: string;
  useGlass?: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  className?: string;
}

/**
 * 视口悬浮加载胶囊（带旋转指示器与可选取消动作）。
 */
export function OrangeLoadingPill({
  text,
  useGlass = true,
  onCancel,
  cancelLabel = '取消',
  className,
}: OrangeLoadingPillProps) {
  return (
    <OrangeGlassSurface
      role="status"
      aria-live="polite"
      level="L2"
      tier={useGlass ? 'real' : 'off'}
      className={cn(
        'inline-flex h-[var(--orange-control-h-sm)] items-center gap-2 rounded-full px-3 text-[12px] font-medium text-[var(--orange-text-primary)]',
        className,
      )}
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--orange-primary)]" aria-hidden="true" />
      <span>{text}</span>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="orange-press-toolbar shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/12"
        >
          {cancelLabel}
        </button>
      )}
    </OrangeGlassSurface>
  );
}
