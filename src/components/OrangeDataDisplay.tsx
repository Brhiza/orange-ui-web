import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeCheckbox } from './OrangeControls.js';
import { OrangeEmptyState, OrangeSkeletonCard } from './OrangeFeedback.js';
import { useControllableState } from './useControllableState.js';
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
  /** 列宽档位优先级：1 核心常显，2 展开屏/平板（>=520px）显示，3 桌面宽屏（>=900px）显示；旧 `hideOnMobile: true` 默认等价 2。 */
  priority?: 1 | 2 | 3;
  width?: string;
  maxWidth?: string;
  wrap?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  render?: (row: T) => React.ReactNode;
}

function resolveColumnPriority<T>(col: OrangeColumnDef<T>): 1 | 2 | 3 {
  if (col.priority !== undefined) return col.priority;
  return col.hideOnMobile ? 2 : 1;
}

export type OrangeSortDirection = 'asc' | 'desc';

export interface OrangeSortState {
  key: string;
  dir: OrangeSortDirection;
}

export function compareSortValues(
  va: string | number | null | undefined,
  vb: string | number | null | undefined,
  dir: OrangeSortDirection,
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
  /** 移动端卡片/列表视图自定义每行渲染（保留分页、排序、加载态、空态与勾选逻辑）。 */
  renderMobileItem?: (row: T, index: number) => React.ReactNode;
  /** 移动端外层容器：`cards` 为独立卡片间距，`list` 为单张分割线列表容器。 */
  mobileContainer?: 'cards' | 'list';
  /** 切换到移动端视图的容器宽度阈值（px），默认 520。 */
  mobileBreakpoint?: number;
  /** 横向溢出或窄于桌面档位时吸顶首列（若开启勾选列则同步吸顶勾选列）。 */
  stickyFirstColumn?: boolean;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  loading?: boolean;
  pagination?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  defaultSort?: OrangeSortState;
  /** 后端排序模式：开启后跳过客户端排序，交由 `onSortChange` 处理。 */
  manualSort?: boolean;
  sort?: OrangeSortState | null;
  onSortChange?: (sort: OrangeSortState | null) => void;
  /** 后端分页模式：开启后直接使用传入 `data` 与 `totalItems`，交由 `onPageChange` 切换。 */
  manualPagination?: boolean;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  /** 启用行勾选与当前页全选/半选。 */
  selectable?: boolean;
  selectedRowKeys?: string[];
  defaultSelectedRowKeys?: string[];
  onSelectedRowKeysChange?: (keys: string[]) => void;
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

function OrangeDataTableInner<T>(
  {
    data,
    columns,
    rowKey,
    label,
    mobileMode = 'cards',
    renderMobileItem,
    mobileContainer = 'cards',
    mobileBreakpoint = 520,
    stickyFirstColumn = false,
    onRowClick,
    emptyTitle,
    loading = false,
    pagination = true,
    defaultPageSize = 20,
    pageSizeOptions = [20, 50, 100],
    defaultSort,
    manualSort = false,
    sort: controlledSort,
    onSortChange,
    manualPagination = false,
    page: controlledPage,
    pageSize: controlledPageSize,
    totalItems,
    onPageChange,
    selectable = false,
    selectedRowKeys,
    defaultSelectedRowKeys,
    onSelectedRowKeysChange,
    maxHeight,
    className,
  }: OrangeDataTableProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const locale = useOrangeLocale();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow(undefined, wrapperRef);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false);

  const setWrapperRef = (el: HTMLDivElement | null) => {
    wrapperRef.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };

  const [sortState, setSortState] = useControllableState<OrangeSortState | null>({
    value: controlledSort,
    defaultValue: defaultSort ?? null,
    onChange: onSortChange,
  });
  const [currentPage, setCurrentPage] = useControllableState<number>({
    value: controlledPage,
    defaultValue: 1,
    onChange: onPageChange,
  });
  const [internalPageSize, setInternalPageSize] = useState(defaultPageSize);
  const [selectedKeys, setSelectedKeys] = useControllableState<string[]>({
    value: selectedRowKeys,
    defaultValue: defaultSelectedRowKeys ?? [],
    onChange: onSelectedRowKeysChange,
  });

  const effectivePageSize =
    Math.max(
      1,
      Math.floor(
        Number.isFinite(controlledPageSize ?? internalPageSize)
          ? (controlledPageSize ?? internalPageSize)
          : 20,
      ) || 20,
    );
  const resolvedLabel = label ?? locale.dataTable.tableLabel;
  const isSortControlled = controlledSort !== undefined;

  const defaultSortKey = defaultSort?.key ?? '';
  const defaultSortDir = defaultSort?.dir ?? '';
  const didMountSortRef = useRef(false);
  useEffect(() => {
    if (!didMountSortRef.current) {
      didMountSortRef.current = true;
      return;
    }
    if (isSortControlled) return;
    setSortState(
      defaultSortKey && defaultSortDir
        ? { key: defaultSortKey, dir: defaultSortDir as OrangeSortDirection }
        : null,
    );
    setCurrentPage(1);
  }, [defaultSortKey, defaultSortDir, isSortControlled, setSortState, setCurrentPage]);

  const sortKey = sortState?.key ?? '';
  const sortDir = sortState?.dir ?? 'asc';
  const activeSortCol = sortKey ? columns.find((c) => c.key === sortKey) : undefined;
  const activeSortValueFn = activeSortCol?.sortValue;

  // Schwartzian transform: pre-extract sort values once per row and avoid re-sorting on fresh `columns` literals
  const sortedData = useMemo(() => {
    if (manualSort || !sortKey) return data;
    const decorated = data.map((row) => ({
      row,
      val: activeSortValueFn
        ? activeSortValueFn(row)
        : ((row as Record<string, unknown>)[sortKey] as string | number | null | undefined),
    }));
    decorated.sort((a, b) => compareSortValues(a.val, b.val, sortDir));
    return decorated.map((item) => item.row);
  }, [manualSort, data, sortKey, sortDir, activeSortValueFn]);

  const paged = useMemo(() => {
    if (!pagination) {
      const total =
        totalItems !== undefined && Number.isFinite(totalItems)
          ? Math.max(0, Math.floor(totalItems))
          : sortedData.length;
      return {
        page: 1,
        pageSize: sortedData.length || 1,
        total,
        totalPages: 1,
        items: sortedData,
      };
    }
    if (manualPagination) {
      const total =
        totalItems !== undefined && Number.isFinite(totalItems)
          ? Math.max(0, Math.floor(totalItems))
          : sortedData.length;
      const totalPages = Math.max(1, Math.ceil(total / effectivePageSize));
      const safePage = Math.min(
        Math.max(1, Math.floor(Number.isFinite(currentPage) ? currentPage : 1) || 1),
        totalPages,
      );
      return {
        page: safePage,
        pageSize: effectivePageSize,
        total,
        totalPages,
        items: sortedData,
      };
    }
    return paginateItems(sortedData, currentPage, effectivePageSize);
  }, [pagination, manualPagination, sortedData, currentPage, effectivePageSize, totalItems]);

  // Reset stale out-of-range page whenever data shrinks
  useEffect(() => {
    if (loading || (manualPagination && !totalItems)) return;
    if (currentPage > paged.totalPages) {
      setCurrentPage(paged.totalPages);
    }
  }, [loading, manualPagination, totalItems, currentPage, paged.totalPages, setCurrentPage]);

  const isCompactContainer = win.width < mobileBreakpoint;
  const isMediumContainer = win.width >= mobileBreakpoint && win.width < 900;
  const isCardMode = mobileMode === 'cards' && isCompactContainer;

  const visibleColumns = useMemo(() => {
    if (isCompactContainer) {
      const core = columns.filter((c) => resolveColumnPriority(c) === 1);
      return core.length > 0 ? core : columns;
    }
    if (isMediumContainer) {
      const filtered = columns.filter((c) => resolveColumnPriority(c) < 3);
      return filtered.length > 0 ? filtered : columns;
    }
    return columns;
  }, [columns, isCompactContainer, isMediumContainer]);

  const hiddenColumnCount = Math.max(0, columns.length - visibleColumns.length);

  const isEmpty = data.length === 0;

  // Measure horizontal scroll overflow only when stickyFirstColumn is requested
  useEffect(() => {
    if (!stickyFirstColumn || isCardMode || loading || isEmpty) {
      setHasHorizontalOverflow(false);
      return;
    }
    const el = tableScrollRef.current;
    if (!el) return;
    const measure = () => {
      const next = el.scrollWidth > el.clientWidth + 1;
      setHasHorizontalOverflow((prev) => (prev === next ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const tableEl = el.firstElementChild;
    if (tableEl) ro.observe(tableEl);
    return () => ro.disconnect();
  }, [stickyFirstColumn, isCardMode, loading, isEmpty, visibleColumns.length, paged.items.length, win.width]);

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

  const toggleSort = (key: string) => {
    setCurrentPage(1);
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
      <div ref={setWrapperRef} className={cn('flex flex-col gap-2.5', className)} aria-busy="true">
        <OrangeSkeletonCard lines={4} />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div ref={setWrapperRef} className={cn('w-full min-w-0', className)}>
        <OrangeEmptyState title={emptyTitle ?? locale.dataTable.empty} />
      </div>
    );
  }

  const sortableCols = columns.filter((c) => c.sortable);
  const sortChangedFromDefault = Boolean(
    sortState && (sortState.key !== defaultSort?.key || sortState.dir !== defaultSort?.dir),
  );
  const minOptionSize = pageSizeOptions.length > 0 ? Math.min(...pageSizeOptions) : effectivePageSize;
  const showPageButtons = pagination && paged.totalPages > 1;
  const showPageSizeSwitch =
    pagination && !manualPagination && controlledPageSize === undefined && sortedData.length > minOptionSize;
  const showSelectedHint = selectable && selectedSet.size > 0;
  const showFooterBar =
    showPageButtons ||
    showPageSizeSwitch ||
    Boolean(activeSortCol) ||
    hiddenColumnCount > 0 ||
    showSelectedHint;
  const globalOffset = (paged.page - 1) * paged.pageSize;

  const pageEntries = paged.items.map((row, idx) => ({
    row,
    key: rowKey(row, globalOffset + idx),
  }));
  const pageKeys = pageEntries.map((entry) => entry.key);
  const selectedOnPageCount = selectable ? pageKeys.filter((k) => selectedSet.has(k)).length : 0;
  const headerCheckState: boolean | 'indeterminate' =
    pageKeys.length > 0 && selectedOnPageCount === pageKeys.length
      ? true
      : selectedOnPageCount > 0
        ? 'indeterminate'
        : false;

  const toggleRowSelection = (key: string, checked: boolean) => {
    setSelectedKeys((prev) => {
      const has = prev.includes(key);
      if (checked && !has) return [...prev, key];
      if (!checked && has) return prev.filter((k) => k !== key);
      return prev;
    });
  };

  const toggleSelectAllOnPage = (checked: boolean) => {
    setSelectedKeys((prev) => {
      if (checked) {
        const next = new Set(prev);
        for (const k of pageKeys) next.add(k);
        return Array.from(next);
      }
      const pageKeySet = new Set(pageKeys);
      return prev.filter((k) => !pageKeySet.has(k));
    });
  };

  const shouldStickFirstCol = Boolean(stickyFirstColumn) && (hasHorizontalOverflow || win.width < 900);
  const stickyShadowCls = 'shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)]';
  const selectedBgCls = 'bg-[color-mix(in_srgb,var(--orange-primary)_6%,var(--orange-card-surface))]';

  const paginationBar = showFooterBar ? (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-[var(--orange-text-secondary)]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">
          {locale.pagination.summary(paged.total, paged.page, paged.totalPages)}
        </span>
        {showSelectedHint && (
          <span className="inline-flex items-center rounded-full bg-[var(--orange-primary)]/12 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--orange-primary)]">
            {locale.dataTable.selectedRows(selectedSet.size)}
          </span>
        )}
        {hiddenColumnCount > 0 && (
          <span className="inline-flex items-center rounded-full bg-[var(--orange-button-gray-fill)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--orange-text-secondary)]">
            {locale.dataTable.hiddenColumnsHint(hiddenColumnCount)}
          </span>
        )}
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
                  setCurrentPage(1);
                }}
                className="ml-0.5 underline hover:opacity-80"
              >
                {locale.common.reset}
              </button>
            )}
          </span>
        )}
        {showPageSizeSwitch && (
          <div className="flex items-center gap-1" role="group" aria-label={locale.pagination.navLabel}>
            {pageSizeOptions.map((sizeOpt) => (
              <button
                key={sizeOpt}
                type="button"
                onClick={() => {
                  setInternalPageSize(sizeOpt);
                  setCurrentPage(1);
                }}
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
                  effectivePageSize === sizeOpt
                    ? 'bg-[var(--orange-primary)]/14 text-[var(--orange-primary)]'
                    : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
                )}
              >
                {sizeOpt}
              </button>
            ))}
          </div>
        )}
      </div>
      {showPageButtons && (
        <OrangePagination page={paged.page} totalPages={paged.totalPages} onPageChange={setCurrentPage} />
      )}
    </div>
  ) : null;

  if (isCardMode) {
    const defaultSelectVal = defaultSort ? `${defaultSort.key}:${defaultSort.dir}` : '';
    return (
      <div ref={setWrapperRef} className={cn('flex w-full min-w-0 flex-col gap-2.5', className)}>
        {(selectable || sortableCols.length > 0) && (
          <div className="flex items-center justify-between gap-2 px-1">
            {selectable ? (
              <OrangeCheckbox
                checked={headerCheckState}
                onCheckedChange={toggleSelectAllOnPage}
                label={locale.common.selectAll}
                aria-label={locale.dataTable.selectAllRows}
              />
            ) : (
              <span />
            )}
            {sortableCols.length > 0 && (
              <select
                aria-label={locale.dataTable.sortLabel}
                value={sortState ? `${sortState.key}:${sortState.dir}` : ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  setCurrentPage(1);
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
            )}
          </div>
        )}
        {renderMobileItem ? (
          mobileContainer === 'list' ? (
            <div className="divide-y divide-[var(--orange-divider)] overflow-hidden rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]">
              {pageEntries.map(({ row, key }, idx) => {
                const firstCol = visibleColumns[0];
                const cardLabel = firstCol
                  ? String((row as Record<string, unknown>)[firstCol.key] ?? firstCol.header)
                  : resolvedLabel;
                const isSelected = selectable && selectedSet.has(key);
                return (
                  <div
                    key={key}
                    className={cn(
                      'relative flex w-full items-center',
                      isSelected && 'bg-[var(--orange-primary)]/5',
                      onRowClick && 'cursor-pointer hover:bg-[var(--orange-hover-subtle)]',
                    )}
                  >
                    {onRowClick && (
                      <button
                        type="button"
                        aria-label={cardLabel}
                        onClick={() => onRowClick(row)}
                        className="absolute inset-0 cursor-pointer focus-visible:outline-offset-[-2px]"
                      />
                    )}
                    {selectable && (
                      <div className="pointer-events-auto relative z-20 shrink-0 pl-3">
                        <OrangeCheckbox
                          checked={isSelected}
                          onCheckedChange={(checked) => toggleRowSelection(key, checked)}
                          aria-label={locale.dataTable.selectRow(cardLabel)}
                        />
                      </div>
                    )}
                    <div
                      className={cn(
                        'min-w-0 flex-1',
                        onRowClick &&
                          'pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto [&_textarea]:pointer-events-auto',
                      )}
                    >
                      {renderMobileItem(row, idx)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            pageEntries.map(({ row, key }, idx) => {
              const firstCol = visibleColumns[0];
              const cardLabel = firstCol
                ? String((row as Record<string, unknown>)[firstCol.key] ?? firstCol.header)
                : resolvedLabel;
              const isSelected = selectable && selectedSet.has(key);
              return (
                <div
                  key={key}
                  className={cn(
                    'relative flex w-full flex-col gap-1.5 rounded-[var(--orange-radius-card)] border bg-[var(--orange-card-surface)] p-3 text-left',
                    isSelected ? 'border-[var(--orange-primary)]/60 bg-[var(--orange-primary)]/5' : 'border-[var(--orange-card-border)]',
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
                  {selectable && (
                    <div className="pointer-events-auto relative z-20 mb-0.5 flex items-center justify-between">
                      <OrangeCheckbox
                        checked={isSelected}
                        onCheckedChange={(checked) => toggleRowSelection(key, checked)}
                        aria-label={locale.dataTable.selectRow(cardLabel)}
                      />
                    </div>
                  )}
                  <div
                    className={cn(
                      'min-w-0',
                      onRowClick &&
                        'pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto [&_textarea]:pointer-events-auto',
                    )}
                  >
                    {renderMobileItem(row, idx)}
                  </div>
                </div>
              );
            })
          )
        ) : (
          pageEntries.map(({ row, key }) => {
            const firstCol = visibleColumns[0];
            const cardLabel = firstCol
              ? String((row as Record<string, unknown>)[firstCol.key] ?? firstCol.header)
              : resolvedLabel;
            const isSelected = selectable && selectedSet.has(key);
            return (
              <div
                key={key}
                className={cn(
                  'relative flex w-full flex-col gap-1.5 rounded-[var(--orange-radius-card)] border bg-[var(--orange-card-surface)] p-3.5 text-left',
                  isSelected ? 'border-[var(--orange-primary)]/60 bg-[var(--orange-primary)]/5' : 'border-[var(--orange-card-border)]',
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
                {selectable && (
                  <div className="pointer-events-auto relative z-20 mb-0.5 flex items-center justify-between">
                    <OrangeCheckbox
                      checked={isSelected}
                      onCheckedChange={(checked) => toggleRowSelection(key, checked)}
                      aria-label={locale.dataTable.selectRow(cardLabel)}
                    />
                  </div>
                )}
                {visibleColumns.map((col) => (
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
          })
        )}
        {paginationBar}
      </div>
    );
  }

  return (
    <div ref={setWrapperRef} className={cn('flex w-full min-w-0 flex-col gap-2.5', className)}>
      <div
        ref={tableScrollRef}
        tabIndex={0}
        role="region"
        aria-label={resolvedLabel}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        className="orange-table-wrapper w-full min-w-0 overflow-x-auto rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]"
      >
        <table className="w-full border-separate border-spacing-0 text-left text-[13px] tabular-nums">
          <thead className="sticky top-0 z-10 bg-[var(--orange-card-surface)]">
            <tr className="text-[12px] text-[var(--orange-text-secondary)]">
              {selectable && (
                <th
                  scope="col"
                  className={cn(
                    'w-12 min-w-12 max-w-12 border-b border-[var(--orange-divider)] bg-[var(--orange-card-surface)] px-3 py-[var(--orange-table-cell-y)]',
                    shouldStickFirstCol && 'sticky left-0 z-20',
                  )}
                >
                  <OrangeCheckbox
                    checked={headerCheckState}
                    onCheckedChange={toggleSelectAllOnPage}
                    aria-label={locale.dataTable.selectAllRows}
                  />
                </th>
              )}
              {visibleColumns.map((col, colIdx) => {
                const isFirstDataCol = colIdx === 0;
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
                      'whitespace-nowrap border-b border-[var(--orange-divider)] bg-[var(--orange-card-surface)] px-[var(--orange-table-cell-x)] py-[var(--orange-table-cell-y)] font-medium',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      shouldStickFirstCol && isFirstDataCol && cn('sticky z-20', selectable ? 'left-12' : 'left-0', stickyShadowCls),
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
            {pageEntries.map(({ row, key }) => {
              const firstCol = visibleColumns[0];
              const rowLabel = firstCol
                ? String((row as Record<string, unknown>)[firstCol.key] ?? firstCol.header)
                : resolvedLabel;
              const isSelected = selectable && selectedSet.has(key);
              return (
                <tr
                  key={key}
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-selected={selectable ? isSelected : undefined}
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
                    isSelected ? selectedBgCls : 'bg-[var(--orange-card-surface)]',
                    onRowClick && 'cursor-pointer hover:bg-[var(--orange-card-hover)]',
                  )}
                >
                  {selectable && (
                    <td
                      onClick={(e) => e.stopPropagation()}
                      className={cn(
                        'w-12 min-w-12 max-w-12 border-b border-[var(--orange-divider)] px-3 py-[var(--orange-table-cell-y)] group-last:border-b-0',
                        shouldStickFirstCol &&
                          cn(
                            'sticky left-0 z-[5] transition-colors',
                            isSelected ? selectedBgCls : 'bg-[var(--orange-card-surface)]',
                            onRowClick && 'group-hover:bg-[var(--orange-card-hover)]',
                          ),
                      )}
                    >
                      <OrangeCheckbox
                        checked={isSelected}
                        onCheckedChange={(checked) => toggleRowSelection(key, checked)}
                        aria-label={locale.dataTable.selectRow(rowLabel)}
                      />
                    </td>
                  )}
                  {visibleColumns.map((col, colIdx) => {
                    const isFirstDataCol = colIdx === 0;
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
                          shouldStickFirstCol &&
                            isFirstDataCol &&
                            cn(
                              'sticky z-[5] transition-colors',
                              isSelected ? selectedBgCls : 'bg-[var(--orange-card-surface)]',
                              selectable ? 'left-12' : 'left-0',
                              stickyShadowCls,
                              onRowClick && 'group-hover:bg-[var(--orange-card-hover)]',
                            ),
                        )}
                      >
                        {col.render ? col.render(row) : rawText}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {paginationBar}
    </div>
  );
}

export const OrangeDataTable = /*#__PURE__*/ React.forwardRef(OrangeDataTableInner) as <T>(
  props: OrangeDataTableProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement | null;
(OrangeDataTable as { displayName?: string }).displayName = 'OrangeDataTable';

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
  selectedIds?: string[];
  defaultSelectedIds?: string[];
  onChange?: (ids: string[]) => void;
  multiple?: boolean;
  allowDeselect?: boolean;
  'aria-label'?: string;
  className?: string;
}

export const OrangeFilterBar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeFilterBarProps>(
  (
    {
      options,
      selectedIds: controlledSelectedIds,
      defaultSelectedIds,
      onChange,
      multiple = false,
      allowDeselect = false,
      'aria-label': ariaLabel,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const filterRef = useRef<HTMLDivElement | null>(null);
    const fade = useScrollEdgeFade(filterRef, [options.length]);
    const [selectedIds, setSelectedIds] = useControllableState<string[]>({
      value: controlledSelectedIds,
      defaultValue: defaultSelectedIds ?? [],
      onChange,
    });

    const setMergedRef = (el: HTMLDivElement | null) => {
      filterRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };

    const toggle = (id: string) => {
      const exists = selectedIds.includes(id);
      if (!multiple) {
        if (exists) {
          if (allowDeselect) setSelectedIds([]);
          return;
        }
        setSelectedIds([id]);
        return;
      }
      setSelectedIds(exists ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
    };

    return (
      <div
        ref={setMergedRef}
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
  },
);
OrangeFilterBar.displayName = 'OrangeFilterBar';

export type OrangePaginationToken = number | 'ellipsis';

export function buildPaginationItems(
  page: number,
  totalPages: number,
  maxSlots: 5 | 7 = 7,
): OrangePaginationToken[] {
  const safeTotal = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
  const safePage = Number.isFinite(page) ? Math.min(safeTotal, Math.max(1, Math.floor(page))) : 1;
  if (safeTotal <= 1) return [1];
  if (maxSlots === 5) {
    if (safeTotal <= 5) {
      return Array.from({ length: safeTotal }, (_, i) => i + 1);
    }
    if (safePage <= 3) {
      return [1, 2, 3, 'ellipsis', safeTotal];
    }
    if (safePage >= safeTotal - 2) {
      return [1, 'ellipsis', safeTotal - 2, safeTotal - 1, safeTotal];
    }
    return [1, 'ellipsis', safePage, 'ellipsis', safeTotal];
  }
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

export const OrangePagination = /*#__PURE__*/ React.forwardRef<HTMLElement, OrangePaginationProps>(
  ({ page, totalPages, onPageChange, className }, ref) => {
    const locale = useOrangeLocale();
    const win = useOrangeWindow();
    const safeTotal = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
    const safePage = Number.isFinite(page) ? Math.min(safeTotal, Math.max(1, Math.floor(page))) : 1;
    const tokens = buildPaginationItems(safePage, safeTotal, win.width < 480 ? 5 : 7);

    return (
      <nav
        ref={ref}
        aria-label={locale.pagination.navLabel}
        className={cn('flex items-center gap-1', className)}
      >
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
  },
);
OrangePagination.displayName = 'OrangePagination';
