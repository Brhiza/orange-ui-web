import React, { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronDown, Info, Megaphone, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useControllableState } from './useControllableState.js';
import { useFoldSafeOverlay } from './useFoldSafeOverlay.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

export interface OrangeScrollableTabOption {
  value: string;
  label: string;
  badge?: string | number;
  disabled?: boolean;
}

export interface OrangeScrollableTabsProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: OrangeScrollableTabOption[];
  'aria-label'?: string;
  className?: string;
}

export const OrangeScrollableTabs = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeScrollableTabsProps>(
  (
    {
      value: controlledValue,
      defaultValue,
      onValueChange,
      options,
      'aria-label': ariaLabel,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const listRef = useRef<HTMLDivElement | null>(null);
    const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const didMountRef = useRef(false);
    const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
    const [value, setValue] = useControllableState<string>({
      value: controlledValue,
      defaultValue: defaultValue ?? options.find((o) => !o.disabled)?.value ?? options[0]?.value ?? '',
      onChange: onValueChange,
    });
    const fade = useScrollEdgeFade(listRef, [options.length, value]);
    const activeOption = options.find((o) => o.value === value);

    const setMergedRef = (el: HTMLDivElement | null) => {
      listRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };

    useLayoutEffect(() => {
      const update = () => {
        const activeEl = btnRefs.current[value];
        if (!activeEl) {
          setIndicator((prev) => (prev === null ? prev : null));
          return;
        }
        const left = activeEl.offsetLeft;
        const width = activeEl.offsetWidth;
        setIndicator((prev) => (prev && prev.left === left && prev.width === width ? prev : { left, width }));
      };
      update();
      if (typeof ResizeObserver === 'undefined') return;
      let rafId: number | null = null;
      const scheduleUpdate = () => {
        if (typeof requestAnimationFrame !== 'function') {
          update();
          return;
        }
        if (rafId !== null) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          update();
        });
      };
      const ro = new ResizeObserver(scheduleUpdate);
      if (listRef.current) ro.observe(listRef.current);
      const activeEl = btnRefs.current[value];
      if (activeEl) ro.observe(activeEl);
      return () => {
        ro.disconnect();
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
      };
    }, [value, options.length, activeOption?.label, activeOption?.badge]);

    useEffect(() => {
      if (!didMountRef.current) {
        didMountRef.current = true;
        return;
      }
      const activeEl = btnRefs.current[value];
      if (activeEl && typeof activeEl.scrollIntoView === 'function') {
        const reduceMotion =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        activeEl.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    }, [value]);

    const hasSelectedEnabled = options.some((o) => o.value === value && !o.disabled);
    const firstEnabledValue = options.find((o) => !o.disabled)?.value;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      const enabled = options.filter((o) => !o.disabled);
      if (enabled.length === 0) return;
      const rawIdx = enabled.findIndex((o) => o.value === value);
      const curIdx = rawIdx >= 0 ? rawIdx : 0;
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
        setValue(targetOpt.value);
        btnRefs.current[targetOpt.value]?.focus();
      }
    };

    return (
      <div
        ref={setMergedRef}
        style={fade.style}
        role="tablist"
        aria-label={ariaLabel ?? locale.common.tabs}
        onKeyDown={handleKeyDown}
        className={cn(
          'orange-no-scrollbar relative flex h-[var(--orange-control-h-md)] items-center gap-1 overflow-x-auto rounded-full bg-[var(--orange-input-surface)] p-1',
          className,
        )}
      >
        {indicator && indicator.width > 0 && (
          <span
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              transform: `translateX(${indicator.left}px)`,
            }}
            className="pointer-events-none absolute inset-y-1 left-0 rounded-full bg-[var(--orange-card-surface)] shadow-sm transition-[transform,width] duration-200 ease-[var(--orange-ease-default)]"
          />
        )}
        {options.map((opt) => {
          const selected = opt.value === value;
          const tabbable = hasSelectedEnabled ? selected : opt.value === firstEnabledValue;
          return (
            <button
              key={opt.value}
              ref={(el) => {
                btnRefs.current[opt.value] = el;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={tabbable ? 0 : -1}
              disabled={opt.disabled}
              onClick={() => setValue(opt.value)}
              className={cn(
                'orange-press-button relative z-10 inline-flex h-full shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap select-none',
                'disabled:pointer-events-none disabled:opacity-40',
                selected
                  ? 'text-[var(--orange-text-primary)]'
                  : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
                !indicator && selected && 'bg-[var(--orange-card-surface)] shadow-sm',
              )}
            >
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="rounded-full bg-[var(--orange-primary)]/14 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--orange-primary)]">
                  {opt.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  },
);
OrangeScrollableTabs.displayName = 'OrangeScrollableTabs';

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

export const OrangeExpandableCard = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeExpandableCardProps>(
  (
    {
      title,
      subtitle,
      icon,
      badge,
      defaultOpen = false,
      open: controlledOpen,
      onOpenChange,
      children,
      className,
    },
    ref,
  ) => {
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const isOpen = controlledOpen ?? uncontrolledOpen;
    const triggerId = useId();
    const panelId = useId();
    const contentWrapperRef = useRef<HTMLDivElement | null>(null);

    // Set inert imperatively via ref for consistent React 18 & 19 behavior
    useEffect(() => {
      const el = contentWrapperRef.current;
      if (el) {
        el.inert = !isOpen;
      }
    }, [isOpen]);

    const toggle = () => {
      const next = !isOpen;
      if (controlledOpen === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    };

    return (
      <div
        ref={ref}
        className={cn(
          'overflow-hidden rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)]',
          className,
        )}
      >
        <button
          id={triggerId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={toggle}
          className="flex w-full items-center justify-between gap-3 px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left transition-colors hover:bg-[var(--orange-button-gray-fill)] focus-visible:outline-offset-[-2px]"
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
              aria-hidden="true"
              className={cn(
                'h-4 w-4 text-[var(--orange-text-secondary)] transition-transform duration-200',
                isOpen && 'rotate-180',
              )}
            />
          </div>
        </button>

        <div
          id={panelId}
          role="region"
          aria-labelledby={triggerId}
          aria-hidden={!isOpen || undefined}
          className={cn(
            'grid transition-[grid-template-rows] duration-200',
            isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <div ref={contentWrapperRef} className="overflow-hidden">
            <div className="border-t border-[var(--orange-divider)] px-[var(--orange-card-pad-x)] py-3 text-[13px] leading-[20px] text-[var(--orange-text-secondary)]">
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  },
);
OrangeExpandableCard.displayName = 'OrangeExpandableCard';

export interface OrangeReadMoreTextProps {
  text: string;
  maxLines?: number;
  expandLabel?: string;
  collapseLabel?: string;
  className?: string;
}

export const OrangeReadMoreText = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeReadMoreTextProps>(
  ({ text, maxLines = 3, expandLabel, collapseLabel, className }, ref) => {
    const locale = useOrangeLocale();
    const textId = useId();
    const safeMaxLines = Number.isFinite(maxLines) && maxLines >= 1 ? Math.floor(maxLines) : 3;
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);
    const textRef = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
      if (!text) {
        setOverflowing(false);
        return;
      }
      const el = textRef.current;
      if (!el || expanded) return;
      const check = () => {
        const next = el.scrollHeight > el.clientHeight + 1;
        setOverflowing((prev) => (prev === next ? prev : next));
      };
      check();
      if (typeof ResizeObserver === 'undefined') return;
      let rafId: number | null = null;
      const scheduleCheck = () => {
        if (typeof requestAnimationFrame !== 'function') {
          check();
          return;
        }
        if (rafId !== null) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          check();
        });
      };
      const ro = new ResizeObserver(scheduleCheck);
      ro.observe(el);
      return () => {
        ro.disconnect();
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
      };
    }, [text, safeMaxLines, expanded]);

    return (
      <div ref={ref} className={cn('flex flex-col items-start gap-1', className)}>
        <p
          id={textId}
          ref={textRef}
          style={
            expanded
              ? undefined
              : {
                  display: '-webkit-box',
                  WebkitLineClamp: safeMaxLines,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }
          }
          className="text-[14px] leading-[22px] break-words text-[var(--orange-text-primary)]"
        >
          {text}
        </p>
        {(overflowing || expanded) && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={textId}
            onClick={() => setExpanded((v) => !v)}
            className="text-[12px] font-medium text-[var(--orange-action-link)] hover:underline"
          >
            {expanded ? (collapseLabel ?? locale.common.collapseText) : (expandLabel ?? locale.common.readMore)}
          </button>
        )}
      </div>
    );
  },
);
OrangeReadMoreText.displayName = 'OrangeReadMoreText';

export interface OrangeNoticeBarProps {
  text: string;
  tone?: 'info' | 'warning';
  marquee?: boolean;
  dismissible?: boolean;
  /** 可选受控显示状态；未传时为非受控模式，点击关闭会自行隐藏并触发 onDismiss。 */
  open?: boolean;
  onDismiss?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export const OrangeNoticeBar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeNoticeBarProps>(
  (
    {
      text,
      tone = 'info',
      marquee = false,
      dismissible = false,
      open,
      onDismiss,
      action,
      className,
    },
    ref,
  ) => {
  const locale = useOrangeLocale();
  const [dismissed, setDismissed] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    if (!marquee) {
      setIsOverflowing(false);
      return;
    }
    const check = () => {
      const vp = viewportRef.current;
      const probe = measureRef.current;
      if (!vp || !probe) return;
      const next = probe.scrollWidth > vp.clientWidth + 2;
      setIsOverflowing((prev) => (prev === next ? prev : next));
    };
    check();
    if (typeof ResizeObserver === 'undefined' || !viewportRef.current) return;
    let rafId: number | null = null;
    const scheduleCheck = () => {
      if (typeof requestAnimationFrame !== 'function') {
        check();
        return;
      }
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        check();
      });
    };
    const ro = new ResizeObserver(scheduleCheck);
    ro.observe(viewportRef.current);
    return () => {
      ro.disconnect();
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
    };
  }, [marquee, text]);

  const isControlled = open !== undefined;
  const isVisible = isControlled ? open : !dismissed;
  if (!isVisible) return null;

  const isWarn = tone === 'warning';
  const Icon = isWarn ? Megaphone : Info;
  const shouldAnimateMarquee = marquee && isOverflowing && !reducedMotion;

  return (
    <div
      ref={ref}
      role="status"
      title={text}
      className={cn(
        'flex w-full min-w-0 max-w-full items-center gap-2.5 overflow-hidden rounded-[14px] px-3.5 py-2 text-[13px]',
        isWarn
          ? 'bg-[var(--orange-warning)]/14 text-[var(--orange-text-primary)]'
          : 'bg-[var(--orange-primary)]/10 text-[var(--orange-text-primary)]',
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'h-4 w-4 shrink-0',
          isWarn ? 'text-[var(--orange-warning)]' : 'text-[var(--orange-primary)]',
        )}
      />
      <div
        ref={viewportRef}
        style={
          shouldAnimateMarquee
            ? {
                WebkitMaskImage:
                  'linear-gradient(to right, transparent, #000 12px, #000 calc(100% - 12px), transparent)',
                maskImage:
                  'linear-gradient(to right, transparent, #000 12px, #000 calc(100% - 12px), transparent)',
              }
            : undefined
        }
        className="relative w-0 min-w-0 flex-1 overflow-hidden"
      >
        {/* Hidden single-line probe for accurate overflow measurement */}
        {marquee && (
          <span
            ref={measureRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap font-medium"
          >
            {text}
          </span>
        )}
        {shouldAnimateMarquee ? (
          <div className="orange-marquee-track font-medium">
            <span className="pr-10">{text}</span>
            <span aria-hidden="true" className="pr-10">
              {text}
            </span>
          </div>
        ) : (
          <span className="block break-words font-medium leading-[1.45] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">
            {text}
          </span>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
      {dismissible && (
        <button
          type="button"
          aria-label={locale.common.dismiss}
          onClick={() => {
            if (!isControlled) setDismissed(true);
            onDismiss?.();
          }}
          className="orange-hit-expand flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-[var(--orange-hover-subtle)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
OrangeNoticeBar.displayName = 'OrangeNoticeBar';

function formatClockTime(sec: number): string {
  const safe = Number.isFinite(sec) ? Math.max(0, Math.floor(sec)) : 0;
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export interface OrangeAudioPlayerBarProps {
  title?: string;
  src?: string;
  durationSeconds?: number;
  onError?: () => void;
  className?: string;
}

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export const OrangeAudioPlayerBar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeAudioPlayerBarProps>(
  ({ title, src, durationSeconds = 90, onError, className }, ref) => {
  const locale = useOrangeLocale();
  const safeFallbackDuration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 90;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seekingRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(safeFallbackDuration);
  const [isLiveStream, setIsLiveStream] = useState(false);
  const [rateIdx, setRateIdx] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const rate = PLAYBACK_RATES[rateIdx];
  const rateRef = useRef(rate);
  rateRef.current = rate;

  // Reset playback only when source or fallback duration changes — NEVER when playback rate changes.
  // Capture `audio` before cleanup so unmounting or clearing `src` pauses the underlying element.
  useEffect(() => {
    const audio = audioRef.current;
    setPlaying(false);
    setCurrent(0);
    setLoadError(false);
    setIsLiveStream(false);
    setDuration(safeFallbackDuration);
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.playbackRate = rateRef.current;
    }
    return () => {
      audio?.pause();
    };
  }, [src, safeFallbackDuration]);

  // Global release guard prevents getting stuck in seeking mode if pointer leaves slider
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const endSeek = () => {
      seekingRef.current = false;
    };
    window.addEventListener('pointerup', endSeek);
    window.addEventListener('pointercancel', endSeek);
    window.addEventListener('blur', endSeek);
    return () => {
      window.removeEventListener('pointerup', endSeek);
      window.removeEventListener('pointercancel', endSeek);
      window.removeEventListener('blur', endSeek);
    };
  }, []);

  // Simulated timer mode when no `src` is provided
  useEffect(() => {
    if (src || !playing) return;
    const timer = window.setInterval(() => {
      setCurrent((prev) => prev + 0.25 * rate);
    }, 250);
    return () => window.clearInterval(timer);
  }, [src, playing, rate]);

  // Stop simulated playback cleanly outside state updater (StrictMode-safe)
  useEffect(() => {
    if (!src && playing && current >= duration) {
      setPlaying(false);
      setCurrent(0);
    }
  }, [src, playing, current, duration]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate]);

  const syncDuration = (el: HTMLAudioElement) => {
    if (el.duration === Infinity) {
      setIsLiveStream(true);
    } else if (Number.isFinite(el.duration) && el.duration > 0) {
      setIsLiveStream(false);
      setDuration(el.duration);
    }
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (src && audio) {
      if (!audio.paused) {
        audio.pause();
      } else {
        setLoadError(false);
        audio.playbackRate = rate;
        const promise = audio.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch((err: unknown) => {
            setPlaying(false);
            const name = (err as { name?: string } | null)?.name;
            if (name !== 'AbortError') {
              setLoadError(true);
              onError?.();
            }
          });
        }
      }
      return;
    }
    setPlaying((p) => !p);
  };

  const seekToTime = (targetTime: number) => {
    if (isLiveStream) return;
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const next = Math.min(safeDuration, Math.max(0, Number.isFinite(targetTime) ? targetTime : 0));
    setCurrent(next);
    if (src && audioRef.current) {
      audioRef.current.currentTime = next;
    }
  };

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const clampedCurrent = isLiveStream
    ? Math.max(0, Number.isFinite(current) ? current : 0)
    : Math.min(safeDuration || current, Math.max(0, Number.isFinite(current) ? current : 0));
  const pct = isLiveStream
    ? 100
    : safeDuration > 0
      ? Math.min(100, (clampedCurrent / safeDuration) * 100)
      : 0;

  return (
    <div
      ref={ref}
      className={cn(
        'orange-container-inline rounded-[16px] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] px-3.5 py-2.5',
        className,
      )}
    >
      {src && (
        <audio
          ref={audioRef}
          src={src}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            setPlaying(false);
            setLoadError(true);
            onError?.();
          }}
          onLoadedMetadata={(e) => {
            syncDuration(e.currentTarget);
            e.currentTarget.playbackRate = rateRef.current;
          }}
          onDurationChange={(e) => {
            syncDuration(e.currentTarget);
          }}
          onTimeUpdate={(e) => {
            if (!seekingRef.current) {
              setCurrent(e.currentTarget.currentTime);
            }
          }}
          onEnded={() => {
            setPlaying(false);
            setCurrent(0);
          }}
        />
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1.5 @[420px]:flex @[420px]:items-center @[420px]:gap-3">
        <button
          type="button"
          aria-label={playing ? locale.audio.pause : locale.audio.play}
          onClick={togglePlay}
          className="orange-press-button col-start-1 row-start-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange-primary)] text-[var(--orange-on-primary)]"
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />}
        </button>

        <div className="contents @[420px]:flex @[420px]:min-w-0 @[420px]:flex-1 @[420px]:flex-col @[420px]:gap-1">
          <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-between gap-2 text-[12px]">
            <span className="truncate font-medium text-[var(--orange-text-primary)]">
              {loadError
                ? title
                  ? `${title} (${locale.audio.loadFailed})`
                  : locale.audio.loadFailed
                : (title ?? '')}
            </span>
            <span className="shrink-0 tabular-nums text-[var(--orange-text-tertiary)]">
              {formatClockTime(clampedCurrent)} / {isLiveStream ? locale.audio.live : formatClockTime(safeDuration)}
            </span>
          </div>
          <div className="col-span-3 row-start-2 group relative flex min-h-[max(32px,var(--orange-target-min))] items-center rounded-full focus-within:ring-2 focus-within:ring-[var(--orange-primary)] focus-within:ring-offset-1">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--orange-slider-track)]">
              <div
                style={{ width: `${pct}%` }}
                className={cn(
                  'h-full rounded-full bg-[var(--orange-primary)] transition-[width] duration-150',
                  isLiveStream && 'opacity-50',
                )}
              />
            </div>
            {!isLiveStream && (
              <span
                aria-hidden="true"
                style={{ left: `${pct}%` }}
                className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--orange-primary)] bg-[var(--orange-slider-thumb)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
              />
            )}
            <input
              type="range"
              aria-label={locale.audio.seek}
              disabled={isLiveStream}
              min={0}
              max={Math.max(1, safeDuration)}
              step={0.25}
              value={isLiveStream ? 0 : Math.min(clampedCurrent, Math.max(1, safeDuration))}
              onPointerDown={(e) => {
                if (isLiveStream) return;
                seekingRef.current = true;
                try {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                } catch {
                  // Ignore synthetic events without active pointerId
                }
              }}
              onPointerUp={(e) => {
                seekingRef.current = false;
                try {
                  e.currentTarget.releasePointerCapture?.(e.pointerId);
                } catch {
                  // Ignore
                }
              }}
              onPointerCancel={(e) => {
                seekingRef.current = false;
                try {
                  e.currentTarget.releasePointerCapture?.(e.pointerId);
                } catch {
                  // Ignore
                }
              }}
              onChange={(e) => seekToTime(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed focus-visible:outline-none"
            />
          </div>
        </div>

        <div className="col-start-3 row-start-1 flex shrink-0 items-center gap-1.5">
          {!isLiveStream && (
            <>
              <button
                type="button"
                aria-label={locale.audio.rewind15}
                onClick={() => seekToTime(clampedCurrent - 15)}
                className="orange-hit-expand orange-press-button hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)] @[480px]:inline-flex"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={locale.audio.forward15}
                onClick={() => seekToTime(clampedCurrent + 15)}
                className="orange-hit-expand orange-press-button hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)] @[480px]:inline-flex"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={locale.audio.toggleRate}
            onClick={() => setRateIdx((i) => (i + 1) % PLAYBACK_RATES.length)}
            className="orange-hit-expand orange-press-button h-7 shrink-0 rounded-full bg-[var(--orange-button-gray-fill)] px-2.5 text-[11px] font-semibold tabular-nums text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
          >
            {rate}x
          </button>
        </div>
      </div>
    </div>
  );
});
OrangeAudioPlayerBar.displayName = 'OrangeAudioPlayerBar';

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
  /** 停靠在安全视口底边（折叠屏 `book` 态避开竖向折痕，绝不横跨折痕）。 */
  docked?: boolean;
  selectedCount?: number;
  actions: OrangeFloatingToolbarAction[];
  onClose?: () => void;
  'aria-label'?: string;
  className?: string;
}

export const OrangeFloatingToolbar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeFloatingToolbarProps>(
  (
    {
      open = true,
      docked = false,
      selectedCount,
      actions,
      onClose,
      'aria-label': ariaLabel,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const foldOverlay = useFoldSafeOverlay({ strategy: 'auto', enabled: docked });
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const fade = useScrollEdgeFade(scrollRef, [actions.length, open]);
    if (!open) return null;

    const dockedStyle: CSSProperties | undefined = docked
      ? {
          ...foldOverlay.style,
          position: 'fixed',
          bottom:
            'calc(var(--orange-overlay-inset-bottom, 0px) + var(--orange-toast-bottom-offset, 16px) + env(safe-area-inset-bottom, 0px))',
          left: 'calc(var(--orange-overlay-inset-left, 0px) + 16px + env(safe-area-inset-left, 0px))',
          right:
            'calc(var(--orange-overlay-inset-right, 0px) + 16px + env(safe-area-inset-right, 0px))',
          marginInline: 'auto',
          width: 'fit-content',
          maxWidth: 'calc(var(--orange-overlay-avail-w, 100vw) - 32px)',
          zIndex: 40,
        }
      : undefined;

    return (
      <OrangeGlassSurface
        ref={ref}
        role="toolbar"
        aria-label={ariaLabel ?? locale.toolbar.bulkLabel}
        level="L4"
        style={dockedStyle}
        className={cn(
          'inline-flex h-[54px] max-w-full items-center gap-1.5 rounded-full px-3',
          className,
        )}
      >
        {selectedCount !== undefined && (
          <span className="mr-1 shrink-0 whitespace-nowrap rounded-full bg-[var(--orange-primary)]/14 px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[var(--orange-primary)]">
            {locale.common.selectedCount(selectedCount)}
          </span>
        )}
        <div
          ref={scrollRef}
          style={fade.style}
          className="orange-no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto"
        >
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              disabled={action.disabled}
              onClick={action.onClick}
              className={cn(
                'orange-press-button inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium',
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
            aria-label={locale.common.collapse}
            onClick={onClose}
            className="orange-press-toolbar ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </OrangeGlassSurface>
    );
  },
);
OrangeFloatingToolbar.displayName = 'OrangeFloatingToolbar';
