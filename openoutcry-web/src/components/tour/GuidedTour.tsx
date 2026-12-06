import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Circle,
  Compass,
  Crosshair,
  FileSearch,
  GitCompare,
  Maximize2,
  Minimize2,
  Play,
  PlugZap,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'

import { cn } from '../../lib/utils'
import { useDialogStore } from '../../store/DialogProvider'
import { useRunStore } from '../../store/RunProvider'
import { TOUR_STEPS, useTourStore } from '../../store/TourProvider'
import { useTrainingStore } from '../../store/TrainingProvider'
import { LIVE_TASK_ID, LIVE_WORKSPACE_ID } from '../../store/trainingTasks'
import { Button } from '../ui/Button'

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const PAD = 8
const VIEW_MARGIN = 12
const CARD_MAX_W = 416
const CARD_EST_H = 290

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 非阻断互动导览（Interactive Guided Tour & Presenter Dock）：
 * 1. 全页面点击穿透，绝不因点击页面空白或高亮区而退出，仅支持显式关闭；
 * 2. 展开卡片 ↔ 底部紧凑遥控条一键切换（支持 ?tour=1&dock=1），打开二级弹窗时自动避让；
 * 3. 历史训练场允许自由切换交易日、自动播放与左栏归档场景，并附带快捷演示动作胶囊。
 */
export function GuidedTour() {
  const {
    active,
    stepIndex,
    dockMode,
    seen,
    nudgeDismissed,
    start,
    goTo,
    next,
    prev,
    toggleDockMode,
    skip,
    finish,
    dismissNudge,
  } = useTourStore()
  const dialogKind = useDialogStore((s) => s.dialog.kind)
  const {
    trainingAgent,
    trainingProposalStatus,
    trainingPhase,
    liveProposalStatus,
  } = useRunStore(
    useShallow((s) => ({
      trainingAgent: s.training.agent,
      trainingProposalStatus: s.training.proposal.status,
      trainingPhase: s.training.phase ?? 'pre_market',
      liveProposalStatus: s.live.proposal.status,
    })),
  )
  const { taskId, replayDate, isPlaying, dayFlowStage, timelineExpanded } = useTrainingStore(
    useShallow((s) => ({
      taskId: s.taskId,
      replayDate: s.replayDate,
      isPlaying: s.isPlaying,
      dayFlowStage: s.dayFlowStage,
      timelineExpanded: s.timelineExpanded,
    })),
  )
  const { pathname } = useLocation()
  const pathnameRef = useRef(pathname)
  const prevPathRef = useRef(pathname)
  const tourNavTargetRef = useRef<string | null>(null)
  useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])
  const navigate = useNavigate()
  const { t } = useTranslation()
  const maskId = 'tour-mask-' + useId().replace(/:/g, '')

  const [nudgeVisible, setNudgeVisible] = useState(false)
  const [targetRect, setTargetRect] = useState<Rect | null>(null)
  const [cardHeight, setCardHeight] = useState(CARD_EST_H)
  const cardRef = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }))

  // 未触发新手教程的首次用户：2s 后展示轻量可关闭提示气泡
  useEffect(() => {
    if (active || seen || nudgeDismissed || dialogKind !== 'none') {
      // eslint-disable-next-line react/set-state-in-effect
      setNudgeVisible(false)
      return
    }
    const timer = window.setTimeout(() => setNudgeVisible(true), 2000)
    return () => window.clearTimeout(timer)
  }, [active, seen, nudgeDismissed, dialogKind])

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]
  const isLast = stepIndex >= TOUR_STEPS.length - 1
  const hasDialog = dialogKind !== 'none'
  const effectiveDock = dockMode || hasDialog
  const offRoute = pathname !== step.route
  const isTrainingStep = step.route === '/training'
  const onArchiveTask = isTrainingStep && taskId !== LIVE_TASK_ID

  // 第 3 步（历史训练场）页内自动随动：盘前研究流亮左栏 → 出提案后切亮右栏审批卡 → 回溯历史日时亮时间轴
  const activeSelector =
    step.id === 'training'
      ? timelineExpanded && (replayDate !== null || isPlaying)
        ? '[data-tour="training-timeline"]'
        : dayFlowStage === 'researching'
          ? '[data-tour="training-trace"]'
          : '[data-tour="training-proposal"]'
      : step.targetSelector
  const activePlacement =
    step.id === 'training'
      ? timelineExpanded && (replayDate !== null || isPlaying)
        ? 'bottom'
        : dayFlowStage === 'researching'
          ? 'right'
          : 'bottom'
      : step.placement

  // 仅在激活或切换步骤时自动对齐路由与必要前置态，不在步骤内强行打断用户自由探索
  useEffect(() => {
    if (!active) return
    const trainingStore = useTrainingStore.getState()

    if (step.id === 'training') {
      if (trainingStore.taskId !== LIVE_TASK_ID) {
        trainingStore.selectTask(LIVE_TASK_ID)
      }
      if (trainingStore.isPlaying) trainingStore.setIsPlaying(false)
    } else if (step.id === 'live' && trainingStore.liveTaskId !== LIVE_WORKSPACE_ID) {
      trainingStore.selectLiveTask(LIVE_WORKSPACE_ID)
    }

    if (pathnameRef.current !== step.route) {
      tourNavTargetRef.current = step.route
      navigate(step.route)
    }
  }, [active, stepIndex, step.id, step.route, navigate])

  // 路由双向自动跟随：用户点击主流程按钮或侧栏切换到 5 个主页面之一时，导览自动同步对应步骤
  useEffect(() => {
    const prevPath = prevPathRef.current
    prevPathRef.current = pathname

    if (!active) {
      tourNavTargetRef.current = null
      return
    }
    if (tourNavTargetRef.current === pathname) {
      tourNavTargetRef.current = null
      return
    }
    if (prevPath === pathname || pathname === step.route) return

    const matchingIdx = TOUR_STEPS.findIndex((item) => item.route === pathname)
    if (matchingIdx >= 0 && matchingIdx !== stepIndex) {
      goTo(matchingIdx)
    }
  }, [active, pathname, stepIndex, step.route, goTo])

  // 实测展开气泡高度，避免长英文或窄屏时底部裁切
  useLayoutEffect(() => {
    if (!active || effectiveDock || !cardRef.current) return
    const h = Math.ceil(cardRef.current.getBoundingClientRect().height)
    if (h > 40 && Math.abs(h - cardHeight) > 2) {
      setCardHeight(h)
    }
  }, [
    active,
    effectiveDock,
    stepIndex,
    viewport.w,
    cardHeight,
    onArchiveTask,
    offRoute,
    replayDate,
    isPlaying,
    trainingProposalStatus,
    trainingPhase,
    liveProposalStatus,
  ])

  const measureTarget = useCallback(() => {
    if (!active || pathname !== step.route) {
      setTargetRect(null)
      return false
    }
    const el = document.querySelector(activeSelector)
    if (!el) {
      setTargetRect(null)
      return false
    }
    const rect = el.getBoundingClientRect()
    if (rect.width < 4 || rect.height < 4) {
      setTargetRect(null)
      return false
    }

    const vw = window.innerWidth
    const vh = window.innerHeight
    setViewport({ w: vw, h: vh })

    const top = Math.max(4, rect.top - PAD)
    const left = Math.max(4, rect.left - PAD)
    const right = Math.min(vw - 4, rect.right + PAD)
    const bottom = Math.min(vh - 4, rect.bottom + PAD)

    setTargetRect({
      top,
      left,
      width: Math.max(24, right - left),
      height: Math.max(24, bottom - top),
    })
    return true
  }, [active, pathname, step.route, activeSelector])

  // 定位并跟踪目标元素矩形（当切换任务/回溯/页内状态变化导致 DOM 变化时实时重测）
  useLayoutEffect(() => {
    if (!active || pathname !== step.route) {
      // eslint-disable-next-line react/set-state-in-effect
      setTargetRect(null)
      return
    }

    let attempts = 0
    let raf = 0
    let ro: ResizeObserver | null = null

    const tryAttach = () => {
      const el = document.querySelector(activeSelector)
      if (el) {
        if (!hasDialog) {
          el.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'nearest',
            inline: 'nearest',
          })
        }
        measureTarget()
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver(() => measureTarget())
          ro.observe(el)
        }
        return
      }
      if (attempts < 20) {
        attempts += 1
        raf = requestAnimationFrame(tryAttach)
      } else {
        setTargetRect(null)
      }
    }

    raf = requestAnimationFrame(tryAttach)
    const onReflow = () => measureTarget()
    window.addEventListener('resize', onReflow)
    window.addEventListener('scroll', onReflow, true)

    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener('resize', onReflow)
      window.removeEventListener('scroll', onReflow, true)
    }
  }, [active, pathname, step.route, activeSelector, taskId, replayDate, hasDialog, measureTarget])

  // 无冲突快捷键：Alt + ← / → 切换导览步（不抢占裸方向键与 Esc）
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      if (!e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, next, prev])

  const locateCurrentStep = useCallback(() => {
    const store = useTrainingStore.getState()
    if (step.route === '/training' && store.taskId !== LIVE_TASK_ID) {
      store.selectTask(LIVE_TASK_ID)
    } else if (step.route === '/live' && store.liveTaskId !== LIVE_WORKSPACE_ID) {
      store.selectLiveTask(LIVE_WORKSPACE_ID)
    }
    if (pathnameRef.current !== step.route) {
      tourNavTargetRef.current = step.route
      navigate(step.route)
    } else {
      measureTarget()
    }
  }, [step.route, navigate, measureTarget])

  const resetDemoInPlace = useCallback(() => {
    useTrainingStore.getState().resetTrainingDemo()
  }, [])

  if (!active) {
    if (!nudgeVisible) return null
    return (
      <div className="tour-nudge-pill" role="status" aria-live="polite">
        <Compass size={16} aria-hidden className="shrink-0 text-[var(--lime)]" />
        <span className="tour-nudge-text">{t('tour.nudgeText')}</span>
        <button type="button" className="tour-nudge-start" onClick={() => start(0)}>
          {t('tour.nudgeStart')}
        </button>
        <button
          type="button"
          className="tour-nudge-dismiss"
          onClick={dismissNudge}
          aria-label={t('tour.nudgeDismissAria')}
        >
          <X size={15} aria-hidden />
        </button>
      </div>
    )
  }

  // 计算展开卡片安全停靠坐标（目标不可见时优雅停靠右下角，不居中挡视线）
  const cardW = Math.min(CARD_MAX_W, viewport.w - VIEW_MARGIN * 2)
  const cardH = Math.min(cardHeight, viewport.h - VIEW_MARGIN * 2)
  let cardX = Math.max(VIEW_MARGIN, viewport.w - cardW - VIEW_MARGIN - 8)
  let cardY = Math.max(VIEW_MARGIN, viewport.h - cardH - VIEW_MARGIN - 8)

  if (targetRect) {
    const spaceBelow = viewport.h - (targetRect.top + targetRect.height)
    const spaceAbove = targetRect.top
    const spaceRight = viewport.w - (targetRect.left + targetRect.width)

    if (activePlacement === 'right' && spaceRight >= cardW + 24 && viewport.w >= 1024) {
      cardX = targetRect.left + targetRect.width + 14
      cardY = clamp(targetRect.top + 12, VIEW_MARGIN, viewport.h - cardH - VIEW_MARGIN)
    } else if (activePlacement === 'top' && spaceAbove >= cardH + 16) {
      cardX = clamp(targetRect.left, VIEW_MARGIN, viewport.w - cardW - VIEW_MARGIN)
      cardY = Math.max(VIEW_MARGIN, targetRect.top - cardH - 14)
    } else if (spaceBelow >= cardH + 16) {
      cardX = clamp(targetRect.left, VIEW_MARGIN, viewport.w - cardW - VIEW_MARGIN)
      cardY = targetRect.top + targetRect.height + 14
    } else if (spaceAbove >= cardH + 16) {
      cardX = clamp(targetRect.left, VIEW_MARGIN, viewport.w - cardW - VIEW_MARGIN)
      cardY = Math.max(VIEW_MARGIN, targetRect.top - cardH - 14)
    } else {
      cardX = clamp(viewport.w - cardW - VIEW_MARGIN - 8, VIEW_MARGIN, viewport.w - cardW - VIEW_MARGIN)
      cardY = clamp(viewport.h - cardH - VIEW_MARGIN - 8, VIEW_MARGIN, viewport.h - cardH - VIEW_MARGIN)
    }
  }

  const showBackdrop = !effectiveDock && Boolean(targetRect)
  const showRing = !hasDialog && Boolean(targetRect)

  const stepDots = (
    <div className="tour-step-dots" role="tablist" aria-label={t('tour.stepsAria')}>
      {TOUR_STEPS.map((item, idx) => {
        const current = idx === stepIndex
        const label = t(item.shortLabelKey)
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={current}
            aria-label={`${idx + 1}/${TOUR_STEPS.length} ${label}`}
            title={`${idx + 1}. ${label}`}
            onClick={() => goTo(idx)}
            className={cn('tour-step-dot', current && 'tour-step-dot--active')}
          />
        )
      })}
    </div>
  )

  return (
    <>
      {showBackdrop && targetRect ? (
        <svg
          className="tour-backdrop"
          viewBox={`0 0 ${viewport.w} ${viewport.h}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
              <rect
                x={targetRect.left}
                y={targetRect.top}
                width={targetRect.width}
                height={targetRect.height}
                rx="12"
                fill="black"
              />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width={viewport.w}
            height={viewport.h}
            className="tour-backdrop-fill"
            mask={`url(#${maskId})`}
          />
        </svg>
      ) : null}

      {showRing && targetRect ? (
        <div
          aria-hidden
          className={cn('tour-ring', dockMode && 'tour-ring--dock')}
          style={{
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
            transform: `translate3d(${targetRect.left}px, ${targetRect.top}px, 0)`,
          }}
        />
      ) : null}

      {effectiveDock ? (
        <div
          role="region"
          aria-label={t('tour.dialogAria')}
          className={cn('tour-dock', hasDialog && 'tour-dock--dialog')}
        >
          <div className="tour-dock-left">
            <span className="tour-dock-badge">
              {String(stepIndex + 1).padStart(2, '0')}/{String(TOUR_STEPS.length).padStart(2, '0')}
            </span>
            <span className="tour-dock-title">{t(step.shortLabelKey)}</span>
            {stepDots}
          </div>

          <div className="tour-dock-actions">
            {offRoute || onArchiveTask ? (
              <button type="button" className="tour-dock-chip" onClick={locateCurrentStep}>
                <Crosshair size={14} aria-hidden />
                <span>{onArchiveTask ? t('tour.backToMainRun') : t('tour.locateStep')}</span>
              </button>
            ) : null}

            <button
              type="button"
              className="tour-icon-btn"
              disabled={stepIndex === 0}
              onClick={prev}
              aria-label={t('tour.prev')}
              title={t('tour.prev')}
            >
              <ArrowLeft size={15} aria-hidden />
            </button>

            <Button type="button" size="xs" variant="solid" onClick={isLast ? finish : next}>
              <span>{isLast ? t('tour.finish') : t('tour.next')}</span>
              {!isLast ? <ArrowRight size={14} aria-hidden /> : null}
            </Button>

            {!hasDialog ? (
              <button
                type="button"
                className="tour-icon-btn"
                onClick={resetDemoInPlace}
                aria-label={t('tour.resetDemoAria')}
                title={t('tour.resetDemoAria')}
              >
                <RotateCcw size={14} aria-hidden />
              </button>
            ) : null}

            {!hasDialog ? (
              <button
                type="button"
                className="tour-icon-btn"
                onClick={toggleDockMode}
                aria-label={t('tour.expandAria')}
                title={t('tour.expandAria')}
              >
                <Maximize2 size={14} aria-hidden />
              </button>
            ) : null}

            <button
              type="button"
              className="tour-icon-btn"
              onClick={skip}
              aria-label={t('tour.skip')}
              title={t('tour.skip')}
            >
              <X size={15} aria-hidden />
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={cardRef}
          role="region"
          aria-label={t('tour.dialogAria')}
          className="tour-card"
          style={{
            transform: `translate3d(${Math.round(cardX)}px, ${Math.round(cardY)}px, 0)`,
          }}
        >
          <div key={step.id} className="tour-card-surface">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="tour-card-step">
                  {t('tour.stepCounter', { current: stepIndex + 1, total: TOUR_STEPS.length })}
                </span>
                {stepDots}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="tour-icon-btn"
                  onClick={resetDemoInPlace}
                  aria-label={t('tour.resetDemoAria')}
                  title={t('tour.resetDemoAria')}
                >
                  <RotateCcw size={13} aria-hidden />
                </button>
                <button
                  type="button"
                  className="tour-icon-btn"
                  onClick={toggleDockMode}
                  aria-label={t('tour.collapseAria')}
                  title={t('tour.collapseAria')}
                >
                  <Minimize2 size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  className="tour-icon-btn"
                  onClick={skip}
                  aria-label={t('tour.skip')}
                  title={t('tour.skip')}
                >
                  <X size={15} aria-hidden />
                </button>
              </div>
            </div>

            <div className="mt-2.5">
              <span className="tour-req-badge">{t(step.requirementKey)}</span>
            </div>

            <h2 className="tour-card-title">{t(step.titleKey)}</h2>
            <p className="tour-card-body">{t(step.bodyKey)}</p>

            {/* 自由探索容错提示：若用户切到其他路由或历史归档场景，提供一键回到本步 */}
            {offRoute || onArchiveTask ? (
              <div className="tour-recovery-bar">
                <span className="tour-recovery-text">
                  {onArchiveTask ? t('tour.archiveViewingHint') : t('tour.offRouteHint')}
                </span>
                <button type="button" className="tour-quick-chip tour-quick-chip--primary" onClick={locateCurrentStep}>
                  <Crosshair size={13} aria-hidden />
                  <span>{onArchiveTask ? t('tour.backToMainRun') : t('tour.locateStep')}</span>
                </button>
              </div>
            ) : null}

            {/* Step 1: 一键体验外部 Agent 本地接入弹窗 */}
            {step.id === 'connect' ? (
              <div className="tour-quick-bar" aria-label={t('tour.tryItLabel')}>
                <span className="tour-quick-label">
                  <Sparkles size={13} aria-hidden />
                  {t('tour.tryItLabel')}
                </span>
                <div className="tour-quick-chips">
                  <button
                    type="button"
                    className="tour-quick-chip"
                    onClick={() => useDialogStore.getState().open({ kind: 'onboard' })}
                  >
                    <PlugZap size={13} aria-hidden />
                    <span>{t('tour.actions.openOnboard')}</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Step 3: 历史训练场单日流程（盘前研究 → 批准 → 09:30 开盘撮合 → 15:00 收盘 → 20 日时间轴） */}
            {step.id === 'training' && !offRoute ? (
              <>
                <div className="tour-checklist" aria-live="polite">
                  {(() => {
                    const approved = trainingProposalStatus !== 'pending'
                    const settled = trainingPhase === 'close_settle'
                    return (
                      <>
                        <div
                          className={cn(
                            'tour-check-item',
                            approved ? 'tour-check-item--done' : 'tour-check-item--next',
                          )}
                        >
                          {approved ? (
                            <CheckCircle2 size={14} aria-hidden className="shrink-0 text-[var(--lime)]" />
                          ) : (
                            <Circle size={14} aria-hidden className="shrink-0 text-[var(--fg-2)]" />
                          )}
                          <span>
                            {approved ? t('tour.checks.proposalStep1Done') : t('tour.checks.proposalStep1Todo')}
                          </span>
                        </div>
                        <div
                          className={cn(
                            'tour-check-item',
                            settled
                              ? 'tour-check-item--done'
                              : approved
                                ? 'tour-check-item--next'
                                : undefined,
                          )}
                        >
                          {settled ? (
                            <CheckCircle2 size={14} aria-hidden className="shrink-0 text-[var(--lime)]" />
                          ) : (
                            <Circle size={14} aria-hidden className="shrink-0 text-[var(--fg-2)]" />
                          )}
                          <span>
                            {settled ? t('tour.checks.proposalStep2Done') : t('tour.checks.proposalStep2Todo')}
                          </span>
                        </div>
                      </>
                    )
                  })()}
                </div>

                <div className="tour-quick-bar" aria-label={t('tour.tryItLabel')}>
                  <span className="tour-quick-label">
                    <Sparkles size={13} aria-hidden />
                    {t('tour.tryItLabel')}
                  </span>
                  <div className="tour-quick-chips">
                    <button
                      type="button"
                      className="tour-quick-chip"
                      onClick={() => useTrainingStore.getState().startPreMarketFlow()}
                    >
                      <Play size={13} aria-hidden />
                      <span>{t('tour.actions.replayFlow')}</span>
                    </button>
                    <button
                      type="button"
                      className={cn('tour-quick-chip', timelineExpanded && 'tour-quick-chip--active')}
                      onClick={() => useTrainingStore.getState().toggleTimelineExpanded()}
                    >
                      <CalendarRange size={13} aria-hidden />
                      <span>{t('tour.actions.toggleTimeline')}</span>
                    </button>
                  </div>
                </div>
              </>
            ) : null}

            {/* Step 4: 复盘页单变量重跑与三段溯源快捷胶囊 */}
            {step.id === 'review' ? (
              <div className="tour-quick-bar" aria-label={t('tour.tryItLabel')}>
                <span className="tour-quick-label">
                  <Sparkles size={13} aria-hidden />
                  {t('tour.tryItLabel')}
                </span>
                <div className="tour-quick-chips">
                  <button
                    type="button"
                    className="tour-quick-chip"
                    onClick={() =>
                      useDialogStore.getState().open({ kind: 'agent', agentId: trainingAgent, mode: 'rerun' })
                    }
                  >
                    <GitCompare size={13} aria-hidden />
                    <span>{t('tour.actions.openRerun')}</span>
                  </button>
                  <button
                    type="button"
                    className="tour-quick-chip"
                    onClick={() =>
                      useDialogStore.getState().open({ kind: 'detail', id: 'buy17', scope: 'training' })
                    }
                  >
                    <FileSearch size={13} aria-hidden />
                    <span>{t('tour.actions.openTrace')}</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Step 7: 实战工作台记账状态微提示 */}
            {step.id === 'live' && !offRoute ? (
              <div className="tour-checklist" aria-live="polite">
                {(() => {
                  const logged = liveProposalStatus === 'filled' || liveProposalStatus === 'rejected'
                  return (
                    <div
                      className={cn(
                        'tour-check-item',
                        logged ? 'tour-check-item--done' : 'tour-check-item--next',
                      )}
                    >
                      {logged ? (
                        <CheckCircle2 size={14} aria-hidden className="shrink-0 text-[var(--lime)]" />
                      ) : (
                        <Circle size={14} aria-hidden className="shrink-0 text-[var(--fg-2)]" />
                      )}
                      <span>{logged ? t('tour.checks.liveLoggedDone') : t('tour.checks.liveLoggedTodo')}</span>
                    </div>
                  )
                })()}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line-soft)] pt-3">
              <Button type="button" size="sm" variant="ghost" disabled={stepIndex === 0} onClick={prev}>
                <ArrowLeft size={14} aria-hidden />
                {t('tour.prev')}
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                {isLast ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      useTrainingStore.getState().resetTrainingDemo()
                      finish()
                    }}
                  >
                    <RotateCcw size={14} aria-hidden />
                    {t('tour.resetAndClose')}
                  </Button>
                ) : null}
                <Button type="button" size="sm" variant="solid" onClick={isLast ? finish : next}>
                  <span>{isLast ? t('tour.finish') : t('tour.next')}</span>
                  {!isLast ? <ArrowRight size={14} aria-hidden /> : null}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
