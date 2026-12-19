import React from 'react';
import { ChevronDown, Loader2, RotateCcw, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { OrangeSlider } from './OrangeControls.js';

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
export const OrangeChip = React.forwardRef<HTMLButtonElement, OrangeChipProps>(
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
    const toneClass = selected
      ? variant === 'solid'
        ? 'border-transparent bg-[var(--orange-primary)] font-semibold text-[var(--orange-on-primary)]'
        : 'border-[var(--orange-primary)]/70 bg-[var(--orange-primary)]/14 font-semibold text-[var(--orange-primary)]'
      : 'border-[var(--orange-divider)] bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]';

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
            'inline-flex shrink-0 items-center border font-medium whitespace-nowrap select-none overflow-hidden',
            disabled && 'pointer-events-none opacity-45',
            CHIP_SIZE[size],
            'pr-1',
            toneClass,
            className,
          )}
        >
          <button
            ref={ref}
            type={type}
            disabled={disabled}
            aria-pressed={onClick ? selected : undefined}
            onClick={onClick}
            className={cn(
              'inline-flex h-full min-w-0 items-center gap-1.5 pr-1',
              onClick ? 'cursor-pointer' : 'cursor-default',
            )}
            {...props}
          >
            {innerContent}
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label={dismissLabel ?? `移除${label}`}
            onClick={onDismiss}
            className="orange-hit-expand flex h-4 w-4 shrink-0 items-center justify-center rounded-full opacity-70 hover:bg-black/10 hover:opacity-100"
          >
            <X className="h-2.5 w-2.5" aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        aria-pressed={selected}
        onClick={onClick}
        className={cn(
          'orange-press-toolbar inline-flex shrink-0 items-center justify-center gap-1.5 border font-medium whitespace-nowrap select-none',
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
export function OrangeSplitButton({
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
  secondaryLabel = '更多选项',
  secondaryIcon,
  className,
}: OrangeSplitButtonProps) {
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
        aria-label={secondaryLabel}
        onClick={onSecondaryClick}
        className="inline-flex h-full items-center justify-center pl-1.5 pr-2 transition-colors hover:bg-black/10 disabled:pointer-events-none disabled:opacity-60"
      >
        {secondaryIcon ?? <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
    </div>
  );
}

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
export const OrangeHudPill = React.forwardRef<HTMLElement, OrangeHudPillProps>(
  ({ children, onClick, useGlass = true, selected = false, iconOnly = false, disabled = false, className, ...props }, ref) => {
    const surfaceInner = cn(
      'inline-flex h-7 items-center justify-center gap-1.5 rounded-full text-[11px] font-medium',
      iconOnly ? 'w-7 px-0' : 'px-2.5',
      selected
        ? 'text-[var(--orange-primary)] ring-1 ring-[var(--orange-primary)]/50'
        : 'text-[var(--orange-text-primary)]',
      !onClick && className,
    );
    if (onClick) {
      return (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          disabled={disabled}
          aria-pressed={props['aria-pressed'] ?? (selected ? true : undefined)}
          onClick={onClick}
          className={cn(
            'orange-press-toolbar inline-flex rounded-full disabled:pointer-events-none disabled:opacity-45',
            className,
          )}
          {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        >
          <OrangeGlassSurface
            level="L2"
            tier={useGlass ? 'real' : 'off'}
            className={cn(
              'inline-flex h-7 items-center justify-center gap-1.5 rounded-full text-[11px] font-medium',
              iconOnly ? 'w-7 px-0' : 'px-2.5',
              selected
                ? 'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)] ring-1 ring-[var(--orange-primary)]/50'
                : 'text-[var(--orange-text-primary)]',
            )}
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
        className={surfaceInner}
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
          {cancelLabel}
        </button>
      )}
    </OrangeGlassSurface>
  );
}

export interface OrangeLabeledSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  detentFraction?: number;
  trackGradient?: string;
  formatValue?: (v: number) => string;
  /** 将用户输入文本解析为原始参数值；未提供时：无 formatValue 且量程 <= 4 按百分数除以 100，其余按浮点直接解析。 */
  parseValue?: (raw: string) => number | null;
  /** 是否允许点击数值直接输入与悬停滚轮微调（默认 true）。 */
  enableNumericInput?: boolean;
  onChange: (v: number) => void;
  onCommit?: (v: number) => void;
  layout?: 'stacked' | 'inline';
  disabled?: boolean;
  className?: string;
}

function getDecimalPrecision(n: number): number {
  const s = String(n);
  const idx = s.indexOf('.');
  return idx >= 0 ? s.length - idx - 1 : 0;
}

function clampAndStepValue(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, raw));
  if (step > 0 && Number.isFinite(step)) {
    const snapped = Math.round((clamped - min) / step) * step + min;
    const prec = Math.max(getDecimalPrecision(step), getDecimalPrecision(min));
    return Math.min(max, Math.max(min, Number(snapped.toFixed(prec))));
  }
  return clamped;
}

/**
 * 暗房参数复合滑块（内置 `stacked`/`inline` 排版、双击与按钮复位、非默认高亮、点击输入、悬停滚轮微调与中点磁吸）。
 */
export function OrangeLabeledSlider({
  label,
  value,
  min,
  max,
  step = 0.01,
  defaultValue = 0,
  detentFraction = 0.04,
  trackGradient,
  formatValue,
  parseValue,
  enableNumericInput = true,
  onChange,
  onCommit,
  layout = 'stacked',
  disabled = false,
  className,
}: OrangeLabeledSliderProps) {
  const display = formatValue
    ? formatValue(value)
    : Math.abs(max - min) <= 4
      ? `${value > 0 && min < 0 ? '+' : ''}${Math.round(value * 100)}`
      : `${Math.round(value)}`;
  const hasZeroCenter = min < 0 && max > 0;
  const isModified = Math.abs(value - defaultValue) > Math.max(step * 0.5, 0.004);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const valuePillRef = React.useRef<HTMLElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const wheelCommitTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const startValueRef = React.useRef(value);
  const closedByKeyRef = React.useRef(false);
  const latestRef = React.useRef({
    value,
    min,
    max,
    step,
    disabled,
    editing,
    onChange,
    onCommit,
  });
  latestRef.current = { value, min, max, step, disabled, editing, onChange, onCommit };

  const formatDraft = (v: number): string => {
    if (parseValue) {
      return formatValue
        ? formatValue(v).replace(/^\+/, '').replace(/\s*(ev|%)$/i, '').trim()
        : String(Number(v.toFixed(Math.max(2, getDecimalPrecision(step)))));
    }
    if (!formatValue && Math.abs(max - min) <= 4) {
      return String(Math.round(v * 100));
    }
    if (formatValue) {
      const stripped = formatValue(v).replace(/^\+/, '').replace(/\s*(ev|%)$/i, '').trim();
      if (/^-?\d+(\.\d+)?$/.test(stripped)) return stripped;
    }
    return String(Number(v.toFixed(getDecimalPrecision(step))));
  };

  const parseDraft = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (parseValue) {
      const parsed = parseValue(trimmed);
      return parsed !== null && Number.isFinite(parsed) ? parsed : null;
    }
    const cleaned = trimmed.replace(/\s*(ev|%)$/i, '');
    const parsed = Number.parseFloat(cleaned);
    if (!Number.isFinite(parsed)) return null;
    if (!formatValue && Math.abs(max - min) <= 4) {
      return parsed / 100;
    }
    return parsed;
  };

  const reset = () => {
    if (disabled) return;
    setEditing(false);
    onChange(defaultValue);
    onCommit?.(defaultValue);
  };

  const openEditor = () => {
    if (disabled || !enableNumericInput) return;
    startValueRef.current = value;
    closedByKeyRef.current = false;
    setDraft(formatDraft(value));
    setEditing(true);
  };

  const commitDraft = () => {
    const parsed = parseDraft(draft);
    setEditing(false);
    if (parsed === null) return;
    const next = clampAndStepValue(parsed, min, max, step);
    onChange(next);
    onCommit?.(next);
  };

  const cancelDraft = () => {
    closedByKeyRef.current = true;
    setEditing(false);
    if (Math.abs(latestRef.current.value - startValueRef.current) > 1e-6) {
      onChange(startValueRef.current);
    }
  };

  React.useEffect(() => {
    if (!editing) return;
    const input = inputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, [editing]);

  React.useEffect(() => {
    if (!enableNumericInput || editing) return;
    const el = valuePillRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      const cur = latestRef.current;
      if (cur.disabled || cur.editing) return;
      e.preventDefault();
      e.stopPropagation();
      const range = Math.abs(cur.max - cur.min);
      const baseStep = !e.shiftKey && range <= 4 && cur.step <= 0.01 ? cur.step * 5 : cur.step;
      const delta = e.deltaY < 0 ? baseStep : -baseStep;
      const next = clampAndStepValue(cur.value + delta, cur.min, cur.max, cur.step);
      if (Math.abs(next - cur.value) > 1e-7) {
        cur.onChange(next);
        if (wheelCommitTimerRef.current) clearTimeout(wheelCommitTimerRef.current);
        wheelCommitTimerRef.current = setTimeout(() => {
          wheelCommitTimerRef.current = null;
          latestRef.current.onCommit?.(next);
        }, 250);
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, [enableNumericInput, editing, layout]);

  React.useEffect(() => {
    return () => {
      if (wheelCommitTimerRef.current) {
        clearTimeout(wheelCommitTimerRef.current);
        wheelCommitTimerRef.current = null;
      }
    };
  }, []);

  const renderValueControl = (extraClass?: string) => {
    if (enableNumericInput && editing) {
      return (
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          aria-label={`输入${label}数值`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            if (closedByKeyRef.current) {
              closedByKeyRef.current = false;
              return;
            }
            commitDraft();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              closedByKeyRef.current = true;
              commitDraft();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              cancelDraft();
            } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const mult = e.shiftKey ? 10 : 1;
              const delta = (e.key === 'ArrowUp' ? 1 : -1) * step * mult;
              const parsed = parseDraft(draft);
              const base = parsed === null ? value : parsed;
              const next = clampAndStepValue(base + delta, min, max, step);
              setDraft(formatDraft(next));
              onChange(next);
            }
          }}
          className={cn(
            'h-5 w-14 rounded-md border border-[var(--orange-primary)] bg-[var(--orange-input-surface)] px-1 text-right text-[11px] font-medium tabular-nums text-[var(--orange-text-primary)] outline-none',
            extraClass,
          )}
        />
      );
    }

    if (enableNumericInput && !disabled) {
      return (
        <button
          ref={valuePillRef as React.RefObject<HTMLButtonElement>}
          type="button"
          onClick={openEditor}
          title="点击输入数值，悬停滚轮微调（按住 Shift 更精细）"
          aria-label={`${label}当前值 ${display}，点击输入`}
          className={cn(
            'cursor-ns-resize rounded px-1 py-0.5 text-right text-[11px] font-medium tabular-nums whitespace-nowrap transition-colors hover:bg-[var(--orange-button-gray-fill)]',
            isModified ? 'text-[var(--orange-primary)]' : 'text-[var(--orange-text-primary)]',
            extraClass,
          )}
        >
          {display}
        </button>
      );
    }

    return (
      <span
        ref={valuePillRef as React.RefObject<HTMLSpanElement>}
        className={cn(
          'text-right text-[11px] font-medium tabular-nums whitespace-nowrap',
          isModified ? 'text-[var(--orange-primary)]' : 'text-[var(--orange-text-primary)]',
          extraClass,
        )}
      >
        {display}
      </span>
    );
  };

  const sliderNode = (
    <OrangeSlider
      value={value}
      onValueChange={onChange}
      onValueCommit={onCommit}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      bipolarCenter={hasZeroCenter ? 0 : undefined}
      detentFraction={detentFraction}
      onDoubleClickReset={reset}
      trackGradient={trackGradient}
      compact
      aria-label={label}
    />
  );

  if (layout === 'inline') {
    return (
      <div className={cn('flex h-8 select-none items-center gap-2', disabled && 'opacity-45', className)}>
        <button
          type="button"
          onDoubleClick={reset}
          title="双击重置"
          className={cn(
            'w-[62px] shrink-0 truncate text-left text-[11px] transition-colors',
            isModified
              ? 'font-medium text-[var(--orange-primary)]'
              : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
          )}
        >
          {label}
        </button>
        <div className="min-w-0 flex-1">{sliderNode}</div>
        <div className="flex min-w-[70px] shrink-0 items-center justify-end gap-0.5">
          {renderValueControl()}
          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
            {isModified && !disabled && (
              <button
                type="button"
                onClick={reset}
                title="复位默认值"
                aria-label={`复位${label}`}
                className="orange-press-toolbar rounded-full p-0.5 text-[var(--orange-text-tertiary)] hover:text-[var(--orange-primary)] transition-colors"
              >
                <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            )}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('select-none py-1', disabled && 'opacity-45', className)}>
      <div className="mb-1 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onDoubleClick={reset}
            title="双击重置"
            className={cn(
              'transition-colors',
              isModified
                ? 'font-medium text-[var(--orange-primary)]'
                : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
            )}
          >
            {label}
          </button>
          {isModified && !disabled && (
            <button
              type="button"
              onClick={reset}
              title="复位默认值"
              aria-label={`复位${label}`}
              className="orange-press-toolbar rounded-full p-0.5 text-[var(--orange-text-tertiary)] hover:text-[var(--orange-primary)] transition-colors"
            >
              <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
          )}
        </div>
        {renderValueControl('text-xs')}
      </div>
      {sliderNode}
    </div>
  );
}
