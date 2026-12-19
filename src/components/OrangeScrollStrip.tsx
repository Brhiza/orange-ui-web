import React, { useRef } from 'react';
import { cn } from './cn.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';

export interface OrangeScrollStripProps extends React.HTMLAttributes<HTMLDivElement> {
  fadeSizePx?: number;
  observeMutations?: boolean;
}

/**
 * 横向无滚动条胶囊/缩略图条容器（内置首尾动态渐隐与 `MutationObserver`）。
 */
export function OrangeScrollStrip({
  fadeSizePx = 18,
  observeMutations = true,
  className,
  style,
  children,
  ...props
}: OrangeScrollStripProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fade = useScrollEdgeFade(ref, [], fadeSizePx, observeMutations);
  return (
    <div
      ref={ref}
      style={fade.style ? { ...fade.style, ...style } : style}
      className={cn('orange-no-scrollbar flex items-center overflow-x-auto', className)}
      {...props}
    >
      {children}
    </div>
  );
}
