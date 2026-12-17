import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from './cn.js';

export interface OrangeTextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  clearable?: boolean;
}

export function OrangeTextField({
  label,
  value,
  onChange,
  error,
  clearable = true,
  id,
  className,
  ...props
}: OrangeTextFieldProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;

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
          'flex h-[44px] items-center gap-2 rounded-[12px] border px-3 transition-colors',
          'bg-[var(--orange-input-surface)]',
          error
            ? 'border-[var(--orange-destructive)]'
            : 'border-transparent focus-within:border-[var(--orange-primary)]',
        )}
      >
        <input
          id={inputId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-[15px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus:outline-none"
          {...props}
        />
        {clearable && value.length > 0 && (
          <button
            type="button"
            aria-label="清空"
            onClick={() => onChange('')}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--orange-text-tertiary)]/30 text-[var(--orange-text-primary)] hover:bg-[var(--orange-text-tertiary)]/50"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      {error && <span className="text-[12px] text-[var(--orange-destructive)]">{error}</span>}
    </div>
  );
}

export interface OrangeSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  shortcutHint?: string;
  className?: string;
}

export function OrangeSearchBar({
  value,
  onChange,
  placeholder = '搜索',
  shortcutHint,
  className,
}: OrangeSearchBarProps) {
  return (
    <div
      className={cn(
        'flex h-[40px] items-center gap-2 rounded-full bg-[var(--orange-input-surface)] px-3.5',
        'border border-transparent focus-within:border-[var(--orange-primary)]',
        className,
      )}
    >
      <Search className="h-4 w-4 shrink-0 text-[var(--orange-text-secondary)]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full bg-transparent text-[14px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          aria-label="清空搜索"
          onClick={() => onChange('')}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--orange-text-tertiary)]/30 text-[var(--orange-text-primary)]"
        >
          <X className="h-3 w-3" />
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
}
