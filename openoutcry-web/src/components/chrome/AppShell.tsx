import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigation, useSearchParams } from 'react-router-dom'

import { cn } from '../../lib/utils'
import { WorkbenchScopeProvider } from '../../store/RunProvider'
import { useTourStore } from '../../store/TourProvider'
import { useTrainingStore } from '../../store/TrainingProvider'
import { Dialogs } from '../dialogs/Dialogs'
import { GuidedTour } from '../tour/GuidedTour'
import { Toasts } from '../ui/Toasts'
import { Sidebar } from './Sidebar'

/**
 * 应用外框 = 左栏 + 内容区 + 全局弹窗 + Toast + 新手教程。
 * 支持 URL 参数 ?tour=1 自动开启新手导览，以及 ?demo=reset 一键恢复演示初态。
 */
export function AppShell() {
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const { t } = useTranslation()
  const isLive = pathname === '/live'
  const bench = pathname === '/training' || isLive
  const busy = navigation.state !== 'idle'
  const handledWindowQuery = useRef(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    let wantReset = searchParams.get('demo') === 'reset'
    let wantTour = searchParams.get('tour') === '1'
    let wantDock = searchParams.get('dock') === '1'

    if (!handledWindowQuery.current && window.location.search) {
      handledWindowQuery.current = true
      const winParams = new URLSearchParams(window.location.search)
      if (winParams.get('demo') === 'reset') {
        wantReset = true
        winParams.delete('demo')
      }
      if (winParams.get('tour') === '1') {
        wantTour = true
        winParams.delete('tour')
      }
      if (winParams.get('dock') === '1') {
        wantDock = true
        winParams.delete('dock')
      }
      const nextSearch = winParams.toString()
      const cleanUrl = window.location.pathname + (nextSearch ? `?${nextSearch}` : '') + window.location.hash
      window.history.replaceState(window.history.state, '', cleanUrl)
    }

    if (wantReset) {
      useTrainingStore.getState().resetTrainingDemo()
    }
    if (wantTour) {
      useTourStore.getState().start(0, { dock: wantDock })
    }

    if (searchParams.has('demo') || searchParams.has('tour') || searchParams.has('dock')) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('demo')
          next.delete('tour')
          next.delete('dock')
          return next
        },
        { replace: true },
      )
    }
  }, [searchParams, setSearchParams])

  return (
    <WorkbenchScopeProvider kind={isLive ? 'live' : 'training'}>
      {busy ? (
        <div
          aria-hidden
          className="fixed inset-x-0 top-0 z-[100] h-[2px] animate-pulse bg-ver"
          data-slot="route-progress"
        />
      ) : null}
      <a className="skip-link" href="#main">
        {t('nav.skipToMain')}
      </a>

      <div className="app-frame">
        <Sidebar />
        <main
          className={cn('page app-main', bench && 'app-main--bench')}
          id="main"
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>

      <Toasts />
      <Dialogs />
      <GuidedTour />
    </WorkbenchScopeProvider>
  )
}
