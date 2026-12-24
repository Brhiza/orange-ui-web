import { useState } from 'react';
import { Archive, Copy, Share2, Trash2 } from 'lucide-react';
import {
  OrangeActionSheet,
  OrangeAdaptiveColumns,
  OrangeAudioPlayerBar,
  OrangeAvatar,
  OrangeAvatarGroup,
  OrangeBarChart,
  OrangeButton,
  OrangeCalendar,
  OrangeCard,
  OrangeChip,
  OrangeComparisonBar,
  OrangeCountdownButton,
  OrangeDatePicker,
  OrangeDonutChart,
  OrangeExpandableCard,
  OrangeFloatingToolbar,
  OrangeFoldStageLayout,
  OrangeGauge,
  OrangeHeatmapGrid,
  OrangeHudPill,
  OrangeLabeledSlider,
  OrangeListItem,
  OrangeLoadingOverlay,
  OrangeLoadingPill,
  OrangeMetricRing,
  OrangeOtpField,
  OrangeRadioGroup,
  OrangeRangeSlider,
  OrangeRatingBar,
  OrangeReadMoreText,
  OrangeResultState,
  OrangeScrollStrip,
  OrangeSectionHeader,
  OrangeSplitButton,
  OrangeStepIndicator,
  OrangeStepper,
  OrangeTag,
  OrangeTagInput,
  OrangeTimeline,
  orangeToast,
  useOrangeToast,
  type OrangeDateRange,
} from '../src';

const TEAM_MEMBERS = [
  { id: 'u1', name: '林一' },
  { id: 'u2', name: '陈二' },
  { id: 'u3', name: '周三' },
  { id: 'u4', name: '吴四' },
  { id: 'u5', name: '郑五' },
  { id: 'u6', name: 'Alex Morgan' },
];

export function FormsProPanel() {
  const { showToast } = useOrangeToast();
  const [radio, setRadio] = useState('standard');
  const [stepperVal, setStepperVal] = useState(4);
  const [rangeVal, setRangeVal] = useState<[number, number]>([20, 75]);
  const [otp, setOtp] = useState('1234');
  const [tags, setTags] = useState(['React', 'TypeScript', 'Tailwind']);
  const [rating, setRating] = useState(4.5);
  const [pickedDate, setPickedDate] = useState<string | null>('2026-12-17');
  const [calRange, setCalRange] = useState<OrangeDateRange>({
    start: '2026-12-14',
    end: '2026-12-19',
  });

  return (
    <div className="flex flex-col gap-4">
      <OrangeCard className="flex flex-col gap-4">
        <OrangeRadioGroup
          value={radio}
          onValueChange={setRadio}
          orientation="horizontal"
          options={[
            { value: 'standard', label: '标准模式' },
            { value: 'balanced', label: '均衡模式' },
            { value: 'compact', label: '紧凑模式' },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-[13px] font-medium text-[var(--orange-text-secondary)]">实例数量</span>
            <OrangeStepper value={stepperVal} onValueChange={setStepperVal} min={1} max={16} />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[13px] font-medium text-[var(--orange-text-secondary)]">评分</span>
            <OrangeRatingBar value={rating} onValueChange={setRating} allowHalf />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[12px] text-[var(--orange-text-secondary)]">
            <span>区间范围</span>
            <span className="font-semibold tabular-nums text-[var(--orange-primary)]">
              {rangeVal[0]}% – {rangeVal[1]}%
            </span>
          </div>
          <OrangeRangeSlider value={rangeVal} onValueChange={setRangeVal} />
        </div>
      </OrangeCard>

      <OrangeCard className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OrangeOtpField
            value={otp}
            onValueChange={setOtp}
            length={6}
            onComplete={() => showToast('验证码已填写完成', 'success')}
          />
          <OrangeCountdownButton
            seconds={30}
            onTrigger={() => {
              showToast('已发送验证码', 'info');
            }}
          />
        </div>
        <OrangeTagInput tags={tags} onTagsChange={setTags} maxTags={6} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OrangeDatePicker
            value={pickedDate}
            onChange={setPickedDate}
            markedDates={['2026-12-17', '2026-12-24']}
          />
          <span className="text-[12px] tabular-nums text-[var(--orange-text-secondary)]">
            区间：{calRange.start ?? '-'} ~ {calRange.end ?? '-'}
          </span>
        </div>
      </OrangeCard>

      <OrangeCalendar
        mode="range"
        months="auto"
        rangeValue={calRange}
        onRangeChange={setCalRange}
        markedDates={['2026-12-17', '2026-12-22']}
      />
    </div>
  );
}

export function ListFlowPanel() {
  const [selectedId, setSelectedId] = useState('item-1');
  const [step, setStep] = useState(1);

  return (
    <div className="flex flex-col gap-4">
      <OrangeCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <OrangeAvatar name="林一" statusTone="success" size="md" />
          <OrangeAvatar name="设计组件" shape="squircle" statusTone="primary" size="md" />
        </div>
        <OrangeAvatarGroup items={TEAM_MEMBERS} maxVisible={4} size="md" />
      </OrangeCard>

      <OrangeSectionHeader
        title="通用列表"
        count={3}
        action={<OrangeTag tone="primary">自适应</OrangeTag>}
      />

      <div className="flex flex-col gap-2">
        <OrangeListItem
          overline="示例项目"
          title="组件库主分支"
          subtitle="构建通过 · 含 100+ 跨端组件"
          metaText="刚刚"
          badgeCount={2}
          selected={selectedId === 'item-1'}
          showChevron
          leading={<OrangeAvatar name="组件" shape="squircle" size="sm" />}
          onClick={() => setSelectedId('item-1')}
        />
        <OrangeListItem
          title="设计变量同步"
          subtitle="浅色与纯黑 OLED 色板一致"
          metaText="10 分钟前"
          selected={selectedId === 'item-2'}
          showChevron
          leading={<OrangeAvatar name="变量" shape="squircle" size="sm" />}
          onClick={() => setSelectedId('item-2')}
        />
        <OrangeListItem
          title="交互规范校验"
          subtitle="已完成无障碍焦点与键盘遍历检查"
          metaText="1 小时前"
          selected={selectedId === 'item-3'}
          showChevron
          leading={<OrangeAvatar name="校验" shape="squircle" size="sm" />}
          onClick={() => setSelectedId('item-3')}
        />
      </div>

      <OrangeCard className="flex flex-col gap-4">
        <OrangeStepIndicator
          currentStep={step}
          onStepClick={setStep}
          steps={[
            { id: 's1', label: '创建草稿', description: '已完成' },
            { id: 's2', label: '构建校验', description: '进行中' },
            { id: 's3', label: '灰度发布', description: '待执行' },
          ]}
        />
      </OrangeCard>

      <OrangeCard>
        <OrangeTimeline
          items={[
            { id: 't1', title: '代码检查通过', description: '类型与单元测试全部通过', time: '12:10', status: 'completed' },
            { id: 't2', title: '产物打包中', description: '正在生成库文件与类型声明', time: '12:18', status: 'current' },
            { id: 't3', title: '等待上线确认', time: '待定', status: 'pending' },
          ]}
        />
      </OrangeCard>
    </div>
  );
}

const BAR_DATA = [
  { id: 'mon', label: '周一', value: 42 },
  { id: 'tue', label: '周二', value: 68 },
  { id: 'wed', label: '周三', value: 55 },
  { id: 'thu', label: '周四', value: 84 },
  { id: 'fri', label: '周五', value: 76 },
  { id: 'sat', label: '周六', value: 49 },
];

const HEATMAP_CELLS = Array.from({ length: 42 }, (_, idx) => ({
  id: `d-${idx}`,
  value: (idx * 7 + (idx % 5) * 3) % 12,
  label: `第 ${idx + 1} 天`,
}));

export function ChartsPanel() {
  const [selectedBar, setSelectedBar] = useState('thu');

  return (
    <div className="flex flex-col gap-4">
      <OrangeBarChart
        data={BAR_DATA}
        selectedId={selectedBar}
        onSelect={(d) => setSelectedBar(d.id)}
        unit="%"
      />

      <OrangeAdaptiveColumns alignToHinge compactColumns={1} foldColumns={2} desktopColumns={2} ultrawideColumns={2}>
        <OrangeDonutChart
          centerValue="92%"
          centerLabel="总可用率"
          data={[
            { id: 'web', label: 'Web', value: 48, color: '#0F77FF' },
            { id: 'fold', label: '折叠屏', value: 32, color: '#FF6A1A' },
            { id: 'desk', label: '桌面壳', value: 20, color: '#10A86B' },
          ]}
        />
        <OrangeGauge value={78} label="负载健康度" tone="success" />
      </OrangeAdaptiveColumns>

      <OrangeMetricRing
        rings={[
          { id: 'r1', label: '组件覆盖', value: 100, max: 100, color: '#0F77FF' },
          { id: 'r2', label: '全量单测', value: 100, max: 100, color: '#10A86B', unit: '%' },
          { id: 'r3', label: '深色适配', value: 100, max: 100, color: '#FF6A1A', unit: '%' },
        ]}
      />

      <OrangeComparisonBar
        segments={[
          { id: 'c1', label: 'UI 层', value: 54, color: '#0F77FF' },
          { id: 'c2', label: '导航与玻璃', value: 26, color: '#FF6A1A' },
          { id: 'c3', label: '主题与运行时', value: 20, color: '#10A86B' },
        ]}
      />

      <OrangeHeatmapGrid cells={HEATMAP_CELLS} columns={14} />
    </div>
  );
}

export function OverlaysMediaPanel() {
  const { showToast } = useOrangeToast();
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [loadingOpen, setLoadingOpen] = useState(false);
  const [toolbarOpen, setToolbarOpen] = useState(true);
  const [selectedAction, setSelectedAction] = useState('copy');
  const [chipSelected, setChipSelected] = useState(true);
  const [activePreset, setActivePreset] = useState('原片');
  const [exposure, setExposure] = useState(0.25);

  const PRESETS = ['原片', '冷青', '暖橙', '胶片', '高反差', '柔焦', '黑白', '清透', '青橙', '暮光'];

  return (
    <div className="flex flex-col gap-4">
      <OrangeCard className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <OrangeChip
            label="实心胶囊"
            variant="solid"
            selected={chipSelected}
            swatchColor="#FF6A1A"
            modifiedDot={chipSelected}
            onClick={() => setChipSelected((v) => !v)}
          />
          <OrangeSplitButton
            text="导出"
            shape="pill"
            onPrimaryClick={() => showToast('已触发主导出动作', 'success')}
            onSecondaryClick={() => setActionSheetOpen(true)}
          />
          <OrangeHudPill onClick={() => orangeToast.show('命令式 Toast 调用成功', 'info')}>
            命令式 Toast
          </OrangeHudPill>
          <OrangeLoadingPill
            text="同步中"
            onCancel={() => showToast('已取消同步', 'warning')}
          />
        </div>
        <OrangeFoldStageLayout
          flatControlsPlacement="bottom"
          desktopControlsPlacement="end"
          showHingeGuide
          stage={
            <div
              className="flex h-44 w-full items-center justify-center rounded-[14px] text-[14px] font-semibold text-white transition-all"
              style={{
                background: 'linear-gradient(135deg, #FF6A1A, #0F77FF)',
                filter: `brightness(${1 + exposure * 0.25})`,
              }}
            >
              预览画布 · {activePreset}（{exposure >= 0 ? '+' : ''}{exposure.toFixed(2)} EV）
            </div>
          }
          controls={
            <div className="flex flex-col gap-3">
              <OrangeScrollStrip className="gap-2 py-0.5">
                {PRESETS.map((preset) => (
                  <OrangeChip
                    key={preset}
                    label={preset}
                    size="xs"
                    variant="solid"
                    selected={activePreset === preset}
                    onClick={() => setActivePreset(preset)}
                  />
                ))}
              </OrangeScrollStrip>
              <OrangeLabeledSlider
                label="曝光补偿"
                value={exposure}
                min={-2}
                max={2}
                step={0.05}
                defaultValue={0}
                detentFraction={0.5}
                formatValue={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)} EV`}
                parseValue={(raw) => {
                  const num = Number(raw.replace(/EV/gi, '').trim());
                  return Number.isFinite(num) ? num : null;
                }}
                onValueChange={setExposure}
                onValueCommit={(v) => showToast(`已提交曝光 ${v.toFixed(2)} EV`, 'success')}
              />
            </div>
          }
        />
      </OrangeCard>

      <OrangeAudioPlayerBar title="示例音频片段" durationSeconds={125} />

      <OrangeExpandableCard title="折叠卡片详情" subtitle="点击展开说明内容" defaultOpen>
        <OrangeReadMoreText
          maxLines={2}
          text="Orange UI Web 对齐原生视觉语言，提供自适应断点、L0 至 L5 实时液态玻璃、折叠屏铰链避让以及桌面端命令面板与右键菜单，适用于常规 Web 与桌面壳应用。"
        />
      </OrangeExpandableCard>

      <OrangeResultState
        tone="success"
        title="配置校验通过"
        description="全部组件、样式变量与响应式断点均已就绪。"
        secondaryAction={
          <OrangeButton
            variant="secondary"
            onClick={() =>
              showToast('已模拟撤销提示', {
                tone: 'destructive',
                action: {
                  label: '撤销',
                  onClick: () => showToast('已撤销刚才的操作', 'info'),
                },
              })
            }
          >
            撤销提示
          </OrangeButton>
        }
        primaryAction={
          <OrangeButton onClick={() => setActionSheetOpen(true)}>操作表</OrangeButton>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <OrangeButton variant="tonal" onClick={() => setLoadingOpen(true)}>
          加载遮罩
        </OrangeButton>
        {!toolbarOpen && (
          <OrangeButton variant="secondary" onClick={() => setToolbarOpen(true)}>
            显示悬浮工具栏
          </OrangeButton>
        )}
      </div>

      {toolbarOpen && (
        <div className="flex justify-center">
          <OrangeFloatingToolbar
            selectedCount={3}
            onClose={() => setToolbarOpen(false)}
            actions={[
              { id: 'share', label: '分享', icon: <Share2 className="h-3.5 w-3.5" />, onClick: () => showToast('已生成分享链接') },
              { id: 'archive', label: '归档', icon: <Archive className="h-3.5 w-3.5" />, onClick: () => showToast('已归档 3 项', 'success') },
              { id: 'delete', label: '删除', destructive: true, icon: <Trash2 className="h-3.5 w-3.5" />, onClick: () => showToast('演示数据不可删除', 'warning') },
            ]}
          />
        </div>
      )}

      <OrangeActionSheet
        open={actionSheetOpen}
        onOpenChange={setActionSheetOpen}
        title="选择操作"
        description="支持底部弹出与背景轻触收起"
        actions={[
          {
            id: 'copy',
            label: '复制配置',
            icon: <Copy className="h-4 w-4" />,
            selected: selectedAction === 'copy',
            onSelect: () => {
              setSelectedAction('copy');
              showToast('已选择复制配置', 'success');
            },
          },
          {
            id: 'share',
            label: '分享链接',
            icon: <Share2 className="h-4 w-4" />,
            selected: selectedAction === 'share',
            onSelect: () => {
              setSelectedAction('share');
              showToast('已分享');
            },
          },
          {
            id: 'remove',
            label: '重置示例',
            destructive: true,
            icon: <Trash2 className="h-4 w-4" />,
            onSelect: () => showToast('已取消敏感操作', 'destructive'),
          },
        ]}
      />

      <OrangeLoadingOverlay
        open={loadingOpen}
        message="正在同步配置…"
        cancellable
        onCancel={() => setLoadingOpen(false)}
      />
    </div>
  );
}
