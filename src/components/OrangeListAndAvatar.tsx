import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeBadge } from './OrangeCard.js';
import type { OrangeSemanticTone } from './OrangeFeedback.js';

const AVATAR_PALETTE = [
  '#0F77FF',
  '#FF6A1A',
  '#10A86B',
  '#8B5CF6',
  '#E53955',
  '#E68A00',
  '#0EA5E9',
  '#14B8A6',
] as const;

const STATUS_DOT_COLOR: Record<OrangeSemanticTone, string> = {
  neutral: 'bg-[var(--orange-text-tertiary)]',
  primary: 'bg-[var(--orange-primary)]',
  success: 'bg-[var(--orange-success)]',
  warning: 'bg-[var(--orange-warning)]',
  destructive: 'bg-[var(--orange-destructive)]',
};

export function getAvatarInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  if (/[\u4e00-\u9fff]/.test(trimmed)) {
    return trimmed.length <= 2 ? trimmed : trimmed.slice(-2);
  }
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function pickAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export interface OrangeSectionHeaderProps {
  title: string;
  count?: number | string;
  action?: React.ReactNode;
  className?: string;
}

export function OrangeSectionHeader({
  title,
  count,
  action,
  className,
}: OrangeSectionHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between gap-2 px-1', className)}>
      <div className="flex items-center gap-2">
        <h3 className="text-[13px] font-semibold text-[var(--orange-text-secondary)]">{title}</h3>
        {count !== undefined && (
          <span className="rounded-full bg-[var(--orange-button-gray-fill)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--orange-text-secondary)]">
            {count}
          </span>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export interface OrangeListItemProps {
  title: string;
  overline?: string;
  subtitle?: string;
  metaText?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  badgeCount?: number;
  selected?: boolean;
  showChevron?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

export function OrangeListItem({
  title,
  overline,
  subtitle,
  metaText,
  leading,
  trailing,
  badgeCount,
  selected = false,
  showChevron = false,
  disabled = false,
  onClick,
  className,
}: OrangeListItemProps) {
  const interactive = Boolean(onClick) && !disabled;
  const Tag = interactive ? 'button' : 'div';

  return (
    <Tag
      {...(interactive ? { type: 'button' as const, onClick } : {})}
      className={cn(
        'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 rounded-[var(--orange-radius-card)] px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left transition-colors',
        selected
          ? 'bg-[var(--orange-primary)]/10'
          : 'bg-[var(--orange-card-surface)]',
        interactive && 'orange-press-card cursor-pointer hover:bg-[var(--orange-card-pressed)]/55',
        disabled && 'opacity-45',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {leading && <div className="shrink-0">{leading}</div>}
        <div className="min-w-0 flex-1">
          {overline && (
            <div className="truncate text-[11px] font-medium text-[var(--orange-text-tertiary)]">
              {overline}
            </div>
          )}
          <div
            className={cn(
              'truncate text-[15px] font-medium leading-[21px]',
              selected ? 'text-[var(--orange-primary)]' : 'text-[var(--orange-text-primary)]',
            )}
          >
            {title}
          </div>
          {subtitle && (
            <div className="mt-0.5 truncate text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {metaText && (
          <span className="text-[12px] tabular-nums text-[var(--orange-text-tertiary)]">
            {metaText}
          </span>
        )}
        {badgeCount !== undefined && badgeCount > 0 && <OrangeBadge count={badgeCount} />}
        {trailing}
        {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" />}
      </div>
    </Tag>
  );
}

const AVATAR_SIZE: Record<'sm' | 'md' | 'lg', number> = {
  sm: 30,
  md: 40,
  lg: 52,
};

export interface OrangeAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | number;
  shape?: 'circle' | 'squircle';
  statusTone?: OrangeSemanticTone;
  compactText?: boolean;
  className?: string;
}

export function OrangeAvatar({
  name,
  src,
  size = 'md',
  shape = 'circle',
  statusTone,
  compactText = false,
  className,
}: OrangeAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const px = typeof size === 'number' ? size : AVATAR_SIZE[size];
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[12px]';
  const showImage = Boolean(src) && failedSrc !== src;
  const textScale = compactText ? 0.29 : 0.36;

  return (
    <div
      style={{ width: px, height: px }}
      className={cn('relative inline-flex shrink-0 select-none', className)}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          onError={() => setFailedSrc(src ?? null)}
          className={cn('h-full w-full object-cover', radiusClass)}
        />
      ) : (
        <div
          aria-label={name}
          style={{
            backgroundColor: pickAvatarColor(name),
            fontSize: Math.max(10, Math.round(px * textScale)),
          }}
          className={cn(
            'flex h-full w-full items-center justify-center font-semibold text-white',
            radiusClass,
          )}
        >
          {getAvatarInitials(name)}
        </div>
      )}
      {statusTone && (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--orange-card-surface)]',
            STATUS_DOT_COLOR[statusTone],
          )}
        />
      )}
    </div>
  );
}

export interface OrangeAvatarItem {
  id: string;
  name: string;
  src?: string;
}

export interface OrangeAvatarGroupProps {
  items: OrangeAvatarItem[];
  maxVisible?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function OrangeAvatarGroup({
  items,
  maxVisible = 4,
  size = 'sm',
  className,
}: OrangeAvatarGroupProps) {
  const visible = items.slice(0, maxVisible);
  const overflow = Math.max(0, items.length - visible.length);
  const px = AVATAR_SIZE[size];

  return (
    <div
      className={cn(
        'inline-flex items-center',
        size === 'sm' ? '-space-x-1' : '-space-x-1.5',
        className,
      )}
    >
      {visible.map((item) => (
        <OrangeAvatar
          key={item.id}
          name={item.name}
          src={item.src}
          size={size}
          compactText
          className="ring-2 ring-[var(--orange-card-surface)]"
        />
      ))}
      {overflow > 0 && (
        <div
          style={{ width: px, height: px, fontSize: Math.max(10, Math.round(px * 0.34)) }}
          className="flex items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] font-semibold text-[var(--orange-text-secondary)] ring-2 ring-[var(--orange-card-surface)]"
        >
          +{overflow}
        </div>
      )}
    </div>
  );
}
