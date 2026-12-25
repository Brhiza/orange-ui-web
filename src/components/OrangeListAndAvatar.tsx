import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeBadge } from './OrangeCard.js';
import type { OrangeSemanticTone } from './OrangeFeedback.js';

const AVATAR_PALETTE = [
  '#0F77FF',
  '#D9531E',
  '#0D8A58',
  '#7C3AED',
  '#D62B47',
  '#B45309',
  '#0369A1',
  '#0F766E',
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
  const hanMatches = trimmed.match(/\p{Script=Han}+/gu);
  if (hanMatches && hanMatches.length > 0) {
    const han = Array.from(hanMatches.join(''));
    return han.length <= 2 ? han.join('') : han.slice(-2).join('');
  }
  const wordMatches = trimmed.match(/[\p{L}\p{N}]+/gu);
  if (wordMatches && wordMatches.length > 0) {
    if (wordMatches.length >= 2) {
      const first = Array.from(wordMatches[0])[0] ?? '';
      const second = Array.from(wordMatches[1])[0] ?? '';
      return `${first}${second}`.toUpperCase();
    }
    return Array.from(wordMatches[0]).slice(0, 2).join('').toUpperCase();
  }
  return Array.from(trimmed).slice(0, 2).join('').toUpperCase();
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

export const OrangeSectionHeader = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeSectionHeaderProps>(
  ({ title, count, action, className }, ref) => {
    return (
      <div ref={ref} className={cn('flex items-center justify-between gap-2 px-1', className)}>
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="min-w-0 truncate text-[13px] font-semibold text-[var(--orange-text-secondary)]">
            {title}
          </h3>
          {count !== undefined && (
            <span className="shrink-0 rounded-full bg-[var(--orange-button-gray-fill)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--orange-text-secondary)]">
              {count}
            </span>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    );
  },
);
OrangeSectionHeader.displayName = 'OrangeSectionHeader';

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

export const OrangeListItem = /*#__PURE__*/ React.forwardRef<HTMLElement, OrangeListItemProps>(
  (
    {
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
    },
    ref,
  ) => {
    const interactive = Boolean(onClick) && !disabled;

    const baseClass = cn(
      'flex min-h-[var(--orange-list-min-h)] w-full items-center justify-between gap-3 rounded-[var(--orange-radius-card)] px-[var(--orange-card-pad-x)] py-[var(--orange-card-pad-y)] text-left transition-colors',
      selected ? 'bg-[var(--orange-primary)]/10' : 'bg-[var(--orange-card-surface)]',
      interactive && 'orange-press-card cursor-pointer hover:bg-[var(--orange-card-hover)]',
      disabled && 'opacity-45',
      className,
    );

    const labelBlock = (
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
    );

    // Use stretched-link button so leading avatars, gaps, and chevron stay clickable without nested interactive elements
    if (onClick && (trailing || leading)) {
      return (
        <div
          ref={ref as React.Ref<HTMLDivElement>}
          aria-current={selected ? 'true' : undefined}
          aria-disabled={disabled || undefined}
          className={cn('relative', baseClass)}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {leading && (
              <div className="pointer-events-none relative z-10 shrink-0 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_label]:pointer-events-auto [&_select]:pointer-events-auto">
                {leading}
              </div>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={onClick}
              className="min-w-0 flex-1 rounded-lg text-left after:absolute after:inset-0 after:rounded-[var(--orange-radius-card)] after:content-[''] focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed"
            >
              {labelBlock}
            </button>
          </div>
          <div className="pointer-events-none flex shrink-0 items-center gap-2">
            {metaText && (
              <span className="text-[12px] tabular-nums text-[var(--orange-text-tertiary)]">
                {metaText}
              </span>
            )}
            {badgeCount !== undefined && badgeCount > 0 && <OrangeBadge count={badgeCount} />}
            {trailing && (
              <div className="relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_label]:pointer-events-auto [&_select]:pointer-events-auto">
                {trailing}
              </div>
            )}
            {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
          </div>
        </div>
      );
    }

    if (onClick) {
      return (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          disabled={disabled}
          aria-current={selected ? 'true' : undefined}
          onClick={onClick}
          className={cn(baseClass, 'disabled:cursor-not-allowed')}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">{labelBlock}</div>
          <div className="flex shrink-0 items-center gap-2">
            {metaText && (
              <span className="text-[12px] tabular-nums text-[var(--orange-text-tertiary)]">
                {metaText}
              </span>
            )}
            {badgeCount !== undefined && badgeCount > 0 && <OrangeBadge count={badgeCount} />}
            {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
          </div>
        </button>
      );
    }

    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        aria-current={selected ? 'true' : undefined}
        className={baseClass}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {leading && <div className="shrink-0">{leading}</div>}
          {labelBlock}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {metaText && (
            <span className="text-[12px] tabular-nums text-[var(--orange-text-tertiary)]">
              {metaText}
            </span>
          )}
          {badgeCount !== undefined && badgeCount > 0 && <OrangeBadge count={badgeCount} />}
          {trailing}
          {showChevron && <ChevronRight className="h-4 w-4 text-[var(--orange-text-tertiary)]" aria-hidden="true" />}
        </div>
      </div>
    );
  },
);
OrangeListItem.displayName = 'OrangeListItem';

const AVATAR_SIZE: Record<'sm' | 'md' | 'lg', number> = {
  sm: 30,
  md: 40,
  lg: 52,
};

function resolveAvatarPx(size: 'sm' | 'md' | 'lg' | number | undefined, fallback: number): number {
  if (typeof size === 'number') {
    return Number.isFinite(size) && size > 0 ? Math.max(12, Math.round(size)) : fallback;
  }
  return (size && AVATAR_SIZE[size]) || fallback;
}

export interface OrangeAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | number;
  shape?: 'circle' | 'squircle';
  statusTone?: OrangeSemanticTone;
  compactText?: boolean;
  className?: string;
}

export const OrangeAvatar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeAvatarProps>(
  ({ name, src, size = 'md', shape = 'circle', statusTone, compactText = false, className }, ref) => {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const px = resolveAvatarPx(size, AVATAR_SIZE.md);
    const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[12px]';
    const showImage = Boolean(src) && failedSrc !== src;
    const textScale = compactText ? 0.29 : 0.36;
    const dotSize = Math.max(8, Math.min(16, Math.round(px * 0.28)));

    return (
      <div
        ref={ref}
        style={{ width: px, height: px }}
        className={cn('relative inline-flex shrink-0 select-none', radiusClass, className)}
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
            role="img"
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
            aria-hidden="true"
            style={{ width: dotSize, height: dotSize }}
            className={cn(
              'absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-[var(--orange-card-surface)]',
              STATUS_DOT_COLOR[statusTone],
            )}
          />
        )}
      </div>
    );
  },
);
OrangeAvatar.displayName = 'OrangeAvatar';

export interface OrangeAvatarItem {
  id: string;
  name: string;
  src?: string;
}

export interface OrangeAvatarGroupProps {
  items: OrangeAvatarItem[];
  maxVisible?: number;
  size?: 'sm' | 'md' | 'lg' | number;
  className?: string;
}

export function OrangeAvatarGroup({
  items,
  maxVisible = 4,
  size = 'sm',
  className,
}: OrangeAvatarGroupProps) {
  const safeMaxVisible = Number.isFinite(maxVisible) ? Math.max(0, Math.floor(maxVisible)) : 4;
  const visible = items.slice(0, safeMaxVisible);
  const overflow = Math.max(0, items.length - visible.length);
  const px = resolveAvatarPx(size, AVATAR_SIZE.sm);

  return (
    <div
      className={cn(
        'inline-flex items-center',
        px <= 32 ? '-space-x-1' : '-space-x-1.5',
        className,
      )}
    >
      {visible.map((item) => (
        <OrangeAvatar
          key={item.id}
          name={item.name}
          src={item.src}
          size={px}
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
