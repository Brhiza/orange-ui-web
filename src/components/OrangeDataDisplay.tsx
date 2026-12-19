import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeEmptyState, OrangeSkeletonCard } from './OrangeFeedback.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for non-HTTPS LAN / restricted WebViews
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export interface OrangeColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  hideOnMobile?: boolean;
  width?: string;
  maxWidth?: string;
  wrap?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  render?: (row: T) => React.ReactNode;
}

export function compareSortValues(
  va: string | number | null | undefined,
  vb: string | number | null | undefined,
  dir: 'asc' | 'desc',
): number {
  const isEmpty = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return true;
    if (typeof v === 'number') return !Number.isFinite(v);
    const s = String(v).trim();
    return s === '' || s === '-';
  };
  const emptyA = isEmpty(va);
  const emptyB = isEmpty(vb);
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;

  const cmp =
    typeof va === 'number' && typeof vb === 'number'
      ? va - vb
      : String(va).localeCompare(String(vb), 'zh-CN', { numeric: true });
  return dir === 'desc' ? -cmp : cmp;
}

export interface OrangeDataTableProps<T> {
  data: T[];
  columns: OrangeColumnDef<T>[];
  rowKey: (row: T, index: number) => string;
  label?: string;
  mobileMode?: 'cards' | 'scroll';
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  loading?: boolean;
  pagination?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  maxHeight?: string | number;
  className?: string;
}

export interface PaginateResult<T> {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  items: T[];
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): PaginateResult<T> {
  const total = items.length;
  const safePageSize = Math.max(1, Math.floor(Number.isFinite(pageSize) ? pageSize : 20) || 20);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(1, Math.floor(Number.isFinite(page) ? page : 1) || 1), totalPages);
  const start = (safePage - 1) * safePageSize;
  return {
    page: safePage,
    pageSize: safePageSize,
    total,
    totalPages,
    items: items.slice(start, start + safePageSize),
  };
}

export function OrangeDataTable<T>({
  data,
  columns,
  rowKey,
  label = '数据表格',
  mobileMode = 'cards',
  onRowClick,
  emptyTitle = '暂无数据',
  loading = false,
  pagination = true,
  defaultPageSize = 20,
  pageSizeOptions = [20, 50, 100],
  defaultSort,
  maxHeight,
  className,
}: OrangeDataTableProps<T>) {
  const win = useOrangeWindow();
  const [sortState, setSortState] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(defaultSort ?? null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const defaultSortKey = defaultSort?.key ?? '';
  const defaultSortDir = defaultSort?.dir ?? '';
  useEffect(() => {
    setSortState(defaultSortKey && defaultSortDir ? { key: defaultSortKey, dir: defaultSortDir as 'asc' | 'desc' } : null);
    setPage(1);
  }, [defaultSortKey, defaultSortDir]);

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col) return data;
    return [...data].sort((a, b) => {
      const va = col.sortValue
        ? col.sortValue(a)
        : ((a as Record<string, unknown>)[col.key] as string | number | null | undefined);
      const vb = col.sortValue
        ? col.sortValue(b)
        : ((b as Record<string, unknown>)[col.key] as string | number | null | undefined);
      return compareSortValues(va, vb, sortState.dir);
    });
  }, [data, columns, sortState]);

  const paged = useMemo(() => {
    if (!pagination) {
      return {
        page: 1,
        pageSize: sortedData.length || 1,
        total: sortedData.length,
        totalPages: 1,
        items: sortedData,
      };
    }
    return paginateItems(sortedData, page, pageSize);
  }, [pagination, sortedData, page, pageSize]);

  // Reset stale out-of-range page whenever data shrinks
  useEffect(() => {
    if (page > paged.totalPages) {
      setPage(paged.totalPages);
    }
  }, [page, paged.totalPages]);

  const toggleSort = (key: string) => {
    setPage(1);
    setSortState((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (defaultSort && key === defaultSort.key) {
        return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
      }
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return defaultSort ?? null;
    });
  };

  if (loading) {
    return (
      <div className={cn('flex flex-col gap-2.5', className)} aria-busy="true">
        <OrangeSkeletonCard lines={4} />
      </div>
    );
  }

  if (data.length === 0) {
    return <OrangeEmptyState title={emptyTitle} className={className} />;
  }

  const sortableCols = columns.filter((c) => c.sortable);
  const activeSortCol = sortState ? columns.find((c) => c.key === sortState.key) : undefined;
  const sortChangedFromDefault = Boolean(
    sortState && (sortState.key !== defaultSort?.key || sortState.dir !== defaultSort?.dir),
  );
  const minOptionSize = pageSizeOptions.length > 0 ? Math.min(...pageSizeOptions) : pageSize;
  const showPageButtons = pagination && paged.totalPages > 1;
  const showPageSizeSwitch = pagination && sortedData.length > minOptionSize;
  const showFooterBar = showPageButtons || showPageSizeSwitch || Boolean(activeSortCol);
  const globalOffset = (paged.page - 1) * paged.pageSize;

  const paginationBar = showFooterBar ? (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-[var(--orange-text-secondary)]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">
          {showPageButtons
            ? `共 ${paged.total} 条 · 第 ${paged.page}/${paged.totalPages} 页`
            : `共 ${paged.total} 条`}
        </span>
        {activeSortCol && sortState && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--orange-primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--orange-primary)]">
            按{activeSortCol.header}{sortState.dir === 'asc' ? '升序' : '降序'}
            {sortChangedFromDefault && (
              <button
                type="button"
                onClick={() => {
                  setSortState(defaultSort ?? null);
                  setPage(1);
                }}
                className="ml-0.5 underline hover:opacity-80"
              >
                重置
              </button>
            )}
          </span>
        )}
        {showPageSizeSwitch && (
          <div className="flex items-center gap-1">
            {pageSizeOptions.map((sizeOpt) => (
              <button
                key={sizeOpt}
                type="button"
                onClick={() => {
                  setPageSize(sizeOpt);
                  setPage(1);
                }}
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
                  pageSize === sizeOpt
                    ? 'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)]'
                    : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
                )}
              >
                {sizeOpt}条/页
              </button>
            ))}
          </div>
        )}
      </div>
      {showPageButtons && (
        <OrangePagination page={paged.page} totalPages={paged.totalPages} onPageChange={setPage} />
      )}
    </div>
  ) : null;

  if (mobileMode === 'cards' && win.formFactor === 'phone') {
    const visibleCols = columns.filter((c) => !c.hideOnMobile);
    return (
      <div className={cn('flex w-full min-w-0 flex-col gap-2.5', className)}>
        {sortableCols.length > 0 && (
          <div className="flex items-center justify-end gap-1.5">
            <select
              aria-label="排序字段"
              value={sortState ? `${sortState.key}:${sortState.dir}` : ''}
              onChange={(e) => {
                const raw = e.target.value;
                setPage(1);
                if (!raw) {
                  setSortState(null);
                  return;
                }
                const [key, dir] = raw.split(':');
                setSortState({ key, dir: dir === 'desc' ? 'desc' : 'asc' });
              }}
              className="h-8 rounded-full border border-[var(--orange-divider)] bg-[var(--orange-card-surface)] px-3 text-[12px] text-[var(--orange-text-primary)]"
            >
              <option value="">默认排序</option>
              {sortableCols.flatMap((col) => [
                <option key={`${col.key}:asc`} value={`${col.key}:asc`}>
                  {col.header} ↑
                </option>,
                <option key={`${col.key}:desc`} value={`${col.key}:desc`}>
                  {col.header} ↓
                </option>,
              ])}
            </select>
          </div>
        )}
        {paged.items.map((row, idx) => {
          const Tag = onRowClick ? 'button' : 'div';
          return (
            <Tag
              key={rowKey(row, globalOffset + idx)}
              {...(onRowClick ? { type: 'button' as const, onClick: () => onRowClick(row) } : {})}
              className={cn(
                'flex w-full flex-col gap-1.5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5 text-left',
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
        {paginationBar}
      </div>
    );
  }

  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-2.5', className)}>
      <div
        tabIndex={0}
        role="region"
        aria-label={label}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        className="orange-table-wrapper w-full min-w-0 overflow-x-auto rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]"
      >
        <table className="w-full border-separate border-spacing-0 text-left text-[13px] tabular-nums">
          <thead className="sticky top-0 z-10 bg-[var(--orange-card-surface)]">
            <tr className="text-[12px] text-[var(--orange-text-secondary)]">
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
                    style={
                      col.width || col.maxWidth
                        ? { width: col.width, maxWidth: col.maxWidth }
                        : undefined
                    }
                    className={cn(
                      'whitespace-nowrap border-b border-[var(--orange-divider)] px-[var(--orange-table-cell-x)] py-[var(--orange-table-cell-y)] font-medium',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          'inline-flex items-center gap-1 transition-colors hover:text-[var(--orange-text-primary)]',
                          active && 'font-semibold text-[var(--orange-primary)]',
                        )}
                      >
                        <span>{col.header}</span>
                        {active ? (
                          sortState.dir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-[var(--orange-primary)]" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-[var(--orange-primary)]" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {paged.items.map((row, idx) => (
              <tr
                key={rowKey(row, globalOffset + idx)}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                className={cn(
                  'group transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-[var(--orange-button-gray-fill)]',
                )}
              >
                {columns.map((col) => {
                  const rawText = col.render
                    ? undefined
                    : String((row as Record<string, unknown>)[col.key] ?? '');
                  return (
                    <td
                      key={col.key}
                      title={!col.wrap && rawText ? rawText : undefined}
                      style={
                        col.width || col.maxWidth
                          ? { width: col.width, maxWidth: col.maxWidth }
                          : undefined
                      }
                      className={cn(
                        'border-b border-[var(--orange-divider)] px-[var(--orange-table-cell-x)] py-[var(--orange-table-cell-y)] text-[var(--orange-text-primary)] group-last:border-b-0',
                        col.wrap
                          ? 'whitespace-normal break-words'
                          : 'max-w-[260px] truncate whitespace-nowrap',
                        col.align === 'right' && 'text-right',
                        col.align === 'center' && 'text-center',
                      )}
                    >
                      {col.render ? col.render(row) : rawText}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {paginationBar}
    </div>
  );
}

export interface OrangeKeyValueRowProps {
  label: string;
  value: React.ReactNode;
  copyValue?: string;
  monospace?: boolean;
  copyable?: boolean;
  onCopied?: (value: string) => void;
  className?: string;
}

export function OrangeKeyValueRow({
  label,
  value,
  copyValue,
  monospace = false,
  copyable = false,
  onCopied,
  className,
}: OrangeKeyValueRowProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const textToCopy = copyValue ?? (typeof value === 'string' || typeof value === 'number' ? String(value) : '');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (!textToCopy) return;
    const ok = await copyTextWithFallback(textToCopy);
    if (!ok) return;
    setCopied(true);
    onCopied?.(textToCopy);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setCopied(false);
    }, 1500);
  };

  return (
    <div
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] items-center justify-between gap-4 border-b border-[var(--orange-divider)] py-2 last:border-b-0',
        className,
      )}
    >
      <span className="shrink-0 text-[13px] text-[var(--orange-text-secondary)]">{label}</span>
      <div className="flex min-w-0 items-center gap-2">
        <span
          title={typeof value === 'string' ? value : undefined}
          className={cn(
            'truncate text-[13px] font-medium text-[var(--orange-text-primary)]',
            monospace && 'font-mono',
          )}
        >
          {value}
        </span>
        {copyable && textToCopy && (
          <button
            type="button"
            aria-label={`复制 ${label}`}
            onClick={handleCopy}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--orange-success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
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
  maxHeight?: number | string;
  copyable?: boolean;
  onCopied?: (code: string) => void;
  className?: string;
}

export function OrangeCodeBlock({
  code,
  language = 'text',
  showLineNumbers = false,
  maxHeight = 280,
  copyable = true,
  onCopied,
  className,
}: OrangeCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const lines = code.split('\n');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(code);
    if (!ok) return;
    setCopied(true);
    onCopied?.(code);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setCopied(false);
    }, 1500);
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
                <Check className="h-3 w-3 text-[var(--orange-success)]" aria-hidden="true" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>复制</span>
              </>
            )}
          </button>
        )}
      </div>
      <pre
        style={{ maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight }}
        className="overflow-auto p-3.5 font-mono text-[12px] leading-[1.6] text-[var(--orange-text-primary)]"
      >
        <code>
          {showLineNumbers
            ? lines.map((line, i) => (
                <div key={i} className="flex gap-3">
                  <span className="min-w-[2.5ch] shrink-0 select-none text-right tabular-nums text-[var(--orange-text-tertiary)]">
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
  disabled?: boolean;
}

export interface OrangeFilterBarProps {
  options: OrangeFilterOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  multiple?: boolean;
  allowDeselect?: boolean;
  'aria-label'?: string;
  className?: string;
}

export function OrangeFilterBar({
  options,
  selectedIds,
  onChange,
  multiple = false,
  allowDeselect = false,
  'aria-label': ariaLabel = '筛选条件',
  className,
}: OrangeFilterBarProps) {
  const filterRef = useRef<HTMLDivElement | null>(null);
  const fade = useScrollEdgeFade(filterRef, [options.length]);

  const toggle = (id: string) => {
    const exists = selectedIds.includes(id);
    if (!multiple) {
      if (exists && allowDeselect) onChange([]);
      else onChange([id]);
      return;
    }
    onChange(exists ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  };

  return (
    <div
      ref={filterRef}
      style={fade.style}
      role="group"
      aria-label={ariaLabel}
      className={cn('orange-no-scrollbar flex items-center gap-2 overflow-x-auto', className)}
    >
      {options.map((opt) => {
        const active = selectedIds.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            onClick={() => toggle(opt.id)}
            className={cn(
              'orange-press-button inline-flex h-[var(--orange-control-h-sm)] shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium disabled:pointer-events-none disabled:opacity-45',
              active
                ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
                : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-hover)]',
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className={cn('tabular-nums', active ? 'opacity-85' : 'text-[var(--orange-text-secondary)]')}>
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
  const safeTotal = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
  const safePage = Number.isFinite(page) ? Math.min(safeTotal, Math.max(1, Math.floor(page))) : 1;
  if (safeTotal <= 1) return [1];
  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }
  const items: OrangePaginationToken[] = [1];
  const left = Math.max(2, safePage - 1);
  const right = Math.min(safeTotal - 1, safePage + 1);
  if (left > 2) items.push('ellipsis');
  for (let p = left; p <= right; p += 1) items.push(p);
  if (right < safeTotal - 1) items.push('ellipsis');
  items.push(safeTotal);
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
  const safeTotal = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
  const safePage = Number.isFinite(page) ? Math.min(safeTotal, Math.max(1, Math.floor(page))) : 1;
  const tokens = buildPaginationItems(safePage, safeTotal);

  return (
    <nav aria-label="分页" className={cn('flex items-center gap-1', className)}>
      <button
        type="button"
        aria-label="上一页"
        disabled={safePage <= 1}
        onClick={() => onPageChange(Math.max(1, safePage - 1))}
        className="orange-press-button flex h-[var(--orange-control-h-sm)] w-[var(--orange-control-h-sm)] items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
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
            aria-current={tok === safePage ? 'page' : undefined}
            onClick={() => {
              if (tok !== safePage) onPageChange(tok);
            }}
            className={cn(
              'orange-press-button flex h-[var(--orange-control-h-sm)] min-w-[var(--orange-control-h-sm)] items-center justify-center rounded-full px-2 text-[13px] font-medium tabular-nums',
              tok === safePage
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
        disabled={safePage >= safeTotal}
        onClick={() => onPageChange(Math.min(safeTotal, safePage + 1))}
        className="orange-press-button flex h-[var(--orange-control-h-sm)] w-[var(--orange-control-h-sm)] items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
