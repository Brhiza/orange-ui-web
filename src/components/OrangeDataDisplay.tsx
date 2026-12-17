import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeEmptyState } from './OrangeFeedback.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

export interface OrangeColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  hideOnMobile?: boolean;
  sortValue?: (row: T) => string | number;
  render?: (row: T) => React.ReactNode;
}

export interface OrangeDataTableProps<T> {
  data: T[];
  columns: OrangeColumnDef<T>[];
  rowKey: (row: T, index: number) => string;
  label?: string;
  mobileMode?: 'cards' | 'scroll';
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  className?: string;
}

export function OrangeDataTable<T>({
  data,
  columns,
  rowKey,
  label = '数据表格',
  mobileMode = 'cards',
  onRowClick,
  emptyTitle = '暂无数据',
  className,
}: OrangeDataTableProps<T>) {
  const win = useOrangeWindow();
  const [sortState, setSortState] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col) return data;
    return [...data].sort((a, b) => {
      const va = col.sortValue
        ? col.sortValue(a)
        : String((a as Record<string, unknown>)[col.key] ?? '');
      const vb = col.sortValue
        ? col.sortValue(b)
        : String((b as Record<string, unknown>)[col.key] ?? '');
      const cmp =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb), 'zh-CN');
      return sortState.dir === 'asc' ? cmp : -cmp;
    });
  }, [data, columns, sortState]);

  const toggleSort = (key: string) => {
    setSortState((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      return prev.dir === 'asc' ? { key, dir: 'desc' } : null;
    });
  };

  if (data.length === 0) {
    return <OrangeEmptyState title={emptyTitle} className={className} />;
  }

  if (mobileMode === 'cards' && win.formFactor === 'phone') {
    const visibleCols = columns.filter((c) => !c.hideOnMobile);
    return (
      <div className={cn('flex flex-col gap-2.5', className)}>
        {sortedData.map((row, idx) => {
          const Tag = onRowClick ? 'button' : 'div';
          return (
            <Tag
              key={rowKey(row, idx)}
              {...(onRowClick ? { type: 'button' as const, onClick: () => onRowClick(row) } : {})}
              className={cn(
                'flex w-full flex-col gap-1.5 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-3.5 text-left dark:border-white/[0.06]',
                onRowClick && 'orange-press-card cursor-pointer',
              )}
            >
              {visibleCols.map((col) => (
                <div key={col.key} className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="shrink-0 text-[var(--orange-text-secondary)]">{col.header}</span>
                  <span className="min-w-0 truncate font-medium text-[var(--orange-text-primary)]">
                    {col.render
                      ? col.render(row)
                      : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </span>
                </div>
              ))}
            </Tag>
          );
        })}
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={label}
      className={cn(
        'orange-table-wrapper rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] dark:border-white/[0.06]',
        className,
      )}
    >
      <table className="w-full border-collapse text-left text-[13px]">
        <thead className="sticky top-0 z-10 bg-[var(--orange-card-surface)]">
          <tr className="border-b border-[var(--orange-divider)] text-[12px] text-[var(--orange-text-secondary)]">
            {columns.map((col) => {
              const active = sortState?.key === col.key;
              const ariaSort = active
                ? sortState.dir === 'asc'
                  ? 'ascending'
                  : 'descending'
                : col.sortable
                  ? 'none'
                  : undefined;
              return (
                <th
                  key={col.key}
                  aria-sort={ariaSort}
                  className={cn(
                    'whitespace-nowrap px-3.5 py-2.5 font-medium',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                  )}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[var(--orange-text-primary)]"
                    >
                      <span>{col.header}</span>
                      {active &&
                        (sortState.dir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 text-[var(--orange-primary)]" />
                        ) : (
                          <ArrowDown className="h-3 w-3 text-[var(--orange-primary)]" />
                        ))}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--orange-divider)]">
          {sortedData.map((row, idx) => (
            <tr
              key={rowKey(row, idx)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                'transition-colors',
                onRowClick && 'cursor-pointer hover:bg-[var(--orange-button-gray-fill)]',
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    'whitespace-nowrap px-3.5 py-2.5 text-[var(--orange-text-primary)]',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                  )}
                >
                  {col.render
                    ? col.render(row)
                    : String((row as Record<string, unknown>)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface OrangeKeyValueRowProps {
  label: string;
  value: string;
  monospace?: boolean;
  copyable?: boolean;
  onCopied?: (value: string) => void;
  className?: string;
}

export function OrangeKeyValueRow({
  label,
  value,
  monospace = false,
  copyable = false,
  onCopied,
  className,
}: OrangeKeyValueRowProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.(value);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div
      className={cn(
        'flex min-h-[42px] items-center justify-between gap-4 border-b border-[var(--orange-divider)] py-2 last:border-b-0',
        className,
      )}
    >
      <span className="shrink-0 text-[13px] text-[var(--orange-text-secondary)]">{label}</span>
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            'truncate text-[13px] font-medium text-[var(--orange-text-primary)]',
            monospace && 'font-mono',
          )}
        >
          {value}
        </span>
        {copyable && (
          <button
            type="button"
            aria-label={`复制 ${label}`}
            onClick={handleCopy}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--orange-success)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export interface OrangeCodeBlockProps {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  maxHeight?: number;
  copyable?: boolean;
  className?: string;
}

export function OrangeCodeBlock({
  code,
  language = 'text',
  showLineNumbers = false,
  maxHeight = 280,
  copyable = true,
  className,
}: OrangeCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[var(--orange-radius-card)] border border-[var(--orange-divider)] bg-[var(--orange-card-surface)]',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-[var(--orange-divider)] px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-[var(--orange-text-secondary)]">
        <span>{language}</span>
        {copyable && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 normal-case text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[var(--orange-success)]" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>复制</span>
              </>
            )}
          </button>
        )}
      </div>
      <pre
        style={{ maxHeight: `${maxHeight}px` }}
        className="overflow-auto p-3.5 font-mono text-[12px] leading-[1.6] text-[var(--orange-text-primary)]"
      >
        <code>
          {showLineNumbers
            ? lines.map((line, i) => (
                <div key={i} className="flex gap-3">
                  <span className="w-6 shrink-0 select-none text-right text-[var(--orange-text-tertiary)]">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">{line || ' '}</span>
                </div>
              ))
            : code}
        </code>
      </pre>
    </div>
  );
}

export interface OrangeFilterOption {
  id: string;
  label: string;
  count?: number;
}

export interface OrangeFilterBarProps {
  options: OrangeFilterOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  multiple?: boolean;
  className?: string;
}

export function OrangeFilterBar({
  options,
  selectedIds,
  onChange,
  multiple = false,
  className,
}: OrangeFilterBarProps) {
  const toggle = (id: string) => {
    if (!multiple) {
      onChange([id]);
      return;
    }
    const exists = selectedIds.includes(id);
    onChange(exists ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  };

  return (
    <div className={cn('flex items-center gap-2 overflow-x-auto pb-1', className)}>
      {options.map((opt) => {
        const active = selectedIds.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(opt.id)}
            className={cn(
              'orange-press-button inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors',
              active
                ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
                : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] hover:brightness-95',
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className={active ? 'opacity-85' : 'text-[var(--orange-text-secondary)]'}>
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type OrangePaginationToken = number | 'ellipsis';

export function buildPaginationItems(page: number, totalPages: number): OrangePaginationToken[] {
  if (totalPages <= 1) return [1];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: OrangePaginationToken[] = [1];
  const left = Math.max(2, page - 1);
  const right = Math.min(totalPages - 1, page + 1);
  if (left > 2) items.push('ellipsis');
  for (let p = left; p <= right; p += 1) items.push(p);
  if (right < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

export interface OrangePaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function OrangePagination({
  page,
  totalPages,
  onPageChange,
  className,
}: OrangePaginationProps) {
  const tokens = buildPaginationItems(page, totalPages);
  return (
    <nav aria-label="分页" className={cn('flex items-center gap-1', className)}>
      <button
        type="button"
        aria-label="上一页"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="orange-press-button flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {tokens.map((tok, i) =>
        tok === 'ellipsis' ? (
          <span
            key={`e-${i}`}
            className="px-1.5 text-[12px] text-[var(--orange-text-secondary)]"
          >
            …
          </span>
        ) : (
          <button
            key={tok}
            type="button"
            aria-current={tok === page ? 'page' : undefined}
            onClick={() => onPageChange(tok)}
            className={cn(
              'orange-press-button flex h-8 min-w-[32px] items-center justify-center rounded-full px-2 text-[13px] font-medium tabular-nums',
              tok === page
                ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
                : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
            )}
          >
            {tok}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="下一页"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="orange-press-button flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
