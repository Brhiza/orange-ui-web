import React from 'react';
import { ChevronDown, Loader2, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

export { OrangeLabeledSlider, type OrangeLabeledSliderProps } from './OrangeLabeledSlider.js';

export interface OrangeChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  selected?: boolean;
  variant?: 'outlined' | 'solid';
  size?: 'xs' | 'sm' | 'md';
  leadingIcon?: React.ReactNode;
  swatchColor?: string;
  modifiedDot?: boolean;
  trailingContent?: React.ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

const CHIP_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-[var(--orange-control-h-xs)] px-2.5 text-[11px] rounded-[10px]',
  sm: 'h-[var(--orange-control-h-sm)] px-3 text-[12px] rounded-[11px]',
  md: 'h-[var(--orange-control-h-md)] px-3.5 text-[13px] rounded-[14px]',
};

/**
 * OriginOS 7 交互标签胶囊（支持色块、图标、修改点、实心高亮、可清除与液体按压）。
 */
export const OrangeChip = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeChipProps>(
  (
    {
      label,
      selected = false,
      variant = 'outlined',
      size = 'sm',
      leadingIcon,
      swatchColor,
      modifiedDot = false,
      trailingContent,
      onDismiss,
      dismissLabel,
      className,
      type = 'button',
      onClick,
      disabled,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const isInteractive = Boolean(onClick);
    const toneClass = selected
      ? variant === 'solid'
        ? 'border-transparent bg-[var(--orange-primary)] font-semibold text-[var(--orange-on-primary)]'
        : 'border-[var(--orange-primary)]/70 bg-[var(--orange-primary)]/14 font-semibold text-[var(--orange-primary)]'
      : isInteractive
        ? 'border-[var(--orange-divider)] bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]'
        : 'border-[var(--orange-divider)] bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)]';

    const innerContent = (
      <>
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
          <span
            aria-hidden="true"
            className={cn(
              'h-1.5 w-1.5 shrink-0 rounded-full',
              selected && variant === 'solid' ? 'bg-current' : 'bg-[var(--orange-primary)]',
            )}
          />
        )}
        {trailingContent}
      </>
    );

    if (onDismiss) {
      return (
        <div
          className={cn(
            'inline-flex min-w-0 shrink-0 items-center border font-medium whitespace-nowrap select-none',
            disabled && 'pointer-events-none opacity-45',
            CHIP_SIZE[size],
            'pr-1',
            toneClass,
            className,
          )}
        >
          {isInteractive ? (
            <button
              ref={ref}
              type={type}
              disabled={disabled}
              aria-pressed={props['aria-pressed'] ?? selected}
              onClick={onClick}
              className="inline-flex h-full min-w-0 cursor-pointer items-center gap-1.5 pr-1"
              {...props}
            >
              {innerContent}
            </button>
          ) : (
            <span
              ref={ref as unknown as React.Ref<HTMLSpanElement>}
              aria-disabled={disabled || undefined}
              className="inline-flex h-full min-w-0 items-center gap-1.5 pr-1"
              {...(props as React.HTMLAttributes<HTMLSpanElement>)}
            >
              {innerContent}
            </span>
          )}
          <button
            type="button"
            disabled={disabled}
            aria-label={dismissLabel ?? locale.forms.removeTag(label)}
            onClick={onDismiss}
            className="orange-hit-expand flex h-4 w-4 shrink-0 items-center justify-center rounded-full opacity-70 hover:bg-[var(--orange-hover-subtle)] hover:opacity-100"
          >
            <X className="h-2.5 w-2.5" aria-hidden="true" />
          </button>
        </div>
      );
    }

    if (!isInteractive) {
      return (
        <span
          ref={ref as unknown as React.Ref<HTMLSpanElement>}
          aria-disabled={disabled || undefined}
          className={cn(
            'inline-flex min-w-0 shrink-0 items-center justify-center gap-1.5 border font-medium whitespace-nowrap select-none',
            disabled && 'pointer-events-none opacity-45',
            CHIP_SIZE[size],
            toneClass,
            className,
          )}
          {...(props as React.HTMLAttributes<HTMLSpanElement>)}
        >
          {innerContent}
        </span>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        aria-pressed={props['aria-pressed'] ?? selected}
        onClick={onClick}
        className={cn(
          'orange-press-toolbar inline-flex min-w-0 shrink-0 items-center justify-center gap-1.5 border font-medium whitespace-nowrap select-none',
          'disabled:pointer-events-none disabled:opacity-45',
          CHIP_SIZE[size],
          toneClass,
          className,
        )}
        {...props}
      >
        {innerContent}
      </button>
    );
  },
);
OrangeChip.displayName = 'OrangeChip';

export interface OrangeSplitButtonProps {
  text: string;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
  leadingIcon?: React.ReactNode;
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  keepSecondaryEnabledWhileLoading?: boolean;
  size?: 'sm' | 'md';
  shape?: 'rounded' | 'pill';
  primaryTitle?: string;
  secondaryTitle?: string;
  secondaryLabel?: string;
  secondaryIcon?: React.ReactNode;
  className?: string;
}

/**
 * OriginOS 7 分裂胶囊操作按钮（左侧主操作 + 分割竖线 + 右侧选项下拉触发区）。
 */
export const OrangeSplitButton = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeSplitButtonProps>(
  (
    {
      text,
      onPrimaryClick,
      onSecondaryClick,
      leadingIcon,
      loading = false,
      loadingText,
      disabled = false,
      keepSecondaryEnabledWhileLoading = true,
      size = 'sm',
      shape = 'rounded',
      primaryTitle,
      secondaryTitle,
      secondaryLabel,
      secondaryIcon,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const primaryActive = !disabled && !loading;
    const secondaryActive = !disabled && (!loading || keepSecondaryEnabledWhileLoading);
    const display = loading ? (loadingText ?? text) : text;
    const radiusCls = shape === 'pill' ? 'rounded-full' : size === 'sm' ? 'rounded-[10px]' : 'rounded-[12px]';
    const hCls =
      size === 'sm'
        ? cn('h-[var(--orange-control-h-sm)] text-[12px]', radiusCls)
        : cn('h-[var(--orange-control-h-md)] text-[14px]', radiusCls);

    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex shrink-0 items-center overflow-hidden select-none font-semibold',
          primaryActive && 'orange-press-button',
          hCls,
          !disabled
            ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
            : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-tertiary)]',
          className,
        )}
      >
        <button
          type="button"
          disabled={!primaryActive}
          title={primaryTitle}
          aria-busy={loading || undefined}
          onClick={onPrimaryClick}
          className="inline-flex h-full items-center gap-1.5 pl-3 pr-2.5 whitespace-nowrap transition-colors hover:bg-black/10 disabled:pointer-events-none disabled:opacity-75"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" /> : leadingIcon}
          <span>{display}</span>
        </button>
        <span
          aria-hidden="true"
          className={cn('h-3.5 w-px shrink-0', !disabled ? 'bg-current/25' : 'bg-current/15')}
        />
        <button
          type="button"
          disabled={!secondaryActive}
          title={secondaryTitle}
          aria-label={secondaryLabel ?? locale.common.moreOptions}
          onClick={onSecondaryClick}
          className="inline-flex h-full items-center justify-center pl-1.5 pr-2 transition-colors hover:bg-black/10 disabled:pointer-events-none disabled:opacity-60"
        >
          {secondaryIcon ?? <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
      </div>
    );
  },
);
OrangeSplitButton.displayName = 'OrangeSplitButton';

export interface OrangeHudPillProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  onClick?: () => void;
  useGlass?: boolean;
  selected?: boolean;
  iconOnly?: boolean;
  disabled?: boolean;
}

/**
 * 视口悬浮状态胶囊（L2 液态玻璃或紧凑底色）。
 */
export const OrangeHudPill = /*#__PURE__*/ React.forwardRef<HTMLElement, OrangeHudPillProps>(
  (
    {
      children,
      onClick,
      useGlass = true,
      selected,
      iconOnly = false,
      disabled = false,
      className,
      'aria-pressed': ariaPressed,
      ...props
    },
    ref,
  ) => {
    const isSelected = Boolean(selected);
    const surfaceCls = cn(
      'inline-flex h-7 items-center justify-center gap-1.5 rounded-full text-[11px] font-medium',
      iconOnly ? 'w-7 px-0' : 'px-2.5',
      isSelected
        ? 'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)] ring-1 ring-[var(--orange-primary)]/50'
        : 'text-[var(--orange-text-primary)]',
      className,
    );
    if (onClick) {
      return (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          disabled={disabled}
          aria-pressed={ariaPressed ?? (selected !== undefined ? selected : undefined)}
          onClick={onClick}
          className="orange-press-toolbar inline-flex rounded-full disabled:pointer-events-none disabled:opacity-45"
          {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        >
          <OrangeGlassSurface
            level="L2"
            tier={useGlass ? 'real' : 'off'}
            className={surfaceCls}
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
        className={surfaceCls}
        {...(props as React.HTMLAttributes<HTMLDivElement>)}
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
  indicator?: 'spinner' | 'pulse' | 'none';
  leadingIcon?: React.ReactNode;
  onCancel?: () => void;
  cancelLabel?: string;
  className?: string;
}

/**
 * 视口悬浮加载/状态胶囊（支持旋转指示、脉冲圆点、纯状态文本与可选取消动作）。
 */
export function OrangeLoadingPill({
  text,
  useGlass = true,
  indicator = 'spinner',
  leadingIcon,
  onCancel,
  cancelLabel,
  className,
}: OrangeLoadingPillProps) {
  const locale = useOrangeLocale();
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
      {leadingIcon ??
        (indicator === 'spinner' ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--orange-primary)]" aria-hidden="true" />
        ) : indicator === 'pulse' ? (
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--orange-primary)] animate-pulse" aria-hidden="true" />
        ) : null)}
      <span className="whitespace-nowrap">{text}</span>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="orange-press-toolbar shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/12"
        >
          {cancelLabel ?? locale.common.cancel}
        </button>
      )}
    </OrangeGlassSurface>
  );
}
