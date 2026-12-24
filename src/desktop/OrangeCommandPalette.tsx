import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangePortalProvider } from '../components/OrangePortalContext.js';
import {
  useFoldSafeOverlay,
  type OrangeHingeStrategy,
} from '../components/useFoldSafeOverlay.js';
import { useModalDialogSync } from '../components/useModalDialogSync.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeHotkeys } from '../theme/useOrangeHotkeys.js';
import { formatShortcut, useOrangeRuntime } from '../theme/useOrangeRuntime.js';

export interface OrangeCommandItem {
  id: string;
  label: string;
  group?: string;
  shortcut?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

export interface OrangeCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: OrangeCommandItem[];
  placeholder?: string;
  enableGlobalShortcut?: boolean;
  hingeStrategy?: OrangeHingeStrategy;
}

/**
 * 全局命令面板（`Cmd / Ctrl + K`），基于原生 `<dialog>` Top Layer。
 * 折叠半折态自动避让物理折痕：`book` 落入主导手半屏，`tabletop` 落入下半屏紧贴横铰链下方。
 */
export function OrangeCommandPalette({
  open,
  onOpenChange,
  items,
  placeholder,
  enableGlobalShortcut = true,
  hingeStrategy = 'auto',
}: OrangeCommandPaletteProps) {
  const runtime = useOrangeRuntime();
  const locale = useOrangeLocale();
  const overlayLayout = useFoldSafeOverlay({ strategy: hingeStrategy, enabled: open });
  const resolvedPlaceholder = placeholder ?? locale.commandPalette.searchPlaceholder;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [portalEl, setPortalEl] = useState<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const focusRafRef = useRef<number | null>(null);
  const isComposingRef = useRef(false);
  const compositionEndAtRef = useRef(0);
  const lastNavWasKeyboardRef = useRef(false);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const suppressCloseCallbackRef = useRef(false);
  const titleId = useId();
  const listboxId = useId();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const setDialogRef = useCallback((el: HTMLDialogElement | null) => {
    dialogRef.current = el;
    setPortalEl(el);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group && item.group.toLowerCase().includes(q)),
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
    lastNavWasKeyboardRef.current = false;
  }, [query, open]);

  useEffect(() => {
    if (filtered.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= filtered.length) {
      setActiveIndex(filtered.length - 1);
    }
  }, [filtered.length, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const node = itemRefs.current[activeIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open, filtered.length]);

  useEffect(() => {
    return () => {
      if (focusRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(focusRafRef.current);
        focusRafRef.current = null;
      }
    };
  }, []);

  useOrangeHotkeys(
    [
      {
        combo: 'Mod+K',
        ignoreInputs: false,
        preventDefault: false,
        handler: (event) => {
          if (event.defaultPrevented) return;
          event.preventDefault();
          onOpenChange(!open);
        },
      },
    ],
    { enabled: enableGlobalShortcut },
  );

  const handleAfterOpen = useCallback(() => {
    suppressCloseCallbackRef.current = false;
    setQuery('');
    if (focusRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(focusRafRef.current);
      focusRafRef.current = null;
    }
    if (typeof requestAnimationFrame === 'function') {
      focusRafRef.current = requestAnimationFrame(() => {
        focusRafRef.current = null;
        inputRef.current?.focus();
      });
    } else {
      inputRef.current?.focus();
    }
  }, []);

  const handleSyncOpenChange = useCallback(
    (next: boolean) => {
      if (!next && suppressCloseCallbackRef.current) {
        suppressCloseCallbackRef.current = false;
        return;
      }
      onOpenChange(next);
    },
    [onOpenChange],
  );

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange: handleSyncOpenChange,
    lightDismiss: true,
    onAfterOpen: handleAfterOpen,
  });

  const handleSelect = (item: OrangeCommandItem) => {
    const dialog = dialogRef.current;
    // 先关闭原生 dialog 释放焦点，再执行回调避免焦点被关闭动画抢回
    if (dialog && dialog.open) {
      suppressCloseCallbackRef.current = true;
      try {
        dialog.close();
      } catch {
        suppressCloseCallbackRef.current = false;
      }
    }
    onOpenChange(false);
    item.onSelect();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const nativeEvt = e.nativeEvent as KeyboardEvent & { keyCode?: number };
    if (
      nativeEvt.isComposing ||
      isComposingRef.current ||
      nativeEvt.keyCode === 229 ||
      Date.now() - compositionEndAtRef.current < 80 ||
      filtered.length === 0
    ) {
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      lastNavWasKeyboardRef.current = true;
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      lastNavWasKeyboardRef.current = true;
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) handleSelect(target);
    }
  };

  const safeActiveIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : -1;
  const activeOptionId =
    safeActiveIndex >= 0 ? `${listboxId}-opt-${filtered[safeActiveIndex].id}` : undefined;

  const dialogStyle: React.CSSProperties = {
    '--orange-dialog-max-w': '520px',
    ...(overlayLayout.constrained
      ? {
          ...overlayLayout.style,
          ...(overlayLayout.insetTop > 0 || overlayLayout.availHeight < 560
            ? { marginTop: '16px' }
            : {}),
        }
      : {}),
  } as React.CSSProperties;

  return (
    <dialog
      ref={setDialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      style={dialogStyle}
      {...({ closedby: 'closerequest' } as Record<string, string>)}
      className="orange-dialog orange-command-palette w-[min(calc(var(--orange-overlay-avail-w,100vw)-24px),520px)] overflow-hidden rounded-[24px]"
    >
      <OrangePortalProvider value={portalEl}>
        <h2 id={titleId} className="sr-only">
          {locale.commandPalette.title}
        </h2>
        <div className="flex items-center gap-2.5 border-b border-[var(--orange-divider)] px-4 py-3 focus-within:border-[var(--orange-primary)]">
          <Search
            className="h-4 w-4 shrink-0 text-[var(--orange-text-secondary)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
              compositionEndAtRef.current = Date.now();
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={resolvedPlaceholder}
            aria-label={resolvedPlaceholder}
            className="w-full rounded-md bg-transparent text-[15px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none"
          />
          <kbd
            title={locale.commandPalette.closeHint}
            className="shrink-0 rounded-md bg-[var(--orange-button-gray-fill)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--orange-text-secondary)]"
          >
            Esc
          </kbd>
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label={locale.commandPalette.title}
          className="min-h-0 max-h-[340px] flex-1 overflow-y-auto p-2"
        >
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[var(--orange-text-secondary)]">
              {locale.commandPalette.empty}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === safeActiveIndex;
              return (
                <button
                  key={item.id}
                  id={`${listboxId}-opt-${item.id}`}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={active}
                  onMouseEnter={(e) => {
                    const prev = lastPointerPosRef.current;
                    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
                    if (
                      lastNavWasKeyboardRef.current &&
                      (!prev || (prev.x === e.clientX && prev.y === e.clientY))
                    ) {
                      return;
                    }
                    lastNavWasKeyboardRef.current = false;
                    setActiveIndex(idx);
                  }}
                  onMouseMove={(e) => {
                    const prev = lastPointerPosRef.current;
                    if (prev && prev.x === e.clientX && prev.y === e.clientY) {
                      return;
                    }
                    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
                    lastNavWasKeyboardRef.current = false;
                    if (activeIndex !== idx) {
                      setActiveIndex(idx);
                    }
                  }}
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-[12px] px-3 py-2.5 text-left transition-colors',
                    active
                      ? 'bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]'
                      : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {item.icon && <span className="shrink-0">{item.icon}</span>}
                    <span className="truncate text-[14px] font-medium">{item.label}</span>
                    {item.group && (
                      <span className="shrink-0 rounded-md bg-[var(--orange-button-gray-fill)] px-1.5 py-0.5 text-[11px] text-[var(--orange-text-secondary)]">
                        {item.group}
                      </span>
                    )}
                  </span>
                  {item.shortcut && (
                    <kbd className="shrink-0 rounded-md bg-[var(--orange-button-gray-fill)] px-1.5 py-0.5 text-[11px] text-[var(--orange-text-secondary)]">
                      {formatShortcut(item.shortcut, runtime.os)}
                    </kbd>
                  )}
                </button>
              );
            })
          )}
        </div>
      </OrangePortalProvider>
    </dialog>
  );
}
