import React, { useEffect, useRef, useState } from 'react';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { cn } from '../components/cn.js';
import { OrangeActionSheet } from '../components/OrangeFlowAndOverlays.js';
import { useOrangePortalContainer } from '../components/OrangePortalContext.js';
import {
  useFoldCollisionPadding,
  type OrangeAnchorPoint,
} from '../components/useFoldSafeOverlay.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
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
  /** 触控指针（`pointerType === 'touch'`）长按 500ms 自动唤起等价 `OrangeActionSheet` */
  mobileActionSheet?: boolean;
  mobileTitle?: string;
  className?: string;
}

/**
 * 桌面端右键菜单（按 Pointer Events 动态分流：外接鼠标走右键菜单并避让折痕，触控长按唤起 `OrangeActionSheet`）。
 */
export function OrangeContextMenu({
  children,
  items,
  mobileActionSheet = true,
  mobileTitle,
  className,
}: OrangeContextMenuProps) {
  const locale = useOrangeLocale();
  const resolvedMobileTitle = mobileTitle ?? locale.contextMenu.mobileTitle;
  const portalContainer = useOrangePortalContainer();
  const runtime = useOrangeRuntime();
  const triggerRef = useRef<HTMLElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [longPressAnchor, setLongPressAnchor] = useState<OrangeAnchorPoint | null>(null);
  const [contextMenuAnchor, setContextMenuAnchor] = useState<OrangeAnchorPoint | null>(null);
  const collisionPadding = useFoldCollisionPadding(
    triggerRef,
    menuOpen,
    'auto',
    12,
    contextMenuAnchor,
  );
  const longPressTimerRef = useRef<number | null>(null);
  const clickGuardTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<OrangeAnchorPoint | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeTouchIdsRef = useRef<Set<number>>(new Set());
  const longPressTriggeredRef = useRef(false);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const clearClickGuardTimer = () => {
    if (clickGuardTimerRef.current !== null) {
      window.clearTimeout(clickGuardTimerRef.current);
      clickGuardTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearLongPressTimer();
      clearClickGuardTimer();
    };
  }, []);

  const childProps = children.props as Record<string, unknown>;

  const releaseTouchPointer = (pointerId: number) => {
    activeTouchIdsRef.current.delete(pointerId);
    if (activePointerIdRef.current === pointerId) {
      clearLongPressTimer();
      activePointerIdRef.current = null;
      startPosRef.current = null;
    }
    if (longPressTriggeredRef.current) {
      clearClickGuardTimer();
      clickGuardTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = false;
        clickGuardTimerRef.current = null;
      }, 450);
    }
  };

  const triggerElement = mobileActionSheet
    ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        onPointerDown: (e: React.PointerEvent) => {
          const orig = childProps.onPointerDown as
            | ((ev: React.PointerEvent) => void)
            | undefined;
          orig?.(e);
          if (e.pointerType !== 'touch') {
            clearLongPressTimer();
            longPressTriggeredRef.current = false;
            return;
          }
          activeTouchIdsRef.current.add(e.pointerId);
          // 过滤多指触控：多于一根手指时立即取消长按
          if (activeTouchIdsRef.current.size > 1) {
            clearLongPressTimer();
            activePointerIdRef.current = null;
            startPosRef.current = null;
            return;
          }
          activePointerIdRef.current = e.pointerId;
          startPosRef.current = { x: e.clientX, y: e.clientY };
          longPressTriggeredRef.current = false;
          clearClickGuardTimer();
          clearLongPressTimer();
          longPressTimerRef.current = window.setTimeout(() => {
            longPressTimerRef.current = null;
            if (activeTouchIdsRef.current.size === 1) {
              longPressTriggeredRef.current = true;
              setLongPressAnchor(startPosRef.current ? { ...startPosRef.current } : null);
              setSheetOpen(true);
            }
          }, 500);
        },
        onPointerMove: (e: React.PointerEvent) => {
          const orig = childProps.onPointerMove as
            | ((ev: React.PointerEvent) => void)
            | undefined;
          orig?.(e);
          if (e.pointerType !== 'touch' || e.pointerId !== activePointerIdRef.current) return;
          const start = startPosRef.current;
          if (start && (Math.abs(e.clientX - start.x) > 10 || Math.abs(e.clientY - start.y) > 10)) {
            clearLongPressTimer();
            startPosRef.current = null;
          }
        },
        onPointerUp: (e: React.PointerEvent) => {
          const orig = childProps.onPointerUp as
            | ((ev: React.PointerEvent) => void)
            | undefined;
          orig?.(e);
          if (e.pointerType === 'touch') {
            releaseTouchPointer(e.pointerId);
          }
        },
        onPointerCancel: (e: React.PointerEvent) => {
          const orig = childProps.onPointerCancel as
            | ((ev: React.PointerEvent) => void)
            | undefined;
          orig?.(e);
          if (e.pointerType === 'touch') {
            releaseTouchPointer(e.pointerId);
          }
        },
        onContextMenu: (e: React.MouseEvent) => {
          const orig = childProps.onContextMenu as
            | ((ev: React.MouseEvent) => void)
            | undefined;
          const nativePtrType = (e.nativeEvent as PointerEvent & { pointerType?: string })
            .pointerType;
          const isTouchContextMenu =
            longPressTriggeredRef.current ||
            nativePtrType === 'touch' ||
            (nativePtrType === undefined && activeTouchIdsRef.current.size > 0);
          if (isTouchContextMenu) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          orig?.(e);
        },
        onClick: (e: React.MouseEvent) => {
          if (longPressTriggeredRef.current) {
            longPressTriggeredRef.current = false;
            clearClickGuardTimer();
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          const orig = childProps.onClick as ((ev: React.MouseEvent) => void) | undefined;
          orig?.(e);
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
      <ContextMenu.Root
        onOpenChange={(next) => {
          setMenuOpen(next);
          if (!next) setContextMenuAnchor(null);
        }}
      >
        <ContextMenu.Trigger
          asChild
          onPointerDown={(e) => {
            triggerRef.current = e.currentTarget as HTMLElement;
          }}
          onContextMenu={(e) => {
            triggerRef.current = e.currentTarget as HTMLElement;
            setContextMenuAnchor({ x: e.clientX, y: e.clientY });
          }}
          onFocus={(e) => {
            triggerRef.current = e.currentTarget as HTMLElement;
          }}
        >
          {triggerElement}
        </ContextMenu.Trigger>
        <ContextMenu.Portal container={portalContainer}>
          <ContextMenu.Content
            collisionPadding={collisionPadding}
            className={cn(
              'orange-popover-anim z-50 max-h-[var(--radix-context-menu-content-available-height)] min-w-[180px] max-w-[280px] overflow-y-auto rounded-[17px] border border-[var(--orange-divider)]',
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

      {mobileActionSheet && (
        <OrangeActionSheet
          open={sheetOpen}
          onOpenChange={(next) => {
            setSheetOpen(next);
            if (!next) setLongPressAnchor(null);
          }}
          title={resolvedMobileTitle}
          actions={sheetActions}
          anchorPoint={longPressAnchor}
        />
      )}
    </>
  );
}
