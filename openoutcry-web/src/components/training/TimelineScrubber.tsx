import { useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Lock, Pause, Play, RotateCcw } from 'lucide-react'

import { formatAsset } from '../../i18n/helpers'
import { cn } from '../../lib/utils'
import { useDialogStore } from '../../store/DialogProvider'
import type { DaySnapshot } from '../../types'

interface Props {
  snapshots: DaySnapshot[]
  selectedDay: number
  liveDay: number
  clockLabel: string
  isReplay: boolean
  isPlaying: boolean
  onSelectDate: (date: string | null) => void
  onTogglePlay: () => void
}

/**
 * 训练场单日回溯 + 自动播放时间轴：
 * 20 个交易日刻度一目了然（实心=成交、琥珀=风控拦截、空心=观察、灰锁=未推进）。
 */
export function TimelineScrubber({
  snapshots,
  selectedDay,
  liveDay,
  clockLabel,
  isReplay,
  isPlaying,
  onSelectDate,
  onTogglePlay,
}: Props) {
  const { t } = useTranslation()
  const active = snapshots.find((s) => s.index === selectedDay) ?? snapshots[Math.min(liveDay - 1, snapshots.length - 1)]
  const totalDays = snapshots.length
  const liveSnap = snapshots.find((s) => s.index === liveDay)

  const selectByIndex = useCallback(
    (idx: number) => {
      const target = snapshots.find((s) => s.index === idx)
      if (!target || target.kind === 'future') return
      if (target.index === liveDay) {
        onSelectDate(null)
      } else {
        onSelectDate(target.date)
      }
    },
    [snapshots, liveDay, onSelectDate],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (useDialogStore.getState().dialog.kind !== 'none') return

      if (e.key === 'ArrowLeft') {
        const prevIdx = Math.max(1, selectedDay - 1)
        if (prevIdx !== selectedDay) {
          e.preventDefault()
          selectByIndex(prevIdx)
        }
      } else if (e.key === 'ArrowRight') {
        const nextIdx = Math.min(liveDay, selectedDay + 1)
        if (nextIdx !== selectedDay) {
          e.preventDefault()
          selectByIndex(nextIdx)
        }
      } else if (e.key === 'Escape' && isReplay) {
        e.preventDefault()
        onSelectDate(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedDay, liveDay, isReplay, selectByIndex, onSelectDate])

  if (!active) return null

  const summaryParams = active.summaryParams?.asset
    ? { ...active.summaryParams, asset: formatAsset(String(active.summaryParams.asset), t) }
    : active.summaryParams

  return (
    <div
      data-tour="training-timeline"
      role="region"
      aria-label={t('timeline.barAria')}
      className={cn(
        'border-b px-4 py-2.5 transition-colors lg:px-8',
        isReplay
          ? 'border-[var(--warn)]/35 bg-[var(--warn-soft)]/45'
          : 'border-[var(--line-soft)] bg-[var(--bg-1)]',
      )}
    >
      {/* 第一行：主日期读数 + 播放/步进控制 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-note font-semibold tabular-nums text-[var(--fg-0)]">
            {active.date}
          </span>
          <span className="text-micro font-medium text-[var(--fg-2)]">
            {t(active.weekdayKey)} · {t('timeline.dayLabel', { day: active.index, total: totalDays })}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-micro font-medium',
              isReplay
                ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                : 'bg-[var(--lime-soft)] text-[var(--lime)]',
            )}
          >
            <i
              aria-hidden
              className={cn(
                'inline-block size-1.5 rounded-full',
                isReplay ? 'bg-[var(--warn)]' : 'bg-[var(--lime)]',
              )}
            />
            {isReplay ? t('timeline.modeReplay') : t('timeline.modeLive', { clock: clockLabel })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={selectedDay <= 1}
            onClick={() => selectByIndex(Math.max(1, selectedDay - 1))}
            aria-label={t('timeline.prevAria')}
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md border border-[var(--line-soft)] bg-[var(--bg-2)] px-2 text-micro text-[var(--fg-1)] transition-colors hover:bg-[var(--bg-3)] hover:text-[var(--fg-0)] disabled:opacity-40"
          >
            <ChevronLeft size={15} aria-hidden />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-pressed={isPlaying}
            className={cn(
              'inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 text-micro font-medium transition-colors',
              isPlaying
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--line-soft)] bg-[var(--bg-2)] text-[var(--fg-0)] hover:bg-[var(--bg-3)]',
            )}
          >
            {isPlaying ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
            <span>{isPlaying ? t('timeline.pause') : t('timeline.play')}</span>
          </button>

          <button
            type="button"
            disabled={selectedDay >= liveDay}
            onClick={() => selectByIndex(Math.min(liveDay, selectedDay + 1))}
            aria-label={t('timeline.nextAria')}
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md border border-[var(--line-soft)] bg-[var(--bg-2)] px-2 text-micro text-[var(--fg-1)] transition-colors hover:bg-[var(--bg-3)] hover:text-[var(--fg-0)] disabled:opacity-40"
          >
            <ChevronRight size={15} aria-hidden />
          </button>

          {isReplay && liveSnap ? (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[var(--accent)] px-2.5 py-1 text-micro font-medium text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <RotateCcw size={13} aria-hidden />
              <span>{t('timeline.backLatest')}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* 第二行：20 个交易日刻度条（安全横向滚动，防止窄屏溢出） */}
      <div className="mt-2 flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5">
        {snapshots.map((snap) => {
          const isCurrent = snap.index === selectedDay
          const isFuture = snap.kind === 'future'
          const sParams = snap.summaryParams?.asset
            ? { ...snap.summaryParams, asset: formatAsset(String(snap.summaryParams.asset), t) }
            : snap.summaryParams
          const summaryText = t(snap.summaryKey, (sParams ?? {}) as Record<string, unknown>) as string
          const tip = `${snap.date} (Day ${snap.index}) · ${summaryText}`

          return (
            <button
              key={snap.date}
              type="button"
              disabled={isFuture}
              title={tip}
              aria-label={tip}
              aria-current={isCurrent ? 'date' : undefined}
              onClick={() => selectByIndex(snap.index)}
              className={cn(
                'group flex min-h-8 min-w-[28px] flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-1 transition-colors',
                isFuture && 'cursor-not-allowed opacity-40',
                !isFuture && !isCurrent && 'hover:bg-[var(--bg-2)]',
                isCurrent && 'bg-[var(--lime-soft)] ring-1 ring-[var(--lime)]',
              )}
            >
              {isFuture ? (
                <Lock size={10} aria-hidden className="text-[var(--fg-2)]" />
              ) : (
                <span
                  aria-hidden
                  className={cn(
                    'block size-2 rounded-full transition-transform',
                    snap.kind === 'trade' && 'bg-[var(--lime)]',
                    snap.kind === 'alert' && 'bg-[var(--warn)]',
                    snap.kind === 'watch' && 'border border-[var(--fg-2)] bg-transparent',
                    isCurrent && 'scale-125',
                  )}
                />
              )}
              <span
                className={cn(
                  'font-mono text-micro leading-none tabular-nums',
                  isCurrent ? 'font-semibold text-[var(--lime)]' : 'text-[var(--fg-2)]',
                )}
              >
                {String(snap.index).padStart(2, '0')}
              </span>
            </button>
          )
        })}
      </div>

      {/* 第三行：当前所选日的紧凑摘要 */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-micro text-[var(--fg-2)]">
        <span className="truncate font-medium text-[var(--fg-1)]">
          {t(active.summaryKey, (summaryParams ?? {}) as Record<string, unknown>) as string}
        </span>
        <span className="font-mono tabular-nums">
          {t('timeline.asOfNote', { date: active.date.slice(5) })}
        </span>
      </div>
    </div>
  )
}
