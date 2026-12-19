import React from 'react';
import { Minus, Square, X } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeRuntime } from '../theme/useOrangeRuntime.js';

export type OrangeDesktopPlatform = 'auto' | 'macos' | 'windows' | 'web';

export interface OrangeWindowTitleBarProps {
  title: string;
  platform?: OrangeDesktopPlatform;
  leading?: React.ReactNode;
  center?: React.ReactNode;
  trailing?: React.ReactNode;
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
  onMinimize,
  onMaximize,
  onClose,
  className,
}: OrangeWindowTitleBarProps) {
  const runtime = useOrangeRuntime();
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
          'grid min-h-[52px] grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-[var(--orange-divider)]',
          isDesktop && 'orange-drag-region',
        )}
      >
        <div
          className={cn(
            'flex min-w-0 items-center justify-start gap-2.5',
            resolvedPlatform === 'macos' && 'pl-[76px]',
          )}
        >
          {leading && (
            <div className={cn('flex items-center', isDesktop && 'orange-no-drag')}>
              {leading}
            </div>
          )}
          <span className="truncate text-[16px] font-semibold leading-[22px] text-[var(--orange-text-toolbar)]">
            {title}
          </span>
        </div>

        <div className={cn('flex min-w-0 items-center justify-center', isDesktop && 'orange-no-drag')}>
          {center}
        </div>

        <div className={cn('flex min-w-0 items-center justify-end gap-1.5', isDesktop && 'orange-no-drag')}>
          {trailing}
          {showWindowControls && (
            <div className="ml-1 flex shrink-0 items-center gap-1 border-l border-[var(--orange-divider)] pl-2">
              {onMinimize && (
                <button
                  type="button"
                  aria-label="最小化"
                  onClick={onMinimize}
                  className="orange-press-toolbar flex h-7 w-7 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              )}
              {onMaximize && (
                <button
                  type="button"
                  aria-label="最大化"
                  onClick={onMaximize}
                  className="orange-press-toolbar flex h-7 w-7 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  <Square className="h-3 w-3" />
                </button>
              )}
              {onClose && (
                <button
                  type="button"
                  aria-label="关闭窗口"
                  onClick={onClose}
                  className="orange-press-toolbar flex h-7 w-7 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-destructive)] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </OrangeGlassSurface>
    </header>
  );
}
