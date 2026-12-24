import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeEmptyState, OrangeSkeletonCard } from './OrangeFeedback.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

const NATURAL_COLLATOR =
  typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
    ? new Intl.Collator('zh-CN', { numeric: true })
    : null;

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
  const textarea = document.createElement('textarea');
  try {
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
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
      : NATURAL_COLLATOR
        ? NATURAL_COLLATOR.compare(String(va), String(vb))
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
  emptyTitle,
  loading = false,
  pagination = true,
  defaultPageSize = 20,
  pageSizeOptions = [20, 50, 100],
  defaultSort,
  maxHeight,
  className,
}: OrangeDataTableProps<T>) {
  const locale = useOrangeLocale();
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

  const sortKey = sortState?.key ?? '';
  const sortDir = sortState?.dir ?? 'asc';
  const activeSortCol = sortKey ? columns.find((c) => c.key === sortKey) : undefined;
  const activeSortValueFn = activeSortCol?.sortValue;

  // Schwartzian transform: pre-extract sort values once per row and avoid re-sorting on fresh `columns` literals
  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const decorated = data.map((row) => ({
      row,
      val: activeSortValueFn
        ? activeSortValueFn(row)
        : ((row as Record<string, unknown>)[sortKey] as string | number | null | undefined),
    }));
    decorated.sort((a, b) => compareSortValues(a.val, b.val, sortDir));
    return decorated.map((item) => item.row);
  }, [data, sortKey, sortDir, activeSortValueFn]);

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
    return <OrangeEmptyState title={emptyTitle ?? locale.dataTable.empty} className={className} />;
  }

  const sortableCols = columns.filter((c) => c.sortable);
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
            ? locale.pagination.summary(paged.total, paged.page, paged.totalPages)
            : `共 ${paged.total} 条`}
        </span>
        {activeSortCol && sortState && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--orange-primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--orange-primary)]">
            {sortState.dir === 'asc'
              ? locale.dataTable.sortAsc(activeSortCol.header)
              : locale.dataTable.sortDesc(activeSortCol.header)}
            {sortChangedFromDefault && (
              <button
                type="button"
                onClick={() => {
                  setSortState(defaultSort ?? null);
                  setPage(1);
                }}
                className="ml-0.5 underline hover:opacity-80"
              >
                {locale.common.reset}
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
    const defaultSelectVal = defaultSort ? `${defaultSort.key}:${defaultSort.dir}` : '';
    return (
      <div className={cn('flex w-full min-w-0 flex-col gap-2.5', className)}>
        {sortableCols.length > 0 && (
          <div className="flex items-center justify-end gap-1.5">
            <select
              aria-label={locale.dataTable.sortLabel}
              value={sortState ? `${sortState.key}:${sortState.dir}` : ''}
              onChange={(e) => {
                const raw = e.target.value;
                setPage(1);
                if (!raw) {
                  setSortState(defaultSort ?? null);
                  return;
                }
                const sep = raw.lastIndexOf(':');
                if (sep <= 0) {
                  setSortState(defaultSort ?? null);
                  return;
                }
                const key = raw.slice(0, sep);
                const dir = raw.slice(sep + 1);
                setSortState({ key, dir: dir === 'desc' ? 'desc' : 'asc' });
              }}
              className="h-8 rounded-full border border-[var(--orange-divider)] bg-[var(--orange-card-surface)] px-3 text-[12px] text-[var(--orange-text-primary)]"
            >
              {!defaultSelectVal && <option value="">{locale.dataTable.sortDefault}</option>}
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
          const firstCol = visibleCols[0];
          const cardLabel = firstCol
            ? String((row as Record<string, unknown>)[firstCol.key] ?? firstCol.header)
            : label;
          return (
            <div
              key={rowKey(row, globalOffset + idx)}
              className={cn(
                'relative flex w-full flex-col gap-1.5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5 text-left',
                onRowClick && 'orange-press-card cursor-pointer',
              )}
            >
              {onRowClick && (
                <button
                  type="button"
                  aria-label={cardLabel}
                  onClick={() => onRowClick(row)}
                  className="absolute inset-0 cursor-pointer rounded-[var(--orange-radius-card)] focus-visible:outline-offset-[-2px]"
                />
              )}
              {visibleCols.map((col) => (
                <div
                  key={col.key}
                  className={cn(
                    'flex items-center justify-between gap-3 text-[13px]',
                    onRowClick &&
                      'pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto [&_textarea]:pointer-events-auto',
                  )}
                >
                  <span className="shrink-0 text-[var(--orange-text-secondary)]">{col.header}</span>
                  <span className="min-w-0 truncate font-medium text-[var(--orange-text-primary)]">
                    {col.render
                      ? col.render(row)
                      : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </span>
                </div>
              ))}
            </div>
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
                    scope="col"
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
                          : cn('truncate whitespace-nowrap', !col.width && !col.maxWidth && 'max-w-[260px]'),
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

export const OrangeKeyValueRow = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeKeyValueRowProps>(
  ({ label, value, copyValue, monospace = false, copyable = false, onCopied, className }, ref) => {
    const locale = useOrangeLocale();
    const [copied, setCopied] = useState(false);
    const timerRef = useRef<number | null>(null);
    const mountedRef = useRef(true);
    const textToCopy =
      copyValue ?? (typeof value === 'string' || typeof value === 'number' ? String(value) : '');

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }, []);

    const handleCopy = async () => {
      if (!textToCopy) return;
      const ok = await copyTextWithFallback(textToCopy);
      if (!ok || !mountedRef.current) return;
      setCopied(true);
      onCopied?.(textToCopy);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (mountedRef.current) setCopied(false);
      }, 1500);
    };

    return (
      <div
        ref={ref}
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
              aria-label={`${locale.common.copy} ${label}`}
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
  },
);
OrangeKeyValueRow.displayName = 'OrangeKeyValueRow';

export interface OrangeCodeBlockProps {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  maxHeight?: number | string;
  copyable?: boolean;
  onCopied?: (code: string) => void;
  className?: string;
}

export const OrangeCodeBlock = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeCodeBlockProps>(
  (
    {
      code,
      language = 'text',
      showLineNumbers = false,
      maxHeight = 280,
      copyable = true,
      onCopied,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
    const timerRef = useRef<number | null>(null);
    const mountedRef = useRef(true);
    const lines = useMemo(() => (showLineNumbers ? code.split('\n') : []), [code, showLineNumbers]);
    const lineNumWidth = `${Math.max(2, String(lines.length).length)}ch`;

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }, []);

    const handleCopy = async () => {
      const ok = await copyTextWithFallback(code);
      if (!mountedRef.current) return;
      if (ok) {
        setCopyState('copied');
        onCopied?.(code);
      } else {
        setCopyState('failed');
      }
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (mountedRef.current) setCopyState('idle');
      }, 1500);
    };

    return (
      <div
        ref={ref}
        className={cn(
          'overflow-hidden rounded-[var(--orange-radius-card)] border border-[var(--orange-divider)] bg-[var(--orange-card-surface)]',
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-[var(--orange-divider)] px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-[var(--orange-text-secondary)]">
          <span>{language}</span>
          {copyable && (
            <>
              <span className="sr-only" aria-live="polite">
                {copyState === 'copied'
                  ? locale.codeBlock.copiedAnnouncement
                  : copyState === 'failed'
                    ? locale.codeBlock.copyFailed
                    : ''}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 normal-case text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]"
              >
                {copyState === 'copied' ? (
                  <>
                    <Check className="h-3 w-3 text-[var(--orange-success)]" aria-hidden="true" />
                    <span>{locale.codeBlock.copied}</span>
                  </>
                ) : copyState === 'failed' ? (
                  <span>{locale.codeBlock.copyFailed}</span>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{locale.codeBlock.copy}</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
        <pre
          tabIndex={0}
          role="region"
          aria-label={locale.codeBlock.codeRegion}
          style={{ maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight }}
          className="overflow-auto p-3.5 font-mono text-[12px] leading-[1.6] text-[var(--orange-text-primary)]"
        >
          <code>
            {showLineNumbers
              ? lines.map((line, i) => (
                  <div key={i} className="flex gap-3">
                    <span
                      style={{ minWidth: lineNumWidth }}
                      className="shrink-0 select-none text-right tabular-nums text-[var(--orange-text-tertiary)]"
                    >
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
  },
);
OrangeCodeBlock.displayName = 'OrangeCodeBlock';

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
  'aria-label': ariaLabel,
  className,
}: OrangeFilterBarProps) {
  const locale = useOrangeLocale();
  const filterRef = useRef<HTMLDivElement | null>(null);
  const fade = useScrollEdgeFade(filterRef, [options.length]);

  const toggle = (id: string) => {
    const exists = selectedIds.includes(id);
    if (!multiple) {
      if (exists) {
        if (allowDeselect) onChange([]);
        return;
      }
      onChange([id]);
      return;
    }
    onChange(exists ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  };

  return (
    <div
      ref={filterRef}
      style={fade.style}
      role="group"
      aria-label={ariaLabel ?? locale.filterBar.label}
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
  // Always keep 7 slots so pagination controls never jump horizontally across pages
  if (safePage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', safeTotal];
  }
  if (safePage >= safeTotal - 3) {
    return [1, 'ellipsis', safeTotal - 4, safeTotal - 3, safeTotal - 2, safeTotal - 1, safeTotal];
  }
  return [1, 'ellipsis', safePage - 1, safePage, safePage + 1, 'ellipsis', safeTotal];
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
  const locale = useOrangeLocale();
  const safeTotal = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
  const safePage = Number.isFinite(page) ? Math.min(safeTotal, Math.max(1, Math.floor(page))) : 1;
  const tokens = buildPaginationItems(safePage, safeTotal);

  return (
    <nav aria-label={locale.pagination.navLabel} className={cn('flex items-center gap-1', className)}>
      <button
        type="button"
        aria-label={locale.pagination.prev}
        disabled={safePage <= 1}
        onClick={() => onPageChange(Math.max(1, safePage - 1))}
        className="orange-press-button flex h-[var(--orange-control-h-sm)] w-[var(--orange-control-h-sm)] shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      {tokens.map((tok, i) =>
        tok === 'ellipsis' ? (
          <span
            key={`e-${i}`}
            aria-hidden="true"
            className="inline-flex h-[var(--orange-control-h-sm)] w-[var(--orange-control-h-sm)] shrink-0 items-center justify-center text-[12px] text-[var(--orange-text-secondary)]"
          >
            …
          </span>
        ) : (
          <button
            key={tok}
            type="button"
            aria-label={locale.pagination.pageAria(tok)}
            aria-current={tok === safePage ? 'page' : undefined}
            onClick={() => {
              if (tok !== safePage) onPageChange(tok);
            }}
            className={cn(
              'orange-press-button flex h-[var(--orange-control-h-sm)] min-w-[var(--orange-control-h-sm)] shrink-0 items-center justify-center rounded-full px-2 text-[13px] font-medium tabular-nums',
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
        aria-label={locale.pagination.next}
        disabled={safePage >= safeTotal}
        onClick={() => onPageChange(Math.min(safeTotal, safePage + 1))}
        className="orange-press-button flex h-[var(--orange-control-h-sm)] w-[var(--orange-control-h-sm)] shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-primary)] disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
