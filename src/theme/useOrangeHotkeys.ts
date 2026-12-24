import { useEffect, useRef } from 'react';
import { detectOrangeRuntime } from './useOrangeRuntime.js';

export interface OrangeHotkeyBinding {
  /** e.g. `"Mod+K"`, `"Mod+Shift+P"`, `"Escape"`, `"Mod+/"` */
  combo: string;
  handler: (event: KeyboardEvent) => void;
  /** Ignore while focused inside input/textarea/select/contentEditable (default `true`) */
  ignoreInputs?: boolean;
  /** Prevent default browser behavior when matched (default `true`) */
  preventDefault?: boolean;
  disabled?: boolean;
}

export interface UseOrangeHotkeysOptions {
  enabled?: boolean;
  target?: Window | HTMLElement | null;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

interface ParsedHotkey {
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

function parseHotkeyCombo(combo: string): ParsedHotkey {
  const parsed: ParsedHotkey = {
    mod: false,
    ctrl: false,
    meta: false,
    alt: false,
    shift: false,
    key: '',
  };
  const trimmed = combo.trim();
  if (!trimmed) return parsed;
  // Support trailing literal `+` like "Mod++"
  const hasLiteralPlus = trimmed.endsWith('++') || trimmed === '+';
  const normalized = hasLiteralPlus ? trimmed.slice(0, -1) : trimmed;
  const tokens = normalized
    .split('+')
    .map((t) => t.trim())
    .filter(Boolean);

  for (const raw of tokens) {
    const lower = raw.toLowerCase();
    if (lower === 'mod' || lower === 'cmdorctrl') parsed.mod = true;
    else if (lower === 'ctrl' || lower === 'control') parsed.ctrl = true;
    else if (lower === 'meta' || lower === 'cmd' || lower === 'command') parsed.meta = true;
    else if (lower === 'alt' || lower === 'option') parsed.alt = true;
    else if (lower === 'shift') parsed.shift = true;
    else parsed.key = lower;
  }
  if (hasLiteralPlus) {
    parsed.key = '+';
  }
  return parsed;
}

function matchesHotkey(event: KeyboardEvent, parsed: ParsedHotkey, isMac: boolean): boolean {
  if (!parsed.key) return false;
  if (event.key.toLowerCase() !== parsed.key) return false;

  const expectMeta = parsed.meta || (parsed.mod && isMac);
  const expectCtrl = parsed.ctrl || (parsed.mod && !isMac);
  return (
    event.metaKey === expectMeta &&
    event.ctrlKey === expectCtrl &&
    event.altKey === parsed.alt &&
    event.shiftKey === parsed.shift
  );
}

/**
 * 统一跨平台快捷键监听 Hook：自动映射 macOS `⌘` / Windows `Ctrl`，
 * 过滤 IME 组合输入（`isComposing` / `keyCode === 229`）、长按连发（`repeat`）与表单输入焦点。
 */
export function useOrangeHotkeys(
  bindings: readonly OrangeHotkeyBinding[],
  options?: UseOrangeHotkeysOptions,
): void {
  const bindingsRef = useRef(bindings);
  bindingsRef.current = bindings;
  const enabled = options?.enabled ?? true;
  const target = options?.target;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const host = target === undefined ? window : target;
    if (!host) return;

    const isMac = detectOrangeRuntime().os === 'macos';
    const onKeyDown = (ev: Event) => {
      const event = ev as KeyboardEvent;
      if (event.isComposing || event.keyCode === 229 || event.repeat) return;
      const inEditable = isEditableElement(event.target);

      for (const binding of bindingsRef.current) {
        if (binding.disabled) continue;
        if ((binding.ignoreInputs ?? true) && inEditable) continue;
        const parsed = parseHotkeyCombo(binding.combo);
        if (matchesHotkey(event, parsed, isMac)) {
          if (binding.preventDefault ?? true) {
            event.preventDefault();
          }
          binding.handler(event);
          return;
        }
      }
    };

    host.addEventListener('keydown', onKeyDown);
    return () => {
      host.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled, target]);
}
