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
  };
  nav: {
    primaryNavigation: string;
    collapseSidebar: string;
    expandSidebar: string;
    openMenu: string;
    collapseBar: string;
    expandBar: string;
    unreadBadge: (count: string | number) => string;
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
    empty: string;
    sortLabel: string;
    sortDefault: string;
    sortAsc: (column: string) => string;
    sortDesc: (column: string) => string;
    actions: string;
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
    removeTag: (tag: string) => string;
    tagPlaceholder: string;
    decrement: string;
    increment: string;
    resetValue: string;
    resendAfter: (seconds: number) => string;
    clearSearch: string;
    togglePassword: string;
    minThumb: string;
    maxThumb: string;
  };
  ai: {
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
  };
  audio: {
    play: string;
    pause: string;
    seek: string;
    mute: string;
    unmute: string;
    live: string;
    loadFailed: string;
    playbackRate: string;
  };
  charts: {
    noData: string;
    gaugeLabel: string;
    donutTotal: string;
    barChartLabel: string;
    heatmapLabel: string;
    comparisonLabel: string;
  };
  tree: {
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
  },
  nav: {
    primaryNavigation: '主导航',
    collapseSidebar: '收起侧栏',
    expandSidebar: '展开侧栏',
    openMenu: '展开导航菜单',
    collapseBar: '收起导航栏',
    expandBar: '展开导航栏',
    unreadBadge: (count) => `${count} 条未读`,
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
    empty: '暂无数据',
    sortLabel: '排序',
    sortDefault: '默认顺序',
    sortAsc: (column) => `${column}（升序）`,
    sortDesc: (column) => `${column}（降序）`,
    actions: '操作',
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
    areaLabel: '饱和度与亮度选择区',
    hueLabel: '色相',
    hexLabel: 'HEX 色值',
    presetsLabel: '预设色',
    invalidHex: '请输入有效色值（如 #FF6A1A）',
  },
  forms: {
    ratingLabel: '评分',
    ratingValue: (value, max) => `${value} / ${max} 分`,
    otpDigitLabel: (index, total) => `第 ${index} 位，共 ${total} 位`,
    removeTag: (tag) => `移除 ${tag}`,
    tagPlaceholder: '输入后回车添加…',
    decrement: '减少',
    increment: '增加',
    resetValue: '双击重置',
    resendAfter: (seconds) => `${seconds}s 后重试`,
    clearSearch: '清空搜索',
    togglePassword: '切换密码可见性',
    minThumb: '最小值',
    maxThumb: '最大值',
  },
  ai: {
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
  },
  audio: {
    play: '播放',
    pause: '暂停',
    seek: '播放进度',
    mute: '静音',
    unmute: '取消静音',
    live: '直播',
    loadFailed: '音频加载失败',
    playbackRate: '倍速',
  },
  charts: {
    noData: '暂无图表数据',
    gaugeLabel: '仪表盘',
    donutTotal: '总计',
    barChartLabel: '柱状图',
    heatmapLabel: '热力图',
    comparisonLabel: '对比条',
  },
  tree: {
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
