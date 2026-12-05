import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { buildTimelineSnapshots } from '../../data/timeline'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { useRun } from '../../store/RunProvider'
import { useTraining } from '../../store/TrainingProvider'
import type { TrainingTask } from '../../types'
import { AssistantSheet } from './AssistantSheet'
import { ConversationPane } from './ConversationPane'
import { MobileTaskView } from './MobileTaskView'
import { WorkbenchPane } from './WorkbenchPane'

const assistantInHistory = (): boolean =>
  Boolean((window.history.state as Record<string, unknown> | null)?.ooAssistant)

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 工作台共用布局 —— 历史训练场与实战工作台共享同一套两栏/移动端自适应骨架。
 *
 * 历史训练场支持：
 * 1. 进场盘前流式研究动画（行情快照 → 工具调用 → 分析 → 提案）；
 * 2. 批准/拒绝后自动串联 09:30 开盘撮合与 15:00 收盘结算（无需手点三步）；
 * 3. 可折叠的 20 日单日时间轴回溯，并通过 ?as=YYYY-MM-DD 与 URL 双向同步。
 */
export function BenchLayout({ task, srTitle }: { task: TrainingTask; srTitle: string }) {
  const wide = useMediaQuery('(min-width: 1024px)')
  const { state, actions } = useRun()
  const {
    replayDate,
    isPlaying,
    demoRevealCount,
    dayFlowStage,
    hasPlayedIntroFlow,
    setReplayDate,
    setIsPlaying,
    startPreMarketFlow,
    advancePreMarketReveal,
    skipPreMarketFlow,
    setDayFlowStage,
  } = useTraining()
  const [searchParams, setSearchParams] = useSearchParams()
  const [assistantOpen, setAssistantOpen] = useState(assistantInHistory)
  const fabRef = useRef<HTMLButtonElement>(null)

  const isTrainingLive = state.kind === 'training' && task.live
  const snapshots = useMemo(() => (isTrainingLive ? buildTimelineSnapshots(state) : []), [isTrainingLive, state])
  const liveDay = state.day ?? 17
  const asParam = searchParams.get('as')

  // 首次进入历史训练场（非回溯态且待审批）：自动播放一次盘前流式研究演示动画
  useEffect(() => {
    if (!isTrainingLive || hasPlayedIntroFlow || asParam || replayDate) return
    if (state.proposal.status !== 'pending' || (state.phase ?? 'pre_market') !== 'pre_market') {
      skipPreMarketFlow()
      return
    }
    if (prefersReducedMotion()) {
      skipPreMarketFlow()
      return
    }
    startPreMarketFlow()
  }, [
    isTrainingLive,
    hasPlayedIntroFlow,
    asParam,
    replayDate,
    state.proposal.status,
    state.phase,
    startPreMarketFlow,
    skipPreMarketFlow,
  ])

  // 盘前研究流式逐条展开定时器（参考 TradingAgents / TradeRank 透明决策流）
  useEffect(() => {
    if (!isTrainingLive || replayDate || dayFlowStage !== 'researching' || demoRevealCount === null) return
    const total = state.events.length
    if (demoRevealCount >= total) {
      skipPreMarketFlow()
      return
    }
    const timer = window.setTimeout(() => {
      advancePreMarketReveal(total)
    }, 820)
    return () => window.clearTimeout(timer)
  }, [
    isTrainingLive,
    replayDate,
    dayFlowStage,
    demoRevealCount,
    state.events.length,
    advancePreMarketReveal,
    skipPreMarketFlow,
  ])

  // 批准/拒绝后自动贯通：提交（资产不变 1.1s）→ 09:30 开盘撮合（1.3s）→ 15:00 收盘结算
  useEffect(() => {
    if (!isTrainingLive || replayDate || state.status !== 'active') return
    const phase = state.phase ?? 'pre_market'
    const status = state.proposal.status
    const reduced = prefersReducedMotion()

    if (status === 'submitted' && phase === 'pre_market') {
      if (dayFlowStage !== 'awaiting_open') setDayFlowStage('awaiting_open')
      const timer = window.setTimeout(() => {
        actions.match()
      }, reduced ? 240 : 1100)
      return () => window.clearTimeout(timer)
    }

    if (status === 'rejected' && phase === 'pre_market') {
      if (dayFlowStage !== 'awaiting_open') setDayFlowStage('awaiting_open')
      const timer = window.setTimeout(() => {
        actions.observeOpen()
      }, reduced ? 240 : 950)
      return () => window.clearTimeout(timer)
    }

    if ((status === 'filled' || status === 'rejected') && phase === 'open_match') {
      if (dayFlowStage !== 'settling_close') setDayFlowStage('settling_close')
      const timer = window.setTimeout(() => {
        actions.advanceClose()
        setDayFlowStage('idle')
      }, reduced ? 240 : 1350)
      return () => window.clearTimeout(timer)
    }

    if (phase === 'close_settle' && (dayFlowStage === 'awaiting_open' || dayFlowStage === 'settling_close')) {
      setDayFlowStage('idle')
    }
  }, [isTrainingLive, replayDate, state.status, state.phase, state.proposal.status, dayFlowStage, setDayFlowStage, actions])

  // 从外部跳转（如复盘交易明细 ?as=2024-04-18）同步初始回溯日期（仅在 URL 参数变化时触发）
  const appliedAsRef = useRef<string | null>(null)
  useEffect(() => {
    if (!isTrainingLive) return
    if (!asParam) {
      appliedAsRef.current = null
      return
    }
    if (appliedAsRef.current === asParam) return
    const target = snapshots.find((s) => s.date === asParam && s.kind !== 'future')
    if (!target) return
    appliedAsRef.current = asParam
    setIsPlaying(false)
    setReplayDate(target.index === liveDay ? null : target.date)
  }, [asParam, isTrainingLive, liveDay, setIsPlaying, setReplayDate, snapshots])

  const selectReplayDate = useCallback(
    (date: string | null) => {
      setIsPlaying(false)
      setReplayDate(date)
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (date) {
            next.set('as', date)
          } else {
            next.delete('as')
          }
          return next
        },
        { replace: true },
      )
    },
    [setIsPlaying, setReplayDate, setSearchParams],
  )

  const replaySnapshot = useMemo(() => {
    if (!isTrainingLive || !replayDate) return null
    return snapshots.find((s) => s.date === replayDate && s.kind !== 'future') ?? null
  }, [isTrainingLive, replayDate, snapshots])

  const selectedDay = replaySnapshot ? replaySnapshot.index : liveDay

  const togglePlay = useCallback(() => {
    if (!isTrainingLive || snapshots.length === 0) return
    if (isPlaying) {
      setIsPlaying(false)
      return
    }
    if (searchParams.has('as')) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('as')
          return next
        },
        { replace: true },
      )
    }
    if (selectedDay >= liveDay) {
      setReplayDate(snapshots[0].date)
    }
    setIsPlaying(true)
  }, [isPlaying, isTrainingLive, liveDay, searchParams, selectedDay, setIsPlaying, setReplayDate, setSearchParams, snapshots])

  useEffect(() => {
    if (!isTrainingLive || !isPlaying) return
    const id = window.setInterval(() => {
      const nextIdx = selectedDay + 1
      if (nextIdx >= liveDay) {
        setIsPlaying(false)
        setReplayDate(null)
        return
      }
      const nextSnap = snapshots.find((s) => s.index === nextIdx && s.kind !== 'future')
      if (nextSnap) {
        setReplayDate(nextSnap.date)
      } else {
        setIsPlaying(false)
      }
    }, 1400)
    return () => window.clearInterval(id)
  }, [isPlaying, isTrainingLive, liveDay, selectedDay, setIsPlaying, setReplayDate, snapshots])

  const openAssistant = useCallback(() => {
    setAssistantOpen(true)
    if (assistantInHistory()) return
    window.history.pushState({ ...window.history.state, ooAssistant: true }, '')
  }, [])

  const closeAssistant = useCallback(() => {
    setAssistantOpen(false)
    if (assistantInHistory()) window.history.back()
  }, [])

  useEffect(() => {
    const sync = () => setAssistantOpen(assistantInHistory())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  return (
    <>
      <h1 className="sr-only">{srTitle}</h1>

      {wide ? (
        <div className="bench-grid">
          <ConversationPane
            className="bench-conv"
            replaySnapshot={replaySnapshot}
            onExitReplay={() => selectReplayDate(null)}
            tourTargetId={isTrainingLive ? 'training-trace' : undefined}
          />
          <WorkbenchPane
            task={task}
            className="bench-work"
            snapshots={snapshots}
            replaySnapshot={replaySnapshot}
            isPlaying={isPlaying}
            onSelectDate={selectReplayDate}
            onTogglePlay={togglePlay}
          />
        </div>
      ) : (
        <MobileTaskView
          task={task}
          assistantOpen={assistantOpen}
          onOpenAssistant={openAssistant}
          fabRef={fabRef}
          snapshots={snapshots}
          replaySnapshot={replaySnapshot}
          isPlaying={isPlaying}
          onSelectDate={selectReplayDate}
          onTogglePlay={togglePlay}
        />
      )}

      <AssistantSheet
        open={assistantOpen}
        onClose={closeAssistant}
        returnFocusRef={fabRef}
        replaySnapshot={replaySnapshot}
        onExitReplay={() => selectReplayDate(null)}
      />
    </>
  )
}
