import React, { useEffect, useRef, useState } from 'react';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { cn } from '../components/cn.js';
import { OrangeActionSheet } from '../components/OrangeFlowAndOverlays.js';
import { useOrangePortalContainer } from '../components/OrangePortalContext.js';
import { formatShortcut, useOrangeRuntime } from '../theme/useOrangeRuntime.js';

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
  children: React.ReactElement;
  items: OrangeContextMenuAction[];
  /** 触控端（`pointer: coarse`）长按 500ms 自动唤起等价 `OrangeActionSheet` */
  mobileActionSheet?: boolean;
  mobileTitle?: string;
  className?: string;
}

/**
 * 桌面端右键菜单（触控端自动支持长按唤起 `OrangeActionSheet` 操作表）。
 */
export function OrangeContextMenu({
  children,
  items,
  mobileActionSheet = true,
  mobileTitle = '操作选项',
  className,
}: OrangeContextMenuProps) {
  const portalContainer = useOrangePortalContainer();
  const runtime = useOrangeRuntime();
  const [sheetOpen, setSheetOpen] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const clearTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const isTouchFallback = mobileActionSheet && runtime.pointer === 'coarse';

  const triggerElement = isTouchFallback
    ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        onTouchStart: (e: React.TouchEvent) => {
          const orig = (children.props as Record<string, unknown>).onTouchStart as
            | ((ev: React.TouchEvent) => void)
            | undefined;
          orig?.(e);
          const touch = e.touches[0];
          if (!touch) return;
          startPosRef.current = { x: touch.clientX, y: touch.clientY };
          clearTimer();
          longPressTimerRef.current = window.setTimeout(() => {
            longPressTimerRef.current = null;
            setSheetOpen(true);
          }, 500);
        },
        onTouchMove: (e: React.TouchEvent) => {
          const orig = (children.props as Record<string, unknown>).onTouchMove as
            | ((ev: React.TouchEvent) => void)
            | undefined;
          orig?.(e);
          const touch = e.touches[0];
          const start = startPosRef.current;
          if (touch && start && (Math.abs(touch.clientX - start.x) > 10 || Math.abs(touch.clientY - start.y) > 10)) {
            clearTimer();
          }
        },
        onTouchEnd: (e: React.TouchEvent) => {
          const orig = (children.props as Record<string, unknown>).onTouchEnd as
            | ((ev: React.TouchEvent) => void)
            | undefined;
          orig?.(e);
          clearTimer();
        },
        onTouchCancel: (e: React.TouchEvent) => {
          const orig = (children.props as Record<string, unknown>).onTouchCancel as
            | ((ev: React.TouchEvent) => void)
            | undefined;
          orig?.(e);
          clearTimer();
        },
      })
    : children;

  const sheetActions = items
    .filter((item) => item.type !== 'separator' && item.label)
    .map((item) => ({
      id: item.id,
      label: item.label!,
      icon: item.icon,
      destructive: item.destructive,
      disabled: item.disabled,
      onSelect: () => item.onSelect?.(),
    }));

  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger asChild>{triggerElement}</ContextMenu.Trigger>
        <ContextMenu.Portal container={portalContainer}>
          <ContextMenu.Content
            collisionPadding={12}
            className={cn(
              'orange-popover-anim z-50 min-w-[180px] max-w-[280px] rounded-[17px] border border-[var(--orange-divider)]',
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
                    'flex cursor-pointer select-none items-center justify-between gap-4 rounded-[11px] px-3 py-[var(--orange-menu-item-y)] text-[14px] font-medium outline-none transition-colors',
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
                      {formatShortcut(item.shortcut, runtime.os)}
                    </kbd>
                  )}
                </ContextMenu.Item>
              );
            })}
          </ContextMenu.Content>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      {isTouchFallback && (
        <OrangeActionSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title={mobileTitle}
          actions={sheetActions}
        />
      )}
    </>
  );
}
