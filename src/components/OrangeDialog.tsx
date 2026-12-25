import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangePortalProvider } from './OrangePortalContext.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useModalDialogSync } from './useModalDialogSync.js';
import {
  useFoldSafeOverlay,
  type OrangeAnchorPoint,
  type OrangeHingeStrategy,
} from './useFoldSafeOverlay.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

export type OrangeDialogSize = 'sm' | 'md' | 'lg' | 'xl';
export type OrangeOverlayPadding = 'default' | 'compact' | 'none';

export const DIALOG_SIZE_MAX_W: Record<OrangeDialogSize, string> = {
  sm: '420px',
  md: '560px',
  lg: '780px',
  xl: '960px',
};

export interface OrangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: OrangeDialogSize;
  /** 内边距档位（容器已自带内边距，业务层无需再包外层水平 padding）。 */
  padding?: OrangeOverlayPadding;
  bodyClassName?: string;
  lightDismiss?: boolean;
  showCloseButton?: boolean;
  unmountOnClose?: boolean;
  hingeStrategy?: OrangeHingeStrategy;
  anchorPoint?: OrangeAnchorPoint | null;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 原生 `<dialog>` 弹窗（支持 sm/md/lg/xl、padding 档位、安全区适配、固定头尾滚动内容区、弹簧进出场动效）。
 * 注意：正文区已自带内边距（`default` / `compact`），请勿在 `children` 外层重复叠加水平 padding；需要全宽内容时传入 `padding="none"`。
 */
export const OrangeDialog = /*#__PURE__*/ React.forwardRef<HTMLDialogElement, OrangeDialogProps>(
  (
    {
      open,
      onOpenChange,
      title,
      description,
      children,
      footer,
      size = 'sm',
      padding = 'default',
      bodyClassName,
      lightDismiss = true,
      showCloseButton = true,
      unmountOnClose = false,
      hingeStrategy,
      anchorPoint,
      className,
      style,
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const foldLayout = useFoldSafeOverlay({
      strategy: hingeStrategy,
      anchorPoint,
      enabled: open,
    });
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const [portalEl, setPortalEl] = useState<HTMLDialogElement | null>(null);
    const titleId = useId();
    const descId = useId();

    const setDialogRef = useCallback(
      (el: HTMLDialogElement | null) => {
        dialogRef.current = el;
        setPortalEl(el);
        if (typeof forwardedRef === 'function') forwardedRef(el);
        else if (forwardedRef) forwardedRef.current = el;
      },
      [forwardedRef],
    );

    const { handleClose, handleCancel } = useModalDialogSync({
      dialogRef,
      open,
      onOpenChange,
      lightDismiss,
    });

    const shouldRenderBody = !unmountOnClose || open;

    return (
      <dialog
        ref={setDialogRef}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClose={handleClose}
        onCancel={handleCancel}
        style={{ '--orange-dialog-max-w': DIALOG_SIZE_MAX_W[size], ...foldLayout.style, ...style } as React.CSSProperties}
        {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
        className={cn(
          'orange-dialog w-[min(94vw,var(--orange-dialog-max-w,420px))] overflow-visible rounded-[24px] p-0 sm:w-[min(92vw,var(--orange-dialog-max-w,420px))] sm:rounded-[var(--orange-radius-dialog)]',
          className,
        )}
      >
        <OrangePortalProvider value={portalEl}>
          {shouldRenderBody && (
            <>
              <div
                className={cn(
                  'flex shrink-0 items-start justify-between gap-3 rounded-t-[inherit]',
                  padding === 'compact'
                    ? 'px-3.5 pt-3.5 pb-2.5 sm:px-5 sm:pt-4'
                    : 'px-4 pt-4 pb-3 sm:px-6 sm:pt-5',
                )}
              >
                <div className="min-w-0 flex-1">
                  <h2
                    id={titleId}
                    className="text-[18px] font-semibold leading-[24px] text-[var(--orange-text-primary)]"
                  >
                    {title}
                  </h2>
                  {description && (
                    <p
                      id={descId}
                      className="mt-1 text-[13px] leading-[19px] text-[var(--orange-text-secondary)]"
                    >
                      {description}
                    </p>
                  )}
                </div>
                {showCloseButton && (
                  <button
                    type="button"
                    aria-label={locale.dialog.close}
                    onClick={() => onOpenChange(false)}
                    className="orange-hit-expand orange-press-toolbar flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div
                data-orange-overlay-padding={padding}
                className={cn(
                  'min-h-0 flex-1 overflow-y-auto text-[15px] leading-[22px] text-[var(--orange-text-secondary)]',
                  padding === 'none'
                    ? 'p-0'
                    : padding === 'compact'
                      ? 'px-3.5 pb-3.5 sm:px-5 sm:pb-4'
                      : 'px-4 pb-4 sm:px-6 sm:pb-5',
                  !footer && 'rounded-b-[inherit]',
                  bodyClassName,
                )}
              >
                {children}
              </div>
              {footer && (
                <div
                  className={cn(
                    'flex shrink-0 flex-wrap items-center justify-end gap-2 rounded-b-[inherit] border-t border-[var(--orange-divider)]',
                    padding === 'compact'
                      ? 'px-3.5 py-2.5 sm:gap-2 sm:px-5 sm:py-3'
                      : 'px-4 py-3.5 sm:gap-2.5 sm:px-6 sm:py-4',
                  )}
                >
                  {footer}
                </div>
              )}
            </>
          )}
        </OrangePortalProvider>
      </dialog>
    );
  },
);
OrangeDialog.displayName = 'OrangeDialog';

export interface OrangeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  side?: 'bottom' | 'right' | 'auto';
  /** 内边距档位（容器已自带安全区外边距，业务层无需重复包裹水平 padding）。 */
  padding?: OrangeOverlayPadding;
  bodyClassName?: string;
  hingeStrategy?: OrangeHingeStrategy;
  anchorPoint?: OrangeAnchorPoint | null;
  lightDismiss?: boolean;
  showCloseButton?: boolean;
  unmountOnClose?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 底部操作面板（支持顶部拖条真实下拉关闭与弹性回弹）/ 右侧抽屉面板（支持 `--orange-sheet-w`、`padding` 档位与安全区适配）。
 * 注意：容器已自带安全区内边距，请勿在 `children` 外层重复叠加水平 padding；需要全宽内容时传入 `padding="none"`。
 */
export const OrangeSheet = /*#__PURE__*/ React.forwardRef<HTMLDialogElement, OrangeSheetProps>(
  (
    {
      open,
      onOpenChange,
      title,
      description,
      children,
      footer,
      side = 'bottom',
      padding = 'default',
      bodyClassName,
      hingeStrategy,
      anchorPoint,
      lightDismiss = true,
      showCloseButton = true,
      unmountOnClose = false,
      className,
      style,
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const win = useOrangeWindow();
    const foldLayout = useFoldSafeOverlay({
      strategy: hingeStrategy,
      anchorPoint,
      enabled: open,
    });
    const baseSide: 'bottom' | 'right' =
      side === 'auto'
        ? win.formFactor === 'phone' || win.posture === 'tabletop'
          ? 'bottom'
          : 'right'
        : side === 'right' && win.posture === 'tabletop' && hingeStrategy !== 'span'
          ? 'bottom'
          : side;
    const effectiveSide: 'bottom' | 'right' | 'left' =
      baseSide === 'right' && win.posture === 'book' && foldLayout.targetSegment === 'start'
        ? 'left'
        : baseSide;
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const [portalEl, setPortalEl] = useState<HTMLDialogElement | null>(null);
    const titleId = useId();
    const descId = useId();
    const dragStateRef = useRef<{ startY: number; startTime: number; active: boolean; dy: number }>({
      startY: 0,
      startTime: 0,
      active: false,
      dy: 0,
    });
    const closeTransformTimerRef = useRef<number | null>(null);

    const clearCloseTransformTimer = useCallback(() => {
      if (closeTransformTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(closeTransformTimerRef.current);
        closeTransformTimerRef.current = null;
      }
    }, []);

    useEffect(() => {
      if (open) {
        clearCloseTransformTimer();
        if (dialogRef.current && !dragStateRef.current.active) {
          dialogRef.current.style.transition = '';
          dialogRef.current.style.transform = '';
        }
      }
      return clearCloseTransformTimer;
    }, [open, clearCloseTransformTimer]);

    const setDialogRef = useCallback(
      (el: HTMLDialogElement | null) => {
        dialogRef.current = el;
        setPortalEl(el);
        if (typeof forwardedRef === 'function') forwardedRef(el);
        else if (forwardedRef) forwardedRef.current = el;
      },
      [forwardedRef],
    );

    const { handleClose, handleCancel } = useModalDialogSync({
      dialogRef,
      open,
      onOpenChange,
      lightDismiss,
    });

    const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!lightDismiss) return;
      if (effectiveSide !== 'bottom' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select, [data-no-drag]')) return;
      clearCloseTransformTimer();
      dragStateRef.current = { startY: e.clientY, startTime: performance.now(), active: true, dy: 0 };
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore synthetic events
      }
      if (dialogRef.current) {
        dialogRef.current.style.transition = 'none';
      }
    };

    const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragStateRef.current.active || !dialogRef.current) return;
      const dy = Math.max(0, e.clientY - dragStateRef.current.startY);
      dragStateRef.current.dy = dy;
      dialogRef.current.style.transform = dy > 0 ? `translateY(${dy}px)` : '';
    };

    const handleDragEnd = () => {
      if (!dragStateRef.current.active) return;
      const { dy, startTime } = dragStateRef.current;
      dragStateRef.current.active = false;
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = dy / elapsed;
      const dialog = dialogRef.current;
      const shouldClose = dy > 80 || (dy > 32 && velocity > 0.45);
      if (shouldClose) {
        if (dialog) {
          dialog.style.transition = '';
        }
        onOpenChange(false);
        // Keep dragged transform until close transition ends to avoid snapping back to y=0
        clearCloseTransformTimer();
        if (typeof window !== 'undefined') {
          closeTransformTimerRef.current = window.setTimeout(() => {
            closeTransformTimerRef.current = null;
            if (dialogRef.current && !dragStateRef.current.active) {
              dialogRef.current.style.transform = '';
            }
          }, 280);
        }
      } else if (dialog) {
        dialog.style.transition = '';
        dialog.style.transform = '';
      }
    };

    const placementClass =
      effectiveSide === 'right'
        ? 'ml-auto mr-0 my-0 h-[var(--orange-overlay-avail-h,100dvh)] max-h-[var(--orange-overlay-avail-h,100dvh)] w-[min(90vw,var(--orange-overlay-avail-w,100vw),var(--orange-sheet-w,360px))] rounded-l-[28px]'
        : effectiveSide === 'left'
          ? 'mr-auto ml-0 my-0 h-[var(--orange-overlay-avail-h,100dvh)] max-h-[var(--orange-overlay-avail-h,100dvh)] w-[min(90vw,var(--orange-overlay-avail-w,100vw),var(--orange-sheet-w,360px))] rounded-r-[28px]'
          : 'mt-auto mb-0 mx-auto w-[min(100vw,var(--orange-overlay-avail-w,100vw),560px)] max-h-[min(88dvh,calc(var(--orange-overlay-avail-h,100dvh)-env(safe-area-inset-bottom,0px)))] rounded-t-[28px]';
    const edgePad = padding === 'compact' ? '0.875rem' : '1.25rem';
    const safeAreaStyle: React.CSSProperties =
      effectiveSide === 'right'
        ? {
            paddingTop: `max(${edgePad}, env(safe-area-inset-top, 0px))`,
            paddingRight: `max(${edgePad}, env(safe-area-inset-right, 0px))`,
            paddingBottom: `max(${edgePad}, env(safe-area-inset-bottom, 0px))`,
            paddingLeft: edgePad,
          }
        : effectiveSide === 'left'
          ? {
              paddingTop: `max(${edgePad}, env(safe-area-inset-top, 0px))`,
              paddingRight: edgePad,
              paddingBottom: `max(${edgePad}, env(safe-area-inset-bottom, 0px))`,
              paddingLeft: `max(${edgePad}, env(safe-area-inset-left, 0px))`,
            }
          : {
              paddingTop: padding === 'compact' ? '0.625rem' : '0.75rem',
              paddingRight: `max(${edgePad}, env(safe-area-inset-right, 0px))`,
              paddingBottom: `max(${edgePad}, env(safe-area-inset-bottom, 0px))`,
              paddingLeft: `max(${edgePad}, env(safe-area-inset-left, 0px))`,
            };
    const shouldRenderBody = !unmountOnClose || open;

    return (
      <dialog
        ref={setDialogRef}
        data-side={effectiveSide}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClose={handleClose}
        onCancel={handleCancel}
        onTransitionEnd={(e) => {
          if (e.target === dialogRef.current && e.propertyName === 'transform' && !open && !dragStateRef.current.active) {
            clearCloseTransformTimer();
            dialogRef.current.style.transform = '';
          }
        }}
        style={{ ...safeAreaStyle, ...foldLayout.style, ...style }}
        {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
        className={cn('orange-sheet open:flex flex-col overflow-visible', placementClass, className)}
      >
        <OrangePortalProvider value={portalEl}>
          {shouldRenderBody && (
            <>
              <div
                onPointerDown={handleDragStart}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onPointerCancel={handleDragEnd}
                className={cn('shrink-0 rounded-t-[inherit]', effectiveSide === 'bottom' && lightDismiss && 'cursor-grab touch-none active:cursor-grabbing')}
              >
                {effectiveSide === 'bottom' && (
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-3 h-1 w-9 shrink-0 rounded-full bg-[var(--orange-text-tertiary)]/40"
                  />
                )}
                <div className="flex items-start justify-between gap-3 border-b border-[var(--orange-divider)] pb-3">
                  <div className="min-w-0 flex-1">
                    <h2
                      id={titleId}
                      className="text-[18px] font-semibold leading-[24px] text-[var(--orange-text-primary)]"
                    >
                      {title}
                    </h2>
                    {description && (
                      <p
                        id={descId}
                        className="mt-0.5 text-[12px] text-[var(--orange-text-secondary)]"
                      >
                        {description}
                      </p>
                    )}
                  </div>
                  {showCloseButton && (
                    <button
                      type="button"
                      aria-label={locale.dialog.closeSheet}
                      onClick={() => onOpenChange(false)}
                      className="orange-hit-expand orange-press-toolbar flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <div
                data-orange-overlay-padding={padding}
                className={cn(
                  'min-h-0 flex-1 overflow-y-auto',
                  padding === 'none' ? 'mt-0' : padding === 'compact' ? 'mt-2.5' : 'mt-3',
                  !footer && 'rounded-b-[inherit]',
                  bodyClassName,
                )}
              >
                {children}
              </div>
              {footer && (
                <div className="mt-3 flex shrink-0 flex-wrap items-center justify-end gap-2 rounded-b-[inherit] border-t border-[var(--orange-divider)] pt-3">
                  {footer}
                </div>
              )}
            </>
          )}
        </OrangePortalProvider>
      </dialog>
    );
  },
);
OrangeSheet.displayName = 'OrangeSheet';
