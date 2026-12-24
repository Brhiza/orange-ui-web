import { useEffect, useRef, useState } from 'react';
import { Activity, Copy, PanelRight, RefreshCw, Terminal, Trash2 } from 'lucide-react';
import {
  OrangeButton,
  OrangeCallout,
  OrangeCard,
  OrangeChatBubble,
  OrangeCodeBlock,
  OrangeComposerBar,
  OrangeContextMenu,
  OrangeDataTable,
  OrangeFileDropzone,
  OrangeFileTile,
  OrangeFilterBar,
  OrangeFloatingToolbar,
  OrangeFoldStageLayout,
  OrangeImageViewer,
  OrangeKeyValueRow,
  OrangeMediaGrid,
  OrangeStatusDot,
  OrangeTag,
  OrangeThreePaneLayout,
  OrangeTreeView,
  OrangeTypingIndicator,
  formatShortcut,
  useOrangeMasterDetail,
  useOrangeRuntime,
  useOrangeToast,
  useOrangeTwoPaneContext,
  useOrangeWindow,
  type OrangeColumnDef,
  type OrangeMediaItem,
  type OrangeTreeNode,
} from '../src';

interface NodeRow {
  id: string;
  name: string;
  region: string;
  status: 'online' | 'warn' | 'down';
  latency: number;
}

const NODES: NodeRow[] = [
  { id: 'n1', name: 'node-east-01', region: '华东', status: 'online', latency: 24 },
  { id: 'n2', name: 'node-west-02', region: '华西', status: 'online', latency: 41 },
  { id: 'n3', name: 'node-north-03', region: '华北', status: 'warn', latency: 118 },
  { id: 'n4', name: 'node-south-04', region: '华南', status: 'down', latency: 0 },
  { id: 'n5', name: 'node-east-05', region: '华东', status: 'online', latency: 19 },
  { id: 'n6', name: 'node-west-06', region: '华西', status: 'warn', latency: 96 },
  { id: 'n7', name: 'node-north-07', region: '华北', status: 'online', latency: 33 },
  { id: 'n8', name: 'node-south-08', region: '华南', status: 'online', latency: 28 },
  { id: 'n9', name: 'node-edge-09', region: '边缘', status: 'online', latency: 14 },
  { id: 'n10', name: 'node-edge-10', region: '边缘', status: 'down', latency: 0 },
];

const OPS_PAGE_SIZE = 4;

export function OpsTab() {
  const { showToast } = useOrangeToast();
  const [filter, setFilter] = useState<string[]>(['all']);
  const [page, setPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const activeFilter = filter[0] ?? 'all';
  const filteredRows = NODES.filter((n) => activeFilter === 'all' || n.status === activeFilter);
  const onlineCount = NODES.filter((n) => n.status === 'online').length;
  const warnCount = NODES.filter((n) => n.status === 'warn').length;
  const downCount = NODES.filter((n) => n.status === 'down').length;

  const columns: OrangeColumnDef<NodeRow>[] = [
    { key: 'name', header: '节点', sortable: true, priority: 1 },
    { key: 'region', header: '区域', sortable: true, priority: 3 },
    {
      key: 'status',
      header: '状态',
      priority: 2,
      render: (r) => (
        <OrangeStatusDot
          tone={r.status === 'online' ? 'success' : r.status === 'warn' ? 'warning' : 'destructive'}
          pulsing={r.status === 'online'}
          label={r.status === 'online' ? '在线' : r.status === 'warn' ? '波动' : '离线'}
        />
      ),
    },
    {
      key: 'latency',
      header: '延迟',
      align: 'right',
      priority: 1,
      sortable: true,
      sortValue: (r) => r.latency,
      render: (r) => (
        <OrangeTag tone={r.latency === 0 ? 'destructive' : r.latency > 80 ? 'warning' : 'primary'}>
          {r.latency === 0 ? '超时' : `${r.latency} ms`}
        </OrangeTag>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <OrangeFilterBar
          selectedIds={filter}
          onChange={(next) => {
            const nextFilter = next[0] ?? 'all';
            const allowedIds = new Set(
              NODES.filter((n) => nextFilter === 'all' || n.status === nextFilter).map((n) => n.id),
            );
            setFilter(next);
            setPage(1);
            setSelectedKeys((prev) => prev.filter((id) => allowedIds.has(id)));
          }}
          options={[
            { id: 'all', label: '全部', count: NODES.length },
            { id: 'online', label: '在线', count: onlineCount },
            { id: 'warn', label: '波动', count: warnCount },
            { id: 'down', label: '离线', count: downCount },
          ]}
        />
      </div>

      <OrangeDataTable
        data={filteredRows}
        columns={columns}
        rowKey={(r) => r.id}
        selectable
        stickyFirstColumn
        pagination
        page={page}
        pageSize={OPS_PAGE_SIZE}
        onPageChange={setPage}
        selectedRowKeys={selectedKeys}
        onSelectedRowKeysChange={setSelectedKeys}
        onRowClick={(r) => showToast(`已选中 ${r.name}`)}
      />

      {selectedKeys.length > 0 && (
        <OrangeFloatingToolbar
          docked
          selectedCount={selectedKeys.length}
          onClose={() => setSelectedKeys([])}
          actions={[
            {
              id: 'ping',
              label: '批量巡检',
              icon: <RefreshCw className="h-3.5 w-3.5" />,
              onClick: () => showToast(`已巡检 ${selectedKeys.length} 个节点`, 'success'),
            },
            {
              id: 'restart',
              label: '重启',
              destructive: true,
              icon: <Trash2 className="h-3.5 w-3.5" />,
              onClick: () => {
                showToast(`已重启 ${selectedKeys.length} 个节点`, 'warning');
                setSelectedKeys([]);
              },
            },
          ]}
        />
      )}

      <OrangeCard className="flex flex-col">
        <OrangeKeyValueRow label="服务地址" value="api.example.com:443" monospace copyable onCopied={() => showToast('已复制地址', 'success')} />
        <OrangeKeyValueRow label="运行时" value="Node 24 · Container" />
      </OrangeCard>

      <OrangeCodeBlock
        language="yaml"
        showLineNumbers
        code={`services:\n  web:\n    image: example/service:latest\n    ports:\n      - "127.0.0.1:8080:8080"`}
      />
    </div>
  );
}

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
}

export function AiTab() {
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const replyTimerRef = useRef<number | null>(null);
  const [messages, setMessages] = useState<Msg[]>([
    { id: 'm1', role: 'user', text: '检查 node-east-01 节点延迟并输出摘要', time: '12:30' },
    { id: 'm2', role: 'assistant', text: '华东与华西节点延迟正常（24–41 ms），华北节点偏高（118 ms）。', time: '12:30' },
  ]);

  const clearPendingReply = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  };

  useEffect(() => clearPendingReply, []);

  const send = () => {
    const content = input.trim();
    if (!content) return;
    clearPendingReply();
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: content, time: '现在' },
    ]);
    setInput('');
    setGenerating(true);
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: `已收到指令：「${content}」`, time: '现在' },
      ]);
      setGenerating(false);
    }, 900);
  };

  return (
    <OrangeFoldStageLayout
      className="mx-auto max-w-[920px]"
      heightMode="fill"
      flatControlsPlacement="bottom"
      desktopControlsPlacement="bottom"
      showHingeGuide
      header={
        <OrangeCallout tone="info" title="AI 工作台舞台（OrangeFoldStageLayout）">
          平展 841px 保持大阅读区 + 底部输入；切至「悬停半折」自动上屏纯对话流、下屏操控台。
        </OrangeCallout>
      }
      stage={
        <div className="flex flex-col gap-3">
          {messages.map((m) => (
            <OrangeChatBubble
              key={m.id}
              role={m.role}
              sender={m.role === 'user' ? '我' : 'Orange AI'}
              timestamp={m.time}
            >
              {m.text}
            </OrangeChatBubble>
          ))}
          {generating && <OrangeTypingIndicator />}
        </div>
      }
      controls={
        <OrangeComposerBar
          value={input}
          onChange={setInput}
          onSend={send}
          onStop={() => {
            clearPendingReply();
            setGenerating(false);
          }}
          isGenerating={generating}
          quickActions={
            <div className="flex flex-wrap gap-1.5">
              {['摘要异常节点', '对比延迟趋势', '生成巡检命令'].map((preset) => (
                <OrangeButton
                  key={preset}
                  size="xs"
                  variant="secondary"
                  onClick={() => setInput(preset)}
                >
                  {preset}
                </OrangeButton>
              ))}
            </div>
          }
        />
      }
    />
  );
}

const TREE_NODES: OrangeTreeNode[] = [
  {
    id: 'workspace',
    label: 'orange-ui-web',
    badge: 2,
    children: [
      { id: 'tokens', label: 'orange-tokens.json' },
      { id: 'fold', label: 'useOrangeWindow.ts', badge: 'Fold6' },
    ],
  },
  {
    id: 'desktop',
    label: 'Wails / MyGo 壳',
    children: [{ id: 'titlebar', label: 'OrangeWindowTitleBar.tsx' }],
  },
];

function svgThumb(title: string, colorA: string, colorB: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${colorA}"/><stop offset="100%" stop-color="${colorB}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="28" font-weight="600">${title}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const MEDIA_ITEMS: OrangeMediaItem[] = [
  { id: 'p1', src: svgThumb('外屏 390', '#FF6A1A', '#FF3636'), caption: '外屏预览' },
  { id: 'p2', src: svgThumb('Fold6 841', '#0F77FF', '#456FFF'), caption: '折叠内屏' },
  { id: 'p3', src: svgThumb('书本半折', '#10A86B', '#0F77FF'), caption: '书本半折' },
  { id: 'p4', src: svgThumb('超宽三栏', '#E68A00', '#FF6A1A'), caption: '超宽三栏' },
];

function WorkbenchDetailBackButton({ onBack }: { onBack: () => void }) {
  const twoPane = useOrangeTwoPaneContext();
  if (!twoPane?.isSinglePane) return null;
  return (
    <OrangeButton size="xs" variant="secondary" onClick={onBack}>
      返回列表
    </OrangeButton>
  );
}

export function WorkbenchTab({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { showToast } = useOrangeToast();
  const win = useOrangeWindow();
  const runtime = useOrangeRuntime();
  const md = useOrangeMasterDetail<string>({ initialSelectedId: 'fold' });
  const selectedId = md.selectedId ?? 'fold';
  const [inspectorOpen, setInspectorOpen] = useState(() => win.useThreePaneLayout);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [files, setFiles] = useState([
    { id: 'f1', name: 'fold6-release.apk', size: '18.4 MB', progress: 100, status: 'done' as const },
    { id: 'f2', name: 'desktop-bundle.zip', size: '6.2 MB', progress: 68, status: 'uploading' as const },
  ]);

  return (
    <>
      <OrangeThreePaneLayout
        inspectorOpen={inspectorOpen}
        onInspectorOpenChange={setInspectorOpen}
        inspectorTitle="属性检查器"
        collapsiblePrimary
        resizable
        persistKey="demo-workbench"
        showDetailOnCompact={md.activePane === 'detail'}
        primary={
          <OrangeCard className="p-2.5">
            <OrangeTreeView
              nodes={TREE_NODES}
              selectedId={selectedId}
              defaultExpandedIds={['workspace', 'desktop']}
              onSelect={(n) => md.select(n.id)}
            />
          </OrangeCard>
        }
        detail={
          <OrangeContextMenu
            items={[
              { id: 'copy', label: '复制路径', shortcut: 'Mod+C', icon: <Copy className="h-3.5 w-3.5" />, onSelect: () => showToast(`已复制 ${selectedId}`) },
              { id: 'refresh', label: '刷新', shortcut: 'Mod+R', icon: <RefreshCw className="h-3.5 w-3.5" />, onSelect: () => showToast('已刷新', 'success') },
              { id: 'sep', type: 'separator' },
              { id: 'del', label: '删除', destructive: true, icon: <Trash2 className="h-3.5 w-3.5" />, onSelect: () => showToast('演示项受保护', 'warning') },
            ]}
          >
            <div className="flex flex-col gap-3">
              <OrangeCard className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <WorkbenchDetailBackButton onBack={md.backToList} />
                  <Activity className="h-4 w-4 text-[var(--orange-primary)]" />
                  <span className="text-[15px] font-semibold">{selectedId}</span>
                </div>
                <div className="flex items-center gap-2">
                  <OrangeButton size="sm" variant="secondary" onClick={() => setInspectorOpen((v) => !v)}>
                    <PanelRight className="h-3.5 w-3.5" />
                    检查器
                  </OrangeButton>
                  <OrangeButton size="sm" onClick={onOpenPalette}>
                    <Terminal className="h-3.5 w-3.5" />
                    {formatShortcut('Mod+K', runtime.os)}
                  </OrangeButton>
                </div>
              </OrangeCard>

              <OrangeFileDropzone
                onFiles={(incoming) => {
                  setFiles((prev) => [
                    ...incoming.map((f, i) => ({
                      id: `up-${Date.now()}-${i}`,
                      name: f.name,
                      size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                      progress: 100,
                      status: 'done' as const,
                    })),
                    ...prev,
                  ]);
                  showToast(`已添加 ${incoming.length} 个文件`, 'success');
                }}
              />

              <div className="flex flex-col gap-2">
                {files.map((f) => (
                  <OrangeFileTile
                    key={f.id}
                    name={f.name}
                    sizeText={f.size}
                    progress={f.progress}
                    status={f.status}
                    onRemove={() => setFiles((prev) => prev.filter((item) => item.id !== f.id))}
                  />
                ))}
              </div>
            </div>
          </OrangeContextMenu>
        }
        inspector={
          <OrangeCard className="flex flex-col gap-3">
            <span className="text-[14px] font-semibold">媒体预览</span>
            <OrangeMediaGrid
              items={MEDIA_ITEMS}
              columns="auto"
              maxVisible={4}
              onItemClick={(idx) => {
                setViewerIndex(idx);
                setViewerOpen(true);
              }}
            />
            <OrangeKeyValueRow label="选中节点" value={selectedId} monospace />
            <OrangeKeyValueRow label="超宽三栏" value=">= 1440px" />
          </OrangeCard>
        }
      />

      <OrangeImageViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        items={MEDIA_ITEMS}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
      />
    </>
  );
}
