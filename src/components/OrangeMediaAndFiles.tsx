import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeProgress } from './OrangeFeedback.js';
import { useModalDialogSync } from './useModalDialogSync.js';

export interface OrangeFileDropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  label?: string;
  className?: string;
}

export function OrangeFileDropzone({
  onFiles,
  accept,
  multiple = true,
  maxSizeMB,
  label = '拖拽文件到此处，或点击选择',
  className,
}: OrangeFileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const filterAndEmit = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    let files = Array.from(fileList);
    if (maxSizeMB !== undefined) {
      const limit = maxSizeMB * 1024 * 1024;
      files = files.filter((f) => f.size <= limit);
    }
    if (files.length > 0) onFiles(files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        filterAndEmit(e.dataTransfer.files);
      }}
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed p-6 text-center transition-colors',
        dragging
          ? 'border-[var(--orange-primary)] bg-[var(--orange-primary)]/8'
          : 'border-[var(--orange-divider)] bg-[var(--orange-card-surface)]',
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          filterAndEmit(e.target.files);
          e.currentTarget.value = '';
        }}
      />
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--orange-primary)]/12 text-[var(--orange-primary)]">
        <Upload className="h-5 w-5" />
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="text-[14px] font-medium text-[var(--orange-text-primary)] hover:text-[var(--orange-primary)]"
      >
        {label}
      </button>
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
  const badge = (ext ?? name.split('.').pop() ?? 'FILE').slice(0, 4).toUpperCase();
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] px-3.5 py-3 dark:border-white/[0.06]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--orange-primary)]/12 text-[10px] font-bold text-[var(--orange-primary)]">
            {badge || <FileText className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-medium text-[var(--orange-text-primary)]">
              {name}
            </div>
            <div className="text-[12px] text-[var(--orange-text-secondary)]">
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
              <X className="h-4 w-4" />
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
  onItemClick?: (index: number) => void;
  className?: string;
}

export function OrangeMediaGrid({
  items,
  maxVisible = 6,
  onItemClick,
  className,
}: OrangeMediaGridProps) {
  const shown = items.slice(0, maxVisible);
  const extraCount = Math.max(0, items.length - maxVisible);

  return (
    <div className={cn('grid grid-cols-3 gap-2', className)}>
      {shown.map((item, idx) => {
        const isLastWithMore = idx === shown.length - 1 && extraCount > 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onItemClick?.(idx)}
            className="orange-press-card group relative aspect-square overflow-hidden rounded-[12px] bg-[var(--orange-input-surface)]"
          >
            <img
              src={item.src}
              alt={item.alt ?? item.caption ?? `媒体 ${idx + 1}`}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
            {isLastWithMore && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-[18px] font-semibold text-white backdrop-blur-[2px]">
                +{extraCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface OrangeImageViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: OrangeMediaItem[];
  index: number;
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
  const [zoomed, setZoomed] = useState(false);

  const safeIndex = items.length === 0 ? 0 : Math.min(Math.max(index, 0), items.length - 1);
  const current = items[safeIndex];

  useEffect(() => {
    setZoomed(false);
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
        onIndexChange?.((safeIndex - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight') {
        onIndexChange?.((safeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, safeIndex, items.length, onIndexChange]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onCancel={handleCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="orange-dialog m-auto h-[min(90dvh,760px)] w-[min(94vw,960px)] max-w-[960px] overflow-hidden rounded-[24px] bg-black/92 text-white"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 id={titleId} className="truncate text-[14px] font-medium text-white/90">
            {current?.caption ?? current?.alt ?? '预览'} ({safeIndex + 1}/{items.length})
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={zoomed ? '还原尺寸' : '放大'}
              onClick={() => setZoomed((z) => !z)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            >
              {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label="关闭预览"
              onClick={() => onOpenChange(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="relative flex flex-1 items-center justify-center overflow-auto p-4">
          {current && (
            <img
              src={current.src}
              alt={current.alt ?? current.caption ?? '预览图'}
              onClick={() => setZoomed((z) => !z)}
              className={cn(
                'max-h-full max-w-full cursor-zoom-in rounded-xl object-contain transition-transform duration-200',
                zoomed && 'scale-150 cursor-zoom-out',
              )}
            />
          )}
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="上一张"
                onClick={() => onIndexChange?.((safeIndex - 1 + items.length) % items.length)}
                className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="下一张"
                onClick={() => onIndexChange?.((safeIndex + 1) % items.length)}
                className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
