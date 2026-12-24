import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export type OrangeButtonVariant = 'primary' | 'secondary' | 'tonal' | 'destructive' | 'ghost' | 'outlined';
export type OrangeButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<OrangeButtonVariant, string> = {
  primary:
    'bg-[var(--orange-primary)] text-[var(--orange-on-primary)] hover:brightness-105',
  secondary:
    'bg-[var(--orange-button-gray-fill)] text-[var(--orange-button-gray-text)] hover:bg-[var(--orange-button-gray-hover)]',
  tonal:
    'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/20',
  destructive:
    'bg-[var(--orange-destructive)] text-[var(--orange-on-destructive)] hover:brightness-105',
  ghost:
    'bg-transparent text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
  outlined:
    'border border-[var(--orange-divider)] bg-transparent text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
};

const SIZE_CLASSES: Record<OrangeButtonSize, string> = {
  xs: 'orange-hit-expand h-[var(--orange-control-h-xs)] px-2.5 text-[12px] rounded-[9px]',
  sm: 'orange-hit-expand h-[var(--orange-control-h-sm)] px-[var(--orange-control-px-sm)] text-[13px] rounded-[10px]',
  md: 'h-[var(--orange-control-h-md)] px-4 text-[15px] rounded-[12px]',
  lg: 'h-[var(--orange-control-h-lg)] px-5 text-[15px] rounded-[14px]',
};

export interface OrangeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: OrangeButtonVariant;
  size?: OrangeButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

export const OrangeButton = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      disabled,
      className,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'orange-press-button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium select-none',
          'disabled:pointer-events-none disabled:opacity-45',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);
OrangeButton.displayName = 'OrangeButton';

export interface OrangeIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: OrangeButtonVariant;
  size?: 'xs' | 'sm' | 'md';
  selected?: boolean;
  loading?: boolean;
  badgeColor?: string;
}

const ICON_BTN_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-[var(--orange-control-h-xs)] w-[var(--orange-control-h-xs)] orange-hit-expand',
  sm: 'h-[var(--orange-control-h-sm)] w-[var(--orange-control-h-sm)] orange-hit-expand',
  md: 'h-[var(--orange-control-h-md)] w-[var(--orange-control-h-md)]',
};

export const OrangeIconButton = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeIconButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      selected,
      loading = false,
      badgeColor,
      disabled,
      className,
      type = 'button',
      children,
      'aria-pressed': ariaPressed,
      ...props
    },
    ref,
  ) => {
    const resolvedVariant = selected && variant === 'ghost' ? 'tonal' : variant;
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        aria-pressed={ariaPressed ?? (selected !== undefined ? selected : undefined)}
        className={cn(
          'orange-press-toolbar relative inline-flex shrink-0 items-center justify-center rounded-full select-none',
          'disabled:pointer-events-none disabled:opacity-45',
          ICON_BTN_SIZE[size],
          VARIANT_CLASSES[resolvedVariant],
          selected && 'ring-1 ring-[var(--orange-primary)]/50',
          className,
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : children}
        {badgeColor && (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full ring-1 ring-[var(--orange-page-bg)]"
            style={{ backgroundColor: badgeColor }}
          />
        )}
      </button>
    );
  },
);
OrangeIconButton.displayName = 'OrangeIconButton';

export interface OrangeHotCornerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  emphasized?: boolean;
}

/**
 * Duo 右下角 54px 圆形热区按钮。
 */
export const OrangeHotCornerButton = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeHotCornerButtonProps>(
  ({ emphasized = false, className, type = 'button', children, ...props }, ref) => {
    if (emphasized) {
      return (
        <button
          ref={ref}
          type={type}
          className={cn(
            'orange-press-fab inline-flex h-[54px] w-[54px] shrink-0 select-none items-center justify-center rounded-full',
            'bg-[var(--orange-primary)] text-[var(--orange-on-primary)] shadow-[0_10px_28px_rgba(0,0,0,0.22)]',
            'disabled:pointer-events-none disabled:opacity-45',
            className,
          )}
          {...props}
        >
          {children}
        </button>
      );
    }
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'orange-press-fab inline-flex h-[54px] w-[54px] shrink-0 select-none items-center justify-center rounded-full',
          'disabled:pointer-events-none disabled:opacity-45',
          className,
        )}
        {...props}
      >
        <OrangeGlassSurface
          level="L1"
          interactiveLight
          className="flex h-full w-full items-center justify-center rounded-full text-[var(--orange-text-primary)]"
        >
          {children}
        </OrangeGlassSurface>
      </button>
    );
  },
);
OrangeHotCornerButton.displayName = 'OrangeHotCornerButton';
