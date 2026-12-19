import React, { useId, useRef, useState } from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown, ChevronRight, Folder, File } from 'lucide-react';
import { cn } from './cn.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';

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

export function OrangeTreeView({
  nodes,
  selectedId,
  onSelect,
  defaultExpandedIds = [],
  expandedIds: controlledExpandedIds,
  onExpandedIdsChange,
  'aria-label': ariaLabel = '树形目录',
  className,
}: OrangeTreeViewProps) {
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState<Set<string>>(
    () => new Set(defaultExpandedIds),
  );
  const expanded = controlledExpandedIds
    ? new Set(controlledExpandedIds)
    : uncontrolledExpanded;

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    if (!controlledExpandedIds) setUncontrolledExpanded(next);
    onExpandedIdsChange?.(Array.from(next));
  };

  const renderBranch = (list: OrangeTreeNode[], depth: number) =>
    list.map((node) => {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const isOpen = expanded.has(node.id);
      const isSelected = node.id === selectedId;
      return (
        <div
          key={node.id}
          role="treeitem"
          aria-expanded={hasChildren ? isOpen : undefined}
          aria-selected={isSelected}
        >
          <button
            type="button"
            style={{ paddingLeft: `${10 + depth * 16}px` }}
            onClick={() => {
              if (hasChildren) toggle(node.id);
              onSelect?.(node);
            }}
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
          {hasChildren && isOpen && (
            <div role="group">{renderBranch(node.children!, depth + 1)}</div>
          )}
        </div>
      );
    });

  return (
    <div role="tree" aria-label={ariaLabel} className={cn('flex flex-col gap-0.5', className)}>
      {renderBranch(nodes, 0)}
    </div>
  );
}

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
  const navRef = useRef<HTMLElement | null>(null);
  const fade = useScrollEdgeFade(navRef, [items.length]);
  return (
    <nav
      ref={navRef}
      style={fade.style}
      aria-label="面包屑导航"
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
  const gradId = useId();
  const clean = data.filter((v) => Number.isFinite(v));
  if (clean.length < 2) return null;

  const safeW = Number.isFinite(width) && width > 8 ? width : 120;
  const safeH = Number.isFinite(height) && height > 8 ? height : 36;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const isFlat = max - min < 1e-9;
  const span = isFlat ? 1 : max - min;
  const pad = 2;
  const innerW = safeW - pad * 2;
  const innerH = safeH - pad * 2;

  const points = clean.map((v, i) => {
    const x = pad + (i / (clean.length - 1)) * innerW;
    const y = isFlat ? safeH / 2 : pad + (1 - (v - min) / span) * innerH;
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
