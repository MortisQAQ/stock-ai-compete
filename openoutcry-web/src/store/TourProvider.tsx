import { create } from 'zustand'

import { safeGetStorage, safeSetStorage } from '../lib/storage'
import type { TranslationKey } from '../types'

const TOUR_SEEN_KEY = 'oo_tour_seen'

export interface TourStep {
  id: string
  route: string
  targetSelector: string
  requirementKey: TranslationKey
  shortLabelKey: TranslationKey
  titleKey: TranslationKey
  bodyKey: TranslationKey
  placement?: 'bottom' | 'top' | 'right' | 'left'
}

export const TOUR_STEPS: ReadonlyArray<TourStep> = [
  {
    id: 'connect',
    route: '/connect',
    targetSelector: '[data-tour="connect-roster"]',
    requirementKey: 'tour.steps.connect.req',
    shortLabelKey: 'tour.steps.connect.short',
    titleKey: 'tour.steps.connect.title',
    bodyKey: 'tour.steps.connect.body',
    placement: 'bottom',
  },
  {
    id: 'studio',
    route: '/studio',
    targetSelector: '[data-tour="studio-mandate"]',
    requirementKey: 'tour.steps.studio.req',
    shortLabelKey: 'tour.steps.studio.short',
    titleKey: 'tour.steps.studio.title',
    bodyKey: 'tour.steps.studio.body',
    placement: 'top',
  },
  {
    id: 'trace',
    route: '/training',
    targetSelector: '[data-tour="training-trace"]',
    requirementKey: 'tour.steps.trace.req',
    shortLabelKey: 'tour.steps.trace.short',
    titleKey: 'tour.steps.trace.title',
    bodyKey: 'tour.steps.trace.body',
    placement: 'right',
  },
  {
    id: 'proposal',
    route: '/training',
    targetSelector: '[data-tour="training-proposal"]',
    requirementKey: 'tour.steps.proposal.req',
    shortLabelKey: 'tour.steps.proposal.short',
    titleKey: 'tour.steps.proposal.title',
    bodyKey: 'tour.steps.proposal.body',
    placement: 'bottom',
  },
  {
    id: 'timeline',
    route: '/training',
    targetSelector: '[data-tour="training-timeline"]',
    requirementKey: 'tour.steps.timeline.req',
    shortLabelKey: 'tour.steps.timeline.short',
    titleKey: 'tour.steps.timeline.title',
    bodyKey: 'tour.steps.timeline.body',
    placement: 'bottom',
  },
  {
    id: 'review',
    route: '/review',
    targetSelector: '[data-tour="review-compare"]',
    requirementKey: 'tour.steps.review.req',
    shortLabelKey: 'tour.steps.review.short',
    titleKey: 'tour.steps.review.title',
    bodyKey: 'tour.steps.review.body',
    placement: 'bottom',
  },
  {
    id: 'live',
    route: '/live',
    targetSelector: '[data-tour="live-proposal"]',
    requirementKey: 'tour.steps.live.req',
    shortLabelKey: 'tour.steps.live.short',
    titleKey: 'tour.steps.live.title',
    bodyKey: 'tour.steps.live.body',
    placement: 'bottom',
  },
]

function readInitialSeen(): boolean {
  return safeGetStorage(TOUR_SEEN_KEY) === '1'
}

function markSeenStorage() {
  safeSetStorage(TOUR_SEEN_KEY, '1')
}

export interface TourStartOptions {
  dock?: boolean
}

export interface TourStoreState {
  active: boolean
  stepIndex: number
  dockMode: boolean
  seen: boolean
  nudgeDismissed: boolean
  start: (step?: number, opts?: TourStartOptions) => void
  goTo: (step: number) => void
  next: () => void
  prev: () => void
  setDockMode: (dock: boolean) => void
  toggleDockMode: () => void
  skip: () => void
  finish: () => void
  dismissNudge: () => void
  resetSeenForTest: () => void
}

export const useTourStore = create<TourStoreState>((set, get) => ({
  active: false,
  stepIndex: 0,
  dockMode: false,
  seen: readInitialSeen(),
  nudgeDismissed: false,

  start: (step = 0, opts) => {
    markSeenStorage()
    const bounded = Math.max(0, Math.min(TOUR_STEPS.length - 1, step))
    set({
      active: true,
      stepIndex: bounded,
      dockMode: Boolean(opts?.dock),
      seen: true,
      nudgeDismissed: true,
    })
  },

  goTo: (step: number) => {
    const bounded = Math.max(0, Math.min(TOUR_STEPS.length - 1, step))
    set({ stepIndex: bounded })
  },

  next: () => {
    const { stepIndex } = get()
    if (stepIndex >= TOUR_STEPS.length - 1) {
      get().finish()
      return
    }
    set({ stepIndex: stepIndex + 1 })
  },

  prev: () => {
    const { stepIndex } = get()
    if (stepIndex <= 0) return
    set({ stepIndex: stepIndex - 1 })
  },

  setDockMode: (dock: boolean) => {
    set({ dockMode: dock })
  },

  toggleDockMode: () => {
    set((s) => ({ dockMode: !s.dockMode }))
  },

  skip: () => {
    markSeenStorage()
    set({ active: false, dockMode: false, seen: true, nudgeDismissed: true })
  },

  finish: () => {
    markSeenStorage()
    set({ active: false, dockMode: false, seen: true, nudgeDismissed: true })
  },

  dismissNudge: () => {
    markSeenStorage()
    set({ seen: true, nudgeDismissed: true })
  },

  resetSeenForTest: () => {
    try {
      window.localStorage?.removeItem(TOUR_SEEN_KEY)
    } catch {
      /* ignore */
    }
    set({ active: false, stepIndex: 0, dockMode: false, seen: false, nudgeDismissed: false })
  },
}))
