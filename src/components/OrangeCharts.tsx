import React, { useState } from 'react';
import { cn } from './cn.js';
import { OrangeSwitch } from './OrangeControls.js';
import type { OrangeSemanticTone } from './OrangeFeedback.js';
import { OrangeSparkline } from './OrangeStructureAndViz.js';

export interface OrangeComparisonSegment {
  id: string;
  label: string;
  value: number;
  color: string;
}

export function normalizeComparisonSegments(
  items: OrangeComparisonSegment[],
): Array<OrangeComparisonSegment & { percent: number }> {
  const safeValues = items.map((item) =>
    Number.isFinite(item.value) ? Math.max(0, item.value) : 0,
  );
  const total = safeValues.reduce((acc, v) => acc + v, 0);
  if (total <= 0) {
    return items.map((item) => ({ ...item, percent: 0 }));
  }
  return items.map((item, idx) => ({
    ...item,
    percent: Number(((safeValues[idx] / total) * 100).toFixed(1)),
  }));
}

export interface OrangeDonutSegment {
  id: string;
  label: string;
  value: number;
  color: string;
}

export interface OrangeDonutArc {
  id: string;
  label: string;
  value: number;
  color: string;
  percent: number;
  arcLength: number;
  strokeDasharray: string;
  strokeDashoffset: number;
}

export function computeDonutArcs(
  items: OrangeDonutSegment[],
  radius: number,
  gapDeg = 4,
): OrangeDonutArc[] {
  const circumference = 2 * Math.PI * radius;
  const positive = items.map((i) => (Number.isFinite(i.value) ? Math.max(0, i.value) : 0));
  const total = positive.reduce((acc, v) => acc + v, 0);
  if (total <= 0) return [];

  const nonZeroCount = positive.filter((v) => v > 0).length;
  const gapLen = nonZeroCount > 1 ? (gapDeg / 360) * circumference : 0;
  let offsetAcc = 0;

  return items.map((item, idx) => {
    const val = positive[idx];
    const ratio = val / total;
    const rawLen = ratio * circumference;
    const arcLen = val > 0 ? Math.max(0, rawLen - gapLen) : 0;
    const arc: OrangeDonutArc = {
      ...item,
      percent: Number((ratio * 100).toFixed(1)),
      arcLength: Number(arcLen.toFixed(2)),
      strokeDasharray: `${arcLen.toFixed(2)} ${(circumference - arcLen).toFixed(2)}`,
      strokeDashoffset: -offsetAcc,
    };
    offsetAcc += rawLen;
    return arc;
  });
}

export function computeHeatmapLevel(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (!Number.isFinite(value) || !Number.isFinite(max) || value <= 0 || max <= 0) return 0;
  const ratio = value / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export interface OrangeBarDatum {
  id: string;
  label: string;
  value: number;
}

export interface OrangeBarChartProps {
  data: OrangeBarDatum[];
  selectedId?: string;
  onSelect?: (datum: OrangeBarDatum) => void;
  height?: number;
  unit?: string;
  className?: string;
}

export function OrangeBarChart({
  data,
  selectedId,
  onSelect,
  height = 160,
  unit = '',
  className,
}: OrangeBarChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-4 dark:border-white/[0.06]',
        className,
      )}
    >
      <div className="flex items-end justify-between gap-2.5" style={{ height }}>
        {data.map((item) => {
          const pct = Math.max(6, Math.round((Math.max(0, item.value) / maxVal) * 100));
          const active = item.id === selectedId || item.id === hoveredId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect?.(item)}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
            >
              <span
                className={cn(
                  'text-[10px] font-medium tabular-nums transition-opacity',
                  active ? 'text-[var(--orange-primary)] opacity-100' : 'text-[var(--orange-text-tertiary)] opacity-80',
                )}
              >
                {item.value}
                {unit}
              </span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  style={{ height: `${pct}%` }}
                  className={cn(
                    'w-full max-w-[26px] rounded-full transition-all duration-200',
                    active
                      ? 'bg-[var(--orange-primary)] shadow-sm'
                      : 'bg-[var(--orange-primary)]/28 group-hover:bg-[var(--orange-primary)]/55',
                  )}
                />
              </div>
              <span className="truncate text-[11px] font-medium text-[var(--orange-text-secondary)]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface OrangeDonutChartProps {
  data: OrangeDonutSegment[];
  centerValue?: string;
  centerLabel?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function OrangeDonutChart({
  data,
  centerValue,
  centerLabel,
  size = 136,
  strokeWidth = 14,
  className,
}: OrangeDonutChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const radius = (size - strokeWidth) / 2;
  const arcs = computeDonutArcs(data, radius);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-5 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-4 dark:border-white/[0.06]',
        className,
      )}
    >
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--orange-slider-track)"
            strokeWidth={strokeWidth}
          />
          {arcs
            .filter((arc) => arc.arcLength > 0)
            .map((arc) => {
              const dimmed = activeId !== null && activeId !== arc.id;
              return (
                <circle
                  key={arc.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={activeId === arc.id ? strokeWidth + 2 : strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={arc.strokeDasharray}
                  strokeDashoffset={arc.strokeDashoffset}
                  opacity={dimmed ? 0.35 : 1}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setActiveId(arc.id)}
                  onMouseLeave={() => setActiveId(null)}
                />
              );
            })}
        </svg>
        {(centerValue || centerLabel) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerValue && (
              <span className="text-[18px] font-semibold tabular-nums leading-tight text-[var(--orange-text-primary)]">
                {centerValue}
              </span>
            )}
            {centerLabel && (
              <span className="text-[11px] text-[var(--orange-text-secondary)]">{centerLabel}</span>
            )}
          </div>
        )}
      </div>

      <div className="flex min-w-[140px] flex-1 flex-col gap-2">
        {arcs.map((arc) => (
          <button
            key={arc.id}
            type="button"
            onMouseEnter={() => setActiveId(arc.id)}
            onMouseLeave={() => setActiveId(null)}
            className="flex items-center justify-between gap-3 text-left text-[12px]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: arc.color }} />
              <span className="truncate text-[var(--orange-text-primary)]">{arc.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-[var(--orange-text-secondary)]">
              {arc.percent}%
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

const TONE_STROKE: Record<OrangeSemanticTone, string> = {
  neutral: 'var(--orange-text-secondary)',
  primary: 'var(--orange-primary)',
  success: 'var(--orange-success)',
  warning: 'var(--orange-warning)',
  destructive: 'var(--orange-destructive)',
};

export interface OrangeGaugeProps {
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  label?: string;
  size?: number;
  tone?: OrangeSemanticTone;
  className?: string;
}

export function OrangeGauge({
  value,
  min = 0,
  max = 100,
  unit = '%',
  label,
  size = 148,
  tone = 'primary',
  className,
}: OrangeGaugeProps) {
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const sweepRatio = 240 / 360;
  const sweepLen = circumference * sweepRatio;
  const span = Math.max(1e-5, max - min);
  const progressRatio = Math.min(1, Math.max(0, (value - min) / span));
  const activeLen = sweepLen * progressRatio;

  return (
    <div
      className={cn(
        'inline-flex flex-col items-center justify-center rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-4 dark:border-white/[0.06]',
        className,
      )}
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size * 0.85 }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
        >
          <g transform={`rotate(150 ${size / 2} ${size / 2})`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--orange-slider-track)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${sweepLen} ${circumference}`}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={TONE_STROKE[tone]}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${activeLen} ${circumference}`}
              className="transition-[stroke-dasharray] duration-300"
            />
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
          <span className="text-[22px] font-semibold tabular-nums leading-none text-[var(--orange-text-primary)]">
            {Math.round(value)}
            <span className="ml-0.5 text-[13px] font-medium text-[var(--orange-text-secondary)]">
              {unit}
            </span>
          </span>
          {label && (
            <span className="mt-1 text-[11px] text-[var(--orange-text-secondary)]">{label}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export interface OrangeHeatmapCell {
  id: string;
  value: number;
  label?: string;
}

export interface OrangeHeatmapGridProps {
  cells: OrangeHeatmapCell[];
  columns?: number;
  showLegend?: boolean;
  onCellClick?: (cell: OrangeHeatmapCell) => void;
  className?: string;
}

const HEATMAP_OPACITY: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[var(--orange-input-surface)]',
  1: 'bg-[var(--orange-primary)]/25',
  2: 'bg-[var(--orange-primary)]/48',
  3: 'bg-[var(--orange-primary)]/72',
  4: 'bg-[var(--orange-primary)]',
};

export function OrangeHeatmapGrid({
  cells,
  columns = 14,
  showLegend = true,
  onCellClick,
  className,
}: OrangeHeatmapGridProps) {
  const maxVal = Math.max(1, ...cells.map((c) => c.value));

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-4 dark:border-white/[0.06]',
        className,
      )}
    >
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => {
          const level = computeHeatmapLevel(cell.value, maxVal);
          return (
            <button
              key={cell.id}
              type="button"
              title={cell.label ? `${cell.label}: ${cell.value}` : String(cell.value)}
              aria-label={cell.label ? `${cell.label} ${cell.value}` : `数值 ${cell.value}`}
              onClick={() => onCellClick?.(cell)}
              className={cn(
                'aspect-square w-full rounded-[4px] transition-transform hover:scale-110',
                HEATMAP_OPACITY[level],
              )}
            />
          );
        })}
      </div>
      {showLegend && (
        <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--orange-text-tertiary)]">
          <span>低</span>
          {([0, 1, 2, 3, 4] as const).map((lv) => (
            <span key={lv} className={cn('h-3 w-3 rounded-[3px]', HEATMAP_OPACITY[lv])} />
          ))}
          <span>高</span>
        </div>
      )}
    </div>
  );
}

export interface OrangeComparisonBarProps {
  segments: OrangeComparisonSegment[];
  showLegend?: boolean;
  className?: string;
}

export function OrangeComparisonBar({
  segments,
  showLegend = true,
  className,
}: OrangeComparisonBarProps) {
  const normalized = normalizeComparisonSegments(segments);

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-4 dark:border-white/[0.06]',
        className,
      )}
    >
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--orange-slider-track)]">
        {normalized.map((seg) =>
          seg.percent > 0 ? (
            <div
              key={seg.id}
              style={{ width: `${seg.percent}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${seg.percent}%`}
              className="h-full transition-[width] duration-200 first:rounded-l-full last:rounded-r-full"
            />
          ) : null,
        )}
      </div>
      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {normalized.map((seg) => (
            <span key={seg.id} className="inline-flex items-center gap-1.5 text-[12px]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="text-[var(--orange-text-secondary)]">{seg.label}</span>
              <span className="font-semibold tabular-nums text-[var(--orange-text-primary)]">
                {seg.percent}%
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export interface OrangeMetricRingItem {
  id: string;
  label: string;
  value: number;
  max: number;
  color: string;
  unit?: string;
}

export interface OrangeMetricRingProps {
  rings: OrangeMetricRingItem[];
  size?: number;
  className?: string;
}

export function OrangeMetricRing({ rings, size = 120, className }: OrangeMetricRingProps) {
  const visible = rings.slice(0, 3);
  const strokeWidth = 9;
  const gap = 3;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-5 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-4 dark:border-white/[0.06]',
        className,
      )}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
        {visible.map((ring, idx) => {
          const radius = size / 2 - strokeWidth / 2 - idx * (strokeWidth + gap);
          const circumference = 2 * Math.PI * radius;
          const ratio = Math.min(1, Math.max(0, ring.value / Math.max(1e-5, ring.max)));
          const offset = circumference * (1 - ratio);
          return (
            <React.Fragment key={ring.id}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--orange-slider-track)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={ring.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </React.Fragment>
          );
        })}
      </svg>

      <div className="flex min-w-[140px] flex-1 flex-col gap-2">
        {visible.map((ring) => (
          <div key={ring.id} className="flex items-center justify-between gap-3 text-[12px]">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ring.color }} />
              <span className="text-[var(--orange-text-secondary)]">{ring.label}</span>
            </span>
            <span className="font-semibold tabular-nums text-[var(--orange-text-primary)]">
              {ring.value}/{ring.max}
              {ring.unit ?? ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface OrangeAtomTileProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  active?: boolean;
  onToggle?: (active: boolean) => void;
  sparklineData?: number[];
  onClick?: () => void;
  className?: string;
}

export function OrangeAtomTile({
  title,
  value,
  unit,
  subtitle,
  icon,
  active = false,
  onToggle,
  sparklineData,
  onClick,
  className,
}: OrangeAtomTileProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex flex-col justify-between gap-3 rounded-[18px] border p-4 transition-colors',
        active
          ? 'border-[var(--orange-primary)]/35 bg-[var(--orange-primary)]/8'
          : 'border-black/[0.04] bg-[var(--orange-card-surface)] dark:border-white/[0.06]',
        onClick && 'orange-press-card cursor-pointer',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {icon && (
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]',
                active
                  ? 'bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
                  : 'bg-[var(--orange-button-gray-fill)] text-[var(--orange-primary)]',
              )}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-[var(--orange-text-primary)]">
              {title}
            </div>
            {subtitle && (
              <div className="truncate text-[11px] text-[var(--orange-text-secondary)]">
                {subtitle}
              </div>
            )}
          </div>
        </div>
        {onToggle && (
          <div onClick={(e) => e.stopPropagation()}>
            <OrangeSwitch checked={active} onCheckedChange={onToggle} aria-label={title} />
          </div>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-1">
          <span className="text-[24px] font-semibold tabular-nums leading-none text-[var(--orange-text-primary)]">
            {value}
          </span>
          {unit && (
            <span className="text-[12px] font-medium text-[var(--orange-text-secondary)]">
              {unit}
            </span>
          )}
        </div>
        {sparklineData && sparklineData.length >= 2 && (
          <OrangeSparkline data={sparklineData} width={88} height={28} />
        )}
      </div>
    </div>
  );
}
