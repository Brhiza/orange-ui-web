import { useEffect, useState } from 'react';

export type OrangeRuntimeKind = 'wails' | 'mygo' | 'pwa' | 'browser';
export type OrangeOS = 'macos' | 'windows' | 'linux' | 'android' | 'ios' | 'unknown';
export type OrangePointerKind = 'coarse' | 'fine';

export interface OrangeRuntimeInfo {
  kind: OrangeRuntimeKind;
  os: OrangeOS;
  pointer: OrangePointerKind;
  isDesktopShell: boolean;
  prefersReducedTransparency: boolean;
}

export interface RuntimeDetectEnv {
  userAgent?: string;
  maxTouchPoints?: number;
  hasWails?: boolean;
  hasMyGo?: boolean;
  isStandalonePwa?: boolean;
  isCoarsePointer?: boolean;
  prefersReducedTransparency?: boolean;
}

export function detectOS(userAgent: string, maxTouchPoints = 0): OrangeOS {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/mac os x|macintosh/.test(ua)) {
    return maxTouchPoints > 1 ? 'ios' : 'macos';
  }
  if (/windows|win32|win64/.test(ua)) return 'windows';
  if (/linux|x11/.test(ua)) return 'linux';
  return 'unknown';
}

function isWailsHost(win: Record<string, unknown> | undefined): boolean {
  if (!win) return false;
  if (
    (win._wails && typeof win._wails === 'object') ||
    (win.wails && typeof win.wails === 'object')
  ) {
    return true;
  }
  const rt = win.runtime as Record<string, unknown> | undefined;
  return Boolean(
    rt &&
      typeof rt === 'object' &&
      (typeof rt.EventsOn === 'function' || typeof rt.WindowMinimise === 'function'),
  );
}

const SSR_DEFAULT_RUNTIME: OrangeRuntimeInfo = {
  kind: 'browser',
  os: 'unknown',
  pointer: 'fine',
  isDesktopShell: false,
  prefersReducedTransparency: false,
};

export function detectOrangeRuntime(env?: RuntimeDetectEnv): OrangeRuntimeInfo {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : undefined;
  const ua = env?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const touchPoints =
    env?.maxTouchPoints ??
    (env?.userAgent === undefined && typeof navigator !== 'undefined'
      ? navigator.maxTouchPoints ?? 0
      : 0);
  const hasWails = env?.hasWails ?? isWailsHost(win);
  const hasMyGo = env?.hasMyGo ?? Boolean(win && win.mygo && typeof win.mygo === 'object');
  const mm =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia.bind(window)
      : undefined;
  const iosStandalone =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  const isStandalonePwa =
    env?.isStandalonePwa ??
    Boolean(
      iosStandalone ||
        (mm &&
          (mm('(display-mode: standalone)').matches ||
            mm('(display-mode: window-controls-overlay)').matches)),
    );
  const isCoarsePointer = env?.isCoarsePointer ?? Boolean(mm && mm('(pointer: coarse)').matches);
  const prefersReducedTransparency =
    env?.prefersReducedTransparency ??
    Boolean(mm && mm('(prefers-reduced-transparency: reduce)').matches);

  const kind: OrangeRuntimeKind = hasWails
    ? 'wails'
    : hasMyGo
      ? 'mygo'
      : isStandalonePwa
        ? 'pwa'
        : 'browser';

  return {
    kind,
    os: detectOS(ua, touchPoints),
    pointer: isCoarsePointer ? 'coarse' : 'fine',
    isDesktopShell: kind === 'wails' || kind === 'mygo',
    prefersReducedTransparency,
  };
}

export function useOrangeRuntime(): OrangeRuntimeInfo {
  const [info, setInfo] = useState<OrangeRuntimeInfo>(SSR_DEFAULT_RUNTIME);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const refresh = () => setInfo(detectOrangeRuntime());
    refresh();
    if (typeof window.matchMedia !== 'function') return;
    const queries = [
      window.matchMedia('(pointer: coarse)'),
      window.matchMedia('(prefers-reduced-transparency: reduce)'),
      window.matchMedia('(display-mode: standalone)'),
      window.matchMedia('(display-mode: window-controls-overlay)'),
    ];
    for (const mq of queries) {
      mq.addEventListener('change', refresh);
    }
    return () => {
      for (const mq of queries) {
        mq.removeEventListener('change', refresh);
      }
    };
  }, []);

  return info;
}

function tokenizeShortcut(shortcut: string): string[] {
  const raw = shortcut.trim().split('+').map((p) => p.trim());
  const parts: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const token = raw[i];
    if (token) {
      parts.push(token);
    } else if (i + 1 < raw.length && raw[i + 1] === '') {
      parts.push('+');
      i += 1;
    } else if (i > 0 && i < raw.length - 1) {
      parts.push('+');
    }
  }
  return parts;
}

/**
 * 按当前操作系统格式化快捷键：`Mod+K` -> `⌘K`（macOS/iOS）或 `Ctrl+K`（Windows/Linux）。
 */
export function formatShortcut(shortcut: string, os?: OrangeOS): string {
  const resolvedOs =
    os ??
    (typeof navigator !== 'undefined'
      ? detectOS(navigator.userAgent, navigator.maxTouchPoints ?? 0)
      : 'unknown');
  const isApple = resolvedOs === 'macos' || resolvedOs === 'ios';
  const parts = tokenizeShortcut(shortcut);

  const mapped = parts.map((token) => {
    const lower = token.toLowerCase();
    if (lower === 'mod' || lower === 'cmdorctrl') return isApple ? '⌘' : 'Ctrl';
    if (lower === 'cmd' || lower === 'command' || lower === 'meta') return isApple ? '⌘' : 'Meta';
    if (lower === 'ctrl' || lower === 'control') return isApple ? '⌃' : 'Ctrl';
    if (lower === 'shift') return isApple ? '⇧' : 'Shift';
    if (lower === 'alt' || lower === 'option') return isApple ? '⌥' : 'Alt';
    return token.length === 1 ? token.toUpperCase() : token;
  });

  return isApple ? mapped.join('') : mapped.join('+');
}
