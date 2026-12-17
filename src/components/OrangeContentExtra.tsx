import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Info, Megaphone, Pause, Play, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export interface OrangeScrollableTabOption {
  value: string;
  label: string;
  badge?: string | number;
  disabled?: boolean;
}

export interface OrangeScrollableTabsProps {
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeScrollableTabOption[];
  className?: string;
}

export function OrangeScrollableTabs({
  value,
  onValueChange,
  options,
  className,
}: OrangeScrollableTabsProps) {
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeEl = btnRefs.current[value];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const enabled = options.filter((o) => !o.disabled);
    if (enabled.length === 0) return;
    const curIdx = enabled.findIndex((o) => o.value === value);
    let targetOpt: OrangeScrollableTabOption | undefined;
    if (e.key === 'ArrowRight') {
      targetOpt = enabled[(curIdx + 1) % enabled.length];
    } else if (e.key === 'ArrowLeft') {
      targetOpt = enabled[(curIdx - 1 + enabled.length) % enabled.length];
    } else if (e.key === 'Home') {
      targetOpt = enabled[0];
    } else if (e.key === 'End') {
      targetOpt = enabled[enabled.length - 1];
    }
    if (targetOpt) {
      e.preventDefault();
      onValueChange(targetOpt.value);
      btnRefs.current[targetOpt.value]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      onKeyDown={handleKeyDown}
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto rounded-full bg-[var(--orange-input-surface)] p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[opt.value] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={opt.disabled}
            onClick={() => onValueChange(opt.value)}
            className={cn(
              'orange-press-button inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-all select-none',
              'disabled:pointer-events-none disabled:opacity-40',
              selected
                ? 'bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] shadow-sm'
                : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
            )}
          >
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span className="rounded-full bg-[var(--orange-primary)]/14 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--orange-primary)]">
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface OrangeExpandableCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

export function OrangeExpandableCard({
  title,
  subtitle,
  icon,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
  className,
}: OrangeExpandableCardProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  const toggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] dark:border-white/[0.06]',
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="flex w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left transition-colors hover:bg-[var(--orange-button-gray-fill)]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {icon && <span className="shrink-0 text-[var(--orange-primary)]">{icon}</span>}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-medium text-[var(--orange-text-primary)]">
              {title}
            </div>
            {subtitle && (
              <div className="truncate text-[12px] text-[var(--orange-text-secondary)]">
                {subtitle}
              </div>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badge}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-[var(--orange-text-secondary)] transition-transform duration-200',
              isOpen && 'rotate-180',
            )}
          />
        </div>
      </button>

      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200',
          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="overflow-hidden" inert={!isOpen}>
          <div className="border-t border-[var(--orange-divider)] px-[var(--orange-card-pad-x)] py-3 text-[13px] leading-[20px] text-[var(--orange-text-secondary)]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface OrangeReadMoreTextProps {
  text: string;
  maxLines?: number;
  expandLabel?: string;
  collapseLabel?: string;
  className?: string;
}

export function OrangeReadMoreText({
  text,
  maxLines = 3,
  expandLabel = '展开全文',
  collapseLabel = '收起',
  className,
}: OrangeReadMoreTextProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={cn('flex flex-col items-start gap-1', className)}>
      <p
        style={
          expanded
            ? undefined
            : {
                display: '-webkit-box',
                WebkitLineClamp: maxLines,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
        }
        className="text-[14px] leading-[22px] text-[var(--orange-text-primary)]"
      >
        {text}
      </p>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="text-[12px] font-medium text-[var(--orange-action-link)] hover:underline"
      >
        {expanded ? collapseLabel : expandLabel}
      </button>
    </div>
  );
}

export interface OrangeNoticeBarProps {
  text: string;
  tone?: 'info' | 'warning';
  marquee?: boolean;
  dismissible?: boolean;
  onDismiss?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export function OrangeNoticeBar({
  text,
  tone = 'info',
  marquee = false,
  dismissible = false,
  onDismiss,
  action,
  className,
}: OrangeNoticeBarProps) {
  const isWarn = tone === 'warning';
  const Icon = isWarn ? Megaphone : Info;

  return (
    <div
      role="status"
      className={cn(
        'flex w-full min-w-0 max-w-full items-center gap-2.5 overflow-hidden rounded-[14px] px-3.5 py-2 text-[13px]',
        isWarn
          ? 'bg-[var(--orange-warning)]/14 text-[var(--orange-text-primary)]'
          : 'bg-[var(--orange-primary)]/10 text-[var(--orange-text-primary)]',
        className,
      )}
    >
      <Icon
        className={cn(
          'h-4 w-4 shrink-0',
          isWarn ? 'text-[var(--orange-warning)]' : 'text-[var(--orange-primary)]',
        )}
      />
      <div className="w-0 min-w-0 flex-1 overflow-hidden">
        {marquee ? (
          <div className="orange-marquee-track font-medium">
            <span className="pr-10">{text}</span>
            <span aria-hidden="true" className="pr-10">
              {text}
            </span>
          </div>
        ) : (
          <span className="block truncate font-medium">{text}</span>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
      {dismissible && (
        <button
          type="button"
          aria-label="关闭公告"
          onClick={onDismiss}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function formatClockTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export interface OrangeAudioPlayerBarProps {
  title?: string;
  src?: string;
  durationSeconds?: number;
  className?: string;
}

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export function OrangeAudioPlayerBar({
  title = '音频预览',
  src,
  durationSeconds = 90,
  className,
}: OrangeAudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationSeconds);
  const [rateIdx, setRateIdx] = useState(0);
  const rate = PLAYBACK_RATES[rateIdx];

  useEffect(() => {
    setPlaying(false);
    setCurrent(0);
    setDuration(durationSeconds);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.playbackRate = rate;
    }
  }, [src, durationSeconds, rate]);

  useEffect(() => {
    if (src) return;
    if (!playing) return;
    const timer = window.setInterval(() => {
      setCurrent((prev) => {
        const next = prev + 0.25 * rate;
        if (next >= duration) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [src, playing, rate, duration]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (src && audio) {
      if (!audio.paused) {
        audio.pause();
      } else {
        audio.playbackRate = rate;
        const promise = audio.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => {
            setPlaying(false);
          });
        }
      }
      return;
    }
    setPlaying((p) => !p);
  };

  const seekToTime = (targetTime: number) => {
    const next = Math.min(duration, Math.max(0, targetTime));
    setCurrent(next);
    if (src && audioRef.current) {
      audioRef.current.currentTime = next;
    }
  };

  const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-[16px] border border-black/[0.04] bg-[var(--orange-card-surface)] px-3.5 py-2.5 dark:border-white/[0.06]',
        className,
      )}
    >
      {src && (
        <audio
          ref={audioRef}
          src={src}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) {
              setDuration(e.currentTarget.duration);
            }
            e.currentTarget.playbackRate = rate;
          }}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setCurrent(0);
          }}
        />
      )}
      <button
        type="button"
        aria-label={playing ? '暂停' : '播放'}
        onClick={togglePlay}
        className="orange-press-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange-primary)] text-[var(--orange-on-primary)]"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="truncate font-medium text-[var(--orange-text-primary)]">{title}</span>
          <span className="shrink-0 tabular-nums text-[var(--orange-text-tertiary)]">
            {formatClockTime(current)} / {formatClockTime(duration)}
          </span>
        </div>
        <div className="relative flex h-3 items-center">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--orange-slider-track)]">
            <div
              style={{ width: `${pct}%` }}
              className="h-full rounded-full bg-[var(--orange-primary)] transition-[width] duration-150"
            />
          </div>
          <input
            type="range"
            aria-label="播放进度"
            min={0}
            max={Math.max(1, duration)}
            step={0.25}
            value={Math.min(current, Math.max(1, duration))}
            onChange={(e) => seekToTime(Number(e.target.value))}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
      </div>

      <button
        type="button"
        aria-label="切换倍速"
        onClick={() => setRateIdx((i) => (i + 1) % PLAYBACK_RATES.length)}
        className="orange-press-button h-7 shrink-0 rounded-full bg-[var(--orange-button-gray-fill)] px-2.5 text-[11px] font-semibold tabular-nums text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
      >
        {rate}x
      </button>
    </div>
  );
}

export interface OrangeFloatingToolbarAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export interface OrangeFloatingToolbarProps {
  open?: boolean;
  selectedCount?: number;
  actions: OrangeFloatingToolbarAction[];
  onClose?: () => void;
  className?: string;
}

export function OrangeFloatingToolbar({
  open = true,
  selectedCount,
  actions,
  onClose,
  className,
}: OrangeFloatingToolbarProps) {
  if (!open) return null;

  return (
    <OrangeGlassSurface
      level="L4"
      className={cn(
        'inline-flex h-[54px] max-w-full items-center gap-1.5 rounded-full px-3',
        className,
      )}
    >
      {selectedCount !== undefined && (
        <span className="mr-1 rounded-full bg-[var(--orange-primary)]/14 px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[var(--orange-primary)]">
          已选 {selectedCount}
        </span>
      )}
      <div className="flex items-center gap-1 overflow-x-auto">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={action.disabled}
            onClick={action.onClick}
            className={cn(
              'orange-press-button inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors',
              'disabled:pointer-events-none disabled:opacity-40',
              action.destructive
                ? 'text-[var(--orange-destructive)] hover:bg-[var(--orange-destructive)]/12'
                : 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]',
            )}
          >
            {action.icon}
            <span>{action.label}</span>
          </button>
        ))}
      </div>
      {onClose && (
        <button
          type="button"
          aria-label="收起工具栏"
          onClick={onClose}
          className="orange-press-toolbar ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </OrangeGlassSurface>
  );
}
