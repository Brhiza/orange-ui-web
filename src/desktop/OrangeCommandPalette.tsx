import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../components/cn.js';
import { useModalDialogSync } from '../components/useModalDialogSync.js';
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
}

/**
 * 全局命令面板（`Cmd / Ctrl + K`），基于原生 `<dialog>` Top Layer。
 */
export function OrangeCommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = '搜索命令或跳转页面',
  enableGlobalShortcut = true,
}: OrangeCommandPaletteProps) {
  const runtime = useOrangeRuntime();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const titleId = useId();
  const listboxId = useId();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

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
    if (!enableGlobalShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented || e.shiftKey || e.altKey) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableGlobalShortcut, open, onOpenChange]);

  const handleAfterOpen = useCallback(() => {
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange,
    lightDismiss: true,
    onAfterOpen: handleAfterOpen,
  });

  const handleSelect = (item: OrangeCommandItem) => {
    onOpenChange(false);
    item.onSelect();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="orange-dialog orange-command-palette w-[min(94vw,520px)] max-w-[520px] overflow-hidden rounded-[24px]"
    >
      <h2 id={titleId} className="sr-only">
        命令面板
      </h2>
      <div className="flex items-center gap-2.5 border-b border-[var(--orange-divider)] px-4 py-3 focus-within:border-[var(--orange-primary)]">
        <Search className="h-4 w-4 shrink-0 text-[var(--orange-text-secondary)]" aria-hidden="true" />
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
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full rounded-md bg-transparent text-[15px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none"
        />
        <kbd className="shrink-0 rounded-md bg-[var(--orange-button-gray-fill)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--orange-text-secondary)]">
          Esc
        </kbd>
      </div>

      <div id={listboxId} role="listbox" aria-label="命令列表" className="max-h-[340px] overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-[var(--orange-text-secondary)]">
            无匹配命令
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
                role="option"
                aria-selected={active}
                onMouseEnter={() => setActiveIndex(idx)}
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
    </dialog>
  );
}
