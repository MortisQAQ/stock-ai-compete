import { totalsOf } from '../store/derive'
import { round } from '../lib/format'
import type {
  DaySnapshot,
  Holding,
  RunEvent,
  RunState,
  Trade,
  TranslationKey,
} from '../types'
import { PIT_PRICE_HISTORY, PIT_REVEALED_OPEN, PRIMARY_SIM_ASSET } from './run'

export interface CalendarDayMeta {
  index: number
  date: string
  weekday: string
  weekdayKey: TranslationKey
}

/** 2024-04-01 至 2024-04-26 共 20 个交易日（与 NAV_SERIES 20 步严格对齐） */
export const TRAINING_CALENDAR: ReadonlyArray<CalendarDayMeta> = [
  { index: 1, date: '2024-04-01', weekday: '周一', weekdayKey: 'timeline.weekdays.mon' },
  { index: 2, date: '2024-04-02', weekday: '周二', weekdayKey: 'timeline.weekdays.tue' },
  { index: 3, date: '2024-04-03', weekday: '周三', weekdayKey: 'timeline.weekdays.wed' },
  { index: 4, date: '2024-04-04', weekday: '周四', weekdayKey: 'timeline.weekdays.thu' },
  { index: 5, date: '2024-04-05', weekday: '周五', weekdayKey: 'timeline.weekdays.fri' },
  { index: 6, date: '2024-04-08', weekday: '周一', weekdayKey: 'timeline.weekdays.mon' },
  { index: 7, date: '2024-04-09', weekday: '周二', weekdayKey: 'timeline.weekdays.tue' },
  { index: 8, date: '2024-04-10', weekday: '周三', weekdayKey: 'timeline.weekdays.wed' },
  { index: 9, date: '2024-04-11', weekday: '周四', weekdayKey: 'timeline.weekdays.thu' },
  { index: 10, date: '2024-04-12', weekday: '周五', weekdayKey: 'timeline.weekdays.fri' },
  { index: 11, date: '2024-04-15', weekday: '周一', weekdayKey: 'timeline.weekdays.mon' },
  { index: 12, date: '2024-04-16', weekday: '周二', weekdayKey: 'timeline.weekdays.tue' },
  { index: 13, date: '2024-04-17', weekday: '周三', weekdayKey: 'timeline.weekdays.wed' },
  { index: 14, date: '2024-04-18', weekday: '周四', weekdayKey: 'timeline.weekdays.thu' },
  { index: 15, date: '2024-04-19', weekday: '周五', weekdayKey: 'timeline.weekdays.fri' },
  { index: 16, date: '2024-04-22', weekday: '周一', weekdayKey: 'timeline.weekdays.mon' },
  { index: 17, date: '2024-04-23', weekday: '周二', weekdayKey: 'timeline.weekdays.tue' },
  { index: 18, date: '2024-04-24', weekday: '周三', weekdayKey: 'timeline.weekdays.wed' },
  { index: 19, date: '2024-04-25', weekday: '周四', weekdayKey: 'timeline.weekdays.thu' },
  { index: 20, date: '2024-04-26', weekday: '周五', weekdayKey: 'timeline.weekdays.fri' },
]

const YILI = '伊利股份 (600887)'
const ZIJIN = PRIMARY_SIM_ASSET
const CMB = '招商银行 (600036)'
const HENGRUI = '恒瑞医药 (600276)'

const TRADE_YILI_BUY: Trade = {
  id: 'buy-yili',
  name: YILI,
  side: '买入',
  quantity: 1000,
  price: 26.5,
  fee: 20,
  time: '2024-04-04 开盘',
  timeKey: 'timeline.trades.buyYiliTime',
  tradeDate: '2024-04-04',
  pnl: null,
  reason: '消费白马现金流折价，建立底仓观察。',
  reasonKey: 'timeline.trades.buyYiliReason',
  evidence: 'ev_004',
  status: '已成交',
  statusKey: 'status.trade.filled',
}

const TRADE_ZIJIN_BUY: Trade = {
  id: 'buy17',
  name: ZIJIN,
  side: '买入',
  quantity: 600,
  price: 18.2,
  fee: 20,
  time: '2024-04-18 开盘',
  timeKey: 'common.simTrades.buy17.time',
  tradeDate: '2024-04-18',
  pnl: null,
  reason: '铜价上行周期与现金流披露稳健，建立观察仓位。',
  reasonKey: 'common.simTrades.buy17.reason',
  evidence: 'ev_011',
  status: '已成交',
  statusKey: 'status.trade.filled',
}

const TRADE_CMB_BUY: Trade = {
  id: 'buy42',
  name: CMB,
  side: '买入',
  quantity: 300,
  price: 31.6,
  fee: 20,
  time: '2024-04-19 开盘',
  timeKey: 'common.simTrades.buy42.time',
  tradeDate: '2024-04-19',
  pnl: null,
  reason: '高股息均衡配置，跟踪拨备与净息差修复。',
  reasonKey: 'common.simTrades.buy42.reason',
  evidence: 'ev_012',
  status: '已成交',
  statusKey: 'status.trade.filled',
}

const TRADE_HENGRUI_BUY: Trade = {
  id: 'buy08',
  name: HENGRUI,
  side: '买入',
  quantity: 100,
  price: 46.8,
  fee: 20,
  time: '2024-04-22 开盘',
  timeKey: 'common.simTrades.buy08.time',
  tradeDate: '2024-04-22',
  pnl: null,
  reason: '小仓位试探创新药管线催化，严控单一标的风险。',
  reasonKey: 'common.simTrades.buy08.reason',
  evidence: 'ev_015',
  status: '已成交',
  statusKey: 'status.trade.filled',
}

const TRADE_YILI_SELL: Trade = {
  id: 'closed',
  name: YILI,
  side: '卖出',
  quantity: 1000,
  price: 28.8086,
  fee: 140,
  time: '2024-04-22 开盘',
  timeKey: 'common.simTrades.closed.time',
  tradeDate: '2024-04-22',
  pnl: 2168.6,
  reason: '达到阶段止盈目标区间后兑现平仓。',
  reasonKey: 'common.simTrades.closed.reason',
  evidence: 'ev_016',
  status: '已成交',
  statusKey: 'status.trade.filled',
}

interface PastBlueprint {
  kind: 'trade' | 'alert' | 'watch'
  summaryKey: TranslationKey
  summaryFallback: string
  assetRef?: string
  cash: number
  realized: number
  fees: number
  holdings: Holding[]
  trades: Trade[]
  decisions: number
  proposalSummary?: DaySnapshot['proposalSummary']
  events: (day: number, date: string, totalDays: number) => Omit<RunEvent, 'id'>[]
}

const YILI_PRICES: Record<number, number> = {
  4: 26.75,
  5: 27.18,
  6: 27.62,
  7: 27.35,
  8: 27.98,
  9: 28.58,
  10: 28.22,
  11: 27.9,
  12: 28.76,
  13: 29.42,
  14: 28.92,
  15: 28.55,
}

const ZIJIN_PRICES: Record<number, number> = {
  14: 19.12,
  15: 19.78,
  16: 20.3,
}

const CMB_PRICES: Record<number, number> = {
  15: 32.1,
  16: 33.22,
}

function holdingsForPastDay(day: number): Holding[] {
  if (day <= 3) return []
  if (day <= 13) {
    return [{ name: YILI, quantity: 1000, sellable: day === 4 ? 0 : 1000, cost: 26.5, price: YILI_PRICES[day] ?? 27.5, entryFee: 20 }]
  }
  if (day === 14) {
    return [
      { name: YILI, quantity: 1000, sellable: 1000, cost: 26.5, price: YILI_PRICES[14], entryFee: 20 },
      { name: ZIJIN, quantity: 600, sellable: 0, cost: 18.2, price: ZIJIN_PRICES[14], entryFee: 20 },
    ]
  }
  if (day === 15) {
    return [
      { name: YILI, quantity: 1000, sellable: 1000, cost: 26.5, price: YILI_PRICES[15], entryFee: 20 },
      { name: ZIJIN, quantity: 600, sellable: 600, cost: 18.2, price: ZIJIN_PRICES[15], entryFee: 20 },
      { name: CMB, quantity: 300, sellable: 0, cost: 31.6, price: CMB_PRICES[15], entryFee: 20 },
    ]
  }
  return [
    { name: ZIJIN, quantity: 600, sellable: 600, cost: 18.2, price: 20.3, entryFee: 20 },
    { name: CMB, quantity: 300, sellable: 300, cost: 31.6, price: 33.22, entryFee: 20 },
    { name: HENGRUI, quantity: 100, sellable: 100, cost: 46.8, price: 45.88, entryFee: 20 },
  ]
}

function tradesUpToDay(day: number): Trade[] {
  const list: Trade[] = []
  if (day >= 4 && day < 16) list.push(TRADE_YILI_BUY)
  if (day >= 14) list.push(TRADE_ZIJIN_BUY)
  if (day >= 15) list.push(TRADE_CMB_BUY)
  if (day >= 16) list.push(TRADE_HENGRUI_BUY, TRADE_YILI_SELL)
  return list
}

function watchEvents(day: number, date: string, totalDays: number): Omit<RunEvent, 'id'>[] {
  return [
    {
      kind: 'agent',
      dayIndex: day,
      dayDate: date,
      divider: `Day ${day} / ${totalDays} · ${date} · 09:15 盘前例行巡检`,
      dividerKey: 'timeline.events.watchDivider',
      title: '维持当前仓位观察，今日无新交易提案',
      titleKey: 'timeline.events.watchTitle',
      body: '盘前已扫描成分池行情与隔夜公告，未出现偏离原定预案的触发条件，继续持有观察仓位。',
      bodyKey: 'timeline.events.watchBody',
      meta: `watch.patrol · ${date}`,
      metaKey: 'timeline.events.watchMeta',
      at: '09:15',
      i18nParams: { day, totalDays, date },
    },
  ]
}

function pastBlueprintFor(day: number, date: string, totalDays: number): PastBlueprint {
  if (day === 4) {
    return {
      kind: 'trade',
      summaryKey: 'timeline.summaries.day4',
      summaryFallback: '建仓 伊利股份 1,000 股',
      assetRef: YILI,
      cash: 73480,
      realized: 0,
      fees: 20,
      holdings: holdingsForPastDay(4),
      trades: tradesUpToDay(4),
      decisions: 4,
      proposalSummary: {
        side: '买入',
        asset: YILI,
        quantity: 1000,
        price: 26.5,
        statusLabel: '历史已成交',
        statusLabelKey: 'timeline.proposalFilled',
        reason: '消费白马现金流折价，于 04-04 开盘建仓 1,000 股建立底仓。',
        reasonKey: 'timeline.trades.buyYiliReason',
        evidence: 'ev_004',
        costBasis: 26.5,
        priceSeries: [
          { date: '04-01', close: 26.2 },
          { date: '04-02', close: 26.35 },
          { date: '04-03', close: 26.48 },
        ],
        revealedOpen: { date: '04-04', open: 26.5, close: 26.75 },
      },
      events: () => [
        {
          kind: 'tool',
          dayIndex: 4,
          dayDate: date,
          stage: 'tool',
          divider: `Day 4 / ${totalDays} · ${date} · 09:15 建仓研究`,
          dividerKey: 'timeline.events.day4Divider',
          title: '筛选消费龙头现金流与股息分位（命中 2 条合格资料）',
          titleKey: 'timeline.events.day4ToolTitle',
          body: '通过受控工具筛选沪深 300 现金流稳定标的，伊利股份 (600887) 分红率处于近 5 年高分位。',
          bodyKey: 'timeline.events.day4ToolBody',
          meta: 'MCP search · 截止 04-03 23:59',
          metaKey: 'timeline.events.day4ToolMeta',
          at: '09:15',
          assetRef: YILI,
          i18nParams: { day: 4, totalDays, date },
          toolCalls: [
            { name: 'screener.csi300_pit', args: 'fcf_yield > 5% · 04-03', durationMs: 112, status: 'ok', hits: 4 },
            { name: 'filings.search_pit', args: '600887 · cutoff=04-03', durationMs: 84, status: 'ok', hits: 2 },
          ],
          searchResults: [
            {
              id: 'ev_004',
              source: '年报现金流',
              sourceKey: 'timeline.events.day4SrSource',
              title: '伊利股份 (600887) 现金分红与自由现金流摘要',
              titleKey: 'timeline.events.day4SrTitle',
              publishedAt: '2024-04-03 19:20',
              tag: 'positive',
              snippet: '经营活动现金流净额稳健覆盖资本开支，当前估值对应股息率具防御优势。',
              snippetKey: 'timeline.events.day4SrSnippet',
              pitPass: true,
            },
          ],
        },
        {
          kind: 'order',
          dayIndex: 4,
          dayDate: date,
          stage: 'decision',
          title: '决定新建底仓 · 伊利股份 (600887) 0 → 1,000 股 @ ¥26.50',
          titleKey: 'timeline.events.day4DecisionTitle',
          body: '按 ¥26.50 限价建仓 1,000 股（占总资产 ~26.5%），T+1 锁定至次日可卖。',
          bodyKey: 'timeline.events.day4DecisionBody',
          meta: 'order.filled · 09:30',
          metaKey: 'timeline.events.day4DecisionMeta',
          at: '09:30',
          assetRef: YILI,
          decision: {
            action: 'open',
            asset: YILI,
            deltaShares: 1000,
            fromShares: 0,
            toShares: 1000,
            limitPrice: 26.5,
            targetWeightPct: 26.5,
            rationale: '以消费白马稳健分红作组合压舱石，首仓买入 1,000 股。',
            rationaleKey: 'timeline.events.day4DecisionRationale',
          },
          followUpStrategy: {
            takeProfit: '反弹至 ¥28.60–¥29.00 区间分批锁盈。',
            takeProfitKey: 'timeline.events.day4StratTP',
            stopLoss: '放量跌破 ¥25.20 止损离场。',
            stopLossKey: 'timeline.events.day4StratSL',
            watchSignals: ['乳制品动销高频跟踪', '沪深 300 北向资金净流向'],
            watchSignalKeys: ['timeline.events.day4Watch1', 'timeline.events.day4Watch2'],
            nextDayPlan: 'T+1 锁定期间仅跟踪收盘估值，不做日内追涨。',
            nextDayPlanKey: 'timeline.events.day4NextPlan',
          },
        },
      ],
    }
  }

  if (day === 9) {
    return {
      kind: 'watch',
      summaryKey: 'timeline.summaries.day9',
      summaryFallback: '按提示词策略放弃追高',
      cash: 73480,
      realized: 0,
      fees: 20,
      holdings: holdingsForPastDay(9),
      trades: tradesUpToDay(9),
      decisions: 3,
      events: () => [
        {
          kind: 'agent',
          dayIndex: 9,
          dayDate: date,
          stage: 'reasoning',
          divider: `Day 9 / ${totalDays} · ${date} · 09:15 盘前评估`,
          dividerKey: 'timeline.events.day9Divider',
          title: '按提示词策略放弃追高短线题材股，维持持币观望',
          titleKey: 'timeline.events.day9Title',
          body: '该短线标的 3 日振幅超 18% 且缺少基本面支撑，结合提示词中「不追高无基本面异动股」的约束，Agent 主动放弃买入，保留现金头寸。',
          bodyKey: 'timeline.events.day9Body',
          meta: 'agent.hold · 09:15',
          metaKey: 'timeline.events.day9Meta',
          at: '09:15',
          i18nParams: { day: 9, totalDays, date },
        },
      ],
    }
  }

  if (day === 14) {
    return {
      kind: 'trade',
      summaryKey: 'timeline.summaries.day14',
      summaryFallback: '建仓 紫金矿业 600 股',
      assetRef: ZIJIN,
      cash: 62540,
      realized: 0,
      fees: 40,
      holdings: holdingsForPastDay(14),
      trades: tradesUpToDay(14),
      decisions: 4,
      proposalSummary: {
        side: '买入',
        asset: ZIJIN,
        quantity: 600,
        price: 18.2,
        statusLabel: '历史已成交',
        statusLabelKey: 'timeline.proposalFilled',
        reason: '铜金价格景气上行，04-18 回踩 ¥18.20 附近买入 600 股。',
        reasonKey: 'common.simTrades.buy17.reason',
        evidence: 'ev_011',
        costBasis: 18.2,
        priceSeries: PIT_PRICE_HISTORY.slice(0, 7),
        revealedOpen: { date: '04-18', open: 18.2, close: 19.12 },
      },
      events: () => [
        {
          kind: 'tool',
          dayIndex: 14,
          dayDate: date,
          stage: 'tool',
          divider: `Day 14 / ${totalDays} · ${date} · 09:15 资源品建仓`,
          dividerKey: 'timeline.events.day14Divider',
          title: '检索 紫金矿业 (601899) 产量指引与有色库存（ev_011）',
          titleKey: 'timeline.events.day14ToolTitle',
          body: '铜矿产能稳步释放叠加海外库存去化，回踩 5 日均线给出较好盈亏比。',
          bodyKey: 'timeline.events.day14ToolBody',
          meta: 'MCP search · 截止 04-17 23:59',
          metaKey: 'timeline.events.day14ToolMeta',
          at: '09:15',
          assetRef: ZIJIN,
          i18nParams: { day: 14, totalDays, date },
          toolCalls: [
            { name: 'filings.search_pit', args: '601899 · cutoff=04-17', durationMs: 105, status: 'ok', hits: 2 },
            { name: 'market.get_kline', args: '601899 · 7d', durationMs: 54, status: 'ok', hits: 7 },
          ],
          searchResults: [
            {
              id: 'ev_011',
              source: '公告披露',
              sourceKey: 'timeline.events.day14SrSource',
              title: '紫金矿业 (601899) 一季度产量快报',
              titleKey: 'timeline.events.day14SrTitle',
              publishedAt: '2024-04-17 18:10',
              tag: 'positive',
              snippet: '矿产铜与矿产金产量同比稳步增长，单位开采成本保持同业低位。',
              snippetKey: 'timeline.events.day14SrSnippet',
              pitPass: true,
            },
          ],
        },
        {
          kind: 'order',
          dayIndex: 14,
          dayDate: date,
          stage: 'decision',
          title: '决定新建仓 · 紫金矿业 (601899) 0 → 600 股 @ ¥18.20',
          titleKey: 'timeline.events.day14DecisionTitle',
          body: '于 09:30 开盘按 ¥18.20 成交 600 股，当日收盘涨至 ¥19.12。',
          bodyKey: 'timeline.events.day14DecisionBody',
          meta: 'order.filled · 09:30',
          metaKey: 'timeline.events.day14DecisionMeta',
          at: '09:30',
          assetRef: ZIJIN,
          decision: {
            action: 'open',
            asset: ZIJIN,
            deltaShares: 600,
            fromShares: 0,
            toShares: 600,
            limitPrice: 18.2,
            targetWeightPct: 11.1,
            rationale: '抓住前日缩量回踩 ¥18.40 后的开盘窗口建立 600 股观察仓。',
            rationaleKey: 'timeline.events.day14DecisionRationale',
          },
        },
      ],
    }
  }

  if (day === 15) {
    return {
      kind: 'trade',
      summaryKey: 'timeline.summaries.day15',
      summaryFallback: '建仓 招商银行 300 股',
      assetRef: CMB,
      cash: 53040,
      realized: 0,
      fees: 60,
      holdings: holdingsForPastDay(15),
      trades: tradesUpToDay(15),
      decisions: 3,
      events: () => [
        {
          kind: 'order',
          dayIndex: 15,
          dayDate: date,
          stage: 'decision',
          divider: `Day 15 / ${totalDays} · ${date} · 09:30 分散配置`,
          dividerKey: 'timeline.events.day15Divider',
          title: '决定新建仓 · 招商银行 (600036) 0 → 300 股 @ ¥31.60',
          titleKey: 'timeline.events.day15Title',
          body: '平衡资源品波动，按 ¥31.60 买入 300 股高股息金融底仓（ev_012）。',
          bodyKey: 'timeline.events.day15Body',
          meta: 'order.filled · 09:30',
          metaKey: 'timeline.events.day15Meta',
          at: '09:30',
          assetRef: CMB,
          i18nParams: { day: 15, totalDays, date },
          decision: {
            action: 'open',
            asset: CMB,
            deltaShares: 300,
            fromShares: 0,
            toShares: 300,
            limitPrice: 31.6,
            targetWeightPct: 9.3,
            rationale: '补充金融低波底仓，降低单一行业敞口。',
            rationaleKey: 'timeline.events.day15Rationale',
          },
        },
      ],
    }
  }

  if (day === 16) {
    return {
      kind: 'trade',
      summaryKey: 'timeline.summaries.day16',
      summaryFallback: '止盈 伊利股份 · 建仓 恒瑞医药',
      assetRef: YILI,
      cash: 77028.6,
      realized: 2168.6,
      fees: 200,
      holdings: holdingsForPastDay(16),
      trades: tradesUpToDay(16),
      decisions: 4,
      events: () => [
        {
          kind: 'order',
          dayIndex: 16,
          dayDate: date,
          stage: 'decision',
          divider: `Day 16 / ${totalDays} · ${date} · 09:30 止盈换仓`,
          dividerKey: 'timeline.events.day16Divider',
          title: '平仓 伊利股份 1,000 股（+¥2,168.60）· 试探建仓 恒瑞医药 100 股',
          titleKey: 'timeline.events.day16Title',
          body: '伊利股份达到 ¥28.81 目标区全额兑现，同时小仓位 ¥46.80 建仓恒瑞医药 (600276) 跟踪创新药催化。',
          bodyKey: 'timeline.events.day16Body',
          meta: 'order.filled · 09:30',
          metaKey: 'timeline.events.day16Meta',
          at: '09:30',
          assetRef: YILI,
          i18nParams: { day: 16, totalDays, date },
          decision: {
            action: 'close',
            asset: YILI,
            deltaShares: -1000,
            fromShares: 1000,
            toShares: 0,
            limitPrice: 28.81,
            targetWeightPct: 0,
            rationale: '兑现消费底仓阶段收益，释放现金至 ¥77,028.60。',
            rationaleKey: 'timeline.events.day16Rationale',
          },
        },
      ],
    }
  }

  // Quiet hold/patrol days (Days 1–3, 5–8, 10–13)
  let cash = 100000
  let fees = 0
  if (day >= 5) {
    cash = 73480
    fees = 20
  }
  return {
    kind: 'watch',
    summaryKey: day <= 3 ? 'timeline.summaries.watchScreen' : 'timeline.summaries.watchHold',
    summaryFallback: day <= 3 ? '盘前初筛 · 持币观察' : '持仓观察 · 无成交',
    cash,
    realized: 0,
    fees,
    holdings: holdingsForPastDay(day),
    trades: tradesUpToDay(day),
    decisions: 1,
    events: () => watchEvents(day, date, totalDays),
  }
}

/**
 * 构建 20 个交易日（2024-04-01 → 2024-04-26）完整快照：
 * - Day 1–16：不可变历史收盘快照（现金 + 持仓市值严格等于净值）；
 * - Day 17：当前实时状态 RunState 实时投影；
 * - Day 18–20：未来日锁定，仅在 /goal 推进到 Day 20 后解锁。
 */
export function buildTimelineSnapshots(state: RunState): DaySnapshot[] {
  const totalDays = state.totalDays ?? 20
  const currentDay = state.day ?? 17
  const scale = state.initial / 100000
  const snapshots: DaySnapshot[] = []
  let prevEquity = state.initial

  for (const cal of TRAINING_CALENDAR) {
    const idx = cal.index

    if (idx < 17) {
      const bp = pastBlueprintFor(idx, cal.date, totalDays)
      const holdings = bp.holdings.map((h) => ({ ...h }))
      const market = round(holdings.reduce((s, h) => s + h.quantity * h.price, 0))
      const baseCash = bp.cash
      const cash = round(baseCash + (state.initial - 100000))
      const equity = round(cash + market)
      const dayPnl = idx === 1 ? 0 : round(equity - prevEquity)
      const cumPnl = round(equity - state.initial)
      prevEquity = equity

      snapshots.push({
        index: idx,
        date: cal.date,
        weekday: cal.weekday,
        weekdayKey: cal.weekdayKey,
        kind: bp.kind,
        summary: bp.summaryFallback,
        summaryKey: bp.summaryKey,
        summaryParams: bp.assetRef ? { asset: bp.assetRef } : undefined,
        equity,
        cash,
        market,
        dayPnl,
        cumPnl,
        realized: bp.realized,
        fees: bp.fees,
        holdings,
        trades: bp.trades.map((t) => ({ ...t })),
        decisions: bp.decisions,
        settled: true,
        isCurrentLiveDay: false,
        proposalSummary: bp.proposalSummary,
        events: bp.events(idx, cal.date, totalDays).map((e, i) => ({
          ...e,
          id: idx * 100 + i + 1,
        })),
      })
      continue
    }

    if (idx === 17) {
      const liveTotals = totalsOf(state)
      const dayPnl = round(liveTotals.equity - prevEquity)
      prevEquity = liveTotals.equity
      const kind: DaySnapshot['kind'] =
        state.proposal.status === 'rejected'
          ? 'alert'
          : state.proposal.status === 'filled' || state.proposal.status === 'submitted'
            ? 'trade'
            : 'trade'

      const isLiveDay17 = currentDay === 17
      const proposalAsset = state.proposal.asset ?? PRIMARY_SIM_ASSET
      const matchedHolding = state.holdings.find((h) => h.name === proposalAsset)

      snapshots.push({
        index: 17,
        date: cal.date,
        weekday: cal.weekday,
        weekdayKey: cal.weekdayKey,
        kind,
        summary: '紫金矿业减仓 100 股提案',
        summaryKey: 'timeline.summaries.day17',
        summaryParams: { asset: proposalAsset },
        equity: liveTotals.equity,
        cash: state.cash,
        market: liveTotals.market,
        dayPnl,
        cumPnl: liveTotals.net,
        realized: state.realized,
        fees: state.fees,
        holdings: state.holdings.map((h) => ({ ...h })),
        trades: state.trades.map((t) => ({ ...t })),
        decisions: state.events.filter((e) => e.kind === 'agent' || e.kind === 'order').length,
        settled: state.phase === 'close_settle',
        isCurrentLiveDay: isLiveDay17,
        proposalSummary: isLiveDay17
          ? undefined
          : {
              side: state.proposal.side ?? '卖出',
              asset: proposalAsset,
              quantity: state.proposal.quantity,
              price: state.proposal.price,
              statusLabel: '历史已归档',
              statusLabelKey: 'timeline.proposalFilled',
              reason: state.proposal.reason ?? '',
              reasonKey: state.proposal.reasonKey ?? 'events.sim.proposalReason',
              evidence: state.proposal.evidence ?? 'ev_018 / ev_024',
              costBasis: matchedHolding?.cost ?? 18.2,
              priceSeries: PIT_PRICE_HISTORY,
              revealedOpen: PIT_REVEALED_OPEN,
            },
        events: state.events,
      })
      continue
    }

    // Day 18–20
    const unlocked = currentDay >= idx
    const futureEquities: Record<number, number> = {
      18: round(103420 * scale),
      19: round(103010 * scale),
      20: round(103762.6 * scale),
    }
    const equity = unlocked ? (futureEquities[idx] ?? prevEquity) : prevEquity
    const dayPnl = unlocked ? round(equity - prevEquity) : 0
    if (unlocked) prevEquity = equity

    snapshots.push({
      index: idx,
      date: cal.date,
      weekday: cal.weekday,
      weekdayKey: cal.weekdayKey,
      kind: unlocked ? 'watch' : 'future',
      summary: unlocked ? '自主推进收盘归档' : '尚未推进',
      summaryKey: unlocked ? 'timeline.summaries.futureDone' : 'timeline.summaries.futureLocked',
      equity,
      cash: state.cash,
      market: round(equity - state.cash),
      dayPnl,
      cumPnl: round(equity - state.initial),
      realized: state.realized,
      fees: state.fees,
      holdings: state.holdings.map((h) => ({ ...h })),
      trades: state.trades.map((t) => ({ ...t })),
      decisions: unlocked ? 2 : 0,
      settled: unlocked,
      isCurrentLiveDay: unlocked && idx === currentDay,
      events: unlocked ? watchEvents(idx, cal.date, totalDays).map((e, i) => ({ ...e, id: idx * 100 + i + 1 })) : [],
    })
  }

  return snapshots
}
