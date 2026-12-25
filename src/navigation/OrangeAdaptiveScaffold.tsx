import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, PanelRightClose } from 'lucide-react';
import { cn } from '../components/cn.js';
import { useOrangePortalContainer } from '../components/OrangePortalContext.js';
import { useFoldCollisionPadding } from '../components/useFoldSafeOverlay.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import {
  useOptionalOrangeTheme,
  type OrangeNavStyle,
  type OrangeRailSide,
} from '../theme/OrangeThemeProvider.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import type { OrangeNavItem } from './types.js';

interface OrangeRailMinimizeContextValue {
  acquire: (key: symbol) => void;
  release: (key: symbol) => void;
}

const OrangeRailMinimizeContext = createContext<OrangeRailMinimizeContextValue | null>(null);

/**
 * 供停靠式辅助面板/侧栏工具盘在 Fold6 展开内屏（600–899px Duo 悬浮胶囊模式）请求临时收起侧边胶囊为圆钮。
 * 采用引用计数，多面板并发挂载/卸载不会互相踩踏。
 */
export function useOrangeRailMinimizeRequest(active: boolean): void {
  const ctx = useContext(OrangeRailMinimizeContext);
  const keyRef = useRef<symbol | null>(null);
  useEffect(() => {
    if (!ctx || !active) return;
    const key = keyRef.current ?? (keyRef.current = Symbol('orange-rail-minimize'));
    ctx.acquire(key);
    return () => {
      ctx.release(key);
    };
  }, [ctx, active]);
}

export interface OrangeAdaptiveScaffoldProps {
  items: OrangeNavItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  children: React.ReactNode;
  navStyle?: OrangeNavStyle;
  railSide?: OrangeRailSide;
  duoInsetMode?: 'overlay' | 'reserve';
  maxCompactItems?: number;
  autoCollapseOnScroll?: boolean;
  collapsibleSidebar?: boolean;
  sidebarCollapsed?: boolean;
  onSidebarCollapsedChange?: (collapsed: boolean) => void;
  simulatedWidth?: number;
  contained?: boolean;
  sidebarHeader?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  hotCornerAction?: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

function renderNavIcon(icon: OrangeNavItem['icon'], selected: boolean): React.ReactNode {
  return typeof icon === 'function' ? icon(selected) : icon;
}

function NavBadge({ count }: { count?: number }) {
  const locale = useOrangeLocale();
  if (!count || count <= 0) return null;
  const text = count > 99 ? '99+' : String(count);
  return (
    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--orange-badge)] px-1 text-[10px] font-semibold leading-none text-white">
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{locale.nav.unreadBadge(text)}</span>
    </span>
  );
}

interface CompactMoreButtonProps {
  items: OrangeNavItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  pillStyle: boolean;
}

function CompactMoreButton({ items, selectedId, onSelect, pillStyle }: CompactMoreButtonProps) {
  const locale = useOrangeLocale();
  const portalContainer = useOrangePortalContainer();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const collisionPadding = useFoldCollisionPadding(triggerRef, open);

  const hasSelected = items.some((item) => item.id === selectedId);
  const totalBadges = items.reduce((sum, item) => sum + Math.max(0, item.badgeCount ?? 0), 0);
  const badgeText = totalBadges > 99 ? '99+' : totalBadges > 0 ? String(totalBadges) : null;

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label={locale.nav.more}
          aria-current={hasSelected ? 'page' : undefined}
          className={cn(
            'orange-press-button relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 font-medium transition-colors',
            pillStyle
              ? cn(
                  'h-[44px] rounded-full text-[10px]',
                  hasSelected
                    ? 'bg-[var(--orange-nav-selection-pill)] text-[var(--orange-primary)]'
                    : 'text-[var(--orange-nav-normal-text)]',
                )
              : cn(
                  'h-11 rounded-xl text-[11px]',
                  hasSelected
                    ? 'text-[var(--orange-primary)]'
                    : 'text-[var(--orange-nav-normal-text)]',
                ),
          )}
        >
          <span className="relative inline-flex items-center justify-center">
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            {badgeText &&
              (pillStyle ? (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[var(--orange-badge)] ring-1 ring-[var(--orange-card-surface)]"
                  />
                  <span className="sr-only">{locale.nav.unreadBadge(badgeText)}</span>
                </>
              ) : (
                <span className="absolute -right-2.5 -top-1.5">
                  <NavBadge count={totalBadges} />
                </span>
              ))}
          </span>
          <span className="max-w-full truncate leading-none">{locale.nav.more}</span>
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal container={portalContainer}>
        <PopoverPrimitive.Content
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={collisionPadding}
          className="orange-popover-anim z-50 outline-none"
        >
          <OrangeGlassSurface
            level="L4"
            className="flex max-h-[min(320px,var(--radix-popover-content-available-height))] min-w-[168px] max-w-[240px] flex-col gap-0.5 overflow-y-auto rounded-[18px] p-1.5"
          >
            {items.map((item) => {
              const selected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? 'page' : undefined}
                  onClick={() => {
                    onSelect(item.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'orange-press-button flex min-h-[40px] w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-left text-[14px] font-medium transition-colors',
                    selected
                      ? 'bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]'
                      : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  <span className="shrink-0">{renderNavIcon(item.icon, selected)}</span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  <NavBadge count={item.badgeCount} />
                </button>
              );
            })}
          </OrangeGlassSurface>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

const toastOffsetStack = new Map<symbol, string>();

function syncGlobalToastOffset(): void {
  if (typeof document === 'undefined') return;
  const rootEl = document.documentElement;
  let latest: string | undefined;
  for (const value of toastOffsetStack.values()) {
    latest = value;
  }
  if (latest !== undefined) {
    rootEl.style.setProperty('--orange-toast-bottom-offset', latest);
  } else {
    rootEl.style.removeProperty('--orange-toast-bottom-offset');
  }
}

export function accumulateNavScroll(
  acc: number,
  delta: number,
  collapseThreshold = 56,
  expandThreshold = 28,
): { nextAcc: number; action: 'collapse' | 'expand' | null } {
  if (!Number.isFinite(delta) || delta === 0) {
    return { nextAcc: acc, action: null };
  }
  const sameDirection = acc === 0 || (acc > 0 && delta > 0) || (acc < 0 && delta < 0);
  const nextAcc = sameDirection ? acc + delta : delta;
  if (nextAcc >= collapseThreshold) {
    return { nextAcc: 0, action: 'collapse' };
  }
  if (nextAcc <= -expandThreshold) {
    return { nextAcc: 0, action: 'expand' };
  }
  return { nextAcc, action: null };
}

/**
 * 三形态自适应导航脚手架（单一稳定根容器 + 固定 key 槽位，跨断点/折叠姿态/风格切换零卸载业务子树）：
 * - `< 600px` 或 `tabletop` 悬停态: 底部 54px Duo 悬浮玻璃胶囊 / OS7 贴底通栏（超出 `maxCompactItems` 自动收进“更多”弹层）
 * - `600–899px`（含 Fold6 `841px`）: 默认 `duoInsetMode="overlay"` 叠加右下/左下角拇指区不挤内容；Classic 书本态收紧至 `64px`
 * - `>= 900px` 非悬停态: 左侧 224px 桌面常驻宽侧栏
 * - 动态同步 `--orange-toast-bottom-offset`（有底栏 `84px`，侧胶囊/侧栏 `16px`）
 */
export function OrangeAdaptiveScaffold({
  items,
  selectedId,
  onSelect,
  children,
  navStyle: navStyleProp,
  railSide: railSideProp,
  duoInsetMode = 'overlay',
  maxCompactItems = 5,
  autoCollapseOnScroll = true,
  collapsibleSidebar = true,
  sidebarCollapsed: controlledSidebarCollapsed,
  onSidebarCollapsedChange,
  simulatedWidth,
  contained = false,
  sidebarHeader,
  sidebarFooter,
  hotCornerAction,
  className,
  contentClassName,
}: OrangeAdaptiveScaffoldProps) {
  const theme = useOptionalOrangeTheme();
  const locale = useOrangeLocale();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const toastStackKeyRef = useRef<symbol | null>(null);
  const navStyle = navStyleProp ?? theme?.navStyle ?? 'duo';
  const railSide = railSideProp ?? theme?.railSide ?? 'end';
  const win = useOrangeWindow(simulatedWidth, contained ? rootRef : undefined);
  const posClass = contained ? 'absolute' : 'fixed';

  const [collapsed, setCollapsed] = useState(false);
  const [userExpandedOverPane, setUserExpandedOverPane] = useState(false);
  const minimizeKeysRef = useRef<Set<symbol>>(new Set());
  const [hasPaneMinimizeRequest, setHasPaneMinimizeRequest] = useState(false);
  const acquireRailMinimize = useCallback((key: symbol) => {
    minimizeKeysRef.current.add(key);
    setHasPaneMinimizeRequest(true);
  }, []);
  const releaseRailMinimize = useCallback((key: symbol) => {
    minimizeKeysRef.current.delete(key);
    setHasPaneMinimizeRequest(minimizeKeysRef.current.size > 0);
  }, []);
  const railMinimizeValue = useMemo<OrangeRailMinimizeContextValue>(
    () => ({ acquire: acquireRailMinimize, release: releaseRailMinimize }),
    [acquireRailMinimize, releaseRailMinimize],
  );
  const [uncontrolledSidebarCollapsed, setUncontrolledSidebarCollapsed] = useState(false);
  // 拆分 window.scrollY 与 <main onScroll> 滚动追踪，防止双滚动源互踩 delta
  const windowLastScrollTopRef = useRef(0);
  const windowScrollAccRef = useRef(0);
  const mainLastScrollTopRef = useRef(0);
  const mainScrollAccRef = useRef(0);

  const sidebarCollapsed = controlledSidebarCollapsed ?? uncontrolledSidebarCollapsed;
  const toggleSidebarCollapsed = () => {
    const next = !sidebarCollapsed;
    if (controlledSidebarCollapsed === undefined) setUncontrolledSidebarCollapsed(next);
    onSidebarCollapsedChange?.(next);
  };

  useEffect(() => {
    if (!hasPaneMinimizeRequest) {
      setUserExpandedOverPane(false);
    }
  }, [hasPaneMinimizeRequest]);

  useEffect(() => {
    setCollapsed(false);
    windowLastScrollTopRef.current = 0;
    windowScrollAccRef.current = 0;
    mainLastScrollTopRef.current = 0;
    mainScrollAccRef.current = 0;
  }, [selectedId, win.formFactor, win.posture, navStyle]);

  const isTabletop =
    win.posture === 'tabletop' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'horizontal');
  const isDesktopSidebar = win.usePermanentSidebar && !isTabletop;
  const isFoldClassic = !isDesktopSidebar && !isTabletop && win.isFoldInner && navStyle === 'classic';
  const isBookClassic = isFoldClassic && win.posture === 'book';
  const isFoldDuo = !isDesktopSidebar && !isTabletop && win.isFoldInner && navStyle === 'duo';
  const isPhoneClassic = !isDesktopSidebar && (isTabletop || !win.isFoldInner) && navStyle === 'classic';
  const isPhoneDuo = !isDesktopSidebar && (isTabletop || !win.isFoldInner) && navStyle === 'duo';
  const isSideRail = isDesktopSidebar || isFoldClassic;
  const isDuoFloating = isFoldDuo || isPhoneDuo;
  const hasBottomBar = isPhoneClassic || isPhoneDuo;
  const isStart = railSide === 'start';
  const autoMinimizedByPane = isFoldDuo && hasPaneMinimizeRequest && !userExpandedOverPane;
  const effectiveCollapsed = collapsed || autoMinimizedByPane;
  const toastBottomOffset = hasBottomBar ? '84px' : '16px';

  const skipGlobalToastOffset = contained || simulatedWidth !== undefined;
  useEffect(() => {
    if (skipGlobalToastOffset || typeof document === 'undefined') return;
    const key = toastStackKeyRef.current ?? (toastStackKeyRef.current = Symbol('orange-scaffold'));
    toastOffsetStack.set(key, toastBottomOffset);
    syncGlobalToastOffset();
    return () => {
      toastOffsetStack.delete(key);
      syncGlobalToastOffset();
    };
  }, [skipGlobalToastOffset, toastBottomOffset]);

  const updateCollapseFromScroll = (
    top: number,
    lastRef: React.MutableRefObject<number>,
    accRef: React.MutableRefObject<number>,
  ) => {
    if (top <= 16) {
      setCollapsed(false);
      accRef.current = 0;
      lastRef.current = top;
      return;
    }
    const delta = top - lastRef.current;
    lastRef.current = top;
    const { nextAcc, action } = accumulateNavScroll(accRef.current, delta);
    accRef.current = nextAcc;
    if (action === 'collapse' && top > 48) {
      setCollapsed(true);
    } else if (action === 'expand') {
      setCollapsed(false);
    }
  };

  useEffect(() => {
    if (!autoCollapseOnScroll || navStyle !== 'duo' || isDesktopSidebar || contained) return;
    if (typeof window === 'undefined') return;
    const onWindowScroll = () =>
      updateCollapseFromScroll(window.scrollY, windowLastScrollTopRef, windowScrollAccRef);
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWindowScroll);
  }, [autoCollapseOnScroll, navStyle, isDesktopSidebar, contained]);

  const handleMainScroll = (e: React.UIEvent<HTMLElement>) => {
    if (!autoCollapseOnScroll || navStyle !== 'duo' || isDesktopSidebar) return;
    updateCollapseFromScroll(e.currentTarget.scrollTop, mainLastScrollTopRef, mainScrollAccRef);
  };

  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];
  const safeMaxCompact = Math.max(2, Math.floor(maxCompactItems));
  const shouldCollapseOverflow = hasBottomBar && items.length > safeMaxCompact;
  const visibleCompactItems = shouldCollapseOverflow
    ? items.slice(0, safeMaxCompact - 1)
    : items;
  const overflowCompactItems = shouldCollapseOverflow ? items.slice(safeMaxCompact - 1) : [];

  const rootStyle: React.CSSProperties = {
    ...(isSideRail
      ? { gridTemplateColumns: 'auto minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)' }
      : isPhoneClassic
        ? { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr) auto' }
        : { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)' }),
    '--orange-toast-bottom-offset': toastBottomOffset,
  } as React.CSSProperties;

  const totalAllBadges = items.reduce((sum, item) => sum + Math.max(0, item.badgeCount ?? 0), 0);

  const mainStyle: React.CSSProperties =
    isFoldDuo && duoInsetMode === 'reserve' && !effectiveCollapsed
      ? isStart
        ? {
            gridColumn: 1,
            gridRow: 1,
            paddingLeft: 'calc(88px + env(safe-area-inset-left, 0px))',
          }
        : {
            gridColumn: 1,
            gridRow: 1,
            paddingRight: 'calc(88px + env(safe-area-inset-right, 0px))',
          }
      : isFoldDuo && duoInsetMode === 'overlay'
        ? {
            gridColumn: 1,
            gridRow: 1,
            paddingBottom: 'calc(76px + env(safe-area-inset-bottom, 0px))',
          }
        : isPhoneDuo
          ? {
              gridColumn: 1,
              gridRow: 1,
              paddingBottom: 'calc(88px + env(safe-area-inset-bottom, 0px))',
            }
          : isSideRail
            ? { gridColumn: 2, gridRow: 1 }
            : { gridColumn: 1, gridRow: 1 };

  const sideRailStyle: React.CSSProperties = isDesktopSidebar
    ? {
        gridColumn: 1,
        gridRow: 1,
        width: sidebarCollapsed
          ? 'calc(68px + env(safe-area-inset-left, 0px))'
          : 'calc(224px + env(safe-area-inset-left, 0px))',
        paddingLeft: sidebarCollapsed
          ? 'max(0.5rem, env(safe-area-inset-left, 0px))'
          : 'max(0.875rem, env(safe-area-inset-left, 0px))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
      }
    : {
        gridColumn: 1,
        gridRow: 1,
        width: isBookClassic
          ? 'calc(64px + env(safe-area-inset-left, 0px))'
          : 'calc(84px + env(safe-area-inset-left, 0px))',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
      };

  const duoContainerStyle: React.CSSProperties = isFoldDuo
    ? {
        bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
        ...(contained ? { top: '1rem' } : {}),
        ...(isStart
          ? { left: 'calc(1rem + env(safe-area-inset-left, 0px))' }
          : { right: 'calc(1rem + env(safe-area-inset-right, 0px))' }),
      }
    : {
        bottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))',
        left: 'calc(0.75rem + env(safe-area-inset-left, 0px))',
        right: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
      };

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      className={cn(
        'relative grid min-h-0 min-w-0 flex-1 bg-[var(--orange-page-bg)]',
        !contained && 'min-h-[100dvh]',
        className,
      )}
    >
      {/* 唯一常驻主内容槽位：始终位于首位并固定 key="main"，避免形态切换卸载业务子树 */}
      <main
        key="main"
        onScroll={handleMainScroll}
        style={mainStyle}
        className={cn(
          'min-h-0 min-w-0 overflow-x-hidden overflow-y-auto',
          isDuoFloating && 'orange-scroll-safe',
          isFoldDuo && duoInsetMode === 'reserve' && 'transition-[padding] duration-200',
          contentClassName,
        )}
      >
        <OrangeRailMinimizeContext.Provider value={railMinimizeValue}>
          {children}
        </OrangeRailMinimizeContext.Provider>
      </main>

      {isSideRail && (
        <aside
          key="side-rail"
          style={sideRailStyle}
          className={cn(
            'flex min-h-0 shrink-0 flex-col border-r border-[var(--orange-divider)] bg-[var(--orange-card-surface)] py-4 transition-[width] duration-200',
            !contained && 'sticky top-0 h-[100dvh]',
            isDesktopSidebar
              ? sidebarCollapsed
                ? 'items-center pr-2'
                : 'pr-3.5'
              : 'items-center gap-2',
          )}
        >
          {isDesktopSidebar && sidebarHeader && !sidebarCollapsed && (
            <div className="mb-3.5 w-full px-1.5 py-1">{sidebarHeader}</div>
          )}
          <nav
            aria-label={locale.nav.primaryNavigation}
            className={cn(
              'flex min-h-0 w-full flex-1 flex-col overflow-y-auto',
              isDesktopSidebar ? 'gap-1' : 'items-center gap-2',
            )}
          >
            {items.map((item) => {
              const selected = item.id === selectedId;
              if (isDesktopSidebar) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={sidebarCollapsed ? item.label : undefined}
                    aria-label={item.label}
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      'orange-press-button relative flex h-[var(--orange-sidebar-item-h)] w-full shrink-0 items-center rounded-[14px] text-left text-[15px] transition-colors',
                      sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3.5',
                      selected
                        ? 'bg-[var(--orange-primary)]/12 font-semibold text-[var(--orange-primary)]'
                        : 'font-medium text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
                    )}
                  >
                    <span className="shrink-0">{renderNavIcon(item.icon, selected)}</span>
                    {sidebarCollapsed ? (
                      item.badgeCount && item.badgeCount > 0 ? (
                        <span className="absolute right-1.5 top-1.5">
                          <NavBadge count={item.badgeCount} />
                        </span>
                      ) : null
                    ) : (
                      <>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        <NavBadge count={item.badgeCount} />
                      </>
                    )}
                  </button>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? 'page' : undefined}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    'orange-press-button relative flex h-[60px] shrink-0 flex-col items-center justify-center gap-1 rounded-[16px] text-[11px] font-medium transition-colors',
                    isBookClassic ? 'w-[52px]' : 'w-[68px]',
                    selected
                      ? 'bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]'
                      : 'text-[var(--orange-nav-normal-text)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  {renderNavIcon(item.icon, selected)}
                  <span className={cn('truncate', isBookClassic ? 'max-w-[46px]' : 'max-w-[60px]')}>
                    {item.label}
                  </span>
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <span className={cn('absolute top-1.5', isBookClassic ? 'right-1' : 'right-2')}>
                      <NavBadge count={item.badgeCount} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
          {(isDesktopSidebar
            ? Boolean(sidebarFooter || hotCornerAction || collapsibleSidebar)
            : Boolean(hotCornerAction)) && (
            <div className="mt-3 flex w-full shrink-0 flex-col gap-2 border-t border-[var(--orange-divider)] pt-3">
              {hotCornerAction && <div className="flex justify-center">{hotCornerAction}</div>}
              {isDesktopSidebar && sidebarFooter && !sidebarCollapsed && sidebarFooter}
              {isDesktopSidebar && collapsibleSidebar && (
                <button
                  type="button"
                  aria-expanded={!sidebarCollapsed}
                  aria-label={
                    sidebarCollapsed ? locale.nav.expandSidebar : locale.nav.collapseSidebar
                  }
                  title={
                    sidebarCollapsed ? locale.nav.expandSidebar : locale.nav.collapseSidebar
                  }
                  onClick={toggleSidebarCollapsed}
                  className={cn(
                    'orange-press-button flex h-9 items-center rounded-[10px] text-[13px] text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]',
                    sidebarCollapsed ? 'w-10 justify-center self-center' : 'gap-2 px-3',
                  )}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <>
                      <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                      <span>{locale.nav.collapseSidebar}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </aside>
      )}

      {isPhoneClassic && (
        <nav
          key="phone-classic-nav"
          aria-label={locale.nav.primaryNavigation}
          style={{
            gridColumn: 1,
            gridRow: 2,
            paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))',
            paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
          }}
          className="flex min-h-[56px] shrink-0 items-center justify-around border-t border-[var(--orange-divider)] bg-[var(--orange-bottom-nav-surface)]/92 backdrop-blur-md"
        >
          {visibleCompactItems.map((item) => {
            const selected = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={selected ? 'page' : undefined}
                onClick={() => onSelect(item.id)}
                className={cn(
                  'orange-press-button relative flex h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium',
                  selected
                    ? 'text-[var(--orange-primary)]'
                    : 'text-[var(--orange-nav-normal-text)]',
                )}
              >
                <span className="relative inline-flex items-center justify-center">
                  {renderNavIcon(item.icon, selected)}
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <span className="absolute -right-2.5 -top-1.5">
                      <NavBadge count={item.badgeCount} />
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </button>
            );
          })}
          {overflowCompactItems.length > 0 && (
            <CompactMoreButton
              items={overflowCompactItems}
              selectedId={selectedId}
              onSelect={onSelect}
              pillStyle={false}
            />
          )}
          {hotCornerAction && <div className="ml-1 shrink-0">{hotCornerAction}</div>}
        </nav>
      )}

      {isPhoneDuo && (
        <div
          key="phone-scrim"
          aria-hidden="true"
          style={{ height: 'calc(76px + env(safe-area-inset-bottom, 0px))' }}
          className={cn(
            posClass,
            'pointer-events-none inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[var(--orange-page-bg)] via-[var(--orange-page-bg)]/75 to-transparent',
          )}
        />
      )}

      {isDuoFloating && (
        <div
          key="duo-nav"
          style={duoContainerStyle}
          className={cn(
            posClass,
            'pointer-events-none z-20 flex',
            isFoldDuo
              ? 'flex-col items-center justify-end gap-2.5'
              : cn('items-center gap-2', effectiveCollapsed ? 'justify-end' : 'justify-center'),
          )}
        >
          {effectiveCollapsed ? (
            <button
              type="button"
              aria-expanded={false}
              aria-label={locale.nav.expandBar}
              onClick={() => {
                setCollapsed(false);
                if (autoMinimizedByPane) {
                  setUserExpandedOverPane(true);
                }
              }}
              className="orange-press-fab pointer-events-auto relative rounded-full"
            >
              <OrangeGlassSurface
                level="L1"
                interactiveLight
                className="flex h-[54px] w-[54px] items-center justify-center rounded-full text-[var(--orange-primary)]"
              >
                {activeItem ? renderNavIcon(activeItem.icon, true) : <Menu className="h-5 w-5" />}
              </OrangeGlassSurface>
              {totalAllBadges > 0 && (
                <span className="pointer-events-none absolute -right-0.5 -top-0.5">
                  <NavBadge count={totalAllBadges} />
                </span>
              )}
            </button>
          ) : (
            <OrangeGlassSurface
              level="L1"
              interactiveLight
              className={cn(
                'pointer-events-auto flex items-center',
                isFoldDuo
                  ? cn(
                      'orange-no-scrollbar min-h-0 flex-col gap-1.5 overflow-y-auto rounded-[28px] p-1.5',
                      contained
                        ? 'max-h-[calc(100%-96px)]'
                        : 'max-h-[calc(100dvh-116px-env(safe-area-inset-bottom,0px))]',
                    )
                  : 'h-[54px] max-w-[420px] flex-1 justify-around rounded-[27px] px-1',
              )}
            >
              <nav
                aria-label={locale.nav.primaryNavigation}
                className={cn(
                  'flex items-center',
                  isFoldDuo ? 'flex-col gap-1' : 'w-full justify-around',
                )}
              >
                {(isFoldDuo ? items : visibleCompactItems).map((item) => {
                  const selected = item.id === selectedId;
                  const badgeText =
                    item.badgeCount && item.badgeCount > 0
                      ? item.badgeCount > 99
                        ? '99+'
                        : String(item.badgeCount)
                      : null;
                  if (isFoldDuo) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-label={item.label}
                        aria-current={selected ? 'page' : undefined}
                        onClick={() => onSelect(item.id)}
                        className={cn(
                          'orange-press-button relative flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-[10px] font-medium transition-colors',
                          selected
                            ? 'bg-[var(--orange-nav-selection-pill)] text-[var(--orange-primary)]'
                            : 'text-[var(--orange-nav-normal-text)] hover:bg-[var(--orange-button-gray-fill)]',
                        )}
                      >
                        {renderNavIcon(item.icon, selected)}
                        <span className="max-w-full truncate leading-none">{item.label}</span>
                        {badgeText ? (
                          <span className="absolute right-0.5 top-0.5">
                            <NavBadge count={item.badgeCount} />
                          </span>
                        ) : null}
                      </button>
                    );
                  }
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={selected ? 'page' : undefined}
                      onClick={() => onSelect(item.id)}
                      className={cn(
                        'orange-press-button relative flex h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] font-medium transition-colors',
                        selected
                          ? 'bg-[var(--orange-nav-selection-pill)] text-[var(--orange-primary)]'
                          : 'text-[var(--orange-nav-normal-text)]',
                      )}
                    >
                      <span className="relative inline-flex items-center justify-center">
                        {renderNavIcon(item.icon, selected)}
                        {badgeText ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[var(--orange-badge)] ring-1 ring-[var(--orange-card-surface)]"
                            />
                            <span className="sr-only">{locale.nav.unreadBadge(badgeText)}</span>
                          </>
                        ) : null}
                      </span>
                      <span className="max-w-full truncate leading-none">{item.label}</span>
                    </button>
                  );
                })}
                {!isFoldDuo && overflowCompactItems.length > 0 && (
                  <CompactMoreButton
                    items={overflowCompactItems}
                    selectedId={selectedId}
                    onSelect={onSelect}
                    pillStyle
                  />
                )}
              </nav>
              {isFoldDuo && (
                <>
                  <div
                    aria-hidden="true"
                    className="h-px w-7 shrink-0 bg-[var(--orange-divider)]"
                  />
                  <button
                    type="button"
                    aria-expanded={true}
                    aria-label={locale.nav.collapseBar}
                    title={locale.nav.collapseBar}
                    onClick={() => {
                      setCollapsed(true);
                      setUserExpandedOverPane(false);
                    }}
                    className="orange-press-button flex h-8 w-10 shrink-0 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                  >
                    {isStart ? (
                      <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <PanelRightClose className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </>
              )}
            </OrangeGlassSurface>
          )}
          {hotCornerAction && <div className="pointer-events-auto shrink-0">{hotCornerAction}</div>}
        </div>
      )}
    </div>
  );
}
