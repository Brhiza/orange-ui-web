import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  ImageOff,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cn } from './cn.js';
import { OrangeProgress } from './OrangeFeedback.js';
import { OrangePortalProvider } from './OrangePortalContext.js';
import { useModalDialogSync } from './useModalDialogSync.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

function stripMimeParams(value: string): string {
  return value.split(';')[0].trim().toLowerCase();
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const rules = accept
    .split(',')
    .map((r) => stripMimeParams(r))
    .filter(Boolean);
  if (rules.length === 0) return true;
  const mime = stripMimeParams(file.type || '');
  const name = (file.name || '').toLowerCase();

  return rules.some((rule) => {
    if (rule === '*/*') return true;
    if (rule.startsWith('.')) {
      return name.endsWith(rule);
    }
    if (rule.endsWith('/*')) {
      return mime.startsWith(rule.slice(0, -1));
    }
    return mime === rule;
  });
}

function hasDraggedFiles(dt: DataTransfer | null | undefined): boolean {
  if (!dt || !dt.types) return false;
  return Array.from(dt.types).includes('Files');
}

export interface OrangeFileDropzoneProps {
  onFiles: (files: File[]) => void;
  onReject?: (rejected: File[], reason: string) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  disabled?: boolean;
  label?: string;
  description?: string;
  /** 布局形态：`dropzone` 为大拖拽框，`bar` 为单行紧凑选图条，`auto` 在手机端自动切为 `bar`。 */
  layout?: 'dropzone' | 'bar' | 'auto';
  /** 紧凑条按钮文案（缺省回退 `label`）。 */
  compactLabel?: string;
  /** 紧凑条左侧预览缩略图插槽。 */
  preview?: React.ReactNode;
  /** 紧凑条右侧附加操作插槽（如「AI 识图」按钮，点击不冒泡触发文件选择）。 */
  trailingAction?: React.ReactNode;
  className?: string;
}

export const OrangeFileDropzone = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeFileDropzoneProps>(
  (
    {
      onFiles,
      onReject,
      accept,
      multiple = true,
      maxSizeMB,
      disabled = false,
      label,
      description,
      layout = 'dropzone',
      compactLabel,
      preview,
      trailingAction,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const win = useOrangeWindow();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const dragDepthRef = useRef(0);
    const [dragging, setDragging] = useState(false);

    const safeMaxSizeMB =
      maxSizeMB !== undefined && Number.isFinite(maxSizeMB) && maxSizeMB > 0
        ? maxSizeMB
        : undefined;
    const resolvedLabel = label ?? locale.media.dropzoneTitle;
    const isBarMode = layout === 'bar' || (layout === 'auto' && win.formFactor === 'phone');

    useEffect(() => {
      if (disabled) {
        dragDepthRef.current = 0;
        setDragging(false);
      }
    }, [disabled]);

    const filterAndEmit = (fileList: FileList | null) => {
      if (disabled || !fileList || fileList.length === 0) return;
      const raw = Array.from(fileList);
      const typeRejected: File[] = [];
      const sizeRejected: File[] = [];
      const accepted: File[] = [];

      for (const file of raw) {
        if (!matchesAccept(file, accept)) {
          typeRejected.push(file);
          continue;
        }
        if (safeMaxSizeMB !== undefined && file.size > safeMaxSizeMB * 1024 * 1024) {
          sizeRejected.push(file);
          continue;
        }
        accepted.push(file);
      }

      if (typeRejected.length > 0) {
        onReject?.(
          typeRejected,
          typeRejected.map((f) => locale.media.fileTypeError(f.name)).join(' / '),
        );
      }
      if (sizeRejected.length > 0) {
        onReject?.(
          sizeRejected,
          safeMaxSizeMB !== undefined
            ? sizeRejected.map((f) => locale.media.fileSizeError(f.name, safeMaxSizeMB)).join(' / ')
            : locale.media.fileTypeError(sizeRejected.map((f) => f.name).join(', ')),
        );
      }

      const finalFiles = multiple ? accepted : accepted.slice(0, 1);
      if (!multiple && accepted.length > 1) {
        onReject?.(accepted.slice(1), locale.common.selectedCount(1));
      }
      if (finalFiles.length > 0) onFiles(finalFiles);
    };

    const openPicker = () => {
      if (!disabled) inputRef.current?.click();
    };

    if (isBarMode) {
      return (
        <div
          ref={ref}
          data-orange-dropzone-layout="bar"
          onDragEnter={(e) => {
            if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
            e.preventDefault();
            dragDepthRef.current += 1;
            setDragging(true);
          }}
          onDragOver={(e) => {
            if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
            e.preventDefault();
            if (!dragging) setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!hasDraggedFiles(e.dataTransfer) && dragDepthRef.current === 0) return;
            e.preventDefault();
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
            if (dragDepthRef.current === 0) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragDepthRef.current = 0;
            setDragging(false);
            filterAndEmit(e.dataTransfer?.files ?? null);
          }}
          className={cn(
            'flex items-center gap-2 rounded-[12px] border p-2 transition-colors',
            disabled
              ? 'cursor-not-allowed opacity-45 border-[var(--orange-divider)] bg-[var(--orange-input-surface)]/50'
              : dragging
                ? 'border-[var(--orange-primary)] bg-[var(--orange-primary)]/8'
                : 'border-[var(--orange-card-border)] bg-[var(--orange-input-surface)]/60',
            className,
          )}
        >
          <input
            ref={inputRef}
            type="file"
            tabIndex={-1}
            aria-hidden="true"
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            className="sr-only"
            onChange={(e) => {
              filterAndEmit(e.target.files);
              e.currentTarget.value = '';
            }}
          />
          {preview && <div className="shrink-0">{preview}</div>}
          <button
            type="button"
            disabled={disabled}
            aria-label={resolvedLabel}
            onClick={openPicker}
            className="orange-press-button inline-flex h-[var(--orange-control-h-sm)] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[11px] bg-[var(--orange-button-gray-fill)] px-3 text-[13px] font-medium text-[var(--orange-button-gray-text)] hover:bg-[var(--orange-button-gray-hover)] disabled:cursor-not-allowed"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{dragging ? locale.media.dropzoneActive : (compactLabel ?? resolvedLabel)}</span>
          </button>
          {trailingAction && (
            <div
              className="shrink-0"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {trailingAction}
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        data-orange-dropzone-layout="dropzone"
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-label={resolvedLabel}
        onClick={(e) => {
          if (e.target instanceof HTMLInputElement) return;
          openPicker();
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragEnter={(e) => {
          if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
          e.preventDefault();
          dragDepthRef.current += 1;
          setDragging(true);
        }}
        onDragOver={(e) => {
          if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
          e.preventDefault();
          if (!dragging) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!hasDraggedFiles(e.dataTransfer) && dragDepthRef.current === 0) return;
          e.preventDefault();
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
          if (dragDepthRef.current === 0) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepthRef.current = 0;
          setDragging(false);
          filterAndEmit(e.dataTransfer?.files ?? null);
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed p-6 text-center transition-colors',
          disabled
            ? 'cursor-not-allowed opacity-45 border-[var(--orange-divider)] bg-[var(--orange-card-surface)]'
            : dragging
              ? 'cursor-pointer border-[var(--orange-primary)] bg-[var(--orange-primary)]/8'
              : 'cursor-pointer border-[var(--orange-divider)] bg-[var(--orange-card-surface)] hover:border-[var(--orange-primary)]/60',
          className,
        )}
      >
        <input
          ref={inputRef}
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            filterAndEmit(e.target.files);
            e.currentTarget.value = '';
          }}
        />
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]">
          <Upload className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="text-[14px] font-medium text-[var(--orange-text-primary)]">
          {dragging ? locale.media.dropzoneActive : resolvedLabel}
        </span>
        {description && (
          <span className="text-[12px] text-[var(--orange-text-secondary)]">{description}</span>
        )}
      </div>
    );
  },
);
OrangeFileDropzone.displayName = 'OrangeFileDropzone';

export interface OrangeFileTileProps {
  name: string;
  sizeText: string;
  ext?: string;
  progress?: number;
  status?: 'idle' | 'uploading' | 'done' | 'error';
  onRemove?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export const OrangeFileTile = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeFileTileProps>(
  ({ name, sizeText, ext, progress, status = 'idle', onRemove, action, className }, ref) => {
    const locale = useOrangeLocale();
    const dotIdx = name.lastIndexOf('.');
    const derivedExt = dotIdx > 0 && dotIdx < name.length - 1 ? name.slice(dotIdx + 1) : '';
    const badge = (ext ?? derivedExt).slice(0, 4).toUpperCase();
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col gap-2 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] px-3.5 py-3',
          status === 'error' && 'border-[var(--orange-destructive)]/45',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[10px] font-bold',
                status === 'error'
                  ? 'bg-[var(--orange-destructive)]/12 text-[var(--orange-destructive)]'
                  : 'bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]',
              )}
            >
              {badge || <FileText className="h-4 w-4" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[14px] font-medium text-[var(--orange-text-primary)]">
                {name}
              </div>
              <div
                className={cn(
                  'flex items-center gap-1.5 text-[12px]',
                  status === 'error'
                    ? 'text-[var(--orange-destructive)]'
                    : 'text-[var(--orange-text-secondary)]',
                )}
              >
                <span>{sizeText}</span>
                {status === 'error' && (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {status === 'done' && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--orange-success)]" aria-hidden="true" />
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {action}
            {onRemove && (
              <button
                type="button"
                aria-label={locale.media.removeFile(name)}
                onClick={onRemove}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        {status === 'uploading' && progress !== undefined && <OrangeProgress value={progress} showValue />}
      </div>
    );
  },
);
OrangeFileTile.displayName = 'OrangeFileTile';

export interface OrangeMediaItem {
  id: string;
  src: string;
  alt?: string;
  caption?: string;
}

export interface OrangeMediaGridProps {
  items: OrangeMediaItem[];
  maxVisible?: number;
  columns?: number | 'auto';
  /** `columns="auto"` 模式下每个瓦片的最小宽度（px，默认 112）。 */
  minTileWidth?: number;
  onItemClick?: (index: number) => void;
  className?: string;
}

export const OrangeMediaGrid = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeMediaGridProps>(
  ({ items, maxVisible = 6, columns = 3, minTileWidth = 112, onItemClick, className }, ref) => {
    const locale = useOrangeLocale();
    const [brokenKeys, setBrokenKeys] = useState<Set<string>>(() => new Set());
    const safeMaxVisible = Number.isFinite(maxVisible) ? Math.max(0, Math.floor(maxVisible)) : 6;
    const safeMinTile =
      Number.isFinite(minTileWidth) && minTileWidth > 24 ? Math.round(minTileWidth) : 112;
    const gridTemplateColumns =
      columns === 'auto'
        ? `repeat(auto-fill, minmax(${safeMinTile}px, 1fr))`
        : `repeat(${Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 3}, minmax(0, 1fr))`;
    const shown = items.slice(0, safeMaxVisible);
    const extraCount = Math.max(0, items.length - safeMaxVisible);

    return (
      <div
        ref={ref}
        style={{ gridTemplateColumns }}
        className={cn('grid gap-2', className)}
      >
        {shown.map((item, idx) => {
          const isLastWithMore = idx === shown.length - 1 && extraCount > 0;
          const mediaKey = `${item.id}:${item.src}`;
          const broken = brokenKeys.has(mediaKey);
          const content = (
            <>
              {broken ? (
                <div className="flex h-full w-full items-center justify-center text-[var(--orange-text-tertiary)]">
                  <ImageOff className="h-5 w-5" aria-hidden="true" />
                </div>
              ) : (
                <img
                  src={item.src}
                  alt={item.alt ?? item.caption ?? locale.media.previewImage(String(idx + 1))}
                  loading="lazy"
                  onError={() => {
                    setBrokenKeys((prev) => {
                      if (prev.has(mediaKey)) return prev;
                      const next = new Set(prev);
                      next.add(mediaKey);
                      return next;
                    });
                  }}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              )}
              {isLastWithMore && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-[18px] font-semibold text-white backdrop-blur-[2px]">
                  {locale.media.moreMedia(extraCount)}
                </span>
              )}
            </>
          );

          if (onItemClick) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onItemClick(idx)}
                className="orange-press-card group relative aspect-square overflow-hidden rounded-[12px] bg-[var(--orange-input-surface)]"
              >
                {content}
              </button>
            );
          }
          return (
            <div
              key={item.id}
              className="group relative aspect-square overflow-hidden rounded-[12px] bg-[var(--orange-input-surface)]"
            >
              {content}
            </div>
          );
        })}
      </div>
    );
  },
);
OrangeMediaGrid.displayName = 'OrangeMediaGrid';

export interface OrangeImageViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: OrangeMediaItem[];
  index?: number;
  onIndexChange?: (index: number) => void;
}

export const OrangeImageViewer = /*#__PURE__*/ React.forwardRef<HTMLDialogElement, OrangeImageViewerProps>(
  ({ open, onOpenChange, items, index, onIndexChange }, ref) => {
  const locale = useOrangeLocale();
  const win = useOrangeWindow();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [dialogEl, setDialogEl] = useState<HTMLDialogElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [draggingPan, setDraggingPan] = useState(false);
  const [failedKeys, setFailedKeys] = useState<Set<string>>(() => new Set());
  const [internalIndex, setInternalIndex] = useState(index ?? 0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const panDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const isTabletop = win.posture === 'tabletop';
  const prevIsTabletopRef = useRef(isTabletop);

  const setDialogNode = useCallback(
    (node: HTMLDialogElement | null) => {
      dialogRef.current = node;
      setDialogEl(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const activeIndex = onIndexChange && index !== undefined ? index : internalIndex;
  const safeIndex = items.length === 0 ? 0 : Math.min(Math.max(activeIndex, 0), items.length - 1);
  const current = items[safeIndex];
  const currentKey = current ? `${current.id}:${current.src}` : '';
  const currentFailed = Boolean(currentKey && failedKeys.has(currentKey));
  const zoomed = zoom > 1.05;

  const currentRef = useRef(current);
  currentRef.current = current;

  useEffect(() => {
    if (index !== undefined) setInternalIndex(index);
  }, [index]);

  const setIndexRef = useRef<(nextIdx: number) => void>(() => {});
  setIndexRef.current = (nextIdx: number) => {
    if (onIndexChange) onIndexChange(nextIdx);
    else setInternalIndex(nextIdx);
  };

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDraggingPan(false);
    panDragRef.current = null;
  }, [safeIndex, open]);

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange,
    lightDismiss: true,
  });

  // Global pointer release safety net for pan dragging
  useEffect(() => {
    if (typeof window === 'undefined' || !open) return;
    const endPan = () => {
      panDragRef.current = null;
      setDraggingPan(false);
    };
    window.addEventListener('pointerup', endPan);
    window.addEventListener('pointercancel', endPan);
    window.addEventListener('blur', endPan);
    return () => {
      window.removeEventListener('pointerup', endPan);
      window.removeEventListener('pointercancel', endPan);
      window.removeEventListener('blur', endPan);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '+' || (e.key === '=' && !e.shiftKey)) {
        if (!currentRef.current) return;
        e.preventDefault();
        setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))));
        return;
      }
      if (e.key === '-' && !e.shiftKey) {
        if (!currentRef.current) return;
        e.preventDefault();
        setZoom((z) => {
          const next = Math.max(1, Number((z - 0.5).toFixed(2)));
          if (next <= 1.05) setPan({ x: 0, y: 0 });
          return next;
        });
        return;
      }
      if (e.key === '0' && !e.shiftKey) {
        if (!currentRef.current) return;
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      if (e.shiftKey || zoomed || items.length <= 1) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndexRef.current((safeIndex - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIndexRef.current((safeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, safeIndex, items.length, zoomed]);

  const toggleZoom = () => {
    setZoom((z) => {
      if (z > 1.05) {
        setPan({ x: 0, y: 0 });
        return 1;
      }
      return 2;
    });
  };

  const clampPanForZoom = useCallback((x: number, y: number, z: number) => {
    if (z <= 1.05) return { x: 0, y: 0 };
    const stage = stageRef.current;
    const maxX = stage ? Math.max(120, stage.clientWidth * 0.65 * (z - 1)) : 600;
    const maxY = stage ? Math.max(120, stage.clientHeight * 0.65 * (z - 1)) : 600;
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  }, []);

  useEffect(() => {
    if (prevIsTabletopRef.current !== isTabletop) {
      prevIsTabletopRef.current = isTabletop;
      panDragRef.current = null;
      setDraggingPan(false);
      setPan({ x: 0, y: 0 });
      return;
    }
    setPan((prev) => {
      if (zoom <= 1.05) {
        return prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 };
      }
      const next = clampPanForZoom(prev.x, prev.y, zoom);
      return next.x === prev.x && next.y === prev.y ? prev : next;
    });
  }, [zoom, isTabletop, clampPanForZoom]);

  useEffect(() => {
    if (!open || !isTabletop || items.length <= 1) return;
    const activeThumb = thumbRefs.current[safeIndex];
    if (activeThumb && typeof activeThumb.scrollIntoView === 'function') {
      const reduceMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      activeThumb.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [open, isTabletop, safeIndex, items.length]);

  const counterText = items.length > 0 ? ` (${locale.media.imageCounter(safeIndex + 1, items.length)})` : '';
  const isFlatTouchImmersive = !isTabletop && win.isFoldInner && win.pointerType === 'coarse';

  // Native non-passive wheel listener so zooming never scrolls the page behind the viewer
  useEffect(() => {
    if (!open) return;
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!currentRef.current || !Number.isFinite(e.deltaY) || e.deltaY === 0) return;
      e.preventDefault();
      const delta = -e.deltaY * 0.0025;
      setZoom((prev) => {
        const next = Math.min(3, Math.max(1, Number((prev + delta).toFixed(2))));
        if (next <= 1.05) setPan({ x: 0, y: 0 });
        return next;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open, isTabletop]);

  const seg0 = win.segments[0];
  const seg1 = win.segments[1];
  const hasHorizontalSegs = Boolean(seg0 && seg1 && seg1.top >= seg0.top + seg0.height - 1);
  const tabletopTopHeight = hasHorizontalSegs
    ? Math.max(120, Math.round(seg0!.height))
    : Math.max(120, Math.floor((win.height - win.hinge.height) * win.hinge.primaryRatio));
  const tabletopHingeHeight = hasHorizontalSegs
    ? Math.max(0, Math.round(seg1!.top - (seg0!.top + seg0!.height)))
    : Math.max(0, Math.round(win.hinge.height));

  const renderStageCanvas = (immersive: boolean) => (
    <div
      ref={stageRef}
      className="relative flex min-h-0 flex-1 overflow-hidden"
      onTouchStart={(e) => {
        if (!zoomed && items.length > 1) {
          const t = e.touches[0];
          touchStartRef.current = t ? { x: t.clientX, y: t.clientY } : null;
        }
      }}
      onTouchEnd={(e) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start || zoomed || items.length <= 1) return;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx > 0) {
            setIndexRef.current((safeIndex - 1 + items.length) % items.length);
          } else {
            setIndexRef.current((safeIndex + 1) % items.length);
          }
        }
      }}
    >
      <div
        style={
          immersive
            ? undefined
            : {
                paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
                paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
                paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
              }
        }
        className={cn(
          'flex h-full w-full items-center justify-center overflow-hidden',
          immersive ? 'p-0' : 'pt-2',
        )}
      >
        {!open ? null : current ? (
          currentFailed ? (
            <div className="m-auto flex flex-col items-center gap-2 text-[14px] text-white/65">
              <ImageOff className="h-8 w-8 opacity-75" aria-hidden="true" />
              <span>{locale.media.imageLoadFailed}</span>
            </div>
          ) : (
            <img
              src={current.src}
              alt={current.alt ?? current.caption ?? locale.media.imageViewerTitle}
              draggable={false}
              onDoubleClick={toggleZoom}
              onError={() => {
                if (!currentKey) return;
                setFailedKeys((prev) => {
                  if (prev.has(currentKey)) return prev;
                  const next = new Set(prev);
                  next.add(currentKey);
                  return next;
                });
              }}
              onPointerDown={(e) => {
                if (!zoomed || e.button !== 0) return;
                e.preventDefault();
                panDragRef.current = {
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: pan.x,
                  origY: pan.y,
                };
                setDraggingPan(true);
                try {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                } catch {
                  // Ignore synthetic events without active pointerId
                }
              }}
              onPointerMove={(e) => {
                const drag = panDragRef.current;
                if (!drag || drag.pointerId !== e.pointerId) return;
                setPan(
                  clampPanForZoom(
                    drag.origX + (e.clientX - drag.startX),
                    drag.origY + (e.clientY - drag.startY),
                    zoom,
                  ),
                );
              }}
              onPointerUp={(e) => {
                if (panDragRef.current?.pointerId === e.pointerId) {
                  panDragRef.current = null;
                  setDraggingPan(false);
                  try {
                    e.currentTarget.releasePointerCapture?.(e.pointerId);
                  } catch {
                    // Ignore
                  }
                }
              }}
              onPointerCancel={(e) => {
                if (panDragRef.current?.pointerId === e.pointerId) {
                  panDragRef.current = null;
                  setDraggingPan(false);
                  try {
                    e.currentTarget.releasePointerCapture?.(e.pointerId);
                  } catch {
                    // Ignore
                  }
                }
              }}
              style={
                zoomed
                  ? { transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }
                  : undefined
              }
              className={cn(
                'm-auto max-h-full max-w-full select-none object-contain will-change-transform',
                !immersive && 'rounded-xl',
                draggingPan
                  ? 'cursor-grabbing'
                  : zoomed
                    ? 'cursor-grab touch-none'
                    : 'cursor-default transition-transform duration-200',
              )}
            />
          )
        ) : (
          <div className="m-auto text-[14px] text-white/60">{locale.common.noData}</div>
        )}
      </div>
      {!immersive && items.length > 1 && (
        <>
          <button
            type="button"
            aria-label={locale.media.prevImage}
            onClick={() => setIndexRef.current((safeIndex - 1 + items.length) % items.length)}
            className="orange-hit-expand absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={locale.media.nextImage}
            onClick={() => setIndexRef.current((safeIndex + 1) % items.length)}
            className="orange-hit-expand absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 sm:flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );

  return (
    <dialog
      ref={setDialogNode}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={cn(
        'orange-dialog m-auto overflow-hidden text-white',
        isTabletop || isFlatTouchImmersive
          ? 'h-[100dvh] max-h-none w-screen max-w-none rounded-none border-none bg-black'
          : 'h-[100dvh] max-h-none w-screen max-w-none rounded-none border-none bg-black/92 sm:h-[min(90dvh,760px)] sm:max-h-[90dvh] sm:w-[min(94vw,960px)] sm:max-w-[960px] sm:rounded-[24px] sm:border sm:border-white/10',
      )}
    >
      <OrangePortalProvider value={dialogEl}>
        {isTabletop ? (
          <div className="flex h-full flex-col bg-black">
            {/* Upper segment (seg0): pure unobstructed image canvas */}
            <div
              data-testid="orange-viewer-tabletop-stage"
              style={{ height: `${tabletopTopHeight}px`, flexShrink: 0 }}
              className="flex w-full overflow-hidden bg-black"
            >
              {renderStageCanvas(true)}
            </div>
            {/* Physical hinge clearance */}
            {tabletopHingeHeight > 0 && (
              <div
                aria-hidden="true"
                style={{ height: `${tabletopHingeHeight}px`, flexShrink: 0 }}
                className="w-full bg-black"
              />
            )}
            {/* Lower segment (seg1): caption, quick-switch thumbnails, and large touch controls */}
            <div
              data-testid="orange-viewer-tabletop-controls"
              style={{
                paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
                paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
                paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
              }}
              className="flex min-h-0 flex-1 flex-col justify-between gap-3 overflow-y-auto bg-[#0a0a0c] pt-3"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id={titleId} className="truncate text-[15px] font-medium text-white/95">
                  {current?.caption ?? current?.alt ?? locale.media.imageViewerTitle}
                  {counterText}
                </h2>
                <button
                  type="button"
                  aria-label={locale.common.close}
                  onClick={() => onOpenChange(false)}
                  className="orange-press-button flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {open && items.length > 1 && (
                <div
                  role="tablist"
                  aria-label={locale.media.fileList}
                  onKeyDown={(e) => {
                    let nextIdx: number | null = null;
                    if (e.key === 'ArrowLeft') nextIdx = (safeIndex - 1 + items.length) % items.length;
                    else if (e.key === 'ArrowRight') nextIdx = (safeIndex + 1) % items.length;
                    if (nextIdx !== null) {
                      e.preventDefault();
                      e.stopPropagation();
                      setIndexRef.current(nextIdx);
                      thumbRefs.current[nextIdx]?.focus();
                    }
                  }}
                  className="orange-no-scrollbar flex items-center gap-2 overflow-x-auto py-1"
                >
                  {items.map((item, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          thumbRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        aria-label={item.alt ?? item.caption ?? locale.media.previewImage(String(idx + 1))}
                        onClick={() => setIndexRef.current(idx)}
                        className={cn(
                          'h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-white/10 transition-opacity',
                          active ? 'opacity-100 ring-2 ring-[var(--orange-primary)]' : 'opacity-55 hover:opacity-85',
                        )}
                      >
                        <img
                          src={item.src}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex items-center justify-center gap-3">
                {items.length > 1 && (
                  <button
                    type="button"
                    aria-label={locale.media.prevImage}
                    onClick={() => setIndexRef.current((safeIndex - 1 + items.length) % items.length)}
                    className="orange-press-button flex h-12 min-w-[64px] items-center justify-center rounded-full bg-white/15 px-4 text-white hover:bg-white/25"
                  >
                    <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                  </button>
                )}
                {current && !currentFailed && (
                  <button
                    type="button"
                    aria-label={zoomed ? locale.media.resetZoom : locale.media.zoomIn}
                    onClick={toggleZoom}
                    className="orange-press-button flex h-12 min-w-[64px] items-center justify-center rounded-full bg-white/15 px-4 text-white hover:bg-white/25"
                  >
                    {zoomed ? <ZoomOut className="h-5 w-5" aria-hidden="true" /> : <ZoomIn className="h-5 w-5" aria-hidden="true" />}
                  </button>
                )}
                {items.length > 1 && (
                  <button
                    type="button"
                    aria-label={locale.media.nextImage}
                    onClick={() => setIndexRef.current((safeIndex + 1) % items.length)}
                    className="orange-press-button flex h-12 min-w-[64px] items-center justify-center rounded-full bg-white/15 px-4 text-white hover:bg-white/25"
                  >
                    <ChevronRight className="h-6 w-6" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <div
              style={{
                paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
                paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
                paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
              }}
              className={cn(
                'flex shrink-0 items-center justify-between pb-3',
                isFlatTouchImmersive && 'absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/65 to-transparent',
              )}
            >
              <h2 id={titleId} className="truncate text-[14px] font-medium text-white/90">
                {current?.caption ?? current?.alt ?? locale.media.imageViewerTitle}
                {counterText}
              </h2>
              <div className="flex items-center gap-1.5">
                {current && !currentFailed && (
                  <button
                    type="button"
                    aria-label={zoomed ? locale.media.resetZoom : locale.media.zoomIn}
                    onClick={toggleZoom}
                    className="orange-hit-expand flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                  >
                    {zoomed ? <ZoomOut className="h-4 w-4" aria-hidden="true" /> : <ZoomIn className="h-4 w-4" aria-hidden="true" />}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={locale.common.close}
                  onClick={() => onOpenChange(false)}
                  className="orange-hit-expand flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {renderStageCanvas(isFlatTouchImmersive)}
          </div>
        )}
      </OrangePortalProvider>
    </dialog>
  );
});
OrangeImageViewer.displayName = 'OrangeImageViewer';
