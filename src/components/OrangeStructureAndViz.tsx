import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown, ChevronRight, Folder, File } from 'lucide-react';
import { cn } from './cn.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

export interface OrangeTreeNode {
  id: string;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
  children?: OrangeTreeNode[];
}

export interface OrangeTreeViewProps {
  nodes: OrangeTreeNode[];
  selectedId?: string;
  onSelect?: (node: OrangeTreeNode) => void;
  defaultExpandedIds?: string[];
  expandedIds?: string[];
  onExpandedIdsChange?: (ids: string[]) => void;
  'aria-label'?: string;
  className?: string;
}

const MAX_TREE_INDENT_DEPTH = 12;

interface VisibleTreeEntry {
  node: OrangeTreeNode;
  parentId: string | null;
  hasChildren: boolean;
  isOpen: boolean;
  depth: number;
}

function flattenVisibleTree(
  list: OrangeTreeNode[],
  expanded: Set<string>,
  depth = 0,
  parentId: string | null = null,
  ancestorPath = new Set<string>(),
  out: VisibleTreeEntry[] = [],
): VisibleTreeEntry[] {
  for (const node of list) {
    if (ancestorPath.has(node.id)) continue;
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const isOpen = hasChildren && expanded.has(node.id);
    out.push({ node, parentId, hasChildren, isOpen, depth });
    if (isOpen && node.children) {
      ancestorPath.add(node.id);
      flattenVisibleTree(node.children, expanded, depth + 1, node.id, ancestorPath, out);
      ancestorPath.delete(node.id);
    }
  }
  return out;
}

interface TreeItemRowProps {
  node: OrangeTreeNode;
  depth: number;
  hasChildren: boolean;
  isOpen: boolean;
  isSelected: boolean;
  isTabbable: boolean;
  onActivate: (node: OrangeTreeNode, hasChildren: boolean) => void;
  onFocusNode: (id: string) => void;
  onKeyDownNode: (e: React.KeyboardEvent<HTMLButtonElement>, node: OrangeTreeNode) => void;
  registerRef: (id: string, el: HTMLButtonElement | null) => void;
}

const TreeItemRow = /*#__PURE__*/ React.memo(function TreeItemRow({
  node,
  depth,
  hasChildren,
  isOpen,
  isSelected,
  isTabbable,
  onActivate,
  onFocusNode,
  onKeyDownNode,
  registerRef,
}: TreeItemRowProps) {
  const indentPx = 10 + Math.min(depth, MAX_TREE_INDENT_DEPTH) * 16;
  return (
    <button
      ref={(el) => registerRef(node.id, el)}
      type="button"
      role="treeitem"
      aria-expanded={hasChildren ? isOpen : undefined}
      aria-selected={isSelected}
      aria-level={depth + 1}
      tabIndex={isTabbable ? 0 : -1}
      style={{ paddingLeft: `${indentPx}px` }}
      onFocus={() => onFocusNode(node.id)}
      onClick={() => onActivate(node, hasChildren)}
      onKeyDown={(e) => onKeyDownNode(e, node)}
      className={cn(
        'orange-press-button flex h-[var(--orange-tree-item-h)] w-full items-center gap-2 rounded-[10px] pr-2.5 text-left text-[13px]',
        isSelected
          ? 'bg-[var(--orange-primary)]/12 font-semibold text-[var(--orange-primary)]'
          : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
      )}
    >
      {hasChildren ? (
        <ChevronRight
          aria-hidden="true"
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[var(--orange-text-secondary)] transition-transform',
            isOpen && 'rotate-90',
          )}
        />
      ) : (
        <span className="w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="shrink-0 text-[var(--orange-text-secondary)]" aria-hidden="true">
        {node.icon ??
          (hasChildren ? <Folder className="h-3.5 w-3.5" /> : <File className="h-3.5 w-3.5" />)}
      </span>
      <span className="min-w-0 flex-1 truncate">{node.label}</span>
      {node.badge !== undefined && (
        <span className="shrink-0 text-[11px] tabular-nums text-[var(--orange-text-secondary)]">
          {node.badge}
        </span>
      )}
    </button>
  );
});

export const OrangeTreeView = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeTreeViewProps>(
  (
    {
      nodes,
      selectedId,
      onSelect,
      defaultExpandedIds = [],
      expandedIds: controlledExpandedIds,
      onExpandedIdsChange,
      'aria-label': ariaLabel,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const [uncontrolledExpanded, setUncontrolledExpanded] = useState<Set<string>>(
    () => new Set(defaultExpandedIds),
  );
  const controlledExpandedSet = useMemo(
    () => (controlledExpandedIds ? new Set(controlledExpandedIds) : null),
    [controlledExpandedIds],
  );
  const expanded = controlledExpandedSet ?? uncontrolledExpanded;

  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const registerRef = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  }, []);

  const visibleEntries = useMemo(
    () => flattenVisibleTree(nodes, expanded),
    [nodes, expanded],
  );

  const visibleMap = useMemo(() => {
    const map = new Map<string, { entry: VisibleTreeEntry; index: number }>();
    visibleEntries.forEach((entry, index) => map.set(entry.node.id, { entry, index }));
    return map;
  }, [visibleEntries]);

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const effectiveTabbableId =
    (focusedId && visibleMap.has(focusedId) ? focusedId : null) ??
    (selectedId && visibleMap.has(selectedId) ? selectedId : null) ??
    visibleEntries[0]?.node.id ??
    null;

  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onExpandedChangeRef = useRef(onExpandedIdsChange);
  onExpandedChangeRef.current = onExpandedIdsChange;
  const isControlled = controlledExpandedIds !== undefined;

  const setExpandedState = useCallback(
    (id: string, nextOpen?: boolean) => {
      const prev = expandedRef.current;
      const shouldOpen = nextOpen ?? !prev.has(id);
      if (prev.has(id) === shouldOpen) return;
      const next = new Set(prev);
      if (shouldOpen) next.add(id);
      else next.delete(id);
      if (!isControlled) setUncontrolledExpanded(next);
      onExpandedChangeRef.current?.(Array.from(next));
    },
    [isControlled],
  );

  const focusNode = useCallback((id: string) => {
    setFocusedId(id);
    itemRefs.current.get(id)?.focus();
  }, []);

  const handleActivate = useCallback(
    (node: OrangeTreeNode, hasChildren: boolean) => {
      setFocusedId(node.id);
      if (hasChildren) setExpandedState(node.id);
      onSelectRef.current?.(node);
    },
    [setExpandedState],
  );

  const visibleEntriesRef = useRef(visibleEntries);
  visibleEntriesRef.current = visibleEntries;
  const visibleMapRef = useRef(visibleMap);
  visibleMapRef.current = visibleMap;

  const handleKeyDownNode = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, node: OrangeTreeNode) => {
      const entries = visibleEntriesRef.current;
      const current = visibleMapRef.current.get(node.id);
      if (!current || entries.length === 0) return;
      const { entry, index } = current;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = entries[index + 1];
        if (next) focusNode(next.node.id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = entries[index - 1];
        if (prev) focusNode(prev.node.id);
      } else if (e.key === 'Home') {
        e.preventDefault();
        focusNode(entries[0].node.id);
      } else if (e.key === 'End') {
        e.preventDefault();
        focusNode(entries[entries.length - 1].node.id);
      } else if (e.key === 'ArrowRight') {
        if (!entry.hasChildren) return;
        e.preventDefault();
        if (!entry.isOpen) {
          setExpandedState(node.id, true);
        } else {
          const next = entries[index + 1];
          if (next && next.parentId === node.id) {
            focusNode(next.node.id);
          }
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (entry.hasChildren && entry.isOpen) {
          setExpandedState(node.id, false);
        } else if (entry.parentId) {
          focusNode(entry.parentId);
        }
      }
    },
    [focusNode, setExpandedState],
  );

  const renderBranch = (list: OrangeTreeNode[], depth: number, ancestorPath: Set<string>) =>
    list.map((node) => {
      if (ancestorPath.has(node.id)) return null;
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const isOpen = hasChildren && expanded.has(node.id);
      const isSelected = node.id === selectedId;
      const isTabbable = node.id === effectiveTabbableId;
      let childrenNode: React.ReactNode = null;
      if (isOpen && node.children) {
        const nextPath = new Set(ancestorPath);
        nextPath.add(node.id);
        childrenNode = <div role="group">{renderBranch(node.children, depth + 1, nextPath)}</div>;
      }
      return (
        <div key={node.id} role="none">
          <TreeItemRow
            node={node}
            depth={depth}
            hasChildren={hasChildren}
            isOpen={isOpen}
            isSelected={isSelected}
            isTabbable={isTabbable}
            onActivate={handleActivate}
            onFocusNode={setFocusedId}
            onKeyDownNode={handleKeyDownNode}
            registerRef={registerRef}
          />
          {childrenNode}
        </div>
      );
    });

    return (
      <div
        ref={ref}
        role="tree"
        aria-label={ariaLabel ?? locale.tree.treeLabel}
        className={cn('flex flex-col gap-0.5', className)}
      >
        {renderBranch(nodes, 0, new Set())}
      </div>
    );
  },
);
OrangeTreeView.displayName = 'OrangeTreeView';

export interface OrangeAccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface OrangeAccordionProps {
  items: OrangeAccordionItem[];
  type?: 'single' | 'multiple';
  defaultValue?: string | string[];
  value?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  className?: string;
}

export function OrangeAccordion({
  items,
  type = 'single',
  defaultValue,
  value,
  onValueChange,
  className,
}: OrangeAccordionProps) {
  const rootProps =
    type === 'multiple'
      ? {
          type: 'multiple' as const,
          defaultValue: Array.isArray(defaultValue) ? defaultValue : undefined,
          value: Array.isArray(value) ? value : undefined,
          onValueChange: onValueChange
            ? (next: string[]) => onValueChange(next)
            : undefined,
        }
      : {
          type: 'single' as const,
          collapsible: true,
          defaultValue: typeof defaultValue === 'string' ? defaultValue : undefined,
          value: typeof value === 'string' ? value : undefined,
          onValueChange: onValueChange
            ? (next: string) => onValueChange(next)
            : undefined,
        };

  return (
    <AccordionPrimitive.Root
      {...rootProps}
      className={cn(
        'divide-y divide-[var(--orange-divider)] overflow-hidden rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]',
        className,
      )}
    >
      {items.map((item) => (
        <AccordionPrimitive.Item key={item.id} value={item.id} disabled={item.disabled}>
          <AccordionPrimitive.Header>
            <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left text-[14px] font-medium text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)] disabled:cursor-not-allowed disabled:opacity-45">
              <span>{item.title}</span>
              <ChevronDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[var(--orange-text-secondary)] transition-transform duration-200 group-data-[state=open]:rotate-180"
              />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="orange-accordion-content px-[var(--orange-card-pad-x)] pb-3.5 text-[13px] leading-[1.6] text-[var(--orange-text-secondary)]">
            {item.content}
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
}

export interface OrangeBreadcrumbItem {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
}

export function OrangeBreadcrumb({
  items,
  className,
}: {
  items: OrangeBreadcrumbItem[];
  className?: string;
}) {
  const locale = useOrangeLocale();
  const navRef = useRef<HTMLElement | null>(null);
  const fade = useScrollEdgeFade(navRef, [items.length]);
  return (
    <nav
      ref={navRef}
      style={fade.style}
      aria-label={locale.breadcrumb.navLabel}
      className={cn('orange-no-scrollbar overflow-x-auto text-[13px]', className)}
    >
      <ol className="flex items-center gap-1.5">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.id} className="flex shrink-0 items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-[var(--orange-text-tertiary)]"
                />
              )}
              {item.href && !isLast ? (
                <a
                  href={item.href}
                  onClick={item.onClick}
                  className="rounded-md px-1.5 py-0.5 text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  {item.label}
                </a>
              ) : item.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="rounded-md px-1.5 py-0.5 text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  {item.label}
                </button>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={cn(
                    'px-1.5 py-0.5',
                    isLast
                      ? 'font-semibold text-[var(--orange-text-primary)]'
                      : 'text-[var(--orange-text-secondary)]',
                  )}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface OrangeSparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  fill?: boolean;
  className?: string;
}

export function OrangeSparkline({
  data,
  width = 120,
  height = 36,
  color = 'var(--orange-primary)',
  fill = true,
  className,
}: OrangeSparklineProps) {
  const gradId = useId().replace(/:/g, '');
  const clean = data.filter((v) => Number.isFinite(v));
  if (clean.length < 2) return null;

  const safeW = Number.isFinite(width) && width > 8 ? width : 120;
  const safeH = Number.isFinite(height) && height > 8 ? height : 36;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const rawDiff = max - min;
  const halfSpan = max / 2 - min / 2;
  const useHalf = !Number.isFinite(rawDiff) && Number.isFinite(halfSpan) && halfSpan > 0;
  const isFlat = !useHalf && (!Number.isFinite(rawDiff) || rawDiff < 1e-9);
  const pad = 2;
  const innerW = safeW - pad * 2;
  const innerH = safeH - pad * 2;

  const points = clean.map((v, i) => {
    const x = pad + (i / (clean.length - 1)) * innerW;
    const ratio = useHalf
      ? Math.min(1, Math.max(0, (v / 2 - min / 2) / halfSpan))
      : isFlat
        ? 0.5
        : Math.min(1, Math.max(0, (v - min) / rawDiff));
    const y = pad + (1 - ratio) * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(' L ')}`;
  const areaPath = `${linePath} L ${(pad + innerW).toFixed(1)},${safeH} L ${pad},${safeH} Z`;

  return (
    <svg
      viewBox={`0 0 ${safeW} ${safeH}`}
      width={safeW}
      height={safeH}
      aria-hidden="true"
      className={cn('overflow-visible', className)}
    >
      {fill && (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
      )}
      {fill && <path d={areaPath} fill={`url(#${gradId})`} />}
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
