import React, { createContext, useContext, useMemo } from 'react';

export interface OrangeLocale {
  common: {
    confirm: string;
    cancel: string;
    close: string;
    clear: string;
    reset: string;
    save: string;
    delete: string;
    copy: string;
    copied: string;
    copyFailed: string;
    loading: string;
    search: string;
    noData: string;
    noMatches: string;
    selectedCount: (count: number) => string;
    expand: string;
    collapse: string;
    readMore: string;
    collapseText: string;
    dismiss: string;
    previous: string;
    next: string;
    defaultOption: string;
    moreOptions: string;
    tabs: string;
    selectAll: string;
  };
  nav: {
    primaryNavigation: string;
    collapseSidebar: string;
    expandSidebar: string;
    openMenu: string;
    collapseBar: string;
    expandBar: string;
    more: string;
    unreadBadge: (count: string | number) => string;
  };
  layout: {
    inspector: string;
    collapseMaster: string;
    expandMaster: string;
    resizePane: string;
    backToList: string;
  };
  contextMenu: {
    mobileTitle: string;
  };
  toolbar: {
    bulkLabel: string;
  };
  slider: {
    resetLabel: (label: string) => string;
    valueTrigger: (label: string, display: string) => string;
    inputLabel: (label: string) => string;
    hintWheel: string;
    invalidRange: string;
  };
  dialog: {
    close: string;
    closeSheet: string;
    loading: string;
    dragHandle: string;
  };
  commandPalette: {
    title: string;
    searchPlaceholder: string;
    empty: string;
    closeHint: string;
  };
  select: {
    placeholder: string;
    searchPlaceholder: string;
    clearSelection: string;
    empty: string;
  };
  dataTable: {
    tableLabel: string;
    empty: string;
    sortLabel: string;
    sortDefault: string;
    sortAsc: (column: string) => string;
    sortDesc: (column: string) => string;
    actions: string;
    selectedRows: (count: number) => string;
    selectRow: (label: string) => string;
    selectAllRows: string;
    hiddenColumnsHint: (count: number) => string;
  };
  pagination: {
    navLabel: string;
    prev: string;
    next: string;
    summary: (total: number, page: number, totalPages: number) => string;
    pageAria: (page: number) => string;
  };
  filterBar: {
    label: string;
    all: string;
  };
  codeBlock: {
    copy: string;
    copied: string;
    copyFailed: string;
    copiedAnnouncement: string;
    codeRegion: string;
  };
  calendar: {
    weekdays: readonly [string, string, string, string, string, string, string];
    monthTitle: (year: number, month: number) => string;
    prevMonth: string;
    nextMonth: string;
    today: string;
    clear: string;
    selectDate: string;
    selectRange: string;
    rangeSeparator: string;
    selectedPrefix: string;
  };
  colorPicker: {
    areaLabel: string;
    hueLabel: string;
    hexLabel: string;
    presetsLabel: string;
    invalidHex: string;
  };
  forms: {
    ratingLabel: string;
    ratingValue: (value: number, max: number) => string;
    otpDigitLabel: (index: number, total: number) => string;
    otpGroup: string;
    removeTag: (tag: string) => string;
    tagPlaceholder: string;
    tagInputGroup: string;
    decrement: string;
    increment: string;
    resetValue: string;
    sendCode: string;
    resendAfter: (seconds: number) => string;
    clearSearch: string;
    togglePassword: string;
    minThumb: string;
    maxThumb: string;
    segmentedLabel: string;
    stepGroup: string;
    colorSwatch: (hex: string) => string;
    requiredMark: string;
  };
  ai: {
    inputLabel: string;
    inputPlaceholder: string;
    send: string;
    stop: string;
    attach: string;
    typing: string;
    copyMessage: string;
  };
  media: {
    dropzoneTitle: string;
    dropzoneHint: string;
    dropzoneActive: string;
    fileList: string;
    fileTypeError: (name: string) => string;
    fileSizeError: (name: string, maxMB: number) => string;
    removeFile: (name: string) => string;
    imageViewerTitle: string;
    imageLoadFailed: string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
    prevImage: string;
    nextImage: string;
    imageCounter: (current: number, total: number) => string;
    moreMedia: (count: number) => string;
    previewImage: (name: string) => string;
  };
  audio: {
    play: string;
    pause: string;
    seek: string;
    rewind15: string;
    forward15: string;
    mute: string;
    unmute: string;
    live: string;
    loadFailed: string;
    playbackRate: string;
    toggleRate: string;
  };
  charts: {
    noData: string;
    gaugeLabel: string;
    donutTotal: string;
    donutChartLabel: string;
    barChartLabel: string;
    heatmapLabel: string;
    comparisonLabel: string;
  };
  tree: {
    treeLabel: string;
    expandNode: (label: string) => string;
    collapseNode: (label: string) => string;
  };
  toast: {
    regionLabel: string;
    close: string;
  };
  stepper: {
    stepsLabel: string;
  };
  windowTitleBar: {
    minimize: string;
    maximize: string;
    restore: string;
    close: string;
  };
  breadcrumb: {
    navLabel: string;
  };
}

export type PartialOrangeLocale = {
  [K in keyof OrangeLocale]?: Partial<OrangeLocale[K]>;
};

export const DEFAULT_ORANGE_LOCALE: OrangeLocale = {
  common: {
    confirm: '确定',
    cancel: '取消',
    close: '关闭',
    clear: '清除',
    reset: '重置',
    save: '保存',
    delete: '删除',
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    loading: '加载中…',
    search: '搜索',
    noData: '暂无数据',
    noMatches: '无匹配结果',
    selectedCount: (count) => `已选 ${count} 项`,
    expand: '展开',
    collapse: '收起',
    readMore: '展开全部',
    collapseText: '收起',
    dismiss: '关闭提示',
    previous: '上一页',
    next: '下一页',
    defaultOption: '默认',
    moreOptions: '更多选项',
    tabs: '标签页',
    selectAll: '全选',
  },
  nav: {
    primaryNavigation: '主导航',
    collapseSidebar: '收起侧栏',
    expandSidebar: '展开侧栏',
    openMenu: '展开导航菜单',
    collapseBar: '收起导航栏',
    expandBar: '展开导航栏',
    more: '更多',
    unreadBadge: (count) => `${count} 条未读`,
  },
  layout: {
    inspector: '检查器',
    collapseMaster: '收起列表',
    expandMaster: '展开列表',
    resizePane: '调整分栏宽度',
    backToList: '返回列表',
  },
  contextMenu: {
    mobileTitle: '操作选项',
  },
  toolbar: {
    bulkLabel: '批量操作工具栏',
  },
  slider: {
    resetLabel: (label) => `复位${label}`,
    valueTrigger: (label, display) => `${label}当前值 ${display}，点击输入`,
    inputLabel: (label) => `输入${label}数值`,
    hintWheel: '悬停滚轮微调',
    invalidRange: '数值超出范围',
  },
  dialog: {
    close: '关闭弹窗',
    closeSheet: '关闭面板',
    loading: '加载中…',
    dragHandle: '拖拽关闭',
  },
  commandPalette: {
    title: '命令面板',
    searchPlaceholder: '搜索命令、页面或操作…',
    empty: '未找到匹配命令',
    closeHint: 'Esc 关闭',
  },
  select: {
    placeholder: '请选择',
    searchPlaceholder: '搜索选项…',
    clearSelection: '清空选择',
    empty: '无匹配选项',
  },
  dataTable: {
    tableLabel: '数据表格',
    empty: '暂无数据',
    sortLabel: '排序',
    sortDefault: '默认顺序',
    sortAsc: (column) => `${column}（升序）`,
    sortDesc: (column) => `${column}（降序）`,
    actions: '操作',
    selectedRows: (count) => `已选 ${count} 行`,
    selectRow: (label) => `选择 ${label}`,
    selectAllRows: '全选当前页',
    hiddenColumnsHint: (count) => `已折叠 ${count} 列`,
  },
  pagination: {
    navLabel: '分页导航',
    prev: '上一页',
    next: '下一页',
    summary: (total, page, totalPages) => `共 ${total} 条 · 第 ${page} / ${totalPages} 页`,
    pageAria: (page) => `第 ${page} 页`,
  },
  filterBar: {
    label: '筛选',
    all: '全部',
  },
  codeBlock: {
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    copiedAnnouncement: '代码已复制到剪贴板',
    codeRegion: '代码内容',
  },
  calendar: {
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    monthTitle: (year, month) => `${year} 年 ${month} 月`,
    prevMonth: '上个月',
    nextMonth: '下个月',
    today: '今天',
    clear: '清除',
    selectDate: '选择日期',
    selectRange: '选择日期范围',
    rangeSeparator: ' 至 ',
    selectedPrefix: '已选：',
  },
  colorPicker: {
    areaLabel: '饱和度与明度面板（方向键微调）',
    hueLabel: '色相',
    hexLabel: 'HEX 色值',
    presetsLabel: '预设色',
    invalidHex: '请输入有效色值（如 #FF6A1A）',
  },
  forms: {
    ratingLabel: '评分',
    ratingValue: (value, max) => `${value} / ${max} 分`,
    otpDigitLabel: (index) => `第 ${index} 位验证码`,
    otpGroup: '验证码输入',
    removeTag: (tag) => `移除 ${tag}`,
    tagPlaceholder: '输入后回车添加…',
    tagInputGroup: '标签输入',
    decrement: '减少',
    increment: '增加',
    resetValue: '双击重置',
    sendCode: '获取验证码',
    resendAfter: (seconds) => `${seconds}s 后重试`,
    clearSearch: '清空搜索',
    togglePassword: '切换密码可见性',
    minThumb: '最小值',
    maxThumb: '最大值',
    segmentedLabel: '分段切换',
    stepGroup: '步进器',
    colorSwatch: (hex) => `预设色 ${hex}`,
    requiredMark: '必填',
  },
  ai: {
    inputLabel: '对话输入框',
    inputPlaceholder: '输入消息…',
    send: '发送',
    stop: '停止生成',
    attach: '添加附件',
    typing: '正在思考…',
    copyMessage: '复制内容',
  },
  media: {
    dropzoneTitle: '点击或拖拽文件到此上传',
    dropzoneHint: '支持拖放多个文件',
    dropzoneActive: '松开鼠标即可上传',
    fileList: '文件列表',
    fileTypeError: (name) => `${name} 文件类型不支持`,
    fileSizeError: (name, maxMB) => `${name} 超过 ${maxMB} MB 上限`,
    removeFile: (name) => `移除 ${name}`,
    imageViewerTitle: '图片预览',
    imageLoadFailed: '图片加载失败',
    zoomIn: '放大',
    zoomOut: '缩小',
    resetZoom: '重置缩放',
    prevImage: '上一张',
    nextImage: '下一张',
    imageCounter: (current, total) => `${current} / ${total}`,
    moreMedia: (count) => `+${count}`,
    previewImage: (name) => `预览 ${name}`,
  },
  audio: {
    play: '播放',
    pause: '暂停',
    seek: '播放进度',
    rewind15: '后退 15 秒',
    forward15: '前进 15 秒',
    mute: '静音',
    unmute: '取消静音',
    live: '直播',
    loadFailed: '音频加载失败',
    playbackRate: '倍速',
    toggleRate: '切换倍速',
  },
  charts: {
    noData: '暂无图表数据',
    gaugeLabel: '仪表盘',
    donutTotal: '总计',
    donutChartLabel: '环形占比图',
    barChartLabel: '柱状图',
    heatmapLabel: '热力图',
    comparisonLabel: '对比条',
  },
  tree: {
    treeLabel: '树形目录',
    expandNode: (label) => `展开 ${label}`,
    collapseNode: (label) => `收起 ${label}`,
  },
  toast: {
    regionLabel: '通知提示',
    close: '关闭通知',
  },
  stepper: {
    stepsLabel: '步骤进度',
  },
  windowTitleBar: {
    minimize: '最小化',
    maximize: '最大化',
    restore: '向下还原',
    close: '关闭窗口',
  },
  breadcrumb: {
    navLabel: '面包屑导航',
  },
};

export function mergeOrangeLocale(
  base: OrangeLocale,
  override?: PartialOrangeLocale,
): OrangeLocale {
  if (!override) return base;
  const merged = { ...base } as Record<string, Record<string, unknown>>;
  for (const key of Object.keys(override) as (keyof OrangeLocale)[]) {
    const patch = override[key];
    if (patch) {
      merged[key] = { ...base[key], ...patch };
    }
  }
  return merged as unknown as OrangeLocale;
}

const OrangeLocaleContext = createContext<OrangeLocale>(DEFAULT_ORANGE_LOCALE);

export interface OrangeLocaleProviderProps {
  locale?: PartialOrangeLocale;
  children: React.ReactNode;
}

export function OrangeLocaleProvider({ locale, children }: OrangeLocaleProviderProps) {
  const parent = useContext(OrangeLocaleContext);
  const value = useMemo(() => mergeOrangeLocale(parent, locale), [parent, locale]);
  return <OrangeLocaleContext.Provider value={value}>{children}</OrangeLocaleContext.Provider>;
}

export function useOrangeLocale(): OrangeLocale {
  return useContext(OrangeLocaleContext);
}
