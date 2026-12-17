import React, { useEffect, useRef, useState } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import {
  useOrangeTheme,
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
  const { navStyle: ctxNavStyle, railSide: ctxRailSide } = useOrangeTheme();
  const navStyle = navStyleProp ?? ctxNavStyle;
  const railSide = railSideProp ?? ctxRailSide;
  const win = useOrangeWindow(simulatedWidth);
  const posClass = contained ? 'absolute' : 'fixed';

  const [collapsed, setCollapsed] = useState(false);
  const [uncontrolledSidebarCollapsed, setUncontrolledSidebarCollapsed] = useState(false);
  const lastScrollTopRef = useRef(0);

  const sidebarCollapsed = controlledSidebarCollapsed ?? uncontrolledSidebarCollapsed;
  const toggleSidebarCollapsed = () => {
    const next = !sidebarCollapsed;
    if (controlledSidebarCollapsed === undefined) setUncontrolledSidebarCollapsed(next);
    onSidebarCollapsedChange?.(next);
  };

  useEffect(() => {
    setCollapsed(false);
    lastScrollTopRef.current = 0;
  }, [selectedId, win.formFactor, navStyle]);

  const handleMainScroll = (e: React.UIEvent<HTMLElement>) => {
    if (!autoCollapseOnScroll || navStyle !== 'duo' || win.usePermanentSidebar) return;
    const top = e.currentTarget.scrollTop;
    const delta = top - lastScrollTopRef.current;
    if (top <= 16 || delta < -16) {
      setCollapsed(false);
    } else if (top > 48 && delta > 36) {
      setCollapsed(true);
    }
    lastScrollTopRef.current = top;
  };

  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  // 1. 桌面宽屏 >= 900px：左侧 224px 常驻宽侧栏（可折叠至 68px 图标栏）
  if (win.usePermanentSidebar) {
    return (
      <div className={cn('flex min-h-0 min-w-0 flex-1 bg-[var(--orange-page-bg)]', className)}>
        <aside
          className={cn(
            'flex shrink-0 flex-col border-r border-[var(--orange-divider)] bg-[var(--orange-card-surface)] py-4 transition-[width] duration-200',
            sidebarCollapsed ? 'w-[68px] items-center px-2' : 'w-[224px] px-3.5',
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
                    'orange-press-button relative flex h-12 w-full items-center rounded-[14px] text-left text-[15px] transition-colors',
                    sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3.5',
                    selected
                      ? 'bg-[var(--orange-primary)]/12 font-semibold text-[var(--orange-primary)]'
                      : 'font-medium text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  <span className="shrink-0">{item.icon(selected)}</span>
                  {!sidebarCollapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <NavBadge count={item.badgeCount} />
                    </>
                  )}
                </button>
              );
            })}
          </nav>
          {(sidebarFooter || collapsibleSidebar) && (
            <div className="mt-3 flex w-full flex-col gap-2 border-t border-[var(--orange-divider)] pt-3">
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
            className="flex w-[84px] shrink-0 flex-col items-center gap-2 border-r border-[var(--orange-divider)] bg-[var(--orange-card-surface)] py-4"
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
          <main className={cn('min-w-0 flex-1 overflow-y-auto', contentClassName)}>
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
            'orange-scroll-safe min-w-0 flex-1 overflow-y-auto',
            isStart ? 'pl-[88px]' : 'pr-[88px]',
            contentClassName,
          )}
        >
          {children}
        </main>
        <div
          style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
          className={cn(
            posClass,
            'z-20 flex flex-col items-center gap-2.5',
            isStart ? 'left-4' : 'right-4',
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
              className="flex flex-col items-center gap-1.5 rounded-[28px] p-1.5"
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
                        'orange-press-button relative flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-colors',
                        selected
                          ? 'bg-[var(--orange-nav-selection-pill)] text-[var(--orange-primary)]'
                          : 'text-[var(--orange-nav-normal-text)] hover:bg-[var(--orange-button-gray-fill)]',
                      )}
                    >
                      {item.icon(selected)}
                      <span className="leading-none">{item.label}</span>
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
        <main className={cn('min-h-0 flex-1 overflow-y-auto', contentClassName)}>
          {children}
        </main>
        <nav
          aria-label="主导航"
          style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))' }}
          className="flex min-h-[56px] shrink-0 items-center justify-around border-t border-[var(--orange-divider)] bg-[var(--orange-bottom-nav-surface)]/92 px-2 backdrop-blur-md"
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
                  'orange-press-button flex h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium',
                  selected
                    ? 'text-[var(--orange-primary)]'
                    : 'text-[var(--orange-nav-normal-text)]',
                )}
              >
                {item.icon(selected)}
                <span className="max-w-full truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  return (
    <div className={cn('relative flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--orange-page-bg)]', className)}>
      <main
        onScroll={handleMainScroll}
        className={cn('orange-scroll-safe min-h-0 flex-1 overflow-y-auto pb-[84px]', contentClassName)}
      >
        {children}
      </main>
      <div
        style={{ bottom: 'max(0.875rem, env(safe-area-inset-bottom, 0px))' }}
        className={cn(
          posClass,
          'inset-x-3.5 z-20 flex items-center gap-2.5',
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
            className="flex h-[54px] max-w-[360px] flex-1 items-center justify-around rounded-[27px] px-1.5"
          >
            <nav aria-label="主导航" className="flex w-full items-center justify-around">
              {items.map((item) => {
                const selected = item.id === selectedId;
                const denseTabs = items.length >= 5;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      'orange-press-button flex h-[42px] min-w-0 flex-1 items-center justify-center rounded-full font-medium transition-colors',
                      denseTabs ? 'flex-col gap-0.5 px-1 text-[10px]' : 'gap-1.5 px-2 text-[12px]',
                      selected
                        ? 'bg-[var(--orange-nav-selection-pill)] text-[var(--orange-primary)]'
                        : 'text-[var(--orange-nav-normal-text)]',
                    )}
                  >
                    {item.icon(selected)}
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
