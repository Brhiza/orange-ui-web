import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';

function isPointOutsideRect(x: number, y: number, rect: DOMRect): boolean {
  return x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;
}

export interface UseModalDialogSyncOptions {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lightDismiss?: boolean;
  onAfterOpen?: () => void;
}

/**
 * 同步受控 `open` 与原生 `<dialog>` Top Layer，防重复回调、防父组件拦截后脱节，并兼容 Safari/Firefox 遮罩轻触关闭。
 */
export function useModalDialogSync({
  dialogRef,
  open,
  onOpenChange,
  lightDismiss = true,
  onAfterOpen,
}: UseModalDialogSyncOptions) {
  const openRef = useRef(open);
  openRef.current = open;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const onAfterOpenRef = useRef(onAfterOpen);
  onAfterOpenRef.current = onAfterOpen;
  const closingFromPropRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.isConnected) return;
    if (open) {
      closingFromPropRef.current = false;
      if (!dialog.open) {
        dialog.showModal();
      }
      onAfterOpenRef.current?.();
    } else if (dialog.open) {
      closingFromPropRef.current = true;
      dialog.close();
    }
  }, [dialogRef, open]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !lightDismiss || typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }
    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      // Must originate on the <dialog> backdrop itself, never on portaled child popups/menus
      if (e.target !== dialog || !dialog.open) {
        pressedOutside = false;
        return;
      }
      pressedOutside = isPointOutsideRect(e.clientX, e.clientY, dialog.getBoundingClientRect());
    };
    const onPointerUp = (e: PointerEvent) => {
      const shouldClose =
        pressedOutside &&
        e.target === dialog &&
        dialog.open &&
        isPointOutsideRect(e.clientX, e.clientY, dialog.getBoundingClientRect());
      pressedOutside = false;
      if (shouldClose) {
        dialog.close();
      }
    };
    const onPointerCancel = () => {
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    dialog.addEventListener('pointercancel', onPointerCancel);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
      dialog.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [dialogRef, lightDismiss]);

  const handleClose = useCallback(() => {
    if (closingFromPropRef.current) {
      closingFromPropRef.current = false;
      return;
    }
    onOpenChangeRef.current(false);
    // 若父组件在受控状态下拦截关闭并维持 open=true，下一帧恢复原生模态打开状态
    if (typeof requestAnimationFrame === 'function') {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const dialog = dialogRef.current;
        if (openRef.current && dialog && dialog.isConnected && !dialog.open) {
          dialog.showModal();
        }
      });
    }
  }, [dialogRef]);

  const handleCancel = useCallback(
    (e: React.SyntheticEvent<HTMLDialogElement>) => {
      if (!lightDismiss) {
        e.preventDefault();
        onOpenChangeRef.current(false);
      }
    },
    [lightDismiss],
  );

  return { handleClose, handleCancel };
}
