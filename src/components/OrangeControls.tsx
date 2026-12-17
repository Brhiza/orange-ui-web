import React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as SliderPrimitive from '@radix-ui/react-slider';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { Check } from 'lucide-react';
import { cn } from './cn.js';

export interface OrangeSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  'aria-label'?: string;
  id?: string;
  className?: string;
}

/**
 * OriginOS 7 环形开关（`md`: 50×28px；`sm`: 36×20px 紧凑版）。
 */
export function OrangeSwitch({
  checked,
  onCheckedChange,
  disabled,
  size = 'md',
  className,
  ...props
}: OrangeSwitchProps) {
  const isSm = size === 'sm';
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full border-[1.5px] transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-45',
        isSm ? 'h-[20px] w-[36px]' : 'h-[28px] w-[50px]',
        checked
          ? 'border-[var(--orange-switch-ring-on)] bg-[var(--orange-switch-track-on)]'
          : 'border-[var(--orange-switch-ring-off)] bg-[var(--orange-switch-track-off)]',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block rounded-full shadow-sm transition-transform duration-150',
          isSm ? 'h-[14px] w-[14px]' : 'h-[22px] w-[22px]',
          checked
            ? cn(isSm ? 'translate-x-[17px]' : 'translate-x-[23px]', 'bg-[var(--orange-primary)]')
            : cn(isSm ? 'translate-x-[1.5px]' : 'translate-x-[2px]', 'bg-[var(--orange-switch-thumb)]'),
        )}
      />
    </SwitchPrimitive.Root>
  );
}

/**
 * 双向滑块中心零点磁吸计算。
 */
export function applyBipolarDetent(
  value: number,
  min: number,
  max: number,
  center: number,
  detentFraction = 0.025,
): number {
  const span = max - min;
  if (span <= 0 || detentFraction <= 0) return value;
  const threshold = span * detentFraction;
  return Math.abs(value - center) <= threshold + 1e-6 ? center : value;
}

export interface OrangeSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  bipolarCenter?: number;
  detentFraction?: number;
  onDoubleClickReset?: () => void;
  trackGradient?: string;
  compact?: boolean;
  'aria-label'?: string;
  className?: string;
}

/**
 * OriginOS 7 滑块（支持标准 `8px` 与紧凑暗房模式、双向中点展开、零点磁吸、渐变轨道与松手提交）。
 */
export function OrangeSlider({
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  bipolarCenter,
  detentFraction = 0.025,
  onDoubleClickReset,
  trackGradient,
  compact = false,
  className,
  ...props
}: OrangeSliderProps) {
  const span = Math.max(max - min, 1e-6);
  const hasZeroCenter = bipolarCenter !== undefined && bipolarCenter > min && bipolarCenter < max;
  const centerPct = hasZeroCenter ? ((bipolarCenter - min) / span) * 100 : 0;
  const valuePct = Math.max(0, Math.min(100, ((value - min) / span) * 100));

  const snapIfNeeded = (raw: number) =>
    hasZeroCenter ? applyBipolarDetent(raw, min, max, bipolarCenter, detentFraction) : raw;

  return (
    <SliderPrimitive.Root
      value={[value]}
      onValueChange={(vals) => {
        if (vals[0] !== undefined) onValueChange(snapIfNeeded(vals[0]));
      }}
      onValueCommit={(vals) => {
        if (vals[0] !== undefined) onValueCommit?.(snapIfNeeded(vals[0]));
      }}
      onDoubleClick={disabled ? undefined : onDoubleClickReset}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={cn(
        'relative flex w-full touch-none select-none items-center cursor-pointer',
        compact ? 'h-8 md:h-5' : 'h-7',
        disabled && 'opacity-45 cursor-not-allowed',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        className={cn(
          'relative w-full grow overflow-hidden rounded-full',
          trackGradient
            ? 'h-1.5 border border-black/15 dark:border-white/15'
            : compact
              ? 'h-[3.5px] bg-[var(--orange-slider-track)]'
              : 'h-[8px] bg-[var(--orange-slider-track)]',
        )}
        style={trackGradient ? { background: trackGradient } : undefined}
      >
        {!trackGradient &&
          (hasZeroCenter ? (
            <div
              className="absolute top-0 bottom-0 rounded-full bg-[var(--orange-slider-active)]"
              style={{
                left: `${Math.min(centerPct, valuePct)}%`,
                width: `${Math.abs(valuePct - centerPct)}%`,
              }}
            />
          ) : (
            <SliderPrimitive.Range className="absolute h-full rounded-full bg-[var(--orange-slider-active)]" />
          ))}
      </SliderPrimitive.Track>
      {hasZeroCenter && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1/2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 dark:bg-white/65',
            compact ? 'h-3' : 'h-3.5',
          )}
          style={{ left: `${centerPct}%` }}
        />
      )}
      <SliderPrimitive.Thumb
        className={cn(
          'block rounded-full transition-transform hover:scale-105 active:scale-110',
          compact
            ? 'h-5 w-5 md:h-3.5 md:w-3.5 border-2 border-[var(--orange-primary)] bg-[var(--orange-card-surface)] shadow-sm'
            : 'h-[22px] w-[22px] border border-black/10 bg-[var(--orange-slider-thumb)] shadow-[0_2px_8px_rgba(0,0,0,0.22)]',
        )}
      />
    </SliderPrimitive.Root>
  );
}

export interface OrangeCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function OrangeCheckbox({
  checked,
  onCheckedChange,
  label,
  disabled,
  id,
  className,
}: OrangeCheckboxProps) {
  const autoId = React.useId();
  const controlId = id ?? autoId;
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <CheckboxPrimitive.Root
        id={controlId}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        disabled={disabled}
        className={cn(
          'flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[7px] border-[1.5px] transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-45',
          checked
            ? 'border-[var(--orange-primary)] bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
            : 'border-[var(--orange-checkbox-frame)] bg-transparent',
        )}
      >
        <CheckboxPrimitive.Indicator>
          <Check className="h-3.5 w-3.5 stroke-[2.6]" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label && (
        <label
          htmlFor={controlId}
          className="cursor-pointer select-none text-[15px] text-[var(--orange-text-primary)]"
        >
          {label}
        </label>
      )}
    </div>
  );
}

export interface OrangeSegmentedTabOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface OrangeSegmentedTabsProps {
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeSegmentedTabOption[];
  size?: 'xs' | 'sm' | 'md';
  accentSelected?: boolean;
  className?: string;
}

const SEG_LIST_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-7 p-[2px]',
  sm: 'h-8 p-[2.5px]',
  md: 'h-[40px] p-[3px]',
};

const SEG_TRIGGER_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'px-2.5 text-[11px]',
  sm: 'px-3 text-[12px]',
  md: 'px-3 py-1.5 text-[13px]',
};

/**
 * 分段胶囊页签（`md`: 40px、`sm`: 32px、`xs`: 28px）。
 */
export function OrangeSegmentedTabs({
  value,
  onValueChange,
  options,
  size = 'md',
  accentSelected = false,
  className,
}: OrangeSegmentedTabsProps) {
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange} className={className}>
      <TabsPrimitive.List
        className={cn(
          'inline-flex w-full items-center rounded-full bg-[var(--orange-input-surface)]',
          SEG_LIST_SIZE[size],
        )}
      >
        {options.map((opt) => (
          <TabsPrimitive.Trigger
            key={opt.value}
            value={opt.value}
            disabled={opt.disabled}
            className={cn(
              'orange-press-button inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-all select-none',
              'disabled:pointer-events-none disabled:opacity-40',
              'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
              SEG_TRIGGER_SIZE[size],
              accentSelected
                ? 'data-[state=active]:bg-[var(--orange-primary)]/16 data-[state=active]:text-[var(--orange-primary)] data-[state=active]:ring-1 data-[state=active]:ring-[var(--orange-primary)]/45 data-[state=active]:font-semibold'
                : 'data-[state=active]:bg-[var(--orange-card-surface)] data-[state=active]:text-[var(--orange-text-primary)] data-[state=active]:shadow-sm',
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
