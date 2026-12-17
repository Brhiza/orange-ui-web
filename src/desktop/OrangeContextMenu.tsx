import React from 'react';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { cn } from '../components/cn.js';
import { useOrangePortalContainer } from '../components/OrangePortalContext.js';
import { formatShortcut } from '../theme/useOrangeRuntime.js';

export interface OrangeContextMenuAction {
  type?: 'item' | 'separator';
  id: string;
  label?: string;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  onSelect?: () => void;
}

export interface OrangeContextMenuProps {
  children: React.ReactNode;
  items: OrangeContextMenuAction[];
  className?: string;
}

/**
 * 桌面端右键菜单（基于 Radix ContextMenu + OriginOS 7 菜单圆角 17px）。
 */
export function OrangeContextMenu({ children, items, className }: OrangeContextMenuProps) {
  const portalContainer = useOrangePortalContainer();
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal container={portalContainer}>
        <ContextMenu.Content
          className={cn(
            'z-50 min-w-[180px] max-w-[280px] rounded-[17px] border border-[var(--orange-divider)]',
            'bg-[var(--orange-floating-surface)]/92 p-1.5 text-[var(--orange-text-primary)]',
            'shadow-[0_14px_38px_rgba(0,0,0,0.22)] backdrop-blur-xl',
            className,
          )}
        >
          {items.map((item) => {
            if (item.type === 'separator') {
              return (
                <ContextMenu.Separator
                  key={item.id}
                  className="my-1 h-px bg-[var(--orange-divider)]"
                />
              );
            }
            return (
              <ContextMenu.Item
                key={item.id}
                disabled={item.disabled}
                onSelect={item.onSelect}
                className={cn(
                  'flex cursor-pointer select-none items-center justify-between gap-4 rounded-[11px] px-3 py-2 text-[14px] font-medium outline-none transition-colors',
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
              </ContextMenu.Item>
            );
          })}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
