export { cn } from './components/cn.js';

export {
  ORANGE_SEED_PRESETS,
  colorSchemeToCssVars,
  darkOrangeColorScheme,
  lightOrangeColorScheme,
  orangeColorSchemeFromSeed,
  type OrangeColorScheme,
  type OrangeColorSeedPreset,
} from './theme/colorScheme.js';

export {
  DEFAULT_ORANGE_LOCALE,
  OrangeLocaleProvider,
  mergeOrangeLocale,
  useOrangeLocale,
  type OrangeLocale,
  type OrangeLocaleProviderProps,
  type PartialOrangeLocale,
} from './theme/OrangeLocaleContext.js';

export {
  OrangeThemeProvider,
  useOptionalOrangeTheme,
  useOrangeTheme,
  type OrangeDensity,
  type OrangeNavStyle,
  type OrangeRailSide,
  type OrangeThemeContextValue,
  type OrangeThemeMode,
  type OrangeThemeProviderProps,
} from './theme/OrangeThemeProvider.js';

export {
  OrangeFoldSimulationProvider,
  classifyOrangeWindow,
  deriveFoldStateFromSegments,
  useOrangeFoldSimulation,
  useOrangeFoldSimulationViewport,
  useOrangeWindow,
  type ClassifyOrangeWindowOptions,
  type OrangeFoldPosture,
  type OrangeFoldSimulation,
  type OrangeFoldSimulationProviderProps,
  type OrangeFormFactor,
  type OrangeHeightClass,
  type OrangeHingeInfo,
  type OrangeHingeOrientation,
  type OrangeOrientation,
  type OrangePointerType,
  type OrangeRecommendedLayout,
  type OrangeViewportSegment,
  type OrangeWidthClass,
  type OrangeWindowInfo,
} from './theme/useOrangeWindow.js';

export {
  useOrangeHotkeys,
  type OrangeHotkeyBinding,
  type UseOrangeHotkeysOptions,
} from './theme/useOrangeHotkeys.js';

export {
  detectOS,
  detectOrangeRuntime,
  formatShortcut,
  useOrangeRuntime,
  type OrangeOS,
  type OrangePointerKind,
  type OrangeRuntimeInfo,
  type OrangeRuntimeKind,
  type RuntimeDetectEnv,
} from './theme/useOrangeRuntime.js';

export {
  OrangeGlassSurface,
  type OrangeGlassLevel,
  type OrangeGlassSurfaceProps,
  type OrangeGlassTier,
} from './glass/OrangeGlassSurface.js';

export {
  OrangeWindowTitleBar,
  type OrangeDesktopPlatform,
  type OrangeWindowTitleBarProps,
} from './desktop/OrangeWindowTitleBar.js';

export {
  OrangeCommandPalette,
  type OrangeCommandItem,
  type OrangeCommandPaletteProps,
} from './desktop/OrangeCommandPalette.js';

export {
  OrangeContextMenu,
  type OrangeContextMenuAction,
  type OrangeContextMenuProps,
} from './desktop/OrangeContextMenu.js';

export {
  useScrollEdgeFade,
  type ScrollEdgeFadeState,
} from './components/useScrollEdgeFade.js';

export {
  OrangeScrollStrip,
  type OrangeScrollStripProps,
} from './components/OrangeScrollStrip.js';

export {
  OrangeAdaptiveScaffold,
  accumulateNavScroll,
  useOrangeRailMinimizeRequest,
  type OrangeAdaptiveScaffoldProps,
} from './navigation/OrangeAdaptiveScaffold.js';

export {
  OrangeSupportingPaneLayout,
  resolveSupportingPaneMode,
  type OrangeSupportingPaneLayoutProps,
  type OrangeSupportingPaneMode,
} from './navigation/OrangeSupportingPaneLayout.js';

export {
  OrangeTwoPaneLayout,
  projectHingeToContainer,
  useOrangeTwoPaneContext,
  type OrangeContainerBox,
  type OrangeTwoPaneActivePane,
  type OrangeTwoPaneCompactDetailMode,
  type OrangeTwoPaneContextValue,
  type OrangeTwoPaneLayoutProps,
  type OrangeTwoPaneSplitBehavior,
} from './navigation/OrangeTwoPaneLayout.js';

export {
  OrangeAdaptiveColumns,
  OrangeCenteredContent,
  OrangeThreePaneLayout,
  distributeMasonryColumns,
  resolveAdaptiveColumnCount,
  type OrangeAdaptiveColumnsProps,
  type OrangeCenteredContentProps,
  type OrangeThreePaneLayoutProps,
} from './navigation/OrangeResponsiveLayout.js';

export {
  OrangeFoldStageLayout,
  type OrangeFoldStageHeightMode,
  type OrangeFoldStageLayoutProps,
} from './navigation/OrangeFoldStageLayout.js';

export {
  useOrangeMasterDetail,
  type OrangeMasterDetailPane,
  type OrangeMasterDetailState,
  type UseOrangeMasterDetailOptions,
} from './navigation/useOrangeMasterDetail.js';

export type { OrangeNavItem } from './navigation/types.js';

export {
  OrangeButton,
  OrangeHotCornerButton,
  OrangeIconButton,
  type OrangeButtonProps,
  type OrangeButtonSize,
  type OrangeButtonVariant,
  type OrangeHotCornerButtonProps,
  type OrangeIconButtonProps,
} from './components/OrangeButton.js';

export {
  OrangeBadge,
  OrangeCard,
  OrangeDivider,
  OrangeMetricCard,
  type OrangeBadgeProps,
  type OrangeCardProps,
  type OrangeDividerProps,
  type OrangeMetricCardProps,
} from './components/OrangeCard.js';

export {
  OrangeCheckbox,
  OrangeSegmentedTabs,
  OrangeSlider,
  OrangeSwitch,
  applyBipolarDetent,
  type OrangeCheckboxProps,
  type OrangeSegmentedTabOption,
  type OrangeSegmentedTabsProps,
  type OrangeSliderProps,
  type OrangeSwitchProps,
} from './components/OrangeControls.js';

export {
  OrangeChip,
  OrangeHudPill,
  OrangeLabeledSlider,
  OrangeLoadingPill,
  OrangeSplitButton,
  type OrangeChipProps,
  type OrangeHudPillProps,
  type OrangeLabeledSliderProps,
  type OrangeLoadingPillProps,
  type OrangeSplitButtonProps,
} from './components/OrangeDarkroomKit.js';

export {
  OrangeSearchBar,
  OrangeTextField,
  type OrangeSearchBarProps,
  type OrangeTextFieldProps,
} from './components/OrangeInput.js';

export {
  DIALOG_SIZE_MAX_W,
  OrangeDialog,
  OrangeSheet,
  type OrangeDialogProps,
  type OrangeDialogSize,
  type OrangeOverlayPadding,
  type OrangeSheetProps,
} from './components/OrangeDialog.js';

export {
  OrangePreferenceCheckbox,
  OrangePreferenceGroup,
  OrangePreferenceItem,
  OrangePreferenceRadio,
  OrangePreferenceSelect,
  OrangePreferenceSlider,
  OrangePreferenceSwitch,
  type OrangePreferenceCheckboxProps,
  type OrangePreferenceGroupProps,
  type OrangePreferenceItemProps,
  type OrangePreferenceRadioProps,
  type OrangePreferenceSelectProps,
  type OrangePreferenceSliderProps,
  type OrangePreferenceSwitchProps,
} from './components/OrangePreference.js';

export {
  OrangePortalProvider,
  useOrangePortalContainer,
  type OrangePortalContainer,
  type OrangePortalProviderProps,
} from './components/OrangePortalContext.js';

export {
  resolveFoldOverlayLayout,
  useFoldCollisionPadding,
  useFoldSafeOverlay,
  type OrangeAnchorPoint,
  type OrangeCollisionPadding,
  type OrangeFoldOverlayLayout,
  type OrangeHingeStrategy,
  type ResolveFoldOverlayOptions,
  type UseFoldSafeOverlayOptions,
} from './components/useFoldSafeOverlay.js';

export {
  useControllableState,
  useFormReset,
  type UseControllableStateOptions,
} from './components/useControllableState.js';

export {
  OrangeField,
  useOrangeField,
  type OrangeFieldContextValue,
  type OrangeFieldProps,
} from './components/OrangeField.js';

export {
  useModalDialogSync,
  type UseModalDialogSyncOptions,
} from './components/useModalDialogSync.js';

export {
  OrangeToastProvider,
  orangeToast,
  useOrangeToast,
  type OrangeToastAction,
  type OrangeToastContextValue,
  type OrangeToastItem,
  type OrangeToastOptions,
  type OrangeToastPlacement,
  type OrangeToastProviderProps,
  type OrangeToastTone,
} from './components/OrangeToast.js';

export {
  OrangeBannerTip,
  OrangeEmptyState,
  OrangeProgress,
  OrangeSkeleton,
  OrangeSkeletonCard,
  OrangeStatusDot,
  OrangeTag,
  type OrangeBannerTipProps,
  type OrangeBannerTone,
  type OrangeEmptyStateProps,
  type OrangeProgressProps,
  type OrangeSemanticTone,
  type OrangeSkeletonCardProps,
  type OrangeStatusDotProps,
  type OrangeTagProps,
} from './components/OrangeFeedback.js';

export {
  OrangeCodeBlock,
  OrangeDataTable,
  OrangeFilterBar,
  OrangeKeyValueRow,
  OrangePagination,
  buildPaginationItems,
  compareSortValues,
  paginateItems,
  type OrangeCodeBlockProps,
  type OrangeColumnDef,
  type OrangeDataTableProps,
  type OrangeFilterBarProps,
  type OrangeFilterOption,
  type OrangeKeyValueRowProps,
  type OrangePaginationProps,
  type OrangePaginationToken,
  type OrangeSortDirection,
  type OrangeSortState,
  type PaginateResult,
} from './components/OrangeDataDisplay.js';

export {
  OrangeDropdownMenu,
  OrangePopover,
  OrangeSelect,
  OrangeTextArea,
  OrangeTooltip,
  OrangeTooltipProvider,
  decodeSelectValue,
  encodeSelectValue,
  filterSelectOptions,
  type OrangeDropdownAction,
  type OrangeDropdownMenuProps,
  type OrangePopoverProps,
  type OrangeSelectOption,
  type OrangeSelectProps,
  type OrangeTextAreaProps,
  type OrangeTooltipProps,
} from './components/OrangeMenus.js';

export {
  OrangeCallout,
  OrangeChatBubble,
  OrangeComposerBar,
  OrangeTypingIndicator,
  type OrangeCalloutProps,
  type OrangeCalloutTone,
  type OrangeChatBubbleProps,
  type OrangeComposerBarProps,
} from './components/OrangeAI.js';

export {
  OrangeFileDropzone,
  OrangeFileTile,
  OrangeImageViewer,
  OrangeMediaGrid,
  type OrangeFileDropzoneProps,
  type OrangeFileTileProps,
  type OrangeImageViewerProps,
  type OrangeMediaGridProps,
  type OrangeMediaItem,
} from './components/OrangeMediaAndFiles.js';

export {
  OrangeAccordion,
  OrangeBreadcrumb,
  OrangeSparkline,
  OrangeTreeView,
  type OrangeAccordionItem,
  type OrangeAccordionProps,
  type OrangeBreadcrumbItem,
  type OrangeSparklineProps,
  type OrangeTreeNode,
  type OrangeTreeViewProps,
} from './components/OrangeStructureAndViz.js';

export {
  OrangeCountdownButton,
  OrangeOtpField,
  OrangeRadioGroup,
  OrangeRangeSlider,
  OrangeRatingBar,
  OrangeStepper,
  OrangeTagInput,
  applyOtpSlotChange,
  clampStepValue,
  normalizeRating,
  normalizeTagList,
  parseOtpPaste,
  syncOtpSlots,
  type OrangeCountdownButtonProps,
  type OrangeOtpFieldProps,
  type OrangeRadioGroupProps,
  type OrangeRadioOption,
  type OrangeRangeSliderProps,
  type OrangeRatingBarProps,
  type OrangeStepperProps,
  type OrangeTagInputProps,
} from './components/OrangeFormsPro.js';

export {
  OrangeCalendar,
  OrangeColorPicker,
  OrangeDatePicker,
  buildCalendarMonthGrid,
  formatIsoDate,
  hexToHsv,
  hsvToHex,
  parseIsoDate,
  type OrangeCalendarCell,
  type OrangeCalendarProps,
  type OrangeColorPickerProps,
  type OrangeDatePickerProps,
  type OrangeDateRange,
} from './components/OrangePickers.js';

export {
  OrangeAvatar,
  OrangeAvatarGroup,
  OrangeListItem,
  OrangeSectionHeader,
  getAvatarInitials,
  pickAvatarColor,
  type OrangeAvatarGroupProps,
  type OrangeAvatarItem,
  type OrangeAvatarProps,
  type OrangeListItemProps,
  type OrangeSectionHeaderProps,
} from './components/OrangeListAndAvatar.js';

export {
  OrangeActionSheet,
  OrangeLoadingOverlay,
  OrangeResultState,
  OrangeStepIndicator,
  OrangeTimeline,
  type OrangeActionSheetItem,
  type OrangeActionSheetProps,
  type OrangeLoadingOverlayProps,
  type OrangeResultStateProps,
  type OrangeResultTone,
  type OrangeStepIndicatorProps,
  type OrangeStepItem,
  type OrangeTimelineItem,
  type OrangeTimelineProps,
  type OrangeTimelineStatus,
} from './components/OrangeFlowAndOverlays.js';

export {
  OrangeAtomTile,
  OrangeBarChart,
  OrangeComparisonBar,
  OrangeDonutChart,
  OrangeGauge,
  OrangeHeatmapGrid,
  OrangeMetricRing,
  computeDonutArcs,
  computeHeatmapLevel,
  normalizeComparisonSegments,
  type OrangeAtomTileProps,
  type OrangeBarChartProps,
  type OrangeBarDatum,
  type OrangeComparisonBarProps,
  type OrangeComparisonSegment,
  type OrangeDonutArc,
  type OrangeDonutChartProps,
  type OrangeDonutSegment,
  type OrangeGaugeProps,
  type OrangeHeatmapCell,
  type OrangeHeatmapGridProps,
  type OrangeMetricRingItem,
  type OrangeMetricRingProps,
} from './components/OrangeCharts.js';

export {
  OrangeAudioPlayerBar,
  OrangeExpandableCard,
  OrangeFloatingToolbar,
  OrangeNoticeBar,
  OrangeReadMoreText,
  OrangeScrollableTabs,
  type OrangeAudioPlayerBarProps,
  type OrangeExpandableCardProps,
  type OrangeFloatingToolbarAction,
  type OrangeFloatingToolbarProps,
  type OrangeNoticeBarProps,
  type OrangeReadMoreTextProps,
  type OrangeScrollableTabOption,
  type OrangeScrollableTabsProps,
} from './components/OrangeContentExtra.js';
