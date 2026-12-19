import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeCheckbox, OrangeSlider, OrangeSwitch } from './OrangeControls.js';
import { OrangeSelect, type OrangeSelectOption } from './OrangeMenus.js';

export interface OrangePreferenceGroupProps {
  title?: string;
  footer?: string;
  role?: React.AriaRole;
  children: React.ReactNode;
  className?: string;
}

/**
 * 分组设置容器（对齐 Android `orange-preference`）。
 */
export function OrangePreferenceGroup({
  title,
  footer,
  role,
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
      <div
        role={role}
        aria-label={role ? title : undefined}
        className="divide-y divide-[var(--orange-divider)] rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]"
      >
        {children}
      </div>
      {footer && (
        <p className="px-2 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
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
  disabled?: boolean;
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
  disabled = false,
  trailing,
  className,
}: OrangePreferenceItemProps) {
  const hasValue = value !== undefined && value !== null && value !== '';
  const interactive = Boolean(onClick) && !disabled;

  const rowClass = cn(
    'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left',
    'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
    disabled && 'cursor-not-allowed opacity-45',
    className,
  );

  // Split interactive area from trailing control so we never nest <button> inside <button>
  if (onClick && trailing) {
    return (
      <div className={rowClass}>
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={cn(
            'flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-offset-[-2px]',
            interactive ? 'cursor-pointer' : 'cursor-not-allowed',
          )}
        >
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
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {hasValue && (
            <span className="text-[13px] tabular-nums text-[var(--orange-text-secondary)]">
              {value}
            </span>
          )}
          {trailing}
          {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
        </div>
      </div>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={cn(
          rowClass,
          'focus-visible:outline-offset-[-2px]',
          interactive && 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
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
          {hasValue && (
            <span className="text-[13px] tabular-nums text-[var(--orange-text-secondary)]">
              {value}
            </span>
          )}
          {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
        </div>
      </button>
    );
  }

  return (
    <div className={rowClass}>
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
        {hasValue && (
          <span className="text-[13px] tabular-nums text-[var(--orange-text-secondary)]">
            {value}
          </span>
        )}
        {trailing}
        {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
      </div>
    </div>
  );
}

export interface OrangePreferenceSwitchProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function OrangePreferenceSwitch({
  title,
  summary,
  icon,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: OrangePreferenceSwitchProps) {
  return (
    <OrangePreferenceItem
      title={title}
      summary={summary}
      icon={icon}
      disabled={disabled}
      showChevron={false}
      onClick={() => {
        if (!disabled) onCheckedChange(!checked);
      }}
      className={className}
      trailing={
        <OrangeSwitch
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          aria-label={title}
          className="disabled:opacity-100"
        />
      }
    />
  );
}

export interface OrangePreferenceSliderProps {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  value: number;
  onValueChange: (val: number) => void;
  onValueCommit?: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  className?: string;
}

export function OrangePreferenceSlider({
  title,
  summary,
  icon,
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  disabled = false,
  className,
}: OrangePreferenceSliderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
        'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
        disabled && 'opacity-45',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[15px] font-medium">
        <span className="flex min-w-0 items-center gap-2 text-[var(--orange-text-primary)]">
          {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
          <span className="truncate">{title}</span>
        </span>
        <span className="shrink-0 text-[13px] tabular-nums text-[var(--orange-primary)]">
          {value}
          {unit}
        </span>
      </div>
      {summary && (
        <p className="text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">{summary}</p>
      )}
      <OrangeSlider
        value={value}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={title}
        className={disabled ? 'opacity-100' : undefined}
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
  className?: string;
}

export function OrangePreferenceCheckbox({
  title,
  summary,
  icon,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: OrangePreferenceCheckboxProps) {
  const controlId = React.useId();
  return (
    <label
      htmlFor={controlId}
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left select-none',
        'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
        disabled
          ? 'cursor-not-allowed opacity-45'
          : 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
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
      <OrangeCheckbox
        id={controlId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={disabled ? 'opacity-100' : undefined}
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
  className?: string;
}

export function OrangePreferenceRadio({
  title,
  summary,
  icon,
  selected,
  onSelect,
  disabled = false,
  className,
}: OrangePreferenceRadioProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left focus-visible:outline-offset-[-2px]',
        'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
        'disabled:cursor-not-allowed disabled:opacity-45',
        !disabled && 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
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
  className?: string;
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
  className,
}: OrangePreferenceSelectProps) {
  return (
    <div
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
        'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
        disabled && 'opacity-45 pointer-events-none',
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
      <OrangeSelect
        value={value}
        onValueChange={onValueChange}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={title}
        className="w-auto min-w-[116px] max-w-[180px] shrink-0 disabled:opacity-100"
      />
    </div>
  );
}
