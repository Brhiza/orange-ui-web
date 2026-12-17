import React, { useRef } from 'react';
import { AlertCircle, AlertTriangle, ArrowUp, CheckCircle2, Info, Square } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeGlassSurface } from '../glass/OrangeGlassSurface.js';

export interface OrangeComposerBarProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isGenerating?: boolean;
  placeholder?: string;
  leadingActions?: React.ReactNode;
  footerHint?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

/**
 * AI 对话底部悬浮输入栏（自动增高 + 中文输入法 `isComposing` 保护 + 发送/停止流式生成）。
 */
export function OrangeComposerBar({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating = false,
  placeholder = '输入指令或问题（Enter 发送，Shift+Enter 换行）',
  leadingActions,
  footerHint,
  disabled = false,
  className,
}: OrangeComposerBarProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const canSend = value.trim().length > 0 && !disabled;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (isGenerating) {
        onStop?.();
      } else if (canSend) {
        onSend();
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
      }
    }
  };

  return (
    <OrangeGlassSurface
      level="L1"
      className={cn('rounded-[20px] p-2.5', className)}
    >
      <div className="flex items-end gap-2">
        {leadingActions && <div className="flex shrink-0 items-center pb-0.5">{leadingActions}</div>}
        <textarea
          ref={textareaRef}
          rows={1}
          disabled={disabled}
          value={value}
          onChange={(e) => {
            e.currentTarget.style.height = 'auto';
            e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 128)}px`;
            onChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="对话输入框"
          className="max-h-[128px] min-h-[36px] w-full resize-none bg-transparent px-1.5 py-1.5 text-[14px] leading-[1.5] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus:outline-none"
        />
        {isGenerating ? (
          <button
            type="button"
            aria-label="停止生成"
            onClick={onStop}
            className="orange-press-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange-destructive)] text-white"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            aria-label="发送"
            disabled={!canSend}
            onClick={() => {
              onSend();
              if (textareaRef.current) textareaRef.current.style.height = 'auto';
            }}
            className="orange-press-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange-primary)] text-[var(--orange-on-primary)] disabled:opacity-35"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.4]" />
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
}

export interface OrangeChatBubbleProps {
  role: 'user' | 'assistant' | 'system';
  children: React.ReactNode;
  sender?: string;
  timestamp?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function OrangeChatBubble({
  role,
  children,
  sender,
  timestamp,
  actions,
  className,
}: OrangeChatBubbleProps) {
  if (role === 'system') {
    return (
      <div className={cn('mx-auto my-1 text-center text-[12px] text-[var(--orange-text-secondary)]', className)}>
        {children}
      </div>
    );
  }

  const isUser = role === 'user';
  return (
    <div className={cn('flex flex-col gap-1', isUser ? 'items-end' : 'items-start', className)}>
      {(sender || timestamp) && (
        <div className="flex items-center gap-2 px-1 text-[11px] text-[var(--orange-text-secondary)]">
          {sender && <span className="font-medium">{sender}</span>}
          {timestamp && <span>{timestamp}</span>}
        </div>
      )}
      <div
        className={cn(
          'max-w-[min(86%,640px)] rounded-[18px] px-4 py-2.5 text-[14px] leading-[1.6]',
          isUser
            ? 'rounded-br-[6px] bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
            : 'rounded-bl-[6px] border border-black/[0.04] bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] dark:border-white/[0.06]',
        )}
      >
        {children}
      </div>
      {actions && <div className="flex items-center gap-1 px-1">{actions}</div>}
    </div>
  );
}

export function OrangeTypingIndicator({
  label = '正在生成',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        'inline-flex items-center gap-2 rounded-full bg-[var(--orange-card-surface)] px-3.5 py-2 text-[12px] text-[var(--orange-text-secondary)]',
        className,
      )}
    >
      <span className="flex items-center gap-1">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--orange-primary)] [animation-delay:-0.2s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--orange-primary)] [animation-delay:-0.1s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--orange-primary)]" />
      </span>
      <span>{label}</span>
    </div>
  );
}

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
  children: React.ReactNode;
  className?: string;
}

export function OrangeCallout({
  tone = 'info',
  title,
  children,
  className,
}: OrangeCalloutProps) {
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
      className={cn(
        'flex gap-2.5 rounded-[12px] border-l-4 px-3.5 py-3 text-[13px] leading-[1.55] text-[var(--orange-text-primary)]',
        CALLOUT_BORDER[tone],
        className,
      )}
    >
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', iconColor)} />
      <div className="min-w-0 flex-1">
        {title && <div className="mb-0.5 font-semibold">{title}</div>}
        <div className="text-[var(--orange-text-secondary)]">{children}</div>
      </div>
    </div>
  );
}
