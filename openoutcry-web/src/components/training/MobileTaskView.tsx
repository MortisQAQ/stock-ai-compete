import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, History, Play } from 'lucide-react'

import type { AppTFunction } from '../../i18n'
import { formatConversation, formatStateClock, formatTask } from '../../i18n/helpers'
import { money, signed } from '../../lib/format'
import { cn } from '../../lib/utils'
import { useLocale } from '../../store/LocaleProvider'
import { useRun } from '../../store/RunProvider'
import { useActiveWorkbenchTask, useTraining } from '../../store/TrainingProvider'
import { bandItemsFor } from '../../store/selectors'
import type { BandItem, DaySnapshot, TrainingTask } from '../../types'
import { StatBand } from '../run/StatBand'
import { AssistantFab } from './AssistantSheet'
import { TimelineScrubber } from './TimelineScrubber'
import { WorkbenchBody } from './WorkbenchPane'

interface Props {
  task: TrainingTask
  assistantOpen: boolean
  onOpenAssistant: () => void
  fabRef: RefObject<HTMLButtonElement | null>
  snapshots?: DaySnapshot[]
  replaySnapshot?: DaySnapshot | null
  isPlaying?: boolean
  onSelectDate?: (date: string | null) => void
  onTogglePlay?: () => void
}

function mobileReplayBand(snap: DaySnapshot, initial: number, t: AppTFunction): BandItem[] {
  const cashPct = snap.equity ? ((snap.cash / snap.equity) * 100).toFixed(1) : '0.0'
  const netPct = initial ? ((snap.cumPnl / initial) * 100).toFixed(2) : '0.00'
  return [
    {
      label: t('tabs.accountBand.simEquity'),
      value: money(snap.equity),
      note: t('timeline.asOfNote', { date: snap.date.slice(5) }),
    },
    {
      label: t('tabs.accountBand.netPnl'),
      value: signed(snap.cumPnl),
      note: t('tabs.accountBand.netPnlNote', { pct: netPct }),
      tone: snap.cumPnl >= 0 ? 'up' : 'dn',
    },
    {
      label: t('tabs.accountBand.cash'),
      value: money(snap.cash),
      note: t('tabs.accountBand.cashShareNote', { pct: cashPct }),
    },
    {
      label: t('tabs.accountBand.marketValue'),
      value: money(snap.market),
      note: t('tabs.accountBand.simMarketNote', { count: snap.holdings.length }),
    },
  ]
}

export function MobileTaskView({
  task,
  assistantOpen,
  onOpenAssistant,
  fabRef,
  snapshots = [],
  replaySnapshot = null,
  isPlaying = false,
  onSelectDate,
  onTogglePlay,
}: Props) {
  const { state, totals } = useRun()
  const { conversation } = useActiveWorkbenchTask()
  const { timelineExpanded, toggleTimelineExpanded, startPreMarketFlow, resetTrainingDemo } = useTraining()
  const { lang } = useLocale()
  const { t } = useTranslation()
  const isLive = state.kind === 'live'
  const isReplay = Boolean(!isLive && task.live && replaySnapshot && !replaySnapshot.isCurrentLiveDay)
  const showTimeline = Boolean(task.live && !isLive && snapshots.length > 0 && (timelineExpanded || isReplay || isPlaying))
  const liveDay = state.day ?? 17
  const selectedDay = isReplay && replaySnapshot ? replaySnapshot.index : liveDay

  const replayTodayDemo = () => {
    if (state.proposal.status === 'pending' && (state.phase ?? 'pre_market') === 'pre_market') {
      startPreMarketFlow()
      return
    }
    resetTrainingDemo()
    startPreMarketFlow()
  }

  const band = isReplay && replaySnapshot
    ? mobileReplayBand(replaySnapshot, state.initial, t)
    : bandItemsFor(task, state, totals, lang)
  const taskView = formatTask(task, t)
  const convView = formatConversation(task, conversation, t)

  return (
    <div className={cn('bench-mobile min-[1024px]:hidden', isReplay && 'border-t-2 border-t-[var(--warn)]')}>
      <header className="bench-hd">
        <div className="bench-hd-main">
          <h2>{taskView.name}</h2>
          <p className="bench-hd-meta">{convView.name}</p>
        </div>
      </header>

      {task.live && !isLive && snapshots.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] bg-[var(--bg-1)] px-4 py-2 text-micro">
          <button
            type="button"
            onClick={replayTodayDemo}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-[var(--line-soft)] bg-[var(--bg-2)] px-2.5 py-1 font-medium text-[var(--fg-1)]"
          >
            <Play size={12} aria-hidden className="text-[var(--lime)]" />
            <span>{t('training.flow.replayToday')}</span>
          </button>
          <button
            type="button"
            aria-expanded={showTimeline}
            onClick={toggleTimelineExpanded}
            className={cn(
              'inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium',
              showTimeline
                ? 'border-[var(--line-lime)] bg-[var(--lime-soft)] text-[var(--fg-0)]'
                : 'border-[var(--line-soft)] bg-[var(--bg-2)] text-[var(--fg-1)]',
            )}
          >
            <History size={13} aria-hidden />
            <span>{t('training.flow.toggleTimeline', { total: snapshots.length })}</span>
            <ChevronDown size={13} aria-hidden className={cn(showTimeline && 'rotate-180')} />
          </button>
        </div>
      ) : null}

      {showTimeline && onSelectDate && onTogglePlay ? (
        <TimelineScrubber
          snapshots={snapshots}
          selectedDay={selectedDay}
          liveDay={liveDay}
          clockLabel={formatStateClock(state, t)}
          isReplay={isReplay}
          isPlaying={isPlaying}
          onSelectDate={onSelectDate}
          onTogglePlay={onTogglePlay}
        />
      ) : null}

      <div className="bench-band">
        <StatBand items={band} />
      </div>

      <div className="bench-body">
        <WorkbenchBody
          task={task}
          replaySnapshot={isReplay ? replaySnapshot : null}
          onReturnLatest={onSelectDate ? () => onSelectDate(null) : undefined}
          liveDay={liveDay}
        />
      </div>

      <AssistantFab
        expanded={assistantOpen}
        onOpen={onOpenAssistant}
        fabRef={fabRef}
        tourTargetId={task.live && !isLive ? 'training-trace' : undefined}
      />
    </div>
  )
}
