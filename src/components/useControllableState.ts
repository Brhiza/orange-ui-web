import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export interface UseControllableStateOptions<T> {
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
}

/**
 * Supports seamless controlled (`value` + `onChange`) and uncontrolled (`defaultValue`) state
 * without stale closures or duplicate state synchronization.
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: UseControllableStateOptions<T>): [T, (next: T | ((prev: T) => T)) => void] {
  const [uncontrolled, setUncontrolled] = useState<T>(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : uncontrolled;

  const currentRef = useRef<T>(current);
  currentRef.current = current;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === 'function'
          ? (next as (prev: T) => T)(currentRef.current)
          : next;
      if (Object.is(resolved, currentRef.current)) {
        return;
      }
      if (!isControlled) {
        currentRef.current = resolved;
        setUncontrolled(resolved);
      }
      onChangeRef.current?.(resolved);
    },
    [isControlled],
  );

  return [current, setValue];
}

/**
 * Listens for native `<form>` `reset` events on the enclosing form of `elementRef`
 * so uncontrolled custom controls restore their initial state.
 */
export function useFormReset(
  elementRef: RefObject<Element | null>,
  onReset: () => void,
): void {
  const onResetRef = useRef(onReset);
  onResetRef.current = onReset;

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    const associatedForm = 'form' in el ? (el as HTMLInputElement).form : null;
    const form = el instanceof HTMLFormElement ? el : associatedForm ?? el.closest('form');
    if (!form) return;

    const handleReset = () => {
      onResetRef.current();
    };
    form.addEventListener('reset', handleReset);
    return () => {
      form.removeEventListener('reset', handleReset);
    };
  }, [elementRef]);
}
