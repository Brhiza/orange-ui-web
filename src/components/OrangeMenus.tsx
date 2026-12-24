import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from './cn.js';
import { useOrangePortalContainer } from './OrangePortalContext.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { formatShortcut, useOrangeRuntime } from '../theme/useOrangeRuntime.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export interface OrangeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const EMPTY_SELECT_SENTINEL = '__orange_empty__';

export function encodeSelectValue(value: string): string {
  return value === '' ? EMPTY_SELECT_SENTINEL : value;
}

export function decodeSelectValue(value: string): string {
  return value === EMPTY_SELECT_SENTINEL ? '' : value;
}

export function filterSelectOptions(
  options: OrangeSelectOption[],
  query: string,
): OrangeSelectOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter(
    (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
  );
}

export interface OrangeSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  size?: 'xs' | 'sm' | 'md';
  searchable?: boolean;
  searchPlaceholder?: string;
  id?: string;
  name?: string;
  required?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
  className?: string;
}

export const OrangeSelect = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeSelectProps>(
  (
    {
      value,
      onValueChange,
      options,
      placeholder,
      disabled = false,
      size = 'md',
      searchable,
      searchPlaceholder,
      id,
      name,
      required,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const resolvedPlaceholder = placeholder ?? locale.select.placeholder;
    const resolvedSearchPlaceholder = searchPlaceholder ?? locale.select.searchPlaceholder;
    const portalContainer = useOrangePortalContainer();
    const runtime = useOrangeRuntime();
    const listboxId = useId();
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const listboxRef = useRef<HTMLDivElement | null>(null);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const setTriggerRef = (el: HTMLButtonElement | null) => {
      triggerRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    const isSearchable = searchable ?? options.length >= 10;
    const selectedOption = useMemo(
      () => options.find((opt) => opt.value === value),
      [options, value],
    );
    const filteredOptions = useMemo(
      () => (isSearchable ? filterSelectOptions(options, query) : options),
      [options, query, isSearchable],
    );

    useEffect(() => {
      if (!isSearchable && query) setQuery('');
    }, [isSearchable, query]);

    useEffect(() => {
      if (!open) return;
      const selectedIdx = filteredOptions.findIndex((opt) => opt.value === value && !opt.disabled);
      const firstEnabled = filteredOptions.findIndex((opt) => !opt.disabled);
      setActiveIndex(selectedIdx >= 0 ? selectedIdx : Math.max(0, firstEnabled));
    }, [open, query, filteredOptions, value]);

    useEffect(() => {
      if (!open) return;
      const node = optionRefs.current[activeIndex];
      if (node && typeof node.scrollIntoView === 'function') {
        node.scrollIntoView({ block: 'nearest' });
      }
    }, [activeIndex, open]);

    const safeActiveIndex =
      filteredOptions.length > 0 ? Math.min(Math.max(0, activeIndex), filteredOptions.length - 1) : -1;
    const activeOption = safeActiveIndex >= 0 ? filteredOptions[safeActiveIndex] : undefined;
    const activeOptionId = activeOption ? `${listboxId}-opt-${safeActiveIndex}` : undefined;

    const moveActive = (dir: 1 | -1) => {
      const len = filteredOptions.length;
      if (len === 0) return;
      for (let step = 1; step <= len; step++) {
        const next = (safeActiveIndex + dir * step + len) % len;
        if (!filteredOptions[next].disabled) {
          setActiveIndex(next);
          return;
        }
      }
    };

    const moveEdge = (edge: 'start' | 'end') => {
      const len = filteredOptions.length;
      if (len === 0) return;
      if (edge === 'start') {
        const idx = filteredOptions.findIndex((opt) => !opt.disabled);
        if (idx >= 0) setActiveIndex(idx);
      } else {
        for (let i = len - 1; i >= 0; i--) {
          if (!filteredOptions[i].disabled) {
            setActiveIndex(i);
            return;
          }
        }
      }
    };

    const selectOption = (opt: OrangeSelectOption) => {
      if (opt.disabled) return;
      onValueChange(opt.value);
      setOpen(false);
      setQuery('');
      requestAnimationFrame(() => triggerRef.current?.focus());
    };

    const handleListKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.nativeEvent.isComposing) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveActive(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveActive(-1);
      } else if (e.key === 'Home' && (!isSearchable || e.target !== searchInputRef.current)) {
        e.preventDefault();
        moveEdge('start');
      } else if (e.key === 'End' && (!isSearchable || e.target !== searchInputRef.current)) {
        e.preventDefault();
        moveEdge('end');
      } else if (e.key === 'Enter' && activeOption && !activeOption.disabled) {
        e.preventDefault();
        selectOption(activeOption);
      } else if (e.key === ' ' && !isSearchable && activeOption && !activeOption.disabled) {
        e.preventDefault();
        selectOption(activeOption);
      }
    };

    const triggerClassName = cn(
      'orange-press-button inline-flex w-full min-w-0 items-center justify-between gap-1.5 bg-[var(--orange-input-surface)] font-medium text-[var(--orange-text-primary)]',
      size === 'xs'
        ? 'orange-hit-expand h-[var(--orange-control-h-xs)] rounded-[9px] px-2.5 text-[12px]'
        : size === 'sm'
          ? 'h-[var(--orange-control-h-sm)] rounded-[10px] px-[var(--orange-control-px-sm)] text-[13px]'
          : 'h-[var(--orange-control-h-md)] rounded-[12px] px-[var(--orange-control-px-md)] text-[14px]',
      'disabled:cursor-not-allowed disabled:opacity-45',
      className,
    );

    return (
      <>
        {name !== undefined && (
          <input type="hidden" name={name} value={value} disabled={disabled} />
        )}
        <PopoverPrimitive.Root
          open={disabled ? false : open}
          onOpenChange={(next) => {
            if (disabled) return;
            setOpen(next);
            if (!next) setQuery('');
          }}
        >
          <PopoverPrimitive.Trigger asChild>
            <button
              ref={setTriggerRef}
              id={id}
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-controls={open ? listboxId : undefined}
              aria-activedescendant={open && !isSearchable ? activeOptionId : undefined}
              aria-required={required || undefined}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
              aria-describedby={ariaDescribedBy}
              aria-invalid={ariaInvalid}
              disabled={disabled}
              title={selectedOption?.label ?? resolvedPlaceholder}
              onKeyDown={(e) => {
                if (disabled) return;
                if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                  e.preventDefault();
                  setOpen(true);
                }
              }}
              className={triggerClassName}
            >
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-left',
                  !selectedOption && 'text-[var(--orange-text-hint)]',
                )}
              >
                {selectedOption?.label ?? resolvedPlaceholder}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--orange-text-secondary)]" aria-hidden="true" />
            </button>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal container={portalContainer}>
            <PopoverPrimitive.Content
              align="start"
              sideOffset={6}
              collisionPadding={12}
              onOpenAutoFocus={(e) => {
                if (isSearchable) {
                  if (runtime.pointer !== 'coarse') {
                    e.preventDefault();
                    searchInputRef.current?.focus();
                  }
                } else {
                  e.preventDefault();
                  listboxRef.current?.focus();
                }
              }}
              className={cn(
                'orange-popover-anim z-50 overflow-hidden rounded-[17px] border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)]/95 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.2)] backdrop-blur-xl',
                isSearchable
                  ? 'w-[max(var(--radix-popover-trigger-width),220px)] max-w-[min(92vw,360px)]'
                  : 'min-w-[var(--radix-popover-trigger-width)] max-w-[min(92vw,360px)]',
              )}
            >
              {isSearchable && (
                <div className="flex items-center gap-1.5 border-b border-[var(--orange-divider)] px-2 pb-1.5 pt-1">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--orange-text-secondary)]" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    role="searchbox"
                    aria-label={resolvedSearchPlaceholder}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleListKeyDown}
                    placeholder={resolvedSearchPlaceholder}
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label={locale.select.clearSelection}
                      onClick={() => {
                        setQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="orange-hit-expand flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]"
                    >
                      <X className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
              <div
                ref={listboxRef}
                id={listboxId}
                role="listbox"
                tabIndex={-1}
                aria-activedescendant={activeOptionId}
                onKeyDown={!isSearchable ? handleListKeyDown : undefined}
                className={cn(
                  'flex max-h-[260px] flex-col gap-0.5 overflow-y-auto overscroll-contain focus:outline-none',
                  isSearchable && 'mt-1',
                )}
              >
                {filteredOptions.length === 0 ? (
                  <div className="px-3 py-4 text-center text-[12px] text-[var(--orange-text-secondary)]">
                    {locale.select.empty}
                  </div>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const active = opt.value === value;
                    const highlighted = idx === safeActiveIndex;
                    return (
                      <button
                        key={`${idx}-${encodeSelectValue(opt.value)}`}
                        id={`${listboxId}-opt-${idx}`}
                        ref={(el) => {
                          optionRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={active}
                        disabled={opt.disabled}
                        onMouseEnter={() => {
                          if (!opt.disabled) setActiveIndex(idx);
                        }}
                        onClick={() => selectOption(opt)}
                        className={cn(
                          'flex w-full cursor-pointer select-none items-center justify-between gap-2 rounded-[11px] px-3 py-[var(--orange-menu-item-y)] text-left outline-none transition-colors',
                          isSearchable ? 'text-[13px]' : 'text-[14px]',
                          active
                            ? 'bg-[var(--orange-primary)]/12 font-medium text-[var(--orange-primary)]'
                            : highlighted
                              ? 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)]'
                              : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
                          opt.disabled && 'cursor-not-allowed opacity-40',
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--orange-primary)]" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      </>
    );
  },
);
OrangeSelect.displayName = 'OrangeSelect';

export type OrangeDropdownAction =
  | {
      type: 'separator';
      id: string;
    }
  | {
      type?: 'item';
      id: string;
      label: string;
      shortcut?: string;
      destructive?: boolean;
      disabled?: boolean;
      icon?: React.ReactNode;
      onSelect?: () => void;
    };

export interface OrangeDropdownMenuProps {
  trigger: React.ReactNode;
  items: OrangeDropdownAction[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'right' | 'bottom' | 'left';
  sideOffset?: number;
  modal?: boolean;
  maxHeight?: string;
  className?: string;
}

export function OrangeDropdownMenu({
  trigger,
  items,
  open,
  onOpenChange,
  align = 'end',
  side = 'bottom',
  sideOffset = 6,
  modal,
  maxHeight,
  className,
}: OrangeDropdownMenuProps) {
  const portalContainer = useOrangePortalContainer();
  const runtime = useOrangeRuntime();
  return (
    <DropdownMenuPrimitive.Root open={open} onOpenChange={onOpenChange} modal={modal}>
      <DropdownMenuPrimitive.Trigger asChild>{trigger}</DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal container={portalContainer}>
        <DropdownMenuPrimitive.Content
          align={align}
          side={side}
          sideOffset={sideOffset}
          collisionPadding={12}
          className={cn(
            'orange-popover-anim z-50 min-w-[180px] max-w-[min(92vw,320px)] overflow-y-auto overscroll-contain rounded-[17px] border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)]/95 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.22)] backdrop-blur-xl',
            !maxHeight && 'max-h-[min(70dvh,28rem,var(--radix-dropdown-menu-content-available-height))]',
            className,
          )}
          style={maxHeight ? { maxHeight } : undefined}
        >
          {items.map((item) =>
            item.type === 'separator' ? (
              <DropdownMenuPrimitive.Separator
                key={item.id}
                className="my-1 h-px bg-[var(--orange-divider)]"
              />
            ) : (
              <DropdownMenuPrimitive.Item
                key={item.id}
                disabled={item.disabled}
                onSelect={item.onSelect}
                className={cn(
                  'flex cursor-pointer select-none items-center justify-between gap-4 rounded-[11px] px-3 py-[var(--orange-menu-item-y)] text-[14px] font-medium outline-none',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
                  item.destructive
                    ? 'text-[var(--orange-destructive)] data-[highlighted]:bg-[var(--orange-destructive)]/12'
                    : 'text-[var(--orange-text-primary)] data-[highlighted]:bg-[var(--orange-primary)]/12 data-[highlighted]:text-[var(--orange-primary)]',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.shortcut && (
                  <kbd className="shrink-0 text-[11px] text-[var(--orange-text-secondary)]">
                    {formatShortcut(item.shortcut, runtime.os)}
                  </kbd>
                )}
              </DropdownMenuPrimitive.Item>
            ),
          )}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}

export function OrangeTooltipProvider({
  children,
  delayDuration = 250,
  skipDelayDuration = 300,
}: {
  children: React.ReactNode;
  delayDuration?: number;
  skipDelayDuration?: number;
}) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration} skipDelayDuration={skipDelayDuration}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

export interface OrangeTooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  allowOnTouch?: boolean;
  className?: string;
}

export function OrangeTooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  sideOffset = 6,
  open,
  onOpenChange,
  disabled = false,
  allowOnTouch = false,
  className,
}: OrangeTooltipProps) {
  const portalContainer = useOrangePortalContainer();
  const runtime = useOrangeRuntime();
  if (
    disabled ||
    content === null ||
    content === undefined ||
    content === '' ||
    (runtime.pointer === 'coarse' && !allowOnTouch && open === undefined)
  ) {
    return <>{children}</>;
  }
  return (
    <TooltipPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal container={portalContainer}>
        <TooltipPrimitive.Content
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={12}
          className={cn(
            'orange-popover-anim z-50 max-w-[260px] break-words rounded-[10px] border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--orange-text-primary)] shadow-md',
            className,
          )}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export interface OrangePopoverProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'right' | 'bottom' | 'left';
  sideOffset?: number;
  useGlass?: boolean;
  className?: string;
}

export function OrangePopover({
  trigger,
  children,
  open,
  onOpenChange,
  align = 'center',
  side = 'bottom',
  sideOffset = 8,
  useGlass = true,
  className,
}: OrangePopoverProps) {
  const portalContainer = useOrangePortalContainer();
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal container={portalContainer}>
        <PopoverPrimitive.Content
          align={align}
          side={side}
          sideOffset={sideOffset}
          collisionPadding={12}
          className="orange-popover-anim z-50 focus:outline-none"
        >
          <OrangeGlassSurface
            level="L4"
            tier={useGlass ? 'real' : 'off'}
            className={cn(
              'w-[260px] max-w-[calc(100vw-24px)] rounded-[17px] p-3.5 text-[13px] text-[var(--orange-text-primary)] shadow-[0_14px_38px_rgba(0,0,0,0.22)]',
              !useGlass && 'border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)]',
              className,
            )}
          >
            {children}
          </OrangeGlassSurface>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export interface OrangeTextAreaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoResize?: boolean;
}

export const OrangeTextArea = /*#__PURE__*/ React.forwardRef<HTMLTextAreaElement, OrangeTextAreaProps>(
  (
    {
      label,
      value,
      onChange,
      error,
      maxLength,
      autoResize = true,
      rows = 3,
      id,
      className,
      disabled,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    forwardedRef,
  ) => {
    const autoId = React.useId();
    const fieldId = id ?? autoId;
    const errorId = `${fieldId}-error`;
    const describedBy = [ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined;
    const localRef = useRef<HTMLTextAreaElement | null>(null);

    const setRef = (el: HTMLTextAreaElement | null) => {
      localRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    useLayoutEffect(() => {
      const el = localRef.current;
      if (!el) return;
      if (!autoResize) {
        el.style.height = '';
        return;
      }
      const resize = () => {
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
      };
      resize();
      if (typeof ResizeObserver === 'undefined') return;
      let rafId: number | null = null;
      const ro = new ResizeObserver(() => {
        if (typeof requestAnimationFrame !== 'function') {
          resize();
          return;
        }
        if (rafId !== null) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          resize();
        });
      });
      ro.observe(el);
      return () => {
        ro.disconnect();
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
      };
    }, [value, autoResize]);

    const showFooter = Boolean(error) || maxLength !== undefined;

    return (
      <div className={cn('flex flex-col gap-1.5', className)}>
        {label && (
          <label
            htmlFor={fieldId}
            className="text-[12px] font-medium text-[var(--orange-text-secondary)]"
          >
            {label}
          </label>
        )}
        <textarea
          ref={setRef}
          id={fieldId}
          rows={rows}
          maxLength={maxLength}
          disabled={disabled}
          value={value ?? ''}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'w-full resize-none rounded-[12px] border bg-[var(--orange-input-surface)] px-3 py-2.5 text-[14px] leading-[1.55] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none',
            'disabled:cursor-not-allowed disabled:opacity-45',
            error
              ? 'border-[var(--orange-destructive)] focus:ring-2 focus:ring-[var(--orange-destructive)]/25'
              : 'border-transparent focus:border-[var(--orange-primary)] focus:ring-2 focus:ring-[var(--orange-primary)]/20',
          )}
          {...props}
        />
        {showFooter && (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span id={errorId} role={error ? 'alert' : undefined} className="text-[var(--orange-destructive)]">
              {error ?? ''}
            </span>
            {maxLength !== undefined && (
              <span className="tabular-nums text-[var(--orange-text-secondary)]">
                {(value ?? '').length}/{maxLength}
              </span>
            )}
          </div>
        )}
      </div>
    );
  },
);
OrangeTextArea.displayName = 'OrangeTextArea';
