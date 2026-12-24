import React, { createContext, useContext, useId, useMemo } from 'react';
import { cn } from './cn.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

export interface OrangeFieldContextValue {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

const OrangeFieldContext = createContext<OrangeFieldContextValue | null>(null);

export function useOrangeField(): OrangeFieldContextValue | null {
  return useContext(OrangeFieldContext);
}

export interface OrangeFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  labelExtra?: React.ReactNode;
  description?: React.ReactNode;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

/**
 * 统一表单项外壳（label / 必填星标 / labelExtra / description / error），
 * 通过 Context 自动向内部表单控件注入 `id`、`aria-describedby`、`aria-invalid` 与 `disabled`。
 */
export const OrangeField = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeFieldProps>(
  (
    {
      label,
      labelExtra,
      description,
      helperText,
      error,
      htmlFor,
      required = false,
      disabled = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const autoId = useId();
    const fieldId = htmlFor ?? autoId;
    const hintText = description ?? helperText;
    const descId = !error && hintText ? `${fieldId}-desc` : undefined;
    const errId = error ? `${fieldId}-err` : undefined;
    const describedBy = [descId, errId].filter(Boolean).join(' ') || undefined;
    const invalid = Boolean(error);

    const ctx = useMemo<OrangeFieldContextValue>(
      () => ({ id: fieldId, describedBy, invalid, required, disabled }),
      [fieldId, describedBy, invalid, required, disabled],
    );

    return (
      <OrangeFieldContext.Provider value={ctx}>
        <div
          ref={ref}
          data-invalid={invalid || undefined}
          data-disabled={disabled || undefined}
          className={cn('flex flex-col gap-1.5', disabled && 'opacity-70', className)}
          {...props}
        >
          {(label || labelExtra) && (
            <div className="flex items-center justify-between gap-2 px-0.5">
              {label ? (
                <label
                  htmlFor={fieldId}
                  className="inline-flex min-w-0 items-center gap-1 text-[12px] font-medium text-[var(--orange-text-secondary)]"
                >
                  <span className="truncate">{label}</span>
                  {required && (
                    <span
                      aria-label={locale.forms.requiredMark}
                      className="text-[var(--orange-destructive)]"
                    >
                      *
                    </span>
                  )}
                </label>
              ) : (
                <span />
              )}
              {labelExtra && <div className="shrink-0 text-[12px]">{labelExtra}</div>}
            </div>
          )}
          {children}
          {error ? (
            <p
              id={errId}
              role="alert"
              className="px-0.5 text-[12px] text-[var(--orange-destructive)]"
            >
              {error}
            </p>
          ) : hintText ? (
            <p
              id={descId}
              className="px-0.5 text-[12px] text-[var(--orange-text-tertiary)]"
            >
              {hintText}
            </p>
          ) : null}
        </div>
      </OrangeFieldContext.Provider>
    );
  },
);
OrangeField.displayName = 'OrangeField';
