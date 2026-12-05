import { useTranslation } from 'react-i18next'
import { ArrowRight, CheckCircle2, Compass, ShieldAlert, Terminal, TrendingDown, TrendingUp } from 'lucide-react'

import {
  formatAsset,
  formatDecision,
  formatEvidence,
  formatReasoning,
  formatSearchResult,
  formatStrategy,
} from '../../i18n/helpers'
import { cn } from '../../lib/utils'
import type { RunEvent, TranslationKey } from '../../types'
import { toolIconFor } from './toolIcons'

const ACTION_LABEL_KEY: Record<'add' | 'reduce' | 'open' | 'close' | 'hold', TranslationKey> = {
  add: 'training.conv.actionAdd',
  reduce: 'training.conv.actionReduce',
  open: 'training.conv.actionOpen',
  close: 'training.conv.actionClose',
  hold: 'training.conv.actionHold',
}

interface Props {
  event: RunEvent
}

/**
 * 决策轨迹结构化可视化壳：
 * 直观呈现工具调用 → 搜索结果与 PIT 拦截 → 多因子判断 → 最终调仓决定 → 后续投资策略。
 */
export function DecisionTraceDetails({ event }: Props) {
  const { t } = useTranslation()

  const hasTools = Boolean(event.toolCalls?.length)
  const hasSearch = Boolean(event.searchResults?.length)
  const hasEvidence = Boolean(event.evidenceItems?.length)
  const hasReasoning = Boolean(event.reasoning)
  const hasDecision = Boolean(event.decision)
  const hasStrategy = Boolean(event.followUpStrategy)

  if (!hasTools && !hasSearch && !hasEvidence && !hasReasoning && !hasDecision && !hasStrategy && !event.interceptedNote) {
    return null
  }

  const reasoningView = event.reasoning ? formatReasoning(event.reasoning, t) : null
  const decisionView = event.decision ? formatDecision(event.decision, t) : null
  const strategyView = event.followUpStrategy ? formatStrategy(event.followUpStrategy, t) : null

  return (
    <div className="mt-2.5 space-y-2.5">
      {/* 1. 工具调用明细条 */}
      {hasTools ? (
        <div className="rounded-xl border border-[var(--line-soft)] bg-[var(--well)] p-3">
          <div className="mb-2 flex items-center justify-between gap-2 text-micro font-medium text-[var(--fg-2)]">
            <span className="inline-flex items-center gap-1.5">
              <Terminal size={14} aria-hidden className="text-[var(--accent)]" />
              <span>{t('training.conv.stageTool')}</span>
            </span>
            <span className="font-mono tabular-nums text-[var(--fg-2)]">
              {event.toolCalls!.reduce((sum, tc) => sum + tc.durationMs, 0)}ms
            </span>
          </div>
          <div className="space-y-1.5">
            {event.toolCalls!.map((tc) => {
              const Icon = toolIconFor(tc.name)
              const filtered = tc.status === 'filtered'
              return (
                <div
                  key={`${tc.name}-${tc.args}`}
                  className={cn(
                    'rounded-lg border px-2.5 py-2 font-mono text-micro tabular-nums',
                    filtered
                      ? 'border-[var(--warn)]/35 bg-[var(--warn-soft)]'
                      : 'border-[var(--line-soft)] bg-[var(--bg-1)]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex min-w-0 items-center gap-1.5 font-semibold',
                        filtered ? 'text-[var(--warn)]' : 'text-[var(--fg-0)]',
                      )}
                    >
                      <Icon
                        size={14}
                        aria-hidden
                        className={cn('shrink-0', filtered ? 'text-[var(--warn)]' : 'text-[var(--accent)]')}
                      />
                      <span className="truncate">{tc.name}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[var(--fg-2)]">
                      {filtered ? (
                        <ShieldAlert size={13} aria-hidden className="text-[var(--warn)]" />
                      ) : (
                        <CheckCircle2 size={13} aria-hidden className="text-[var(--accent)]" />
                      )}
                      <span className={filtered ? 'text-[var(--fg-1)]' : 'text-[var(--fg-2)]'}>{tc.durationMs}ms</span>
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pl-5">
                    <span className={cn('min-w-0 truncate', filtered ? 'text-[var(--fg-1)]' : 'text-[var(--fg-2)]')}>
                      {tc.args}
                    </span>
                    {tc.hits !== undefined ? (
                      <span className={cn('shrink-0 font-medium', filtered ? 'text-[var(--warn)]' : 'text-[var(--lime)]')}>
                        {filtered
                          ? t('training.conv.filteredCount', { count: tc.hits })
                          : t('training.conv.hitsCount', { count: tc.hits })}
                      </span>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {/* 2. 搜索与资料命中结果 */}
      {hasSearch ? (
        <div className="space-y-2">
          {event.searchResults!.map((item) => {
            const view = formatSearchResult(item, t)
            const tagColor =
              item.tag === 'positive'
                ? 'bg-[var(--down)]'
                : item.tag === 'negative'
                  ? 'bg-[var(--up)]'
                  : 'bg-[var(--fg-2)]'
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--line-soft)] bg-[var(--bg-2)] px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-micro">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-0)]">
                    <span className={cn('inline-block size-2 rounded-full', tagColor)} aria-hidden />
                    <span className="font-mono text-[var(--fg-2)]">{item.id}</span>
                    <span>· {view.source}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[var(--lime)]">
                    {view.publishedAt} · {item.pitPass ? t('training.conv.pitPass') : t('training.conv.pitBlocked')}
                  </span>
                </div>
                <p className="mt-1 text-note font-semibold text-[var(--fg-0)]">{view.title}</p>
                <p className="mt-1 text-note leading-relaxed text-[var(--fg-1)]">{view.snippet}</p>
              </div>
            )
          })}
        </div>
      ) : hasEvidence ? (
        <div className="space-y-2">
          {event.evidenceItems!.map((ev) => {
            const evView = formatEvidence(ev, t)
            return (
              <div
                key={ev.id}
                className="rounded-lg border border-[var(--line-soft)] bg-[var(--bg-2)] px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-micro">
                  <span className="font-medium text-[var(--fg-0)]">
                    <span className="font-mono text-[var(--fg-2)]">{ev.id}</span> · {evView.title}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--lime)]">
                    {ev.publishedAt} · {ev.pitPass ? t('training.conv.pitPass') : t('training.conv.pitBlocked')}
                  </span>
                </div>
                <p className="mt-1.5 text-note leading-relaxed text-[var(--fg-1)]">{evView.summary}</p>
              </div>
            )
          })}
        </div>
      ) : null}

      {/* PIT 时点拦截说明 */}
      {event.interceptedNote || event.interceptedKey ? (
        <div className="flex items-start gap-2 rounded-lg bg-[var(--warn-soft)] px-3.5 py-2.5 text-micro font-medium text-[var(--warn)]">
          <ShieldAlert size={15} aria-hidden className="mt-0.5 shrink-0" />
          <span>{event.interceptedKey ? t(event.interceptedKey) : event.interceptedNote}</span>
        </div>
      ) : null}

      {/* 3. 多因子判断依据 */}
      {reasoningView ? (
        <div className="space-y-2 rounded-xl border border-[var(--line-soft)] bg-[var(--bg-2)] p-3.5">
          <div className="text-micro font-medium text-[var(--fg-2)]">{t('training.conv.stageReason')}</div>
          <ul className="space-y-1.5">
            {reasoningView.factors.map((f) => (
              <li key={f.label} className="flex items-start gap-2 text-note leading-relaxed">
                <span
                  aria-hidden
                  className={cn(
                    'mt-1.5 inline-block size-2 shrink-0 rounded-full',
                    f.signal === 'bull'
                      ? 'bg-[var(--down)]'
                      : f.signal === 'bear'
                        ? 'bg-[var(--up)]'
                        : 'bg-[var(--warn)]',
                  )}
                />
                <span className="text-[var(--fg-1)]">
                  <strong className="font-semibold text-[var(--fg-0)]">{f.label}：</strong>
                  {f.detail}
                </span>
              </li>
            ))}
          </ul>
          <div className="rounded-lg bg-[var(--bg-1)] px-3 py-2 text-note font-medium text-[var(--fg-0)]">
            <span className="text-[var(--lime)]">{t('training.conv.conclusionLabel')}</span>
            {reasoningView.conclusion}
          </div>
        </div>
      ) : null}

      {/* 4. 最终调仓决定（高亮加减仓标的与股数变化） */}
      {event.decision && decisionView ? (
        <div className="rounded-xl border border-[var(--line-lime)] bg-[var(--lime-soft)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-micro font-semibold text-[var(--lime)]">
              {event.decision.deltaShares < 0 ? (
                <TrendingDown size={14} aria-hidden />
              ) : (
                <TrendingUp size={14} aria-hidden />
              )}
              {t('training.conv.stageDecision')}
            </span>
            <span className="rounded-md bg-[var(--bg-1)] px-2 py-0.5 font-mono text-micro font-semibold text-[var(--fg-0)]">
              {t(ACTION_LABEL_KEY[event.decision.action])}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-sans text-body font-semibold text-[var(--fg-0)]">
              {formatAsset(event.decision.asset, t)}
            </span>
            <span className="font-mono text-note font-semibold tabular-nums text-[var(--fg-0)]">
              {t('training.conv.sharesDelta', {
                from: event.decision.fromShares,
                to: event.decision.toShares,
                delta:
                  event.decision.deltaShares > 0
                    ? `+${event.decision.deltaShares}`
                    : String(event.decision.deltaShares),
              })}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-micro tabular-nums text-[var(--fg-1)]">
            <span>{t('training.conv.limitTag', { price: event.decision.limitPrice.toFixed(2) })}</span>
            <span>{t('training.conv.targetWeightTag', { pct: event.decision.targetWeightPct.toFixed(1) })}</span>
          </div>
          <p className="mt-2 text-note leading-relaxed text-[var(--fg-1)]">{decisionView.rationale}</p>
        </div>
      ) : null}

      {/* 5. 后续投资策略 */}
      {strategyView ? (
        <div className="rounded-xl border border-[var(--line-soft)] bg-[var(--bg-1)] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-micro font-medium text-[var(--fg-2)]">
            <Compass size={13} aria-hidden className="text-[var(--accent)]" />
            <span>{t('training.conv.stageStrategy')}</span>
          </div>
          <dl className="space-y-1.5 text-note">
            <div className="flex flex-col gap-0.5">
              <dt className="text-micro font-medium text-[var(--down)]">{t('training.conv.stratTP')}</dt>
              <dd className="text-[var(--fg-1)]">{strategyView.takeProfit}</dd>
            </div>
            <div className="flex flex-col gap-0.5 border-t border-[var(--line-soft)] pt-1.5">
              <dt className="text-micro font-medium text-[var(--up)]">{t('training.conv.stratSL')}</dt>
              <dd className="text-[var(--fg-1)]">{strategyView.stopLoss}</dd>
            </div>
            <div className="flex flex-col gap-0.5 border-t border-[var(--line-soft)] pt-1.5">
              <dt className="text-micro font-medium text-[var(--fg-2)]">{t('training.conv.stratWatch')}</dt>
              <dd className="flex flex-wrap gap-1.5 pt-0.5">
                {strategyView.watchSignals.map((sig) => (
                  <span
                    key={sig}
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-2)] px-2 py-0.5 text-micro text-[var(--fg-1)]"
                  >
                    <CheckCircle2 size={12} aria-hidden className="text-[var(--lime)]" />
                    {sig}
                  </span>
                ))}
              </dd>
            </div>
            <div className="flex items-start gap-1.5 border-t border-[var(--line-soft)] pt-1.5 text-[var(--fg-1)]">
              <ArrowRight size={14} aria-hidden className="mt-1 shrink-0 text-[var(--accent)]" />
              <span>
                <strong className="font-medium text-[var(--fg-0)]">{t('training.conv.stratNext')}：</strong>
                {strategyView.nextDayPlan}
              </span>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  )
}
