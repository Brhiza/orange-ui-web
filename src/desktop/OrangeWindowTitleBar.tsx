import React from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeRuntime } from '../theme/useOrangeRuntime.js';

export type OrangeDesktopPlatform = 'auto' | 'macos' | 'windows' | 'web';

export interface OrangeWindowTitleBarProps {
  title: string;
  platform?: OrangeDesktopPlatform;
  leading?: React.ReactNode;
  center?: React.ReactNode;
  trailing?: React.ReactNode;
  hideTrafficLightsInset?: boolean;
  maximized?: boolean;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onClose?: () => void;
  className?: string;
}

/**
 * 桌面端无边框顶栏（Wails / MyGo `--wails-draggable` 与 `-webkit-app-region: drag` 就绪）。
 */
export function OrangeWindowTitleBar({
  title,
  platform = 'auto',
  leading,
  center,
  trailing,
  hideTrafficLightsInset = false,
  maximized = false,
  onMinimize,
  onMaximize,
  onClose,
  className,
}: OrangeWindowTitleBarProps) {
  const runtime = useOrangeRuntime();
  const locale = useOrangeLocale();
  const resolvedPlatform: 'macos' | 'windows' | 'web' =
    platform === 'auto'
      ? runtime.isDesktopShell
        ? runtime.os === 'macos'
          ? 'macos'
          : runtime.os === 'windows' || runtime.os === 'linux'
            ? 'windows'
            : 'web'
        : 'web'
      : platform;
  const isDesktop = resolvedPlatform === 'macos' || resolvedPlatform === 'windows';
  const showWindowControls =
    resolvedPlatform === 'windows' && Boolean(onMinimize || onMaximize || onClose);
  const hasCenter = center !== undefined && center !== null && center !== false;

  return (
    <header className={cn('sticky top-0 z-30 w-full', className)}>
      <OrangeGlassSurface
        level="L1"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingLeft: 'max(0.875rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.875rem, env(safe-area-inset-right, 0px))',
        }}
        className={cn(
          'grid min-h-[52px] items-center gap-3 border-b border-[var(--orange-divider)]',
          hasCenter ? 'grid-cols-[1fr_auto_1fr]' : 'grid-cols-[1fr_auto]',
          isDesktop && 'orange-drag-region',
        )}
      >
        <div
          className={cn(
            'flex min-w-0 items-center justify-start gap-2.5',
            resolvedPlatform === 'macos' && !hideTrafficLightsInset && 'pl-[76px]',
          )}
        >
          {leading && (
            <div className={cn('flex shrink-0 items-center', isDesktop && 'orange-no-drag')}>
              {leading}
            </div>
          )}
          <span className="truncate text-[16px] font-semibold leading-[22px] text-[var(--orange-text-toolbar)]">
            {title}
          </span>
        </div>

        {hasCenter && (
          <div className="flex min-w-0 items-center justify-center">
            <div className={cn('flex min-w-0 items-center', isDesktop && 'orange-no-drag')}>
              {center}
            </div>
          </div>
        )}

        <div className="flex min-w-0 items-center justify-end gap-1.5">
          {trailing && (
            <div className={cn('flex min-w-0 items-center gap-1.5', isDesktop && 'orange-no-drag')}>
              {trailing}
            </div>
          )}
          {showWindowControls && (
            <div
              className={cn(
                'ml-1 flex shrink-0 items-center gap-1 border-l border-[var(--orange-divider)] pl-2',
                isDesktop && 'orange-no-drag',
              )}
            >
              {onMinimize && (
                <button
                  type="button"
                  aria-label={locale.windowTitleBar.minimize}
                  onClick={onMinimize}
                  className="orange-press-toolbar flex h-7 w-7 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {onMaximize && (
                <button
                  type="button"
                  aria-label={
                    maximized ? locale.windowTitleBar.restore : locale.windowTitleBar.maximize
                  }
                  onClick={onMaximize}
                  className="orange-press-toolbar flex h-7 w-7 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  {maximized ? (
                    <Copy className="h-3 w-3 -scale-x-100" aria-hidden="true" />
                  ) : (
                    <Square className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              )}
              {onClose && (
                <button
                  type="button"
                  aria-label={locale.windowTitleBar.close}
                  onClick={onClose}
                  className="orange-press-toolbar flex h-7 w-7 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-destructive)] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </OrangeGlassSurface>
    </header>
  );
}
