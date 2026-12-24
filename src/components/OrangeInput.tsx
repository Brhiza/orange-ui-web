import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from './cn.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useControllableState, useFormReset } from './useControllableState.js';
import { useOrangeField } from './OrangeField.js';

export interface OrangeTextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size' | 'value' | 'defaultValue'> {
  label?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  error?: string;
  clearable?: boolean;
  size?: 'xs' | 'sm' | 'md';
  bordered?: boolean;
}

export const OrangeTextField = /*#__PURE__*/ React.forwardRef<HTMLInputElement, OrangeTextFieldProps>(
  (
    {
      label,
      value,
      defaultValue = '',
      onChange,
      error,
      clearable = true,
      size = 'md',
      bordered = false,
      id,
      className,
      disabled,
      readOnly,
      required,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const initialDefaultRef = useRef(defaultValue);
    const [currentValue, setCurrentValue] = useControllableState({
      value,
      defaultValue,
      onChange,
    });
    const autoId = React.useId();
    const inputId = id ?? field?.id ?? autoId;
    const errorId = `${inputId}-error`;
    const resolvedDisabled = disabled ?? field?.disabled;
    const resolvedRequired = required ?? field?.required;
    const isInvalid = Boolean(error) || Boolean(field?.invalid);
    const resolvedAriaInvalid = error
      ? true
      : ariaInvalid ?? (field?.invalid ? true : undefined);
    const describedBy =
      [field?.describedBy, ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') ||
      undefined;
    const localRef = useRef<HTMLInputElement | null>(null);
    useFormReset(localRef, () => {
      if (value === undefined) setCurrentValue(initialDefaultRef.current);
    });
    const safeValue = currentValue ?? '';

    const setRef = (el: HTMLInputElement | null) => {
      localRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    return (
      <div className={cn('flex flex-col gap-1.5', className)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-[12px] font-medium text-[var(--orange-text-secondary)]"
          >
            {label}
          </label>
        )}
        <div
          className={cn(
            'flex items-center gap-2 border transition-colors',
            size === 'xs'
              ? 'h-[var(--orange-control-h-xs)] rounded-[10px] px-2.5'
              : size === 'sm'
                ? 'h-[var(--orange-control-h-sm)] rounded-[11px] px-[var(--orange-control-px-sm)]'
                : 'h-[var(--orange-control-h-md)] rounded-[12px] px-[var(--orange-control-px-md)]',
            'bg-[var(--orange-input-surface)]',
            resolvedDisabled && 'cursor-not-allowed opacity-45',
            isInvalid
              ? 'border-[var(--orange-destructive)] focus-within:ring-2 focus-within:ring-[var(--orange-destructive)]/25'
              : bordered
                ? 'border-[var(--orange-divider)] focus-within:border-[var(--orange-primary)] focus-within:ring-2 focus-within:ring-[var(--orange-primary)]/20'
                : 'border-transparent focus-within:border-[var(--orange-primary)] focus-within:ring-2 focus-within:ring-[var(--orange-primary)]/20',
          )}
        >
          <input
            ref={setRef}
            id={inputId}
            value={safeValue}
            disabled={resolvedDisabled}
            readOnly={readOnly}
            required={resolvedRequired}
            aria-invalid={resolvedAriaInvalid}
            aria-describedby={describedBy}
            onChange={(e) => setCurrentValue(e.target.value)}
            className={cn(
              'w-full min-w-0 bg-transparent text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none disabled:cursor-not-allowed',
              size === 'xs' ? 'text-[12px]' : size === 'sm' ? 'text-[13px]' : 'text-[15px]',
            )}
            {...props}
          />
          {clearable && safeValue.length > 0 && !resolvedDisabled && !readOnly && (
            <button
              type="button"
              aria-label={locale.common.clear}
              onClick={() => {
                setCurrentValue('');
                localRef.current?.focus();
              }}
              className="orange-hit-expand flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--orange-text-tertiary)]/30 text-[var(--orange-text-primary)] hover:bg-[var(--orange-text-tertiary)]/50"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
        {error && (
          <span id={errorId} role="alert" className="text-[12px] text-[var(--orange-destructive)]">
            {error}
          </span>
        )}
      </div>
    );
  },
);
OrangeTextField.displayName = 'OrangeTextField';

export interface OrangeSearchBarProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size' | 'type' | 'value' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  shortcutHint?: string;
  size?: 'xs' | 'sm' | 'md';
  bordered?: boolean;
  className?: string;
}

export const OrangeSearchBar = /*#__PURE__*/ React.forwardRef<HTMLInputElement, OrangeSearchBarProps>(
  (
    {
      value,
      defaultValue = '',
      onChange,
      onClear,
      placeholder,
      shortcutHint,
      size = 'md',
      bordered = false,
      id,
      disabled,
      readOnly,
      required,
      className,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const initialDefaultRef = useRef(defaultValue);
    const [currentValue, setCurrentValue] = useControllableState({
      value,
      defaultValue,
      onChange,
    });
    const resolvedPlaceholder = placeholder ?? locale.common.search;
    const resolvedDisabled = disabled ?? field?.disabled;
    const resolvedRequired = required ?? field?.required;
    const resolvedId = id ?? field?.id;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedAriaInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const localRef = useRef<HTMLInputElement | null>(null);
    useFormReset(localRef, () => {
      if (value === undefined) setCurrentValue(initialDefaultRef.current);
    });
    const safeValue = currentValue ?? '';

    const setRef = (el: HTMLInputElement | null) => {
      localRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    return (
      <div
        className={cn(
          'flex min-w-0 items-center gap-2 rounded-full bg-[var(--orange-input-surface)] transition-colors',
          size === 'xs'
            ? 'h-[var(--orange-control-h-xs)] px-2.5'
            : size === 'sm'
              ? 'h-[var(--orange-control-h-sm)] px-[var(--orange-control-px-sm)]'
              : 'h-[var(--orange-control-h-md)] px-[var(--orange-control-px-md)]',
          field?.invalid
            ? 'border border-[var(--orange-destructive)] focus-within:ring-2 focus-within:ring-[var(--orange-destructive)]/25'
            : bordered
              ? 'border border-[var(--orange-divider)] focus-within:border-[var(--orange-primary)] focus-within:ring-2 focus-within:ring-[var(--orange-primary)]/20'
              : 'border border-transparent focus-within:border-[var(--orange-primary)] focus-within:ring-2 focus-within:ring-[var(--orange-primary)]/20',
          resolvedDisabled && 'cursor-not-allowed opacity-45',
          className,
        )}
      >
        <Search className={cn('shrink-0 text-[var(--orange-text-secondary)]', size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4')} aria-hidden="true" />
        <input
          ref={setRef}
          id={resolvedId}
          type="search"
          value={safeValue}
          disabled={resolvedDisabled}
          readOnly={readOnly}
          required={resolvedRequired}
          aria-describedby={describedBy}
          aria-invalid={resolvedAriaInvalid}
          onChange={(e) => setCurrentValue(e.target.value)}
          placeholder={resolvedPlaceholder}
          aria-label={ariaLabel ?? (field ? undefined : resolvedPlaceholder)}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none disabled:cursor-not-allowed',
            '[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden',
            size === 'xs' ? 'text-[12px]' : size === 'sm' ? 'text-[13px]' : 'text-[14px]',
          )}
          {...props}
        />
        {safeValue && !resolvedDisabled && !readOnly ? (
          <button
            type="button"
            aria-label={locale.forms.clearSearch}
            onClick={() => {
              setCurrentValue('');
              onClear?.();
              localRef.current?.focus();
            }}
            className="orange-hit-expand flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--orange-text-tertiary)]/30 text-[var(--orange-text-primary)]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : (
          shortcutHint && (
            <kbd className="shrink-0 rounded-md bg-[var(--orange-button-gray-fill)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--orange-text-secondary)]">
              {shortcutHint}
            </kbd>
          )
        )}
      </div>
    );
  },
);
OrangeSearchBar.displayName = 'OrangeSearchBar';
