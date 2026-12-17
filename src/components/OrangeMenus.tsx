import React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from './cn.js';
import { useOrangePortalContainer } from './OrangePortalContext.js';
import { formatShortcut } from '../theme/useOrangeRuntime.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export interface OrangeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface OrangeSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  'aria-label'?: string;
  className?: string;
}

export function OrangeSelect({
  value,
  onValueChange,
  options,
  placeholder = '请选择',
  disabled = false,
  className,
  ...props
}: OrangeSelectProps) {
  const portalContainer = useOrangePortalContainer();
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        aria-label={props['aria-label']}
        className={cn(
          'orange-press-button inline-flex h-[40px] min-w-[140px] items-center justify-between gap-2 rounded-[12px] bg-[var(--orange-input-surface)] px-3 text-[14px] font-medium text-[var(--orange-text-primary)]',
          'disabled:cursor-not-allowed disabled:opacity-45',
          className,
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className="h-4 w-4 text-[var(--orange-text-secondary)]" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal container={portalContainer}>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[17px] border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)]/95 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.2)] backdrop-blur-xl"
        >
          <SelectPrimitive.Viewport>
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="flex cursor-pointer select-none items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-[14px] text-[var(--orange-text-primary)] outline-none data-[highlighted]:bg-[var(--orange-primary)]/12 data-[highlighted]:text-[var(--orange-primary)] data-[disabled]:opacity-40"
              >
                <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="h-3.5 w-3.5 text-[var(--orange-primary)]" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export interface OrangeDropdownAction {
  type?: 'item' | 'separator';
  id: string;
  label?: string;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  onSelect?: () => void;
}

export interface OrangeDropdownMenuProps {
  trigger: React.ReactNode;
  items: OrangeDropdownAction[];
  align?: 'start' | 'center' | 'end';
}

export function OrangeDropdownMenu({
  trigger,
  items,
  align = 'end',
}: OrangeDropdownMenuProps) {
  const portalContainer = useOrangePortalContainer();
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>{trigger}</DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal container={portalContainer}>
        <DropdownMenuPrimitive.Content
          align={align}
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-[17px] border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)]/95 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.22)] backdrop-blur-xl"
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
                  'flex cursor-pointer select-none items-center justify-between gap-4 rounded-[11px] px-3 py-2 text-[14px] font-medium outline-none',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
                  item.destructive
                    ? 'text-[var(--orange-destructive)] data-[highlighted]:bg-[var(--orange-destructive)]/12'
                    : 'text-[var(--orange-text-primary)] data-[highlighted]:bg-[var(--orange-primary)]/12 data-[highlighted]:text-[var(--orange-primary)]',
                )}
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.shortcut && (
                  <kbd className="text-[11px] text-[var(--orange-text-secondary)]">
                    {formatShortcut(item.shortcut)}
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

export function OrangeTooltipProvider({ children }: { children: React.ReactNode }) {
  return <TooltipPrimitive.Provider delayDuration={250}>{children}</TooltipPrimitive.Provider>;
}

export interface OrangeTooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export function OrangeTooltip({ content, children, side = 'top' }: OrangeTooltipProps) {
  const portalContainer = useOrangePortalContainer();
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal container={portalContainer}>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className="z-50 rounded-[10px] border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--orange-text-primary)] shadow-md"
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
          className="z-50 focus:outline-none"
        >
          <OrangeGlassSurface
            level="L4"
            tier={useGlass ? 'real' : 'off'}
            className={cn(
              'w-[260px] rounded-[17px] p-3.5 text-[13px] text-[var(--orange-text-primary)] shadow-[0_14px_38px_rgba(0,0,0,0.22)]',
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

export function OrangeTextArea({
  label,
  value,
  onChange,
  error,
  maxLength,
  autoResize = true,
  rows = 3,
  id,
  className,
  ...props
}: OrangeTextAreaProps) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;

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
        id={fieldId}
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(e) => {
          if (autoResize) {
            e.currentTarget.style.height = 'auto';
            e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 220)}px`;
          }
          onChange(e.target.value);
        }}
        className={cn(
          'w-full resize-none rounded-[12px] border bg-[var(--orange-input-surface)] px-3 py-2.5 text-[14px] leading-[1.55] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus:outline-none',
          error
            ? 'border-[var(--orange-destructive)]'
            : 'border-transparent focus:border-[var(--orange-primary)]',
        )}
        {...props}
      />
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[var(--orange-destructive)]">{error ?? ''}</span>
        {maxLength !== undefined && (
          <span className="tabular-nums text-[var(--orange-text-secondary)]">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
