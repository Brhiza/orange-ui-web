import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, ImageOff, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeProgress } from './OrangeFeedback.js';
import { useModalDialogSync } from './useModalDialogSync.js';

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const rules = accept
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const mime = (file.type || '').toLowerCase();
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

export interface OrangeFileDropzoneProps {
  onFiles: (files: File[]) => void;
  onReject?: (rejected: File[], reason: string) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  disabled?: boolean;
  label?: string;
  description?: string;
  className?: string;
}

export function OrangeFileDropzone({
  onFiles,
  onReject,
  accept,
  multiple = true,
  maxSizeMB,
  disabled = false,
  label = '拖拽文件到此处，或点击选择',
  description,
  className,
}: OrangeFileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [dragging, setDragging] = useState(false);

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
      if (maxSizeMB !== undefined && file.size > maxSizeMB * 1024 * 1024) {
        sizeRejected.push(file);
        continue;
      }
      accepted.push(file);
    }

    if (typeRejected.length > 0) {
      onReject?.(typeRejected, `不支持的文件类型（需符合 ${accept}）`);
    }
    if (sizeRejected.length > 0) {
      onReject?.(sizeRejected, `文件超出 ${maxSizeMB} MB 大小限制`);
    }

    const finalFiles = multiple ? accepted : accepted.slice(0, 1);
    if (!multiple && accepted.length > 1) {
      onReject?.(accepted.slice(1), '当前仅支持选择单个文件');
    }
    if (finalFiles.length > 0) onFiles(finalFiles);
  };

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      aria-label={label}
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
        e.preventDefault();
        if (disabled) return;
        dragDepthRef.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !dragging) setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepthRef.current = 0;
        setDragging(false);
        filterAndEmit(e.dataTransfer.files);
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
      <span className="text-[14px] font-medium text-[var(--orange-text-primary)]">{label}</span>
      {description && (
        <span className="text-[12px] text-[var(--orange-text-secondary)]">{description}</span>
      )}
    </div>
  );
}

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

export function OrangeFileTile({
  name,
  sizeText,
  ext,
  progress,
  status = 'idle',
  onRemove,
  action,
  className,
}: OrangeFileTileProps) {
  const dotIdx = name.lastIndexOf('.');
  const derivedExt = dotIdx > 0 && dotIdx < name.length - 1 ? name.slice(dotIdx + 1) : '';
  const badge = (ext ?? derivedExt).slice(0, 4).toUpperCase();
  return (
    <div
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
                'text-[12px]',
                status === 'error'
                  ? 'text-[var(--orange-destructive)]'
                  : 'text-[var(--orange-text-secondary)]',
              )}
            >
              {sizeText}
              {status === 'error' ? ' · 失败' : status === 'done' ? ' · 已完成' : ''}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {action}
          {onRemove && (
            <button
              type="button"
              aria-label={`移除 ${name}`}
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
}

export interface OrangeMediaItem {
  id: string;
  src: string;
  alt?: string;
  caption?: string;
}

export interface OrangeMediaGridProps {
  items: OrangeMediaItem[];
  maxVisible?: number;
  columns?: number;
  onItemClick?: (index: number) => void;
  className?: string;
}

export function OrangeMediaGrid({
  items,
  maxVisible = 6,
  columns = 3,
  onItemClick,
  className,
}: OrangeMediaGridProps) {
  const [brokenIds, setBrokenIds] = useState<Set<string>>(() => new Set());
  const shown = items.slice(0, maxVisible);
  const extraCount = Math.max(0, items.length - maxVisible);
  const safeCols = Math.max(1, Math.floor(columns));

  return (
    <div
      style={{ gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))` }}
      className={cn('grid gap-2', className)}
    >
      {shown.map((item, idx) => {
        const isLastWithMore = idx === shown.length - 1 && extraCount > 0;
        const broken = brokenIds.has(item.id);
        const content = (
          <>
            {broken ? (
              <div className="flex h-full w-full items-center justify-center text-[var(--orange-text-tertiary)]">
                <ImageOff className="h-5 w-5" aria-hidden="true" />
              </div>
            ) : (
              <img
                src={item.src}
                alt={item.alt ?? item.caption ?? `媒体 ${idx + 1}`}
                loading="lazy"
                onError={() => {
                  setBrokenIds((prev) => {
                    const next = new Set(prev);
                    next.add(item.id);
                    return next;
                  });
                }}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
            )}
            {isLastWithMore && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-[18px] font-semibold text-white backdrop-blur-[2px]">
                +{extraCount}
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
}

export interface OrangeImageViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: OrangeMediaItem[];
  index?: number;
  onIndexChange?: (index: number) => void;
}

export function OrangeImageViewer({
  open,
  onOpenChange,
  items,
  index,
  onIndexChange,
}: OrangeImageViewerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [zoom, setZoom] = useState(1);
  const [internalIndex, setInternalIndex] = useState(index ?? 0);
  const touchStartXRef = useRef<number | null>(null);

  const activeIndex = onIndexChange && index !== undefined ? index : internalIndex;
  const safeIndex = items.length === 0 ? 0 : Math.min(Math.max(activeIndex, 0), items.length - 1);
  const current = items[safeIndex];
  const zoomed = zoom > 1.05;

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
  }, [safeIndex, open]);

  const { handleClose, handleCancel } = useModalDialogSync({
    dialogRef,
    open,
    onOpenChange,
    lightDismiss: true,
  });

  useEffect(() => {
    if (!open || items.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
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
  }, [open, safeIndex, items.length]);

  const counterText = items.length > 0 ? ` (${safeIndex + 1}/${items.length})` : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="orange-dialog m-auto h-[100dvh] w-screen max-w-none overflow-hidden rounded-none border-none bg-black/92 text-white sm:h-[min(90dvh,760px)] sm:w-[min(94vw,960px)] sm:max-w-[960px] sm:rounded-[24px] sm:border sm:border-white/10"
    >
      <div className="flex h-full flex-col">
        <div
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
            paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
          }}
          className="flex shrink-0 items-center justify-between pb-3"
        >
          <h2 id={titleId} className="truncate text-[14px] font-medium text-white/90">
            {current?.caption ?? current?.alt ?? '预览'}
            {counterText}
          </h2>
          <div className="flex items-center gap-1.5">
            {current && (
              <button
                type="button"
                aria-label={zoomed ? '还原尺寸' : '放大'}
                onClick={() => setZoom((z) => (z > 1.05 ? 1 : 2))}
                className="orange-hit-expand flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
              >
                {zoomed ? <ZoomOut className="h-4 w-4" aria-hidden="true" /> : <ZoomIn className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              aria-label="关闭预览"
              onClick={() => onOpenChange(false)}
              className="orange-hit-expand flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          className="relative flex min-h-0 flex-1 overflow-hidden"
          onTouchStart={(e) => {
            if (!zoomed && items.length > 1) {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }
          }}
          onTouchEnd={(e) => {
            const startX = touchStartXRef.current;
            touchStartXRef.current = null;
            if (startX === null || zoomed || items.length <= 1) return;
            const dx = (e.changedTouches[0]?.clientX ?? startX) - startX;
            if (dx > 50) {
              setIndexRef.current((safeIndex - 1 + items.length) % items.length);
            } else if (dx < -50) {
              setIndexRef.current((safeIndex + 1) % items.length);
            }
          }}
          onWheel={(e) => {
            if (!current) return;
            if (e.ctrlKey || zoomed || e.deltaY < 0) {
              const delta = -e.deltaY * 0.0025;
              setZoom((prev) => Math.min(3, Math.max(1, Number((prev + delta).toFixed(2)))));
            }
          }}
        >
          <div
            style={{
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
              paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
              paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
            }}
            className="flex h-full w-full overflow-auto pt-2"
          >
            {current ? (
              <img
                src={current.src}
                alt={current.alt ?? current.caption ?? '预览图'}
                onDoubleClick={() => setZoom((z) => (z > 1.05 ? 1 : 2))}
                onClick={() => setZoom((z) => (z > 1.05 ? 1 : 1.75))}
                style={zoomed ? { width: `${Math.round(zoom * 100)}%` } : undefined}
                className={cn(
                  'm-auto rounded-xl object-contain transition-transform duration-200',
                  zoomed
                    ? 'max-h-none max-w-none cursor-zoom-out'
                    : 'max-h-full max-w-full cursor-zoom-in',
                )}
              />
            ) : (
              <div className="m-auto text-[14px] text-white/60">暂无可预览图片</div>
            )}
          </div>
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="上一张"
                onClick={() => setIndexRef.current((safeIndex - 1 + items.length) % items.length)}
                className="orange-hit-expand absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 sm:flex"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="下一张"
                onClick={() => setIndexRef.current((safeIndex + 1) % items.length)}
                className="orange-hit-expand absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 sm:flex"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
