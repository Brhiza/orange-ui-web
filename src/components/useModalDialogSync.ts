import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';

function isPointOutsideRect(x: number, y: number, rect: DOMRect): boolean {
  return x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;
}

function isToastLayerEvent(e: PointerEvent): boolean {
  if (typeof e.composedPath === 'function') {
    for (const node of e.composedPath()) {
      if (node instanceof Element && node.closest?.('.orange-toast-layer')) {
        return true;
      }
    }
  }
  if (e.target instanceof Element && e.target.closest?.('.orange-toast-layer')) {
    return true;
  }
  if (typeof document !== 'undefined' && typeof document.elementsFromPoint === 'function') {
    const stack = document.elementsFromPoint(e.clientX, e.clientY);
    for (const el of stack) {
      if (el instanceof Element && el.closest?.('.orange-toast-layer')) {
        return true;
      }
    }
  }
  return false;
}

function safeShowModal(dialog: HTMLDialogElement): boolean {
  if (!dialog.isConnected || dialog.open) return false;
  try {
    dialog.showModal();
    return true;
  } catch {
    return false;
  }
}

export interface UseModalDialogSyncOptions {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lightDismiss?: boolean;
  onAfterOpen?: () => void;
}

/**
 * 同步受控 `open` 与原生 `<dialog>` Top Layer，防重复回调、防父组件拦截后脱节、防异步 close 竞态，并兼容全浏览器遮罩轻触关闭与 Toast 穿透。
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
  const closeGenRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // 统一强制 closedby="closerequest"，避免 Chrome 134+ closedby="any" 点击 .orange-toast-layer 时误关弹窗
    dialog.setAttribute('closedby', 'closerequest');
    if (!dialog.isConnected) return;

    if (open) {
      closeGenRef.current += 1;
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      closingFromPropRef.current = false;
      if (!dialog.open) {
        if (safeShowModal(dialog)) {
          onAfterOpenRef.current?.();
        }
      } else {
        onAfterOpenRef.current?.();
      }
    } else {
      closeGenRef.current += 1;
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (dialog.open) {
        closingFromPropRef.current = true;
        dialog.close();
      }
    }
  }, [dialogRef, open]);

  useEffect(() => {
    return () => {
      closeGenRef.current += 1;
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !lightDismiss) return;
    // 统一由自主 pointerdown/pointerup 精准判定外部点击并显式放行 .orange-toast-layer
    dialog.setAttribute('closedby', 'closerequest');

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) {
        pressedOutside = false;
        return;
      }
      if (e.target !== dialog || !dialog.open || isToastLayerEvent(e)) {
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
        !isToastLayerEvent(e) &&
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
    const dialog = dialogRef.current;
    // 若在异步 close 事件抵达前弹窗已被重新打开，直接忽略过期事件
    if (!dialog || dialog.open) return;

    if (closingFromPropRef.current) {
      closingFromPropRef.current = false;
      return;
    }

    const gen = ++closeGenRef.current;
    onOpenChangeRef.current(false);

    // 若父组件在受控状态下拦截关闭并维持 open=true，下一帧恢复原生模态打开状态并重调 onAfterOpen
    if (typeof requestAnimationFrame === 'function') {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (closeGenRef.current !== gen) return;
        const current = dialogRef.current;
        if (openRef.current && current && current.isConnected && !current.open) {
          if (safeShowModal(current)) {
            onAfterOpenRef.current?.();
          }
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
