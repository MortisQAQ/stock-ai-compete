import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, FastForward, GitCompare, History, RotateCcw } from 'lucide-react'

import { PRIMARY_SIM_ASSET } from '../../data/run'
import { formatAsset, formatProposal, formatSide } from '../../i18n/helpers'
import { money, round, signed } from '../../lib/format'
import { cn } from '../../lib/utils'
import { useDialog } from '../../store/DialogProvider'
import { useLocale } from '../../store/LocaleProvider'
import { useRun, useWorkspaceKind } from '../../store/RunProvider'
import { useTraining } from '../../store/TrainingProvider'
import { approvalNote, canDecide, proposalStampOf } from '../../store/derive'
import type { DaySnapshot } from '../../types'
import { PitPriceStrip } from '../charts/PitPriceStrip'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Stamp } from '../ui/Stamp'

interface Props {
  replaySnapshot?: DaySnapshot | null
  onReturnLatest?: () => void
  liveDay?: number
}

/**
 * 决策主卡：
 * - 历史回溯快照态：只读展示当日历史提案或巡检摘要，并提供回到最新交易日入口；
 * - 历史训练场实时态：Order Proposal + PIT 截断走势条 + 默认可见 A 股规则预检 + 审批/拒绝后观察/撮合/结算；
 * - 实战工作台：Advisory Proposal + 采纳/忽略后的「AI 原建议 vs 我的实盘操作」双轨对照条。
 */
export function ProposalTicket({ replaySnapshot = null, onReturnLatest, liveDay = 17 }: Props) {
  const kind = useWorkspaceKind()
  const { state, actions } = useRun()
  const { demoRevealCount, dayFlowStage, skipPreMarketFlow, setTimelineExpanded } = useTraining()
  const { open } = useDialog()
  const { lang } = useLocale()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { proposal } = state
  const isLive = state.kind === 'live'
  const isReplay = Boolean(!isLive && replaySnapshot && !replaySnapshot.isCurrentLiveDay)
  const isResearching = !isLive && !isReplay && dayFlowStage === 'researching' && demoRevealCount !== null

  if (isReplay && replaySnapshot) {
    const ps = replaySnapshot.proposalSummary
    const summaryParams = replaySnapshot.summaryParams?.asset
      ? { ...replaySnapshot.summaryParams, asset: formatAsset(String(replaySnapshot.summaryParams.asset), t) }
      : replaySnapshot.summaryParams
    return (
      <Card data-tour="training-proposal">
        <CardHeader className="items-center">
          <div className="min-w-0">
            <h3 className="font-sans text-row font-semibold leading-snug text-ink">
              {ps
                ? `${formatSide(ps.side, t)} ${formatAsset(ps.asset, t)} · ${ps.quantity} ${t('proposal.sharesUnit')}`
                : `${replaySnapshot.date} · ${t(replaySnapshot.summaryKey, (summaryParams ?? {}) as Record<string, unknown>) as string}`}
            </h3>
          </div>
          <Stamp tone={replaySnapshot.kind === 'alert' ? 'brass' : 'slate'}>
            {ps ? t(ps.statusLabelKey) : t('timeline.modeReplay')}
          </Stamp>
        </CardHeader>

        <CardContent className="py-5">
          {ps ? (
            <>
              <PitPriceStrip
                asset={ps.asset}
                costBasis={ps.costBasis}
                limitPrice={ps.price}
                phase="close_settle"
                filled
                history={ps.priceSeries}
                revealedPoint={ps.revealedOpen}
                isHistoricalReplay
              />
              <dl className="proposal-facts">
                <div>
                  <dt>{t('proposal.limitPrice')}</dt>
                  <dd>{money(ps.price)}</dd>
                </div>
                <div>
                  <dt>{t('proposal.quantity')}</dt>
                  <dd>
                    {ps.quantity} {t('proposal.sharesUnit')}
                  </dd>
                </div>
                <div>
                  <dt>{t('proposal.estAmount')}</dt>
                  <dd>{money(round(ps.quantity * ps.price))}</dd>
                </div>
              </dl>
              <p className="proposal-note">{t(ps.reasonKey)}</p>
            </>
          ) : (
            <p className="text-note leading-relaxed text-[var(--fg-1)]">
              {t('timeline.asOfNote', { date: replaySnapshot.date })} · {money(replaySnapshot.equity)}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--line-soft)] bg-[var(--bg-2)] px-3.5 py-2.5">
            <span className="text-micro text-[var(--fg-2)]">{t('proposal.replayReadOnly')}</span>
            {onReturnLatest ? (
              <Button variant="solid" size="sm" onClick={onReturnLatest}>
                <RotateCcw size={14} aria-hidden />
                {t('proposal.btnReturnLatest', { day: liveDay })}
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    )
  }

  const decidable = canDecide(state)
  const rawAsset = proposal.asset ?? PRIMARY_SIM_ASSET
  const rawSide = proposal.side ?? '卖出'
  const view = formatProposal(proposal, t)
  const matchedHolding = state.holdings.find((h) => h.name === rawAsset)
  const costBasis = matchedHolding?.cost ?? proposal.price
  const sellableShares = matchedHolding?.sellable ?? 600
  const maxStepQty =
    rawSide === '卖出'
      ? Math.max(200, sellableShares + 200)
      : Math.max(1000, proposal.original * 3)

  const phase = state.phase ?? 'pre_market'
  const estAmount = round(proposal.quantity * proposal.price)
  const canAdvancePostReject = !isLive && proposal.status === 'rejected'

  const finishAndReview = () => {
    actions.completeGoalRun()
    navigate('/review')
  }

  if (isResearching) {
    const step = demoRevealCount ?? 1
    return (
      <Card data-tour="training-proposal" className="conv-reveal-item">
        <CardHeader className="items-center">
          <div className="flex min-w-0 items-center gap-2.5">
            <span aria-hidden className="flow-pulse-dot" />
            <h3 className="font-sans text-row font-semibold leading-snug text-ink">
              {t('training.flow.proposalResearchTitle')}
            </h3>
          </div>
          <Button variant="ghost" size="sm" onClick={skipPreMarketFlow}>
            <FastForward size={14} aria-hidden />
            {t('training.flow.skipAnim')}
          </Button>
        </CardHeader>

        <CardContent className="space-y-4 py-5">
          <PitPriceStrip
            asset={rawAsset}
            costBasis={costBasis}
            limitPrice={proposal.price}
            phase="pre_market"
            filled={false}
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { idx: 1, label: t('training.flow.stageObs') },
              { idx: 2, label: t('training.flow.stageTools') },
              { idx: 3, label: t('training.flow.stageReason') },
            ].map((item) => {
              const done = step > item.idx
              const active = step === item.idx
              return (
                <div
                  key={item.idx}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-micro transition-colors',
                    done
                      ? 'border-[var(--line-lime)] bg-[var(--lime-soft)] font-medium text-[var(--lime)]'
                      : active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--fg-0)]'
                        : 'border-[var(--line-soft)] bg-[var(--bg-1)] text-[var(--fg-2)]',
                  )}
                >
                  {done ? (
                    <CheckCircle2 size={14} aria-hidden className="shrink-0 text-[var(--lime)]" />
                  ) : active ? (
                    <span aria-hidden className="flow-pulse-dot" />
                  ) : (
                    <span aria-hidden className="inline-block size-2 rounded-full bg-[var(--line-strong)]" />
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
              )
            })}
          </div>
          <p className="text-micro text-[var(--fg-2)]">{t('training.flow.proposalResearchHint')}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card data-tour={isLive ? 'live-proposal' : 'training-proposal'} className="conv-reveal-item">
      <CardHeader className="items-center">
        <div className="min-w-0">
          <h3 className="font-sans text-row font-semibold leading-snug text-ink">
            {view.side} {view.asset} · {proposal.quantity} {t('proposal.sharesUnit')}
          </h3>
        </div>
        <Stamp
          tone={
            proposal.status === 'filled'
              ? 'pine'
              : proposal.status === 'rejected'
                ? 'slate'
                : 'ver'
          }
        >
          {proposalStampOf(state, lang)}
        </Stamp>
      </CardHeader>

      <CardContent className="py-5">
        {!isLive ? (
          <PitPriceStrip
            asset={rawAsset}
            costBasis={costBasis}
            limitPrice={proposal.price}
            phase={phase}
            filled={proposal.status === 'filled'}
          />
        ) : null}

        {/* 核心三数：价格、数量、预估金额 */}
        <dl className="proposal-facts">
          <div>
            <dt>{isLive ? t('proposal.refBand') : t('proposal.limitPrice')}</dt>
            <dd>{isLive ? (proposal.priceBand ?? money(proposal.price)) : money(proposal.price)}</dd>
          </div>
          <div>
            <dt>{t('proposal.quantity')}</dt>
            <dd>
              {proposal.quantity} {t('proposal.sharesUnit')}
            </dd>
          </div>
          <div>
            <dt>{t('proposal.estAmount')}</dt>
            <dd>{money(estAmount)}</dd>
          </div>
        </dl>

        {/* 实战工作台：AI 原始建议 vs 我的实盘操作 双轨对照条 */}
        {isLive && (proposal.status === 'filled' || proposal.status === 'rejected') ? (
          <div className="mt-4 rounded-xl border border-[var(--line-lime)] bg-[var(--lime-soft)] px-4 py-3">
            <div className="flex items-center gap-1.5 text-micro font-semibold text-[var(--lime)]">
              <GitCompare size={14} aria-hidden />
              <span>{t('proposal.liveCompareTitle')}</span>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 text-note sm:grid-cols-2">
              <div className="rounded-lg bg-[var(--bg-1)] px-3 py-2 font-mono text-micro text-[var(--fg-1)]">
                {t('proposal.liveCompareAi', {
                  side: view.side,
                  qty: proposal.original,
                  price: proposal.price.toFixed(2),
                })}
              </div>
              <div className="rounded-lg bg-[var(--bg-1)] px-3 py-2 font-mono text-micro font-semibold text-[var(--fg-0)]">
                {proposal.status === 'filled'
                  ? t('proposal.liveCompareActualFilled', {
                      qty: proposal.quantity,
                      price: (proposal.executedPrice ?? proposal.price).toFixed(2),
                    })
                  : t('proposal.liveCompareActualIgnored')}
              </div>
            </div>
          </div>
        ) : null}

        {/* 实战工作台：失效条件与理由折叠 */}
        {isLive ? (
          <details className="mt-4 rounded-lg border border-[var(--line-soft)] bg-[var(--bg-1)] px-3.5 py-1.5">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 py-1 text-micro font-medium text-[var(--fg-1)] [&::-webkit-details-marker]:hidden">
              <span className="truncate">
                {view.invalidation
                  ? t('proposal.invalidationSummary', { text: view.invalidation })
                  : t('proposal.advisoryDetailsSummary')}
              </span>
              <ChevronDown size={14} aria-hidden className="shrink-0 text-[var(--fg-2)]" />
            </summary>
            <p className="mt-2.5 border-t border-[var(--line-soft)] pt-2.5 text-note leading-relaxed text-[var(--fg-2)]">
              {view.reason ?? t('proposal.liveDefaultReason')} {approvalNote(state, lang)}
            </p>
          </details>
        ) : null}

        <div className="proposal-actions">
          {decidable ? (
            isLive ? (
              <>
                <Button
                  variant="ver"
                  size="sm"
                  onClick={() => actions.recordLiveFill(proposal.quantity, proposal.price, '按建议执行')}
                >
                  {t('proposal.btnLogSuggested')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => open({ kind: 'modify', scope: kind })}>
                  {t('proposal.btnLogActual')}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => actions.reject()}>
                  {t('proposal.btnIgnore')}
                </Button>
              </>
            ) : (
              <ApprovalControls
                key={`${state.kind}:${proposal.status}:${proposal.quantity}`}
                initial={proposal.quantity}
                sellableShares={sellableShares}
                maxStepQty={maxStepQty}
                isSell={rawSide === '卖出'}
                sideLabel={view.side}
                precheckDetailText={
                  t('proposal.precheckDetail', {
                    cost: money(costBasis),
                    pnl: signed(round(proposal.quantity * (proposal.price - costBasis))),
                  }) +
                  ' ' +
                  approvalNote(state, lang)
                }
                onApprove={(qty) =>
                  actions.approve(qty, qty === proposal.original ? '人工确认' : '人工修改后批准')
                }
                onModify={() => open({ kind: 'modify', scope: kind })}
                onReject={() => actions.reject()}
              />
            )
          ) : !isLive ? (
            <div className="w-full rounded-lg border border-[var(--line-soft)] bg-[var(--bg-1)] px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-micro tabular-nums text-[var(--lime)]">
                <span>✓ {t('proposal.precheckLot')}</span>
                <span>✓ {t('proposal.precheckSellable', { count: sellableShares })}</span>
                <span>✓ {t('proposal.precheckLimit')}</span>
                <span className="text-[var(--fg-1)]">{t('proposal.precheckFee')}</span>
              </div>
            </div>
          ) : null}

          {!isLive && proposal.status === 'submitted' ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-micro font-medium text-[var(--fg-0)]">
                <span aria-hidden className="flow-pulse-dot" />
                {t('training.flow.autoMatchingHint')}
              </span>
              <Button variant="solid" size="sm" onClick={() => actions.match()}>
                {t('proposal.btnAdvanceMatch')}
                <ArrowRight size={14} aria-hidden />
              </Button>
            </div>
          ) : null}

          {canAdvancePostReject && phase === 'pre_market' ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg-2)] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-micro font-medium text-[var(--fg-1)]">
                <span aria-hidden className="flow-pulse-dot" />
                {t('training.flow.autoObserveHint')}
              </span>
              <Button variant="outline" size="sm" onClick={() => actions.observeOpen()}>
                {t('proposal.btnObserveOpen')}
                <ArrowRight size={14} aria-hidden />
              </Button>
            </div>
          ) : null}

          {!isLive && (proposal.status === 'filled' || canAdvancePostReject) && phase === 'open_match' ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--line-lime)] bg-[var(--lime-soft)] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-micro font-medium text-[var(--fg-0)]">
                <span aria-hidden className="flow-pulse-dot" />
                {t('training.flow.autoSettlingHint')}
              </span>
              <Button variant="outline" size="sm" onClick={() => actions.advanceClose()}>
                {t('proposal.btnAdvanceClose')}
              </Button>
            </div>
          ) : null}

          {!isLive && (proposal.status === 'filled' || canAdvancePostReject) && phase === 'close_settle' ? (
            <>
              {(state.day ?? 17) < (state.totalDays ?? 20) ? (
                <Button variant="solid" size="sm" onClick={finishAndReview}>
                  <FastForward size={14} aria-hidden />
                  {t('proposal.btnFinishReview')}
                </Button>
              ) : (
                <Button variant="solid" size="sm" onClick={() => navigate('/review')}>
                  {t('proposal.btnGoReview')}
                  <ArrowRight size={14} aria-hidden />
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setTimelineExpanded(true)}>
                <History size={14} aria-hidden />
                {t('training.flow.btnOpenTimeline')}
              </Button>
            </>
          ) : null}

          <Button variant="ghost" size="sm" onClick={() => open({ kind: 'detail', id: 'proposal', scope: kind })}>
            {t('proposal.btnTrace')}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

interface ApprovalControlsProps {
  initial: number
  sellableShares: number
  maxStepQty: number
  isSell: boolean
  sideLabel: string
  precheckDetailText: string
  onApprove: (quantity: number) => void
  onModify: () => void
  onReject: () => void
}

function ApprovalControls({
  initial,
  sellableShares,
  maxStepQty,
  isSell,
  sideLabel,
  precheckDetailText,
  onApprove,
  onModify,
  onReject,
}: ApprovalControlsProps) {
  const { t } = useTranslation()
  const [qty, setQty] = useState(initial)
  const step = (delta: number) => {
    const next = Math.min(maxStepQty, Math.max(100, qty + delta))
    setQty(next - (next % 100))
  }

  const lotInvalid = qty < 100 || qty % 100 !== 0
  const sellableInvalid = isSell && qty > sellableShares
  const ruleBlocked = lotInvalid || sellableInvalid

  return (
    <div className="flex w-full flex-col gap-3">
      {/* 默认露出的 A 股确定性规则预检条：超限时即时标红阻断 */}
      <div
        className={cn(
          'rounded-lg border px-3.5 py-2.5 transition-colors',
          ruleBlocked
            ? 'border-[var(--up)]/50 bg-[var(--up-soft)]'
            : 'border-[var(--line-soft)] bg-[var(--bg-1)]',
        )}
      >
        <div
          className={cn(
            'flex items-center gap-1.5 text-micro font-medium',
            ruleBlocked ? 'text-[var(--up)]' : 'text-[var(--lime)]',
          )}
        >
          {ruleBlocked ? <AlertCircle size={14} aria-hidden /> : <CheckCircle2 size={14} aria-hidden />}
          <span>
            {lotInvalid
              ? t('proposal.precheckErrorLot')
              : sellableInvalid
                ? t('proposal.precheckErrorSellable', { max: sellableShares })
                : t('proposal.precheckSummary')}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-micro tabular-nums">
          <span className={lotInvalid ? 'text-[var(--up)]' : 'text-[var(--lime)]'}>
            {lotInvalid ? '✗' : '✓'} {t('proposal.precheckLot')}
          </span>
          <span className={sellableInvalid ? 'text-[var(--up)]' : 'text-[var(--lime)]'}>
            {sellableInvalid ? '✗' : '✓'} {t('proposal.precheckSellable', { count: sellableShares })}
          </span>
          <span className="text-[var(--lime)]">✓ {t('proposal.precheckLimit')}</span>
          <span className="text-[var(--fg-1)]">{t('proposal.precheckFee')}</span>
        </div>
        <p className="mt-1.5 text-micro leading-relaxed text-[var(--fg-2)]">{precheckDetailText}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="stepper" role="group" aria-label={t('proposal.stepperAria', { side: sideLabel })}>
          <button type="button" onClick={() => step(-100)} aria-label={t('proposal.decrease100')}>
            −
          </button>
          <span>
            {qty} {t('proposal.sharesUnit')}
          </span>
          <button type="button" onClick={() => step(100)} aria-label={t('proposal.increase100')}>
            +
          </button>
        </div>

        <Button variant="ver" size="sm" disabled={ruleBlocked} onClick={() => onApprove(qty)}>
          {t('proposal.btnApprove')}
        </Button>

        <Button variant="ghost" size="sm" onClick={onModify}>
          {t('proposal.btnModify')}
        </Button>

        <Button variant="ghost" size="sm" onClick={onReject}>
          {t('proposal.btnReject')}
        </Button>
      </div>
    </div>
  )
}
