import { useMemo } from 'react'
import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'

import { NAV_SERIES, RUN_B_NAV_SERIES, synthesizeVariantNav } from '../data/market'
import { TRAINING_SEED, type TrainingRecord } from '../data/trainings'
import { useRunStore, useWorkspaceKind } from './RunProvider'
import { useToastStore } from './ToastProvider'
import { LIVE_TASK_ID, LIVE_WORKSPACE_ID, liveTasksOf, trainingTasksOf } from './trainingTasks'
import type {
  AgentDraftOverride,
  AgentId,
  I18nParams,
  MandatePayload,
  TrainingConversation,
  TrainingTask,
  TranslationKey,
} from '../types'

export type { AgentDraftOverride } from '../types'

export interface CompareRunItem {
  id: string
  no: string
  label: string
  labelKey?: TranslationKey
  labelParams?: I18nParams
  variableChanged: string
  variableChangedKey?: TranslationKey
  variableChangedParams?: I18nParams
  returnPct: number
  alphaPct: number
  maxDrawdownPct: number
  trades: number
  fees: number
  isCurrent?: boolean
  navSeries: number[]
  colorVar?: string
}

export const INITIAL_COMPARE_RUNS: CompareRunItem[] = [
  {
    id: 'run-a',
    no: '№ 0042',
    label: 'Run A · 当前基线（事件驱动 · 均衡）',
    labelKey: 'compare.runA.label',
    variableChanged: '基线版本（单票上限 25% · 止损 -5%）',
    variableChangedKey: 'compare.runA.variable',
    returnPct: 3.76,
    alphaPct: 4.52,
    maxDrawdownPct: -1.18,
    trades: 5,
    fees: 207,
    isCurrent: true,
    navSeries: NAV_SERIES,
    colorVar: '--chart-agent',
  },
  {
    id: 'run-b',
    no: '№ 0041',
    label: 'Run B · 同口径对照（仅改止损线）',
    labelKey: 'compare.runB.label',
    variableChanged: '单一改动：止损阈值 -5% → -3%（同区间/资金/池）',
    variableChangedKey: 'compare.runB.variable',
    returnPct: 2.42,
    alphaPct: 3.18,
    maxDrawdownPct: -0.74,
    trades: 7,
    fees: 268,
    navSeries: RUN_B_NAV_SERIES,
    colorVar: '--warn',
  },
]

const VARIANT_COLORS = ['--accent', '--lime-dim', '--up'] as const

export type DayFlowStage = 'idle' | 'researching' | 'awaiting_open' | 'settling_close'

export interface TrainingStoreState {
  records: TrainingRecord[]
  draftAgent: AgentId
  draftOverrides: Partial<Record<AgentId, AgentDraftOverride>>
  compareRuns: CompareRunItem[]
  taskId: string
  convId: string
  liveTaskId: string
  liveConvId: string
  replayDate: string | null
  isPlaying: boolean
  /** 盘前流式研究演示进度（null 表示全部展示，1..N 表示逐条流式展开） */
  demoRevealCount: number | null
  dayFlowStage: DayFlowStage
  hasPlayedIntroFlow: boolean
  timelineExpanded: boolean
  setDraftAgent: (id: AgentId) => void
  saveAgentDraft: (id: AgentId, patch: Partial<AgentDraftOverride>) => void
  issueMandate: (mandate: Omit<MandatePayload, 'no'>) => MandatePayload
  addCompareVariant: (variant: Omit<CompareRunItem, 'id' | 'no' | 'navSeries'>) => void
  selectTask: (taskId: string) => void
  selectConversation: (taskId: string, convId: string) => void
  selectLiveTask: (taskId: string) => void
  selectLiveConversation: (taskId: string, convId: string) => void
  setReplayDate: (date: string | null) => void
  setIsPlaying: (playing: boolean) => void
  startPreMarketFlow: () => void
  advancePreMarketReveal: (totalEvents: number) => void
  skipPreMarketFlow: () => void
  setDayFlowStage: (stage: DayFlowStage) => void
  setTimelineExpanded: (expanded: boolean) => void
  toggleTimelineExpanded: () => void
  resetTrainingDemo: () => void
}

export interface TrainingCtxValue {
  /** 委托台账列表（支持真实新增 № 0043） */
  records: TrainingRecord[]
  /** 下一个可用委托号 */
  nextMandateNo: string
  /** Step 1 选中的预选 Agent，带入 Step 2 委托单 */
  draftAgent: AgentId
  draftOverrides: Partial<Record<AgentId, AgentDraftOverride>>
  setDraftAgent: (id: AgentId) => void
  saveAgentDraft: (id: AgentId, patch: Partial<AgentDraftOverride>) => void
  /** 开具新委托单：写入台账并同步到历史训练场状态机 */
  issueMandate: (mandate: Omit<MandatePayload, 'no'>) => MandatePayload
  /** 同口径对照运行列表（Step 4 复盘页展示 & 单变量重跑追加） */
  compareRuns: CompareRunItem[]
  addCompareVariant: (variant: Omit<CompareRunItem, 'id' | 'no' | 'navSeries'>) => void

  /** 历史训练场单日时间轴回溯与当日流式演示状态 */
  replayDate: string | null
  isPlaying: boolean
  demoRevealCount: number | null
  dayFlowStage: DayFlowStage
  hasPlayedIntroFlow: boolean
  timelineExpanded: boolean
  setReplayDate: (date: string | null) => void
  setIsPlaying: (playing: boolean) => void
  startPreMarketFlow: () => void
  advancePreMarketReveal: (totalEvents: number) => void
  skipPreMarketFlow: () => void
  setDayFlowStage: (stage: DayFlowStage) => void
  setTimelineExpanded: (expanded: boolean) => void
  toggleTimelineExpanded: () => void
  resetTrainingDemo: () => void

  /** 历史训练场：全部任务（当前运行 + 冻结档案） */
  tasks: TrainingTask[]
  current: TrainingTask
  conversation: TrainingConversation
  selectTask: (taskId: string) => void
  selectConversation: (taskId: string, convId: string) => void

  /** 实战工作台：账户与归档列表 */
  liveTasks: TrainingTask[]
  liveCurrent: TrainingTask
  liveConversation: TrainingConversation
  selectLiveTask: (taskId: string) => void
  selectLiveConversation: (taskId: string, convId: string) => void
}

function nextMandateNoOf(records: TrainingRecord[]): string {
  const nextMandateSeq = 42 + (records.length - TRAINING_SEED.length) + 1
  return `№ ${String(nextMandateSeq).padStart(4, '0')}`
}

export const useTrainingStore = create<TrainingStoreState>((set, get) => ({
  records: TRAINING_SEED,
  draftAgent: 'native',
  draftOverrides: {},
  compareRuns: INITIAL_COMPARE_RUNS,
  taskId: LIVE_TASK_ID,
  convId: '',
  liveTaskId: LIVE_WORKSPACE_ID,
  liveConvId: '',
  replayDate: null,
  isPlaying: false,
  demoRevealCount: null,
  dayFlowStage: 'idle',
  hasPlayedIntroFlow: false,
  timelineExpanded: false,

  setDraftAgent: (id: AgentId) => {
    set({ draftAgent: id })
  },

  saveAgentDraft: (id: AgentId, patch: Partial<AgentDraftOverride>) => {
    set((prev) => ({
      draftOverrides: {
        ...prev.draftOverrides,
        [id]: {
          ...prev.draftOverrides[id],
          ...patch,
        },
      },
    }))
  },

  issueMandate: (draft: Omit<MandatePayload, 'no'>): MandatePayload => {
    const no = nextMandateNoOf(get().records)
    const mandate: MandatePayload = { ...draft, no }
    const newRec: TrainingRecord = {
      id: 'trn_' + no.replace(/\D/g, ''),
      no,
      title: mandate.title,
      titleParams: {
        range: `${mandate.from.slice(5)}~${mandate.to.slice(5)}`,
        universeId: mandate.universeId,
        count: mandate.team.length,
      },
      team: mandate.team,
      from: mandate.from,
      to: mandate.to,
      day: Math.min(17, mandate.days),
      days: mandate.days,
      universe: mandate.universeLabel,
      universeId: mandate.universeId,
      status: 'running',
    }
    set((prev) => ({
      records: [
        newRec,
        ...prev.records.map((r) =>
          r.status === 'running' ? { ...r, status: 'done' as const, result: r.result ?? '+3.76%' } : r,
        ),
      ],
      taskId: LIVE_TASK_ID,
      replayDate: null,
      isPlaying: false,
      demoRevealCount: 1,
      dayFlowStage: 'researching',
      hasPlayedIntroFlow: true,
      timelineExpanded: false,
    }))
    useRunStore.getState().applyMandate(mandate, 'training')
    return mandate
  },

  addCompareVariant: (variant: Omit<CompareRunItem, 'id' | 'no' | 'navSeries'>) => {
    set((prev) => {
      const seq = 42 + prev.compareRuns.length
      const extraIndex = Math.max(0, prev.compareRuns.length - 2)
      const colorVar = VARIANT_COLORS[extraIndex % VARIANT_COLORS.length]
      return {
        compareRuns: [
          ...prev.compareRuns,
          {
            ...variant,
            id: 'run-' + (prev.compareRuns.length + 1),
            no: `№ ${String(seq).padStart(4, '0')}`,
            navSeries: synthesizeVariantNav(variant.returnPct, variant.maxDrawdownPct),
            colorVar,
          },
        ],
      }
    })
  },

  selectTask: (id: string) => {
    const tasks = trainingTasksOf(useRunStore.getState().training)
    const next = tasks.find((task) => task.id === id)
    set({
      taskId: id,
      convId: next?.conversations[0]?.id ?? '',
      replayDate: null,
      isPlaying: false,
      demoRevealCount: null,
      dayFlowStage: 'idle',
    })
  },

  selectConversation: (id: string, next: string) => {
    set({ taskId: id, convId: next })
  },

  selectLiveTask: (id: string) => {
    const liveTasks = liveTasksOf(useRunStore.getState().live)
    const next = liveTasks.find((task) => task.id === id)
    set({
      liveTaskId: id,
      liveConvId: next?.conversations[0]?.id ?? '',
    })
  },

  selectLiveConversation: (id: string, next: string) => {
    set({ liveTaskId: id, liveConvId: next })
  },

  setReplayDate: (date: string | null) => {
    set((prev) => ({
      replayDate: date,
      timelineExpanded: date !== null ? true : prev.timelineExpanded,
      demoRevealCount: date !== null ? null : prev.demoRevealCount,
      dayFlowStage: date !== null ? 'idle' : prev.dayFlowStage,
    }))
  },

  setIsPlaying: (playing: boolean) => {
    set((prev) => ({
      isPlaying: playing,
      timelineExpanded: playing ? true : prev.timelineExpanded,
      demoRevealCount: playing ? null : prev.demoRevealCount,
      dayFlowStage: playing ? 'idle' : prev.dayFlowStage,
    }))
  },

  startPreMarketFlow: () => {
    set({
      taskId: LIVE_TASK_ID,
      replayDate: null,
      isPlaying: false,
      demoRevealCount: 1,
      dayFlowStage: 'researching',
      hasPlayedIntroFlow: true,
    })
  },

  advancePreMarketReveal: (totalEvents: number) => {
    set((prev) => {
      if (prev.dayFlowStage !== 'researching' || prev.demoRevealCount === null) return prev
      const next = prev.demoRevealCount + 1
      if (next >= totalEvents) {
        return { demoRevealCount: null, dayFlowStage: 'idle' }
      }
      return { demoRevealCount: next }
    })
  },

  skipPreMarketFlow: () => {
    set({
      demoRevealCount: null,
      dayFlowStage: 'idle',
      hasPlayedIntroFlow: true,
    })
  },

  setDayFlowStage: (stage: DayFlowStage) => {
    set({ dayFlowStage: stage })
  },

  setTimelineExpanded: (expanded: boolean) => {
    set({ timelineExpanded: expanded })
  },

  toggleTimelineExpanded: () => {
    set((prev) => ({ timelineExpanded: !prev.timelineExpanded }))
  },

  resetTrainingDemo: () => {
    set({
      records: TRAINING_SEED,
      draftAgent: 'native',
      draftOverrides: {},
      compareRuns: INITIAL_COMPARE_RUNS,
      taskId: LIVE_TASK_ID,
      convId: '',
      liveTaskId: LIVE_WORKSPACE_ID,
      liveConvId: '',
      replayDate: null,
      isPlaying: false,
      demoRevealCount: null,
      dayFlowStage: 'idle',
      hasPlayedIntroFlow: false,
      timelineExpanded: false,
    })
    useRunStore.getState().resetDemo()
    useToastStore.getState().notifyKey('toasts.demoReset', 'success')
  },
}))

export function useTraining(): TrainingCtxValue {
  const trainingState = useRunStore((s) => s.training)
  const liveState = useRunStore((s) => s.live)
  const {
    records,
    draftAgent,
    draftOverrides,
    compareRuns,
    taskId,
    convId,
    liveTaskId,
    liveConvId,
    replayDate,
    isPlaying,
    demoRevealCount,
    dayFlowStage,
    hasPlayedIntroFlow,
    timelineExpanded,
    setDraftAgent,
    saveAgentDraft,
    issueMandate,
    addCompareVariant,
    selectTask,
    selectConversation,
    selectLiveTask,
    selectLiveConversation,
    setReplayDate,
    setIsPlaying,
    startPreMarketFlow,
    advancePreMarketReveal,
    skipPreMarketFlow,
    setDayFlowStage,
    setTimelineExpanded,
    toggleTimelineExpanded,
    resetTrainingDemo,
  } = useTrainingStore(
    useShallow((s) => ({
      records: s.records,
      draftAgent: s.draftAgent,
      draftOverrides: s.draftOverrides,
      compareRuns: s.compareRuns,
      taskId: s.taskId,
      convId: s.convId,
      liveTaskId: s.liveTaskId,
      liveConvId: s.liveConvId,
      replayDate: s.replayDate,
      isPlaying: s.isPlaying,
      demoRevealCount: s.demoRevealCount,
      dayFlowStage: s.dayFlowStage,
      hasPlayedIntroFlow: s.hasPlayedIntroFlow,
      timelineExpanded: s.timelineExpanded,
      setDraftAgent: s.setDraftAgent,
      saveAgentDraft: s.saveAgentDraft,
      issueMandate: s.issueMandate,
      addCompareVariant: s.addCompareVariant,
      selectTask: s.selectTask,
      selectConversation: s.selectConversation,
      selectLiveTask: s.selectLiveTask,
      selectLiveConversation: s.selectLiveConversation,
      setReplayDate: s.setReplayDate,
      setIsPlaying: s.setIsPlaying,
      startPreMarketFlow: s.startPreMarketFlow,
      advancePreMarketReveal: s.advancePreMarketReveal,
      skipPreMarketFlow: s.skipPreMarketFlow,
      setDayFlowStage: s.setDayFlowStage,
      setTimelineExpanded: s.setTimelineExpanded,
      toggleTimelineExpanded: s.toggleTimelineExpanded,
      resetTrainingDemo: s.resetTrainingDemo,
    })),
  )

  const tasks = useMemo(() => trainingTasksOf(trainingState), [trainingState])
  const liveTasks = useMemo(() => liveTasksOf(liveState), [liveState])

  const nextMandateNo = useMemo(() => nextMandateNoOf(records), [records])

  const current = useMemo(
    () => tasks.find((task) => task.id === taskId) ?? tasks[0],
    [tasks, taskId],
  )
  const conversation = useMemo(
    () => current.conversations.find((item) => item.id === convId) ?? current.conversations[0],
    [current, convId],
  )

  const liveCurrent = useMemo(
    () => liveTasks.find((task) => task.id === liveTaskId) ?? liveTasks[0],
    [liveTasks, liveTaskId],
  )
  const liveConversation = useMemo(
    () => liveCurrent.conversations.find((item) => item.id === liveConvId) ?? liveCurrent.conversations[0],
    [liveCurrent, liveConvId],
  )

  return useMemo<TrainingCtxValue>(
    () => ({
      records,
      nextMandateNo,
      draftAgent,
      draftOverrides,
      setDraftAgent,
      saveAgentDraft,
      issueMandate,
      compareRuns,
      addCompareVariant,
      replayDate,
      isPlaying,
      demoRevealCount,
      dayFlowStage,
      hasPlayedIntroFlow,
      timelineExpanded,
      setReplayDate,
      setIsPlaying,
      startPreMarketFlow,
      advancePreMarketReveal,
      skipPreMarketFlow,
      setDayFlowStage,
      setTimelineExpanded,
      toggleTimelineExpanded,
      resetTrainingDemo,
      tasks,
      current,
      conversation,
      selectTask,
      selectConversation,
      liveTasks,
      liveCurrent,
      liveConversation,
      selectLiveTask,
      selectLiveConversation,
    }),
    [
      records,
      nextMandateNo,
      draftAgent,
      draftOverrides,
      setDraftAgent,
      saveAgentDraft,
      issueMandate,
      compareRuns,
      addCompareVariant,
      replayDate,
      isPlaying,
      demoRevealCount,
      dayFlowStage,
      hasPlayedIntroFlow,
      timelineExpanded,
      setReplayDate,
      setIsPlaying,
      startPreMarketFlow,
      advancePreMarketReveal,
      skipPreMarketFlow,
      setDayFlowStage,
      setTimelineExpanded,
      toggleTimelineExpanded,
      resetTrainingDemo,
      tasks,
      current,
      conversation,
      selectTask,
      selectConversation,
      liveTasks,
      liveCurrent,
      liveConversation,
      selectLiveTask,
      selectLiveConversation,
    ],
  )
}

export function useActiveWorkbenchTask(): { task: TrainingTask; conversation: TrainingConversation } {
  const kind = useWorkspaceKind()
  const runState = useRunStore((s) => (kind === 'live' ? s.live : s.training))
  const { activeTaskId, activeConvId } = useTrainingStore(
    useShallow((s) =>
      kind === 'live'
        ? { activeTaskId: s.liveTaskId, activeConvId: s.liveConvId }
        : { activeTaskId: s.taskId, activeConvId: s.convId },
    ),
  )

  const tasks = useMemo(
    () => (kind === 'live' ? liveTasksOf(runState) : trainingTasksOf(runState)),
    [kind, runState],
  )
  const task = useMemo(
    () => tasks.find((item) => item.id === activeTaskId) ?? tasks[0],
    [tasks, activeTaskId],
  )
  const conversation = useMemo(
    () => task.conversations.find((item) => item.id === activeConvId) ?? task.conversations[0],
    [task, activeConvId],
  )

  return useMemo(() => ({ task, conversation }), [task, conversation])
}
