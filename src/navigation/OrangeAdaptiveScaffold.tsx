import React, { useEffect, useRef, useState } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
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

function NavBadge({ count }: { count?: number }) {
  if (!count || count <= 0) return null;
  const text = count > 99 ? '99+' : String(count);
  return (
    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--orange-badge)] px-1 text-[10px] font-semibold leading-none text-white">
      {text}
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
 * 三形态自适应导航脚手架：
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
  const navStyle = navStyleProp ?? theme?.navStyle ?? 'duo';
  const railSide = railSideProp ?? theme?.railSide ?? 'end';
  const win = useOrangeWindow(simulatedWidth);
  const posClass = contained ? 'absolute' : 'fixed';

  const [collapsed, setCollapsed] = useState(false);
  const [uncontrolledSidebarCollapsed, setUncontrolledSidebarCollapsed] = useState(false);
  const lastScrollTopRef = useRef(0);
  const scrollAccRef = useRef(0);

  const sidebarCollapsed = controlledSidebarCollapsed ?? uncontrolledSidebarCollapsed;
  const toggleSidebarCollapsed = () => {
    const next = !sidebarCollapsed;
    if (controlledSidebarCollapsed === undefined) setUncontrolledSidebarCollapsed(next);
    onSidebarCollapsedChange?.(next);
  };

  useEffect(() => {
    setCollapsed(false);
    lastScrollTopRef.current = 0;
    scrollAccRef.current = 0;
  }, [selectedId, win.formFactor, navStyle]);

  const updateCollapseFromScroll = (top: number) => {
    if (top <= 16) {
      setCollapsed(false);
      scrollAccRef.current = 0;
      lastScrollTopRef.current = top;
      return;
    }
    const delta = top - lastScrollTopRef.current;
    lastScrollTopRef.current = top;
    const { nextAcc, action } = accumulateNavScroll(scrollAccRef.current, delta);
    scrollAccRef.current = nextAcc;
    if (action === 'collapse' && top > 48) {
      setCollapsed(true);
    } else if (action === 'expand') {
      setCollapsed(false);
    }
  };

  useEffect(() => {
    if (!autoCollapseOnScroll || navStyle !== 'duo' || win.usePermanentSidebar || contained) return;
    if (typeof window === 'undefined') return;
    const onWindowScroll = () => updateCollapseFromScroll(window.scrollY);
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWindowScroll);
  }, [autoCollapseOnScroll, navStyle, win.usePermanentSidebar, contained]);

  const handleMainScroll = (e: React.UIEvent<HTMLElement>) => {
    if (!autoCollapseOnScroll || navStyle !== 'duo' || win.usePermanentSidebar) return;
    updateCollapseFromScroll(e.currentTarget.scrollTop);
  };

  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  // 1. 桌面宽屏 >= 900px：左侧 224px 常驻宽侧栏（可折叠至 68px 图标栏）
  if (win.usePermanentSidebar) {
    return (
      <div className={cn('flex min-h-0 min-w-0 flex-1 bg-[var(--orange-page-bg)]', className)}>
        <aside
          style={{
            paddingLeft: sidebarCollapsed
              ? 'max(0.5rem, env(safe-area-inset-left, 0px))'
              : 'max(0.875rem, env(safe-area-inset-left, 0px))',
            paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
          }}
          className={cn(
            'flex shrink-0 flex-col border-r border-[var(--orange-divider)] bg-[var(--orange-card-surface)] py-4 transition-[width] duration-200',
            !contained && 'sticky top-0 max-h-[100dvh]',
            sidebarCollapsed ? 'w-[68px] items-center pr-2' : 'w-[224px] pr-3.5',
          )}
        >
          {sidebarHeader && !sidebarCollapsed && (
            <div className="mb-3.5 px-1.5 py-1">{sidebarHeader}</div>
          )}
          <nav aria-label="主导航" className="flex flex-1 flex-col gap-1 overflow-y-auto w-full">
            {items.map((item) => {
              const selected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={selected ? 'page' : undefined}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    'orange-press-button relative flex h-[var(--orange-sidebar-item-h)] w-full items-center rounded-[14px] text-left text-[15px] transition-colors',
                    sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3.5',
                    selected
                      ? 'bg-[var(--orange-primary)]/12 font-semibold text-[var(--orange-primary)]'
                      : 'font-medium text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  <span className="shrink-0">{item.icon(selected)}</span>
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
            })}
          </nav>
          {(sidebarFooter || hotCornerAction || collapsibleSidebar) && (
            <div className="mt-3 flex w-full flex-col gap-2 border-t border-[var(--orange-divider)] pt-3">
              {hotCornerAction && (
                <div className="flex justify-center">{hotCornerAction}</div>
              )}
              {sidebarFooter && !sidebarCollapsed && sidebarFooter}
              {collapsibleSidebar && (
                <button
                  type="button"
                  aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
                  title={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
                  onClick={toggleSidebarCollapsed}
                  className={cn(
                    'orange-press-button flex h-9 items-center rounded-[10px] text-[13px] text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]',
                    sidebarCollapsed ? 'w-10 justify-center self-center' : 'gap-2 px-3',
                  )}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="h-4 w-4" />
                  ) : (
                    <>
                      <PanelLeftClose className="h-4 w-4" />
                      <span>收起侧栏</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </aside>
        <main className={cn('min-w-0 flex-1 overflow-x-hidden overflow-y-auto', contentClassName)}>
          {children}
        </main>
      </div>
    );
  }

  // 2. 折叠屏内屏 600–899px
  if (win.isFoldInner) {
    if (navStyle === 'classic') {
      return (
        <div className={cn('flex min-h-0 min-w-0 flex-1 bg-[var(--orange-page-bg)]', className)}>
          <nav
            aria-label="主导航"
            style={{
              paddingLeft: 'env(safe-area-inset-left, 0px)',
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
            }}
            className={cn(
              'flex w-[84px] shrink-0 flex-col items-center gap-2 border-r border-[var(--orange-divider)] bg-[var(--orange-card-surface)] py-4',
              !contained && 'sticky top-0 max-h-[100dvh]',
            )}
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
                    'orange-press-button relative flex h-[60px] w-[68px] flex-col items-center justify-center gap-1 rounded-[16px] text-[11px] font-medium transition-colors',
                    selected
                      ? 'bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]'
                      : 'text-[var(--orange-nav-normal-text)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  {item.icon(selected)}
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
          <main className={cn('min-w-0 flex-1 overflow-x-hidden overflow-y-auto', contentClassName)}>
            {children}
          </main>
        </div>
      );
    }

    const isStart = railSide === 'start';
    return (
      <div className={cn('relative flex min-h-0 min-w-0 flex-1 bg-[var(--orange-page-bg)]', className)}>
        <main
          onScroll={handleMainScroll}
          className={cn(
            'orange-scroll-safe min-w-0 flex-1 overflow-x-hidden overflow-y-auto',
            isStart ? 'pl-[88px]' : 'pr-[88px]',
            contentClassName,
          )}
        >
          {children}
        </main>
        <div
          style={{
            bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
            ...(isStart
              ? { left: 'calc(1rem + env(safe-area-inset-left, 0px))' }
              : { right: 'calc(1rem + env(safe-area-inset-right, 0px))' }),
          }}
          className={cn(posClass, 'z-20 flex flex-col items-center gap-2.5')}
        >
          {collapsed ? (
            <button
              type="button"
              aria-label="展开导航"
              onClick={() => setCollapsed(false)}
              className="orange-press-fab rounded-full"
            >
              <OrangeGlassSurface
                level="L1"
                interactiveLight
                className="flex h-[54px] w-[54px] items-center justify-center rounded-full text-[var(--orange-primary)]"
              >
                {activeItem ? activeItem.icon(true) : <Menu className="h-5 w-5" />}
              </OrangeGlassSurface>
            </button>
          ) : (
            <OrangeGlassSurface
              level="L1"
              interactiveLight
              className="orange-no-scrollbar flex max-h-[calc(100dvh-116px-env(safe-area-inset-bottom,0px))] flex-col items-center gap-1.5 overflow-y-auto rounded-[28px] p-1.5"
            >
              <nav aria-label="主导航" className="flex flex-col items-center gap-1">
                {items.map((item) => {
                  const selected = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.label}
                      aria-current={selected ? 'page' : undefined}
                      onClick={() => onSelect(item.id)}
                      className={cn(
                        'orange-press-button relative flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-colors',
                        selected
                          ? 'bg-[var(--orange-nav-selection-pill)] text-[var(--orange-primary)]'
                          : 'text-[var(--orange-nav-normal-text)] hover:bg-[var(--orange-button-gray-fill)]',
                      )}
                    >
                      {item.icon(selected)}
                      <span className="leading-none">{item.label}</span>
                      {item.badgeCount && item.badgeCount > 0 ? (
                        <span className="absolute right-0.5 top-0.5">
                          <NavBadge count={item.badgeCount} />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </OrangeGlassSurface>
          )}
          {hotCornerAction && <div className="shrink-0">{hotCornerAction}</div>}
        </div>
      </div>
    );
  }

  // 3. 折叠屏外屏 / 直板手机 < 600px
  if (navStyle === 'classic') {
    return (
      <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--orange-page-bg)]', className)}>
        <main className={cn('min-h-0 flex-1 overflow-x-hidden overflow-y-auto', contentClassName)}>
          {children}
        </main>
        <nav
          aria-label="主导航"
          style={{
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
                {item.icon(selected)}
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
      </div>
    );
  }

  return (
    <div className={cn('relative flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--orange-page-bg)]', className)}>
      <main
        onScroll={handleMainScroll}
        style={{ paddingBottom: 'calc(88px + env(safe-area-inset-bottom, 0px))' }}
        className={cn('orange-scroll-safe min-h-0 flex-1 overflow-x-hidden overflow-y-auto', contentClassName)}
      >
        {children}
      </main>
      {/* 底部渐隐遮罩（对齐 Android BottomSystemBarScrim），防正文透出胶囊下方 */}
      <div
        aria-hidden="true"
        style={{ height: 'calc(76px + env(safe-area-inset-bottom, 0px))' }}
        className={cn(
          posClass,
          'pointer-events-none inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[var(--orange-page-bg)] via-[var(--orange-page-bg)]/75 to-transparent',
        )}
      />
      <div
        style={{
          bottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))',
          left: 'calc(0.75rem + env(safe-area-inset-left, 0px))',
          right: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
        }}
        className={cn(
          posClass,
          'z-20 flex items-center gap-2 transition-[justify-content] duration-200',
          collapsed ? 'justify-end' : 'justify-center',
        )}
      >
        {collapsed ? (
          <button
            type="button"
            aria-label="展开导航"
            onClick={() => setCollapsed(false)}
            className="orange-press-fab rounded-full"
          >
            <OrangeGlassSurface
              level="L1"
              interactiveLight
              className="flex h-[54px] w-[54px] items-center justify-center rounded-full text-[var(--orange-primary)]"
            >
              {activeItem ? activeItem.icon(true) : <Menu className="h-5 w-5" />}
            </OrangeGlassSurface>
          </button>
        ) : (
          <OrangeGlassSurface
            level="L1"
            interactiveLight
            className="flex h-[54px] max-w-[420px] flex-1 items-center justify-around rounded-[27px] px-1"
          >
            <nav aria-label="主导航" className="flex w-full items-center justify-around">
              {items.map((item) => {
                const selected = item.id === selectedId;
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
                      {item.icon(selected)}
                      {item.badgeCount && item.badgeCount > 0 ? (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[var(--orange-badge)] ring-1 ring-[var(--orange-card-surface)]"
                        />
                      ) : null}
                    </span>
                    <span className="max-w-full truncate leading-none">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </OrangeGlassSurface>
        )}
        {hotCornerAction && <div className="shrink-0">{hotCornerAction}</div>}
      </div>
    </div>
  );
}
