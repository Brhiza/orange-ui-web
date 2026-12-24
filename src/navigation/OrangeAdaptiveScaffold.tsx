import React, { useEffect, useRef, useState } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import {
  useOptionalOrangeTheme,
  type OrangeNavStyle,
  type OrangeRailSide,
} from '../theme/OrangeThemeProvider.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import type { OrangeNavItem } from './types.js';

export interface OrangeAdaptiveScaffoldProps {
  items: OrangeNavItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  children: React.ReactNode;
  navStyle?: OrangeNavStyle;
  railSide?: OrangeRailSide;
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
 * - `< 600px`: 底部 54px Duo 悬浮玻璃胶囊 / OS7 贴底通栏
 * - `600–899px`（含 Fold6 `841px`）: 右侧/左侧拇指区 Duo 竖向玻璃胶囊 / OS7 84px 窄侧栏
 * - `>= 900px`: 左侧 224px 桌面常驻宽侧栏
 */
export function OrangeAdaptiveScaffold({
  items,
  selectedId,
  onSelect,
  children,
  navStyle: navStyleProp,
  railSide: railSideProp,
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
  const navStyle = navStyleProp ?? theme?.navStyle ?? 'duo';
  const railSide = railSideProp ?? theme?.railSide ?? 'end';
  const win = useOrangeWindow(simulatedWidth, contained ? rootRef : undefined);
  const posClass = contained ? 'absolute' : 'fixed';

  const [collapsed, setCollapsed] = useState(false);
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
    setCollapsed(false);
    windowLastScrollTopRef.current = 0;
    windowScrollAccRef.current = 0;
    mainLastScrollTopRef.current = 0;
    mainScrollAccRef.current = 0;
  }, [selectedId, win.formFactor, navStyle]);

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
    if (!autoCollapseOnScroll || navStyle !== 'duo' || win.usePermanentSidebar || contained) return;
    if (typeof window === 'undefined') return;
    const onWindowScroll = () =>
      updateCollapseFromScroll(window.scrollY, windowLastScrollTopRef, windowScrollAccRef);
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWindowScroll);
  }, [autoCollapseOnScroll, navStyle, win.usePermanentSidebar, contained]);

  const handleMainScroll = (e: React.UIEvent<HTMLElement>) => {
    if (!autoCollapseOnScroll || navStyle !== 'duo' || win.usePermanentSidebar) return;
    updateCollapseFromScroll(e.currentTarget.scrollTop, mainLastScrollTopRef, mainScrollAccRef);
  };

  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  const isDesktopSidebar = win.usePermanentSidebar;
  const isFoldClassic = !isDesktopSidebar && win.isFoldInner && navStyle === 'classic';
  const isFoldDuo = !isDesktopSidebar && win.isFoldInner && navStyle === 'duo';
  const isPhoneClassic = !isDesktopSidebar && !win.isFoldInner && navStyle === 'classic';
  const isPhoneDuo = !isDesktopSidebar && !win.isFoldInner && navStyle === 'duo';
  const isSideRail = isDesktopSidebar || isFoldClassic;
  const isDuoFloating = isFoldDuo || isPhoneDuo;
  const isStart = railSide === 'start';

  const rootStyle: React.CSSProperties = isSideRail
    ? { gridTemplateColumns: 'auto minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)' }
    : isPhoneClassic
      ? { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr) auto' }
      : { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)' };

  const mainStyle: React.CSSProperties | undefined = isFoldDuo
    ? collapsed
      ? { gridColumn: 1, gridRow: 1 }
      : isStart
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
        width: 'calc(84px + env(safe-area-inset-left, 0px))',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
      };

  const duoContainerStyle: React.CSSProperties = isFoldDuo
    ? {
        bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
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
      className={cn('relative grid min-h-0 min-w-0 flex-1 bg-[var(--orange-page-bg)]', className)}
    >
      {/* 唯一常驻主内容槽位：始终位于首位并固定 key="main"，避免形态切换卸载业务子树 */}
      <main
        key="main"
        onScroll={handleMainScroll}
        style={mainStyle}
        className={cn(
          'min-h-0 min-w-0 overflow-x-hidden overflow-y-auto',
          isDuoFloating && 'orange-scroll-safe',
          isFoldDuo && 'transition-[padding] duration-200',
          contentClassName,
        )}
      >
        {children}
      </main>

      {isSideRail && (
        <aside
          key="side-rail"
          style={sideRailStyle}
          className={cn(
            'flex min-h-0 shrink-0 flex-col border-r border-[var(--orange-divider)] bg-[var(--orange-card-surface)] py-4 transition-[width] duration-200',
            !contained && 'sticky top-0 max-h-[100dvh]',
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
                    'orange-press-button relative flex h-[60px] w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-[16px] text-[11px] font-medium transition-colors',
                    selected
                      ? 'bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]'
                      : 'text-[var(--orange-nav-normal-text)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  {renderNavIcon(item.icon, selected)}
                  <span className="max-w-[60px] truncate">{item.label}</span>
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <span className="absolute right-2 top-1.5">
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
          {items.map((item) => {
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
                {renderNavIcon(item.icon, selected)}
                <span className="max-w-full truncate">{item.label}</span>
                {item.badgeCount && item.badgeCount > 0 ? (
                  <span className="absolute right-2 top-0.5">
                    <NavBadge count={item.badgeCount} />
                  </span>
                ) : null}
              </button>
            );
          })}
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
              ? 'flex-col items-center gap-2.5'
              : cn('items-center gap-2', collapsed ? 'justify-end' : 'justify-center'),
          )}
        >
          {collapsed ? (
            <button
              type="button"
              aria-expanded={false}
              aria-label={locale.nav.expandBar}
              onClick={() => setCollapsed(false)}
              className="orange-press-fab pointer-events-auto rounded-full"
            >
              <OrangeGlassSurface
                level="L1"
                interactiveLight
                className="flex h-[54px] w-[54px] items-center justify-center rounded-full text-[var(--orange-primary)]"
              >
                {activeItem ? renderNavIcon(activeItem.icon, true) : <Menu className="h-5 w-5" />}
              </OrangeGlassSurface>
            </button>
          ) : (
            <OrangeGlassSurface
              level="L1"
              interactiveLight
              className={cn(
                'pointer-events-auto flex items-center',
                isFoldDuo
                  ? 'orange-no-scrollbar max-h-[calc(100dvh-116px-env(safe-area-inset-bottom,0px))] flex-col gap-1.5 overflow-y-auto rounded-[28px] p-1.5'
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
                {items.map((item) => {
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
              </nav>
            </OrangeGlassSurface>
          )}
          {hotCornerAction && <div className="pointer-events-auto shrink-0">{hotCornerAction}</div>}
        </div>
      )}
    </div>
  );
}
