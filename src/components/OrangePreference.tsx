import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeCheckbox, OrangeSlider, OrangeSwitch } from './OrangeControls.js';
import { OrangeSelect, type OrangeSelectOption } from './OrangeMenus.js';

interface RadioEntry {
  selected: boolean;
  disabled: boolean;
}

interface PreferenceRadioGroupCtxValue {
  register: (id: string, entry: RadioEntry) => () => void;
  hasSelection: boolean;
  firstEnabledId: string | null;
}

const PreferenceRadioGroupContext = createContext<PreferenceRadioGroupCtxValue | null>(null);

export interface OrangePreferenceGroupProps extends React.HTMLAttributes<HTMLElement> {
  title?: string;
  footer?: string;
  role?: React.AriaRole;
  children: React.ReactNode;
}

/**
 * 分组设置容器（对齐 Android `orange-preference`）。
 */
export const OrangePreferenceGroup = /*#__PURE__*/ React.forwardRef<HTMLElement, OrangePreferenceGroupProps>(
  ({ title, footer, role, children, className, ...props }, ref) => {
    const [entries, setEntries] = useState<Array<{ id: string; selected: boolean; disabled: boolean }>>([]);
    const isRadioGroup = role === 'radiogroup';

    const register = useCallback((id: string, entry: RadioEntry) => {
      setEntries((prev) => {
        const idx = prev.findIndex((item) => item.id === id);
        if (idx >= 0) {
          if (prev[idx].selected === entry.selected && prev[idx].disabled === entry.disabled) {
            return prev;
          }
          const next = [...prev];
          next[idx] = { id, ...entry };
          return next;
        }
        return [...prev, { id, ...entry }];
      });
      return () => {
        setEntries((prev) => prev.filter((item) => item.id !== id));
      };
    }, []);

    const radioCtx = useMemo<PreferenceRadioGroupCtxValue | null>(() => {
      if (!isRadioGroup) return null;
      const hasSelection = entries.some((e) => e.selected && !e.disabled);
      const firstEnabledId = entries.find((e) => !e.disabled)?.id ?? null;
      return { register, hasSelection, firstEnabledId };
    }, [isRadioGroup, entries, register]);

    const body = (
      <div
        role={role}
        aria-label={role ? title : undefined}
        className="divide-y divide-[var(--orange-divider)] rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]"
      >
        {children}
      </div>
    );

    return (
      <section ref={ref} className={cn('flex flex-col gap-2', className)} {...props}>
        {title && (
          <h3 className="px-2 text-[12px] font-medium text-[var(--orange-text-secondary)]">
            {title}
          </h3>
        )}
        {radioCtx ? (
          <PreferenceRadioGroupContext.Provider value={radioCtx}>
            {body}
          </PreferenceRadioGroupContext.Provider>
        ) : (
          body
        )}
        {footer && (
          <p className="px-2 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
            {footer}
          </p>
        )}
      </section>
    );
  },
);
OrangePreferenceGroup.displayName = 'OrangePreferenceGroup';

export interface OrangePreferenceItemProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onClick' | 'title'> {
  title: string;
  summary?: string;
  value?: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
  showChevron?: boolean;
  disabled?: boolean;
  trailing?: React.ReactNode;
}

export const OrangePreferenceItem = /*#__PURE__*/ React.forwardRef<HTMLElement, OrangePreferenceItemProps>(
  (
    {
      title,
      summary,
      value,
      icon,
      onClick,
      showChevron = Boolean(onClick),
      disabled = false,
      trailing,
      className,
      ...props
    },
    ref,
  ) => {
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
        <div
          ref={ref as React.Ref<HTMLDivElement>}
          className={rowClass}
          {...(props as React.HTMLAttributes<HTMLDivElement>)}
        >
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
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={cn(
            rowClass,
            'focus-visible:outline-offset-[-2px]',
            interactive && 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
          )}
          {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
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
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        className={rowClass}
        {...(props as React.HTMLAttributes<HTMLDivElement>)}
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
          {trailing}
          {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
        </div>
      </div>
    );
  },
);
OrangePreferenceItem.displayName = 'OrangePreferenceItem';

export interface OrangePreferenceSwitchProps
  extends Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'title'> {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const OrangePreferenceSwitch = /*#__PURE__*/ React.forwardRef<HTMLLabelElement, OrangePreferenceSwitchProps>(
  ({ title, summary, icon, checked, onCheckedChange, disabled = false, className, ...props }, ref) => {
    const controlId = useId();
    const summaryId = `${controlId}-summary`;
    return (
      <label
        ref={ref}
        htmlFor={controlId}
        className={cn(
          'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left select-none',
          'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
          disabled
            ? 'cursor-not-allowed opacity-45'
            : 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
          className,
        )}
        {...props}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-medium leading-[21px] text-[var(--orange-text-primary)]">
              {title}
            </div>
            {summary && (
              <div id={summaryId} className="mt-0.5 text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
                {summary}
              </div>
            )}
          </div>
        </div>
        <OrangeSwitch
          id={controlId}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          aria-label={title}
          aria-describedby={summary ? summaryId : undefined}
          className={disabled ? 'opacity-100' : undefined}
        />
      </label>
    );
  },
);
OrangePreferenceSwitch.displayName = 'OrangePreferenceSwitch';

export interface OrangePreferenceSliderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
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
}

export const OrangePreferenceSlider = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangePreferenceSliderProps>(
  (
    {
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
      ...props
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col gap-2 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
          'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
          disabled && 'opacity-45',
          className,
        )}
        {...props}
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
  },
);
OrangePreferenceSlider.displayName = 'OrangePreferenceSlider';

export interface OrangePreferenceCheckboxProps
  extends Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'title'> {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const OrangePreferenceCheckbox = /*#__PURE__*/ React.forwardRef<HTMLLabelElement, OrangePreferenceCheckboxProps>(
  ({ title, summary, icon, checked, onCheckedChange, disabled = false, className, ...props }, ref) => {
    const controlId = useId();
    return (
      <label
        ref={ref}
        htmlFor={controlId}
        className={cn(
          'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left select-none',
          'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
          disabled
            ? 'cursor-not-allowed opacity-45'
            : 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
          className,
        )}
        {...props}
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
  },
);
OrangePreferenceCheckbox.displayName = 'OrangePreferenceCheckbox';

export interface OrangePreferenceRadioProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'onSelect'> {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

export const OrangePreferenceRadio = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangePreferenceRadioProps>(
  (
    {
      title,
      summary,
      icon,
      selected,
      onSelect,
      disabled = false,
      className,
      tabIndex,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const radioId = useId();
    const groupCtx = useContext(PreferenceRadioGroupContext);

    useEffect(() => {
      if (!groupCtx) return;
      return groupCtx.register(radioId, { selected, disabled });
    }, [groupCtx, radioId, selected, disabled]);

    const rovingTabIndex =
      tabIndex !== undefined
        ? tabIndex
        : disabled
          ? -1
          : !groupCtx
            ? 0
            : selected || (!groupCtx.hasSelection && groupCtx.firstEnabledId === radioId)
              ? 0
              : -1;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;
      if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
        return;
      }
      const groupEl = e.currentTarget.closest('[role="radiogroup"]');
      if (!groupEl) return;
      const radios = Array.from(
        groupEl.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'),
      );
      const currentIdx = radios.indexOf(e.currentTarget);
      if (currentIdx < 0 || radios.length === 0) return;

      let nextIdx = currentIdx;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        nextIdx = (currentIdx + 1) % radios.length;
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        nextIdx = (currentIdx - 1 + radios.length) % radios.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = radios.length - 1;
      }
      if (nextIdx !== currentIdx || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const target = radios[nextIdx];
        target.focus();
        target.click();
      }
    };

    return (
      <button
        ref={ref}
        type="button"
        role="radio"
        aria-checked={selected}
        tabIndex={rovingTabIndex}
        disabled={disabled}
        onClick={onSelect}
        onKeyDown={handleKeyDown}
        className={cn(
          'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left focus-visible:outline-offset-[-2px]',
          'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
          'disabled:cursor-not-allowed disabled:opacity-45',
          !disabled && 'cursor-pointer transition-colors hover:bg-[var(--orange-button-gray-fill)]',
          className,
        )}
        {...props}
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
  },
);
OrangePreferenceRadio.displayName = 'OrangePreferenceRadio';

export interface OrangePreferenceSelectProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: string;
  summary?: string;
  icon?: React.ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeSelectOption[];
  placeholder?: string;
  disabled?: boolean;
}

export const OrangePreferenceSelect = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangePreferenceSelectProps>(
  ({ title, summary, icon, value, onValueChange, options, placeholder, disabled = false, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)]',
          'first:rounded-t-[calc(var(--orange-radius-card)-1px)] last:rounded-b-[calc(var(--orange-radius-card)-1px)]',
          disabled && 'opacity-45 pointer-events-none',
          className,
        )}
        {...props}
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
  },
);
OrangePreferenceSelect.displayName = 'OrangePreferenceSelect';
