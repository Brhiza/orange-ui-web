import React, { useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangePortalProvider } from './OrangePortalContext.js';
import { useModalDialogSync } from './useModalDialogSync.js';

export interface OrangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  lightDismiss?: boolean;
  className?: string;
}

/**
 * 原生 `<dialog>` 弹窗（30px 圆角、最大 420px、Esc 与遮罩轻触关闭、防背后滚动穿透）。
 */
export function OrangeDialog({
  open,
  onOpenChange,
  title,
  children,
  footer,
  lightDismiss = true,
  className,
}: OrangeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [portalEl, setPortalEl] = useState<HTMLDialogElement | null>(null);
  const titleId = useId();

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange,
    lightDismiss,
  });

  return (
    <dialog
      ref={(el) => {
        dialogRef.current = el;
        setPortalEl(el);
      }}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
      className={cn('orange-dialog w-[min(92vw,420px)] p-6', className)}
    >
      <OrangePortalProvider value={portalEl}>
        <div className="flex items-start justify-between gap-3">
          <h2
            id={titleId}
            className="text-[18px] font-semibold leading-[24px] text-[var(--orange-text-primary)]"
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="关闭"
            onClick={() => onOpenChange(false)}
            className="orange-press-toolbar flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 text-[15px] leading-[22px] text-[var(--orange-text-secondary)]">
          {children}
        </div>
        {footer && <div className="mt-5 flex items-center justify-end gap-2.5">{footer}</div>}
      </OrangePortalProvider>
    </dialog>
  );
}

export interface OrangeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  side?: 'bottom' | 'right';
  lightDismiss?: boolean;
  className?: string;
}

/**
 * 底部操作面板 / 右侧抽屉面板（基于原生 `<dialog>`）。
 */
export function OrangeSheet({
  open,
  onOpenChange,
  title,
  children,
  side = 'bottom',
  lightDismiss = true,
  className,
}: OrangeSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [portalEl, setPortalEl] = useState<HTMLDialogElement | null>(null);
  const titleId = useId();

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange,
    lightDismiss,
  });

  const placementClass =
    side === 'right'
      ? 'ml-auto mr-0 my-0 h-[100dvh] max-h-[100dvh] w-[min(90vw,360px)] rounded-l-[28px]'
      : 'mt-auto mb-0 mx-auto w-[min(100vw,560px)] max-h-[85dvh] rounded-t-[28px]';

  return (
    <dialog
      ref={(el) => {
        dialogRef.current = el;
        setPortalEl(el);
      }}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
      className={cn('orange-sheet open:flex flex-col p-5', placementClass, className)}
    >
      <OrangePortalProvider value={portalEl}>
        {side === 'bottom' && (
          <div className="mx-auto mb-3 h-1 w-9 shrink-0 rounded-full bg-[var(--orange-text-tertiary)]/40" />
        )}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--orange-divider)] pb-3">
          <h2
            id={titleId}
            className="text-[17px] font-semibold text-[var(--orange-text-primary)]"
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="关闭面板"
            onClick={() => onOpenChange(false)}
            className="orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex-1 overflow-y-auto">{children}</div>
      </OrangePortalProvider>
    </dialog>
  );
}
