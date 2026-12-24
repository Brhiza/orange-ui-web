import { useCallback } from 'react';
import { useControllableState } from '../components/useControllableState.js';

export type OrangeMasterDetailPane = 'primary' | 'detail';

export interface UseOrangeMasterDetailOptions<T extends string = string> {
  initialSelectedId?: T | null;
  initialPane?: OrangeMasterDetailPane;
  selectedId?: T | null;
  onSelectedIdChange?: (id: T | null) => void;
  activePane?: OrangeMasterDetailPane;
  onActivePaneChange?: (pane: OrangeMasterDetailPane) => void;
}

export interface OrangeMasterDetailState<T extends string = string> {
  selectedId: T | null;
  activePane: OrangeMasterDetailPane;
  select: (id: T) => void;
  backToList: () => void;
  setSelectedId: (id: T | null) => void;
  setActivePane: (pane: OrangeMasterDetailPane) => void;
}

/**
 * 主从双栏与单栏开合连续性状态 Hook：
 * - 选中状态 `selectedId` 与当前焦点栏位 `activePane` 独立于断点维护，
 *   展开态选中详情 → 合盖回外屏停留在详情；外屏查看详情 → 展开恢复双栏并保留选中。
 */
export function useOrangeMasterDetail<T extends string = string>(
  options?: UseOrangeMasterDetailOptions<T>,
): OrangeMasterDetailState<T> {
  const [selectedId, setSelectedIdState] = useControllableState<T | null>({
    value: options?.selectedId,
    defaultValue: options?.initialSelectedId ?? null,
    onChange: options?.onSelectedIdChange,
  });

  const [activePane, setActivePaneState] = useControllableState<OrangeMasterDetailPane>({
    value: options?.activePane,
    defaultValue: options?.initialPane ?? 'primary',
    onChange: options?.onActivePaneChange,
  });

  const setSelectedId = useCallback(
    (id: T | null) => {
      setSelectedIdState(id);
    },
    [setSelectedIdState],
  );

  const setActivePane = useCallback(
    (pane: OrangeMasterDetailPane) => {
      setActivePaneState(pane);
    },
    [setActivePaneState],
  );

  const select = useCallback(
    (id: T) => {
      setSelectedIdState(id);
      setActivePaneState('detail');
    },
    [setSelectedIdState, setActivePaneState],
  );

  const backToList = useCallback(() => {
    setActivePaneState('primary');
  }, [setActivePaneState]);

  return {
    selectedId,
    activePane,
    select,
    backToList,
    setSelectedId,
    setActivePane,
  };
}
