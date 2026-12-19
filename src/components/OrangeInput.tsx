import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from './cn.js';

export interface OrangeTextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  clearable?: boolean;
  size?: 'xs' | 'sm' | 'md';
  bordered?: boolean;
}

export const OrangeTextField = React.forwardRef<HTMLInputElement, OrangeTextFieldProps>(
  (
    {
      label,
      value,
      onChange,
      error,
      clearable = true,
      size = 'md',
      bordered = false,
      id,
      className,
      disabled,
      readOnly,
      ...props
    },
    forwardedRef,
  ) => {
    const autoId = React.useId();
    const inputId = id ?? autoId;
    const errorId = `${inputId}-error`;
    const localRef = useRef<HTMLInputElement | null>(null);
    const safeValue = value ?? '';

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
            disabled && 'cursor-not-allowed opacity-45',
            error
              ? 'border-[var(--orange-destructive)]'
              : bordered
                ? 'border-[var(--orange-divider)] focus-within:border-[var(--orange-primary)]'
                : 'border-transparent focus-within:border-[var(--orange-primary)]',
          )}
        >
          <input
            ref={setRef}
            id={inputId}
            value={safeValue}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => onChange(e.target.value)}
            className={cn(
              'w-full min-w-0 bg-transparent text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none disabled:cursor-not-allowed',
              size === 'xs' ? 'text-[12px]' : size === 'sm' ? 'text-[13px]' : 'text-[15px]',
            )}
            {...props}
          />
          {clearable && safeValue.length > 0 && !disabled && !readOnly && (
            <button
              type="button"
              aria-label="清空"
              onClick={() => {
                onChange('');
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
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size' | 'type' | 'value'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  shortcutHint?: string;
  size?: 'xs' | 'sm' | 'md';
  bordered?: boolean;
  className?: string;
}

export const OrangeSearchBar = React.forwardRef<HTMLInputElement, OrangeSearchBarProps>(
  (
    {
      value,
      onChange,
      onClear,
      placeholder = '搜索',
      shortcutHint,
      size = 'md',
      bordered = false,
      disabled,
      className,
      'aria-label': ariaLabel,
      ...props
    },
    forwardedRef,
  ) => {
    const localRef = useRef<HTMLInputElement | null>(null);
    const safeValue = value ?? '';

    const setRef = (el: HTMLInputElement | null) => {
      localRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    return (
      <div
        className={cn(
          'flex min-w-0 items-center gap-2 rounded-full bg-[var(--orange-input-surface)]',
          size === 'xs'
            ? 'h-[var(--orange-control-h-xs)] px-2.5'
            : size === 'sm'
              ? 'h-[var(--orange-control-h-sm)] px-[var(--orange-control-px-sm)]'
              : 'h-[var(--orange-control-h-md)] px-[var(--orange-control-px-md)]',
          bordered
            ? 'border border-[var(--orange-divider)] focus-within:border-[var(--orange-primary)]'
            : 'border border-transparent focus-within:border-[var(--orange-primary)]',
          disabled && 'cursor-not-allowed opacity-45',
          className,
        )}
      >
        <Search className={cn('shrink-0 text-[var(--orange-text-secondary)]', size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4')} aria-hidden="true" />
        <input
          ref={setRef}
          type="search"
          value={safeValue}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none disabled:cursor-not-allowed',
            '[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden',
            size === 'xs' ? 'text-[12px]' : size === 'sm' ? 'text-[13px]' : 'text-[14px]',
          )}
          {...props}
        />
        {safeValue && !disabled ? (
          <button
            type="button"
            aria-label="清空搜索"
            onClick={() => {
              onChange('');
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
