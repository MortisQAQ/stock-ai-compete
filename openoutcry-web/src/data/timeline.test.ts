import { describe, expect, it } from 'vitest'

import { fixedT } from '../i18n'
import {
  formatAsset,
  formatDecision,
  formatEvent,
  formatReasoning,
  formatSearchResult,
  formatStrategy,
  formatTrade,
} from '../i18n/helpers'
import { TOUR_STEPS, useTourStore } from '../store/TourProvider'
import { runReducer } from '../store/runReducer'
import { buildTimelineSnapshots } from './timeline'
import { createInitialRun, PRIMARY_SIM_ASSET } from './run'

const CJK_RE = /[\u4e00-\u9fff]/

describe('timeline 20-day snapshots & tour i18n coverage', () => {
  it('builds 20 trading days with exact cash+market=equity math and future locking until /goal completion', () => {
    const initial = createInitialRun('native')
    const snaps = buildTimelineSnapshots(initial)

    expect(snaps).toHaveLength(20)
    expect(snaps[0].date).toBe('2024-04-01')
    expect(snaps[16].date).toBe('2024-04-23')
    expect(snaps[16].isCurrentLiveDay).toBe(true)
    expect(snaps[17].kind).toBe('future')
    expect(snaps[18].kind).toBe('future')
    expect(snaps[19].kind).toBe('future')

    for (const s of snaps.slice(0, 17)) {
      expect(s.cash + s.market).toBeCloseTo(s.equity, 1)
    }
    expect(snaps[16].holdings.some((h) => h.name === PRIMARY_SIM_ASSET)).toBe(true)

    const finished = runReducer(initial, { type: 'completeGoalRun' })
    const unlockedSnaps = buildTimelineSnapshots(finished)
    expect(unlockedSnaps[16].isCurrentLiveDay).toBe(false)
    expect(unlockedSnaps[16].proposalSummary).toBeDefined()
    expect(unlockedSnaps[17].kind).not.toBe('future')
    expect(unlockedSnaps[18].kind).not.toBe('future')
    expect(unlockedSnaps[19].kind).not.toBe('future')
    expect(unlockedSnaps[19].isCurrentLiveDay).toBe(true)
  })

  it('transitions Guided Tour store through start, next, prev, skip, and finish cleanly', () => {
    const store = useTourStore.getState()
    store.resetSeenForTest()
    expect(useTourStore.getState().active).toBe(false)
    expect(useTourStore.getState().seen).toBe(false)

    store.start(0)
    expect(useTourStore.getState().active).toBe(true)
    expect(useTourStore.getState().stepIndex).toBe(0)
    expect(useTourStore.getState().dockMode).toBe(false)
    expect(useTourStore.getState().seen).toBe(true)

    store.next()
    expect(useTourStore.getState().stepIndex).toBe(1)
    store.goTo(4)
    expect(useTourStore.getState().stepIndex).toBe(4)
    store.prev()
    expect(useTourStore.getState().stepIndex).toBe(3)
    store.toggleDockMode()
    expect(useTourStore.getState().dockMode).toBe(true)

    store.start(TOUR_STEPS.length - 1, { dock: true })
    expect(useTourStore.getState().dockMode).toBe(true)
    store.next()
    expect(useTourStore.getState().active).toBe(false)
    expect(useTourStore.getState().dockMode).toBe(false)

    store.start(2)
    store.skip()
    expect(useTourStore.getState().active).toBe(false)
  })

  it('localizes all 20 timeline snapshots and 7 guided tour steps into English with zero Chinese characters', () => {
    const t = fixedT('en')
    const snaps = buildTimelineSnapshots(createInitialRun('native'))

    for (const snap of snaps) {
      expect(t(snap.weekdayKey)).not.toMatch(CJK_RE)
      const params = snap.summaryParams?.asset
        ? { ...snap.summaryParams, asset: formatAsset(String(snap.summaryParams.asset), t) }
        : snap.summaryParams
      const summary = t(snap.summaryKey, (params ?? {}) as Record<string, unknown>) as string
      expect(summary).not.toMatch(CJK_RE)

      for (const tr of snap.trades) {
        const tv = formatTrade(tr, t)
        expect(tv.name).not.toMatch(CJK_RE)
        expect(tv.side).not.toMatch(CJK_RE)
        expect(tv.time).not.toMatch(CJK_RE)
        expect(tv.reason).not.toMatch(CJK_RE)
      }

      for (const ev of snap.events) {
        const evView = formatEvent(ev, t)
        expect(evView.title).not.toMatch(CJK_RE)
        expect(evView.body).not.toMatch(CJK_RE)
        expect(evView.meta).not.toMatch(CJK_RE)
        if (evView.divider) expect(evView.divider).not.toMatch(CJK_RE)

        for (const sr of ev.searchResults ?? []) {
          const sv = formatSearchResult(sr, t)
          expect(sv.source).not.toMatch(CJK_RE)
          expect(sv.title).not.toMatch(CJK_RE)
          expect(sv.snippet).not.toMatch(CJK_RE)
        }
        if (ev.reasoning) {
          const rv = formatReasoning(ev.reasoning, t)
          expect(rv.conclusion).not.toMatch(CJK_RE)
          for (const f of rv.factors) {
            expect(f.label).not.toMatch(CJK_RE)
            expect(f.detail).not.toMatch(CJK_RE)
          }
        }
        if (ev.decision) {
          const dv = formatDecision(ev.decision, t)
          expect(dv.asset).not.toMatch(CJK_RE)
          expect(dv.rationale).not.toMatch(CJK_RE)
        }
        if (ev.followUpStrategy) {
          const fv = formatStrategy(ev.followUpStrategy, t)
          expect(fv.takeProfit).not.toMatch(CJK_RE)
          expect(fv.stopLoss).not.toMatch(CJK_RE)
          expect(fv.nextDayPlan).not.toMatch(CJK_RE)
          for (const sig of fv.watchSignals) {
            expect(sig).not.toMatch(CJK_RE)
          }
        }
      }
    }

    for (const step of TOUR_STEPS) {
      expect(t(step.requirementKey)).not.toMatch(CJK_RE)
      expect(t(step.shortLabelKey)).not.toMatch(CJK_RE)
      expect(t(step.titleKey)).not.toMatch(CJK_RE)
      expect(t(step.bodyKey)).not.toMatch(CJK_RE)
    }
    expect(t('tour.checks.proposalStep1Todo')).not.toMatch(CJK_RE)
    expect(t('tour.checks.proposalStep2Todo')).not.toMatch(CJK_RE)
    expect(t('tour.checks.liveLoggedTodo')).not.toMatch(CJK_RE)
    expect(t('tour.actions.openOnboard')).not.toMatch(CJK_RE)
    expect(t('tour.actions.openRerun')).not.toMatch(CJK_RE)
    expect(t('tour.actions.openTrace')).not.toMatch(CJK_RE)
  })
})
