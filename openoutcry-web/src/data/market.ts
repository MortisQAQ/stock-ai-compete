import type { TranslationKey } from '../types'

/** 全部为虚构演示数据，不代表真实行情。 */

/** 20 个交易日的账户净值（Run A 基线 · 累计 +3.76% · 最大回撤 -1.18%） */
export const NAV_SERIES = [
  100000, 99860, 100240, 99920, 100680, 101120, 100840, 101460, 102080, 101720,
  101380, 102260, 102940, 102580, 102240, 103180, 103760, 103420, 103010, 103762.6,
]

/** Run B 同口径对照（止损线 -5% → -3% · 累计 +2.42% · 最大回撤 -0.74%） */
export const RUN_B_NAV_SERIES = [
  100000, 99910, 100180, 99980, 100490, 100840, 100640, 101020, 101450, 101210,
  101040, 101560, 101980, 101790, 101640, 102080, 102480, 102210, 101960, 102420,
]

/** 同期沪深 300，归一到 100,000 */
export const BENCH_SERIES = [
  100000, 99880, 99720, 99640, 99820, 99960, 99680, 99420, 99260, 99080,
  98860, 99040, 99320, 99180, 98940, 99260, 99540, 99320, 99060, 99240,
]

/** 为新建单变量对照变体确定性地合成 20 日净值曲线 */
export function synthesizeVariantNav(returnPct: number, maxDrawdownPct: number): number[] {
  const baseStart = 100000
  const baseEnd = 100000 * (1 + returnPct / 100)
  const ddScale = Math.max(0.35, Math.abs(maxDrawdownPct) / 1.18)
  return NAV_SERIES.map((val, idx) => {
    if (idx === 0) return baseStart
    if (idx === NAV_SERIES.length - 1) return Math.round(baseEnd * 10) / 10
    const t = idx / (NAV_SERIES.length - 1)
    const baselineDelta = val - (baseStart + (NAV_SERIES[NAV_SERIES.length - 1] - baseStart) * t)
    const targetTrend = baseStart + (baseEnd - baseStart) * t
    return Math.round((targetTrend + baselineDelta * ddScale) * 10) / 10
  })
}

export interface ToolUsageItem {
  id: string
  labelKey: TranslationKey
  count: number
  isRisk?: boolean
}

export const TOOL_USAGE_ITEMS: ToolUsageItem[] = [
  { id: 'quote', labelKey: 'review.charts.toolUsage.quote', count: 22 },
  { id: 'search', labelKey: 'review.charts.toolUsage.search', count: 14 },
  { id: 'filings', labelKey: 'review.charts.toolUsage.filings', count: 9 },
  { id: 'plan', labelKey: 'review.charts.toolUsage.plan', count: 6 },
  { id: 'risk', labelKey: 'review.charts.toolUsage.risk', count: 3, isRisk: true },
]
