import React, { useLayoutEffect, useRef } from 'react';
import { AlertCircle, AlertTriangle, ArrowUp, CheckCircle2, Info, Square } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

export interface OrangeComposerBarProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isGenerating?: boolean;
  placeholder?: string;
  /** 输入框上方快捷操作槽位（如提示词胶囊、模型切换）。 */
  quickActions?: React.ReactNode;
  leadingActions?: React.ReactNode;
  trailingActions?: React.ReactNode;
  footerHint?: React.ReactNode;
  disabled?: boolean;
  maxLength?: number;
  onPaste?: React.ClipboardEventHandler<HTMLTextAreaElement>;
  'aria-label'?: string;
  className?: string;
}

/**
 * AI 对话底部悬浮输入栏（自动增高 + 折叠屏动态最大高度 + 中文输入法 `isComposing` 与 80ms 保护窗口 + 防连击提交 + 发送/停止流式生成）。
 */
export const OrangeComposerBar = /*#__PURE__*/ React.forwardRef<HTMLTextAreaElement, OrangeComposerBarProps>(
  (
    {
      value,
      onChange,
      onSend,
      onStop,
      isGenerating = false,
      placeholder,
      quickActions,
      leadingActions,
      trailingActions,
      footerHint,
      disabled = false,
      maxLength,
      onPaste,
      'aria-label': ariaLabel,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const win = useOrangeWindow();
    const maxHeightPx = win.posture === 'tabletop' ? 180 : win.isCompactHeight ? 96 : 128;
    const maxHeightRef = useRef(maxHeightPx);
    maxHeightRef.current = maxHeightPx;

    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const isComposingRef = useRef(false);
    const compositionEndAtRef = useRef(0);
    const lastSubmitAtRef = useRef(0);
    const lastWidthRef = useRef(-1);
    const canSend = value.trim().length > 0 && !disabled;

    const setMergedRef = (el: HTMLTextAreaElement | null) => {
      textareaRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };

    const resizeTextarea = () => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, maxHeightRef.current)}px`;
    };

    useLayoutEffect(() => {
      lastSubmitAtRef.current = 0;
      resizeTextarea();
    }, [value, maxHeightPx]);

    useLayoutEffect(() => {
      const el = textareaRef.current;
      if (!el || typeof ResizeObserver === 'undefined') return;
      lastWidthRef.current = el.clientWidth;
      const ro = new ResizeObserver(() => {
        if (el.clientWidth === lastWidthRef.current) return;
        lastWidthRef.current = el.clientWidth;
        resizeTextarea();
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    const triggerSend = () => {
      if (isGenerating || !canSend) return;
      const now = Date.now();
      if (now - lastSubmitAtRef.current < 120) return;
      lastSubmitAtRef.current = now;
      onSend();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        e.nativeEvent.isComposing ||
        isComposingRef.current ||
        e.keyCode === 229 ||
        Date.now() - compositionEndAtRef.current < 80
      ) {
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        // Do not accidentally abort an active stream when pressing Enter while drafting
        triggerSend();
      }
    };

    return (
      <OrangeGlassSurface
        level="L1"
        className={cn(
          'rounded-[20px] p-2.5 focus-within:ring-2 focus-within:ring-[var(--orange-primary)]/70',
          className,
        )}
      >
        {quickActions && (
          <div className="orange-no-scrollbar mb-1.5 flex items-center gap-1.5 overflow-x-auto px-1">
            {quickActions}
          </div>
        )}
        <div className="flex items-end gap-2">
          {leadingActions && <div className="flex shrink-0 items-center pb-0.5">{leadingActions}</div>}
          <textarea
            ref={setMergedRef}
            rows={1}
            maxLength={maxLength}
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={onPaste}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
              compositionEndAtRef.current = Date.now();
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder ?? locale.ai.inputPlaceholder}
            aria-label={ariaLabel ?? locale.ai.inputLabel}
            style={{ maxHeight: `${maxHeightPx}px` }}
            className="min-h-[36px] w-full min-w-0 resize-none bg-transparent px-1.5 py-1.5 text-[14px] leading-[1.5] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45"
          />
          {trailingActions && <div className="flex shrink-0 items-center pb-0.5">{trailingActions}</div>}
          {isGenerating && onStop ? (
            <button
              type="button"
              aria-label={locale.ai.stop}
              disabled={disabled}
              onClick={onStop}
              className="orange-press-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange-destructive)] text-[var(--orange-on-destructive)] disabled:opacity-35"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              aria-label={locale.ai.send}
              disabled={!canSend || isGenerating}
              onClick={triggerSend}
              className="orange-press-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange-primary)] text-[var(--orange-on-primary)] disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4 stroke-[2.4]" aria-hidden="true" />
            </button>
          )}
        </div>
        {footerHint && (
          <div className="mt-1.5 px-1.5 text-[11px] text-[var(--orange-text-secondary)]">
            {footerHint}
          </div>
        )}
      </OrangeGlassSurface>
    );
  },
);
OrangeComposerBar.displayName = 'OrangeComposerBar';

export interface OrangeChatBubbleProps {
  role: 'user' | 'assistant' | 'system';
  children: React.ReactNode;
  sender?: string;
  timestamp?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const OrangeChatBubble = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeChatBubbleProps>(
  ({ role, children, sender, timestamp, actions, className }, ref) => {
    if (role === 'system') {
      return (
        <div
          ref={ref}
          className={cn('mx-auto my-1 break-words text-center text-[12px] text-[var(--orange-text-secondary)]', className)}
        >
          {children}
        </div>
      );
    }

    const isUser = role === 'user';
    return (
      <div
        ref={ref}
        className={cn('flex min-w-0 flex-col gap-1', isUser ? 'items-end' : 'items-start', className)}
      >
        {(sender || timestamp) && (
          <div className="flex items-center gap-2 px-1 text-[11px] text-[var(--orange-text-secondary)]">
            {sender && <span className="font-medium">{sender}</span>}
            {timestamp && <span className="tabular-nums">{timestamp}</span>}
          </div>
        )}
        <div
          className={cn(
            'min-w-0 max-w-[min(86%,640px)] overflow-hidden break-words rounded-[18px] px-4 py-2.5 text-[14px] leading-[1.6] [&_img]:max-w-full [&_pre]:overflow-x-auto',
            isUser
              ? 'rounded-br-[6px] bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
              : 'rounded-bl-[6px] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)]',
          )}
        >
          {children}
        </div>
        {actions && <div className="flex items-center gap-1 px-1">{actions}</div>}
      </div>
    );
  },
);
OrangeChatBubble.displayName = 'OrangeChatBubble';

export const OrangeTypingIndicator = /*#__PURE__*/ React.forwardRef<
  HTMLDivElement,
  {
    label?: string;
    className?: string;
  }
>(({ label, className }, ref) => {
  const locale = useOrangeLocale();
  return (
    <div
      ref={ref}
      role="status"
      className={cn(
        'inline-flex items-center gap-2 rounded-full bg-[var(--orange-card-surface)] px-3.5 py-2 text-[12px] text-[var(--orange-text-secondary)]',
        className,
      )}
    >
      <span className="flex items-center gap-1" aria-hidden="true">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--orange-primary)] [animation-delay:-0.2s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--orange-primary)] [animation-delay:-0.1s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--orange-primary)]" />
      </span>
      <span>{label ?? locale.ai.typing}</span>
    </div>
  );
});
OrangeTypingIndicator.displayName = 'OrangeTypingIndicator';

export type OrangeCalloutTone = 'info' | 'success' | 'warning' | 'destructive';

const CALLOUT_BORDER: Record<OrangeCalloutTone, string> = {
  info: 'border-l-[var(--orange-primary)] bg-[var(--orange-primary)]/8',
  success: 'border-l-[var(--orange-success)] bg-[var(--orange-success)]/8',
  warning: 'border-l-[var(--orange-warning)] bg-[var(--orange-warning)]/10',
  destructive: 'border-l-[var(--orange-destructive)] bg-[var(--orange-destructive)]/8',
};

export interface OrangeCalloutProps {
  tone?: OrangeCalloutTone;
  title?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const OrangeCallout = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeCalloutProps>(
  ({ tone = 'info', title, icon, children, className }, ref) => {
    const Icon =
      tone === 'success'
        ? CheckCircle2
        : tone === 'warning'
          ? AlertTriangle
          : tone === 'destructive'
            ? AlertCircle
            : Info;
    const iconColor =
      tone === 'success'
        ? 'text-[var(--orange-success)]'
        : tone === 'warning'
          ? 'text-[var(--orange-warning)]'
          : tone === 'destructive'
            ? 'text-[var(--orange-destructive)]'
            : 'text-[var(--orange-primary)]';

    return (
      <div
        ref={ref}
        role={tone === 'destructive' ? 'alert' : 'note'}
        className={cn(
          'flex gap-2.5 rounded-[12px] border-l-4 px-3.5 py-3 text-[13px] leading-[1.55] text-[var(--orange-text-primary)]',
          CALLOUT_BORDER[tone],
          className,
        )}
      >
        <span className={cn('mt-0.5 shrink-0', iconColor)} aria-hidden="true">
          {icon ?? <Icon className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1 break-words">
          {title && <div className="mb-0.5 font-semibold">{title}</div>}
          <div className="text-[var(--orange-text-secondary)]">{children}</div>
        </div>
      </div>
    );
  },
);
OrangeCallout.displayName = 'OrangeCallout';
