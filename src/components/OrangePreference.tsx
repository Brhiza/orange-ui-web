import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeCheckbox, OrangeSlider, OrangeSwitch } from './OrangeControls.js';
import { OrangeSelect, type OrangeSelectOption } from './OrangeMenus.js';

export interface OrangePreferenceGroupProps {
  title?: string;
  footer?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * 分组设置容器（对齐 Android `orange-preference`）。
 */
export function OrangePreferenceGroup({
  title,
  footer,
  children,
  className,
}: OrangePreferenceGroupProps) {
  return (
    <section className={cn('flex flex-col gap-2', className)}>
      {title && (
        <h3 className="px-2 text-[12px] font-medium text-[var(--orange-text-secondary)]">
          {title}
        </h3>
      )}
      <div className="divide-y divide-[var(--orange-divider)] overflow-hidden rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] dark:border-white/[0.06]">
        {children}
      </div>
      {footer && (
        <p className="px-2 text-[12px] leading-[17px] text-[var(--orange-text-tertiary)]">
          {footer}
        </p>
      )}
    </section>
  );
}

export interface OrangePreferenceItemProps {
  title: string;
  summary?: string;
  value?: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
  showChevron?: boolean;
  trailing?: React.ReactNode;
  className?: string;
}

export function OrangePreferenceItem({
  title,
  summary,
  value,
  icon,
  onClick,
  showChevron = Boolean(onClick),
  trailing,
  className,
}: OrangePreferenceItemProps) {
  const interactive = Boolean(onClick);
  const Tag = interactive ? 'button' : 'div';
  return (
    <Tag
      {...(interactive ? { type: 'button' as const, onClick } : {})}
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left',
        interactive && 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-medium leading-[21px] text-[var(--orange-text-primary)]">
            {title}
          </div>
          {summary && (
            <div className="mt-0.5 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
              {summary}
            </div>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {value && (
          <span className="text-[13px] text-[var(--orange-text-secondary)]">{value}</span>
        )}
        {trailing}
        {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" />}
      </div>
    </Tag>
  );
}

export interface OrangePreferenceSwitchProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function OrangePreferenceSwitch({
  title,
  summary,
  icon,
  checked,
  onCheckedChange,
}: OrangePreferenceSwitchProps) {
  return (
    <OrangePreferenceItem
      title={title}
      summary={summary}
      icon={icon}
      showChevron={false}
      trailing={
        <OrangeSwitch checked={checked} onCheckedChange={onCheckedChange} aria-label={title} />
      }
    />
  );
}

export interface OrangePreferenceSliderProps {
  title: string;
  value: number;
  onValueChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export function OrangePreferenceSlider({
  title,
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
}: OrangePreferenceSliderProps) {
  return (
    <div className="flex flex-col gap-2 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]">
      <div className="flex items-center justify-between text-[15px] font-medium">
        <span className="text-[var(--orange-text-primary)]">{title}</span>
        <span className="text-[13px] text-[var(--orange-primary)]">
          {value}
          {unit}
        </span>
      </div>
      <OrangeSlider
        value={value}
        onValueChange={onValueChange}
        min={min}
        max={max}
        step={step}
        aria-label={title}
      />
    </div>
  );
}

export interface OrangePreferenceCheckboxProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function OrangePreferenceCheckbox({
  title,
  summary,
  icon,
  checked,
  onCheckedChange,
  disabled = false,
}: OrangePreferenceCheckboxProps) {
  const controlId = React.useId();
  return (
    <label
      htmlFor={controlId}
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left select-none',
        disabled
          ? 'cursor-not-allowed opacity-45'
          : 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-medium leading-[21px] text-[var(--orange-text-primary)]">
            {title}
          </div>
          {summary && (
            <div className="mt-0.5 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
              {summary}
            </div>
          )}
        </div>
      </div>
      <OrangeCheckbox
        id={controlId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </label>
  );
}

export interface OrangePreferenceRadioProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

export function OrangePreferenceRadio({
  title,
  summary,
  icon,
  selected,
  onSelect,
  disabled = false,
}: OrangePreferenceRadioProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left',
        'disabled:cursor-not-allowed disabled:opacity-45',
        !disabled && 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-medium leading-[21px] text-[var(--orange-text-primary)]">
            {title}
          </div>
          {summary && (
            <div className="mt-0.5 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
              {summary}
            </div>
          )}
        </div>
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors',
          selected
            ? 'border-[var(--orange-primary)]'
            : 'border-[var(--orange-checkbox-frame)]',
        )}
      >
        <span
          className={cn(
            'h-2.5 w-2.5 rounded-full bg-[var(--orange-primary)] transition-transform duration-150',
            selected ? 'scale-100' : 'scale-0',
          )}
        />
      </span>
    </button>
  );
}

export interface OrangePreferenceSelectProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeSelectOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function OrangePreferenceSelect({
  title,
  summary,
  icon,
  value,
  onValueChange,
  options,
  placeholder,
  disabled = false,
}: OrangePreferenceSelectProps) {
  return (
    <div
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
        disabled && 'opacity-45 pointer-events-none',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-medium leading-[21px] text-[var(--orange-text-primary)]">
            {title}
          </div>
          {summary && (
            <div className="mt-0.5 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
              {summary}
            </div>
          )}
        </div>
      </div>
      <OrangeSelect
        value={value}
        onValueChange={onValueChange}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={title}
        className="min-w-[128px] max-w-[180px] shrink-0"
      />
    </div>
  );
}
