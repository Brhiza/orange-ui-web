import React, { useState } from 'react';
import { cn } from './cn.js';
import { OrangeSwitch } from './OrangeControls.js';
import type { OrangeSemanticTone } from './OrangeFeedback.js';
import { OrangeSparkline } from './OrangeStructureAndViz.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

function finiteOrZero(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

export interface OrangeComparisonSegment {
  id: string;
  label: string;
  value: number;
  color: string;
}

export function normalizeComparisonSegments(
  items: OrangeComparisonSegment[],
): Array<OrangeComparisonSegment & { percent: number }> {
  const safeValues = items.map((item) => Math.max(0, finiteOrZero(item.value)));
  const total = safeValues.reduce((acc, v) => acc + v, 0);
  if (!Number.isFinite(total) || total <= 0) {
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
  const safeRadius = Number.isFinite(radius) && radius > 0 ? radius : 1;
  const safeGapDeg = Number.isFinite(gapDeg) ? Math.min(359, Math.max(0, gapDeg)) : 4;
  const circumference = 2 * Math.PI * safeRadius;
  const positive = items.map((i) => Math.max(0, finiteOrZero(i.value)));
  const total = positive.reduce((acc, v) => acc + v, 0);
  if (!Number.isFinite(total) || total <= 0) return [];

  const nonZeroCount = positive.filter((v) => v > 0).length;
  const rawGapLen = nonZeroCount > 1 ? (safeGapDeg / 360) * circumference : 0;
  let offsetAcc = 0;

  return items.map((item, idx) => {
    const val = positive[idx];
    const ratio = val / total;
    const rawLen = ratio * circumference;
    const gapLen = val > 0 ? Math.min(rawGapLen, rawLen * 0.4) : 0;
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
  'aria-label'?: string;
  className?: string;
}

export function OrangeBarChart({
  data,
  selectedId,
  onSelect,
  height = 160,
  unit = '',
  'aria-label': ariaLabel,
  className,
}: OrangeBarChartProps) {
  const locale = useOrangeLocale();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const safeHeight = Number.isFinite(height) && height > 24 ? height : 160;
  const safeValues = data.map((d) => Math.max(0, finiteOrZero(d.value)));
  const rawMax = safeValues.length > 0 ? Math.max(...safeValues) : 0;
  const maxVal = Number.isFinite(rawMax) && rawMax > 0 ? rawMax : 1;
  const resolvedLabel = ariaLabel ?? locale.charts.barChartLabel;

  if (data.length === 0) {
    return (
      <div
        role="figure"
        aria-label={resolvedLabel}
        style={{ height: safeHeight }}
        className={cn(
          'flex items-center justify-center rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4 text-[13px] text-[var(--orange-text-tertiary)]',
          className,
        )}
      >
        {locale.charts.noData}
      </div>
    );
  }

  return (
    <div
      role="figure"
      aria-label={resolvedLabel}
      className={cn(
        'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
        className,
      )}
    >
      <div className="flex items-end justify-between gap-2.5" style={{ height: safeHeight }}>
        {data.map((item, idx) => {
          const val = safeValues[idx];
          const pct = val <= 0 ? 0 : Math.min(100, Math.round((val / maxVal) * 100));
          const active = item.id === selectedId || item.id === hoveredId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect?.(item)}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
            >
              <span
                className={cn(
                  'max-w-full truncate text-[11px] tabular-nums transition-colors',
                  active
                    ? 'font-semibold text-[var(--orange-primary)]'
                    : 'font-medium text-[var(--orange-text-secondary)]',
                )}
              >
                {finiteOrZero(item.value).toLocaleString('zh-CN')}
                {unit}
              </span>
              <div className="flex w-full flex-1 items-end justify-center rounded-t-[8px] rounded-b-[3px] bg-[var(--orange-input-surface)]/55">
                {val > 0 && (
                  <div
                    style={{ height: `${pct}%` }}
                    className={cn(
                      'min-h-[4px] w-full max-w-[34px] rounded-t-[8px] rounded-b-[3px] transition-all duration-200',
                      active
                        ? 'bg-[var(--orange-primary)] shadow-sm'
                        : 'bg-[var(--orange-primary)]/72 group-hover:bg-[var(--orange-primary)]',
                    )}
                  />
                )}
              </div>
              <span className="w-full truncate text-center text-[11px] font-medium text-[var(--orange-text-secondary)]">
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
  onSelect?: (segment: OrangeDonutSegment) => void;
  'aria-label'?: string;
  className?: string;
}

export function OrangeDonutChart({
  data,
  centerValue,
  centerLabel,
  size = 136,
  strokeWidth = 14,
  onSelect,
  'aria-label': ariaLabel,
  className,
}: OrangeDonutChartProps) {
  const locale = useOrangeLocale();
  const [activeId, setActiveId] = useState<string | null>(null);
  const resolvedAriaLabel = ariaLabel ?? locale.charts.donutChartLabel;
  const safeSize = Number.isFinite(size) && size > 16 ? size : 136;
  const safeStrokeInput = Number.isFinite(strokeWidth) ? strokeWidth : 14;
  const safeStroke = Math.min(Math.max(2, safeStrokeInput), safeSize / 3);
  const radius = Math.max(2, (safeSize - safeStroke) / 2);
  const circumference = 2 * Math.PI * radius;
  const nonZeroCount = data.filter((d) => finiteOrZero(d.value) > 0).length;
  // Use butt cap when multiple slices are close to prevent rounded-cap overlap
  const capGapDeg = nonZeroCount > 1 ? Math.max(4, (safeStroke / circumference) * 360 + 2) : 0;
  const useButtCap = nonZeroCount > 1 && capGapDeg * nonZeroCount >= 240;
  const arcs = computeDonutArcs(data, radius, useButtCap ? 2 : 4);
  const legendItems: OrangeDonutArc[] =
    arcs.length > 0
      ? arcs
      : data.map((item) => ({
          ...item,
          percent: 0,
          arcLength: 0,
          strokeDasharray: `0 ${circumference.toFixed(2)}`,
          strokeDashoffset: 0,
        }));

  return (
    <div
      role="figure"
      aria-label={resolvedAriaLabel}
      className={cn(
        'flex flex-wrap items-center gap-5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
        className,
      )}
    >
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: safeSize, height: safeSize }}>
        <svg
          width={safeSize}
          height={safeSize}
          viewBox={`0 0 ${safeSize} ${safeSize}`}
          aria-hidden="true"
          className="-rotate-90 overflow-visible"
        >
          <circle
            cx={safeSize / 2}
            cy={safeSize / 2}
            r={radius}
            fill="none"
            stroke="var(--orange-slider-track)"
            strokeWidth={safeStroke}
          />
          {arcs
            .filter((arc) => arc.arcLength > 0)
            .map((arc) => {
              const dimmed = activeId !== null && activeId !== arc.id;
              return (
                <circle
                  key={arc.id}
                  cx={safeSize / 2}
                  cy={safeSize / 2}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={activeId === arc.id ? safeStroke + 2 : safeStroke}
                  strokeLinecap="butt"
                  strokeDasharray={arc.strokeDasharray}
                  strokeDashoffset={arc.strokeDashoffset}
                  opacity={dimmed ? 0.35 : 1}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setActiveId(arc.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onClick={() => onSelect?.(arc)}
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
        {legendItems.map((arc) => (
          <button
            key={arc.id}
            type="button"
            onMouseEnter={() => setActiveId(arc.id)}
            onMouseLeave={() => setActiveId(null)}
            onFocus={() => setActiveId(arc.id)}
            onBlur={() => setActiveId(null)}
            onClick={() => onSelect?.(arc)}
            className="flex items-center justify-between gap-3 rounded-md text-left text-[12px]"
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
  formatValue?: (value: number) => string;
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
  formatValue,
  className,
}: OrangeGaugeProps) {
  const locale = useOrangeLocale();
  const safeSize = Number.isFinite(size) && size > 24 ? size : 148;
  const strokeWidth = Math.min(11, safeSize / 6);
  const radius = Math.max(2, (safeSize - strokeWidth) / 2);
  const circumference = 2 * Math.PI * radius;
  const sweepRatio = 240 / 360;
  const sweepLen = circumference * sweepRatio;
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
  const safeValue = Number.isFinite(value) ? value : safeMin;
  const clampedValue = Math.min(safeMax, Math.max(safeMin, safeValue));
  const span = Math.max(1e-5, safeMax - safeMin);
  const progressRatio = Math.min(1, Math.max(0, (clampedValue - safeMin) / span));
  const activeLen = sweepLen * progressRatio;

  return (
    <div
      role="meter"
      aria-label={label ?? locale.charts.gaugeLabel}
      aria-valuemin={safeMin}
      aria-valuemax={safeMax}
      aria-valuenow={clampedValue}
      className={cn(
        'inline-flex flex-col items-center justify-center rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
        className,
      )}
    >
      <div className="relative flex items-center justify-center" style={{ width: safeSize, height: safeSize }}>
        <svg
          width={safeSize}
          height={safeSize}
          viewBox={`0 0 ${safeSize} ${safeSize}`}
          aria-hidden="true"
          className="overflow-visible"
        >
          <g transform={`rotate(150 ${safeSize / 2} ${safeSize / 2})`}>
            <circle
              cx={safeSize / 2}
              cy={safeSize / 2}
              r={radius}
              fill="none"
              stroke="var(--orange-slider-track)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${sweepLen} ${circumference}`}
            />
            {progressRatio > 0 && (
              <circle
                cx={safeSize / 2}
                cy={safeSize / 2}
                r={radius}
                fill="none"
                stroke={TONE_STROKE[tone]}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${activeLen} ${circumference}`}
                className="transition-[stroke-dasharray] duration-300"
              />
            )}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
          <span className="text-[22px] font-semibold tabular-nums leading-none text-[var(--orange-text-primary)]">
            {formatValue ? formatValue(safeValue) : Math.round(safeValue)}
            {!formatValue && (
              <span className="ml-0.5 text-[13px] font-medium text-[var(--orange-text-secondary)]">
                {unit}
              </span>
            )}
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
  'aria-label'?: string;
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
  'aria-label': ariaLabel,
  className,
}: OrangeHeatmapGridProps) {
  const locale = useOrangeLocale();
  const safeCols = Math.max(1, Math.floor(Number.isFinite(columns) ? columns : 14));
  const safeVals = cells.map((c) => Math.max(0, finiteOrZero(c.value)));
  const rawMax = safeVals.length > 0 ? Math.max(...safeVals) : 0;
  const maxVal = Number.isFinite(rawMax) && rawMax > 0 ? rawMax : 1;

  return (
    <div
      role="figure"
      aria-label={ariaLabel ?? locale.charts.heatmapLabel}
      className={cn(
        'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
        className,
      )}
    >
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))` }}
      >
        {cells.map((cell, idx) => {
          const val = safeVals[idx];
          const level = computeHeatmapLevel(val, maxVal);
          const titleText = cell.label ? `${cell.label}: ${val}` : String(val);
          if (onCellClick) {
            return (
              <button
                key={cell.id}
                type="button"
                title={titleText}
                aria-label={cell.label ? `${cell.label} ${val}` : `${locale.charts.heatmapLabel} ${val}`}
                onClick={() => onCellClick(cell)}
                className={cn(
                  'aspect-square w-full rounded-[4px] transition-transform hover:scale-110',
                  HEATMAP_OPACITY[level],
                )}
              />
            );
          }
          return (
            <div
              key={cell.id}
              title={titleText}
              className={cn('aspect-square w-full rounded-[4px]', HEATMAP_OPACITY[level])}
            />
          );
        })}
      </div>
      {showLegend && (
        <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--orange-text-tertiary)]">
          <span className="tabular-nums">0</span>
          {([0, 1, 2, 3, 4] as const).map((lv) => (
            <span key={lv} className={cn('h-3 w-3 rounded-[3px]', HEATMAP_OPACITY[lv])} />
          ))}
          <span className="tabular-nums">{rawMax}</span>
        </div>
      )}
    </div>
  );
}

export interface OrangeComparisonBarProps {
  segments: OrangeComparisonSegment[];
  showLegend?: boolean;
  'aria-label'?: string;
  className?: string;
}

export function OrangeComparisonBar({
  segments,
  showLegend = true,
  'aria-label': ariaLabel,
  className,
}: OrangeComparisonBarProps) {
  const locale = useOrangeLocale();
  const normalized = normalizeComparisonSegments(segments);

  return (
    <div
      role="figure"
      aria-label={ariaLabel ?? locale.charts.comparisonLabel}
      className={cn(
        'flex flex-col gap-2.5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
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
  const safeSize = Number.isFinite(size) && size > 24 ? size : 120;
  const count = rings.length;
  const availRadius = Math.max(4, safeSize / 2 - 6);
  const rawStep = count > 0 ? availRadius / count : 12;
  const gap = count <= 1 ? 0 : Math.max(0.5, Math.min(count > 3 ? 2 : 3, rawStep * 0.25));
  const strokeWidth = Math.max(1, Math.min(9, rawStep - gap));

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-4',
        className,
      )}
    >
      <svg
        width={safeSize}
        height={safeSize}
        viewBox={`0 0 ${safeSize} ${safeSize}`}
        aria-hidden="true"
        className="-rotate-90 shrink-0"
      >
        {rings.map((ring, idx) => {
          const radius = Math.max(2, safeSize / 2 - strokeWidth / 2 - idx * (strokeWidth + gap));
          const circumference = 2 * Math.PI * radius;
          const safeVal = Math.max(0, finiteOrZero(ring.value));
          const safeMax = Number.isFinite(ring.max) && ring.max > 0 ? ring.max : 0;
          const ratio = safeMax > 0 ? Math.min(1, Math.max(0, safeVal / safeMax)) : 0;
          const offset = circumference * (1 - ratio);
          return (
            <React.Fragment key={ring.id}>
              <circle
                cx={safeSize / 2}
                cy={safeSize / 2}
                r={radius}
                fill="none"
                stroke="var(--orange-slider-track)"
                strokeWidth={strokeWidth}
              />
              {ratio > 0 && (
                <circle
                  cx={safeSize / 2}
                  cy={safeSize / 2}
                  r={radius}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              )}
            </React.Fragment>
          );
        })}
      </svg>

      <div className="flex min-w-[140px] flex-1 flex-col gap-2">
        {rings.map((ring) => (
          <div key={ring.id} className="flex items-center justify-between gap-3 text-[12px]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ring.color }} />
              <span className="truncate text-[var(--orange-text-secondary)]">{ring.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-[var(--orange-text-primary)]">
              {finiteOrZero(ring.value)}/{finiteOrZero(ring.max)}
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

export const OrangeAtomTile = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeAtomTileProps>(
  (
    {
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
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'relative flex flex-col justify-between gap-3 rounded-[18px] border p-4 transition-colors',
          active
            ? 'border-[var(--orange-primary)]/35 bg-[var(--orange-primary)]/8'
            : 'border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]',
          onClick && 'orange-press-card',
          className,
        )}
      >
        {onClick && (
          <button
            type="button"
            aria-label={`${title} ${value}${unit ?? ''}`}
            onClick={onClick}
            className="absolute inset-0 cursor-pointer rounded-[18px] focus-visible:outline-offset-[-2px]"
          />
        )}
        <div className="pointer-events-none flex items-center justify-between gap-2">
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
            <div className="pointer-events-auto relative z-10">
              <OrangeSwitch checked={active} onCheckedChange={onToggle} aria-label={title} />
            </div>
          )}
        </div>

        <div className="pointer-events-none flex items-end justify-between gap-2">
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
  },
);
OrangeAtomTile.displayName = 'OrangeAtomTile';
