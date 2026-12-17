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
  xs: 'h-7 px-2.5 text-[11px] rounded-[10px]',
  sm: 'h-8 px-3 text-[12px] rounded-[11px]',
  md: 'h-[34px] px-3.5 text-[12.5px] rounded-[14px]',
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
          'orange-press-toolbar inline-flex shrink-0 items-center justify-center gap-1.5 border font-medium whitespace-nowrap select-none transition-colors',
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
            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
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
  const hCls = size === 'sm' ? 'h-8 rounded-[10px] text-[12px]' : 'h-10 rounded-[12px] text-[14px]';

  return (
    <div
      className={cn(
        'inline-flex items-center overflow-hidden select-none font-semibold transition-colors',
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
        onClick={onPrimaryClick}
        className="inline-flex h-full items-center gap-1.5 pl-3 pr-2.5 whitespace-nowrap hover:brightness-105 disabled:pointer-events-none"
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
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
        className="inline-flex h-full items-center justify-center pl-1.5 pr-2 hover:brightness-105 disabled:pointer-events-none"
      >
        {secondaryIcon ?? <ChevronDown className="h-3.5 w-3.5" />}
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
export function OrangeHudPill({
  children,
  onClick,
  useGlass = true,
  className,
}: OrangeHudPillProps) {
  const inner = (
    <OrangeGlassSurface
      level="L2"
      tier={useGlass ? 'real' : 'off'}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--orange-text-primary)]',
        className,
      )}
    >
      {children}
    </OrangeGlassSurface>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="orange-press-toolbar rounded-full">
        {inner}
      </button>
    );
  }
  return inner;
}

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
      level="L2"
      tier={useGlass ? 'real' : 'off'}
      className={cn(
        'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium text-[var(--orange-text-primary)]',
        className,
      )}
    >
      <Loader2 className="h-4 w-4 animate-spin text-[var(--orange-primary)]" />
      <span>{text}</span>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="orange-press-toolbar rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/12"
        >
          {cancelLabel}
        </button>
      )}
    </OrangeGlassSurface>
  );
}
