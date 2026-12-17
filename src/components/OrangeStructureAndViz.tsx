import React, { useId, useState } from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown, ChevronRight, Folder, File } from 'lucide-react';
import { cn } from './cn.js';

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
  className?: string;
}

export function OrangeTreeView({
  nodes,
  selectedId,
  onSelect,
  defaultExpandedIds = [],
  className,
}: OrangeTreeViewProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpandedIds));

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderBranch = (list: OrangeTreeNode[], depth: number) =>
    list.map((node) => {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const isOpen = expanded.has(node.id);
      const isSelected = node.id === selectedId;
      return (
        <div key={node.id}>
          <button
            type="button"
            style={{ paddingLeft: `${10 + depth * 16}px` }}
            onClick={() => {
              if (hasChildren) toggle(node.id);
              onSelect?.(node);
            }}
            className={cn(
              'orange-press-button flex h-9 w-full items-center gap-2 rounded-[10px] pr-2.5 text-left text-[13px] transition-colors',
              isSelected
                ? 'bg-[var(--orange-primary)]/12 font-semibold text-[var(--orange-primary)]'
                : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
            )}
          >
            {hasChildren ? (
              <ChevronRight
                className={cn(
                  'h-3.5 w-3.5 shrink-0 text-[var(--orange-text-secondary)] transition-transform',
                  isOpen && 'rotate-90',
                )}
              />
            ) : (
              <span className="w-3.5 shrink-0" />
            )}
            <span className="shrink-0 text-[var(--orange-text-secondary)]">
              {node.icon ??
                (hasChildren ? <Folder className="h-3.5 w-3.5" /> : <File className="h-3.5 w-3.5" />)}
            </span>
            <span className="min-w-0 flex-1 truncate">{node.label}</span>
            {node.badge !== undefined && (
              <span className="text-[11px] text-[var(--orange-text-secondary)]">{node.badge}</span>
            )}
          </button>
          {hasChildren && isOpen && <div>{renderBranch(node.children!, depth + 1)}</div>}
        </div>
      );
    });

  return (
    <div role="tree" className={cn('flex flex-col gap-0.5', className)}>
      {renderBranch(nodes, 0)}
    </div>
  );
}

export interface OrangeAccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

export interface OrangeAccordionProps {
  items: OrangeAccordionItem[];
  type?: 'single' | 'multiple';
  defaultValue?: string | string[];
  className?: string;
}

export function OrangeAccordion({
  items,
  type = 'single',
  defaultValue,
  className,
}: OrangeAccordionProps) {
  const rootProps =
    type === 'multiple'
      ? {
          type: 'multiple' as const,
          defaultValue: Array.isArray(defaultValue) ? defaultValue : undefined,
        }
      : {
          type: 'single' as const,
          collapsible: true,
          defaultValue: typeof defaultValue === 'string' ? defaultValue : undefined,
        };

  return (
    <AccordionPrimitive.Root
      {...rootProps}
      className={cn(
        'divide-y divide-[var(--orange-divider)] overflow-hidden rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] dark:border-white/[0.06]',
        className,
      )}
    >
      {items.map((item) => (
        <AccordionPrimitive.Item key={item.id} value={item.id}>
          <AccordionPrimitive.Header>
            <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between px-4 py-3 text-left text-[14px] font-medium text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]">
              <span>{item.title}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[var(--orange-text-secondary)] transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="px-4 pb-3.5 text-[13px] leading-[1.6] text-[var(--orange-text-secondary)]">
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
  onClick?: () => void;
}

export function OrangeBreadcrumb({
  items,
  className,
}: {
  items: OrangeBreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav aria-label="面包屑导航" className={cn('flex items-center gap-1.5 overflow-x-auto text-[13px]', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={item.id}>
            {idx > 0 && (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--orange-text-tertiary)]" />
            )}
            {item.onClick && !isLast ? (
              <button
                type="button"
                onClick={item.onClick}
                className="shrink-0 rounded-md px-1.5 py-0.5 text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
              >
                {item.label}
              </button>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className={cn(
                  'shrink-0 px-1.5 py-0.5',
                  isLast
                    ? 'font-semibold text-[var(--orange-text-primary)]'
                    : 'text-[var(--orange-text-secondary)]',
                )}
              >
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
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
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-5, max - min);
  const pad = 2;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const points = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * innerW;
    const y = pad + (1 - (v - min) / span) * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(' L ')}`;
  const areaPath = `${linePath} L ${(pad + innerW).toFixed(1)},${height} L ${pad},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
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
