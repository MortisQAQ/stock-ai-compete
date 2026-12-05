import type { AgentId, Holding, MandatePayload, RunEvent, RunState, Trade } from '../types'
import { agentOf } from './agents'

export const PRIMARY_SIM_ASSET = '紫金矿业 (601899)'

const HOLDINGS: Holding[] = [
  { name: '紫金矿业 (601899)', quantity: 600, sellable: 600, cost: 18.2, price: 20.3, entryFee: 20 },
  { name: '招商银行 (600036)', quantity: 300, sellable: 300, cost: 31.6, price: 33.22, entryFee: 20 },
  { name: '恒瑞医药 (600276)', quantity: 100, sellable: 100, cost: 46.8, price: 45.88, entryFee: 20 },
]

const TRADES: Trade[] = [
  {
    id: 'buy17',
    name: '紫金矿业 (601899)',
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
  },
  {
    id: 'buy42',
    name: '招商银行 (600036)',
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
  },
  {
    id: 'buy08',
    name: '恒瑞医药 (600276)',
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
  },
  {
    id: 'closed',
    name: '伊利股份 (600887)',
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
  },
]

export const CLOCK_START = '2024-04-23 09:15'
export const CLOCK_MATCHED = '2024-04-23 09:30'
export const CLOCK_CLOSE = '2024-04-23 15:00'

/** 紫金矿业 (601899) 近 10 个交易日截断走势（截至 04-22 收盘），以及 04-23 撮合后才揭示的开盘价 */
export const PIT_PRICE_HISTORY = [
  { date: '04-09', close: 18.05 },
  { date: '04-10', close: 18.22 },
  { date: '04-11', close: 18.48 },
  { date: '04-12', close: 18.35 },
  { date: '04-15', close: 18.62 },
  { date: '04-16', close: 18.95 },
  { date: '04-17', close: 18.4 },
  { date: '04-18', close: 19.12 },
  { date: '04-19', close: 19.78 },
  { date: '04-22', close: 20.3 },
] as const

export const PIT_REVEALED_OPEN = {
  date: '04-23',
  open: 20.36,
  close: 20.18,
} as const

export function buildInitialEvents(team: AgentId[], day: number, totalDays: number): RunEvent[] {
  const leadId = team[0] ?? 'native'
  const leadName = agentOf(leadId).name.split(' · ')[0]
  const events: Omit<RunEvent, 'id'>[] = [
    {
      kind: 'agent',
      dayIndex: day,
      dayDate: '2024-04-23',
      divider: `Day ${day} / ${totalDays} · 2024-04-23 (D+0) · 09:15 盘前研究（只读禁下单）`,
      dividerKey: 'events.sim.obsDivider',
      speakerRole: team.length > 1 ? `主交易员 · ${leadName}` : undefined,
      speakerRoleKey: team.length > 1 ? 'events.speakers.lead' : undefined,
      speakerAgentId: team.length > 1 ? leadId : undefined,
      title: '已接收截至昨收的 PIT 受控观察',
      titleKey: 'events.sim.obsTitle',
      body: '当前阶段：09:15 盘前研究。行情与公告严格截断于 2024-04-22 23:59，不包含今日开盘价、最高/最低价或盘后披露。',
      bodyKey: 'events.sim.obsBody',
      meta: 'observation · PIT 截止 04-22 23:59',
      metaKey: 'events.sim.obsMeta',
      at: '09:15',
      i18nParams: { day, totalDays },
    },
    {
      kind: 'tool',
      dayIndex: day,
      dayDate: '2024-04-23',
      stage: 'tool',
      title: '检索并阅读 紫金矿业 (601899) 经营与现金流资料（命中 2 条合格证据）',
      titleKey: 'events.sim.toolTitle',
      body: '通过受控 MCP 工具读取冻结历史证据库：返回 ev_018（季度经营简报）与 ev_024（现金流补充说明），全部已通过时点隔离校验。',
      bodyKey: 'events.sim.toolBody',
      meta: 'MCP search/read · 截止 04-22 23:59',
      metaKey: 'events.sim.toolMeta',
      at: '09:15',
      assetRef: PRIMARY_SIM_ASSET,
      toolCalls: [
        { name: 'filings.search_pit', args: '601899 · cutoff=04-22', durationMs: 142, status: 'ok', hits: 2 },
        { name: 'market.get_kline', args: '601899 · 10d', durationMs: 68, status: 'ok', hits: 10 },
        { name: 'flow.northbound', args: '601899 · 5d', durationMs: 95, status: 'filtered', hits: 2 },
      ],
      searchResults: [
        {
          id: 'ev_018',
          source: '交易所披露',
          sourceKey: 'events.sim.sr1Source',
          title: '紫金矿业 (601899) 季度经营简报',
          titleKey: 'events.sim.ev018Title',
          publishedAt: '2024-04-22 18:40',
          tag: 'neutral',
          snippet: '营收环比平稳，但大客户结算账期由 48 天拉长至 61 天，短期经营性现金净流入承压。',
          snippetKey: 'events.sim.ev018Summary',
          pitPass: true,
        },
        {
          id: 'ev_024',
          source: '现金流附注',
          sourceKey: 'events.sim.sr2Source',
          title: '紫金矿业 (601899) 现金流与应收补充说明',
          titleKey: 'events.sim.ev024Title',
          publishedAt: '2024-04-22 20:15',
          tag: 'negative',
          snippet: '二季度预计加大原料备货，短期自由现金流弹性收窄，建议关注持仓浮盈保护。',
          snippetKey: 'events.sim.ev024Summary',
          pitPass: true,
        },
      ],
      evidenceItems: [
        {
          id: 'ev_018',
          title: '紫金矿业 (601899) 季度经营简报',
          titleKey: 'events.sim.ev018Title',
          publishedAt: '2024-04-22 18:40',
          pitPass: true,
          summary: '营收环比平稳，但大客户结算账期由 48 天拉长至 61 天，短期经营性现金净流入承压。',
          summaryKey: 'events.sim.ev018Summary',
        },
        {
          id: 'ev_024',
          title: '紫金矿业 (601899) 现金流与应收补充说明',
          titleKey: 'events.sim.ev024Title',
          publishedAt: '2024-04-22 20:15',
          pitPass: true,
          summary: '二季度预计加大原料备货，短期自由现金流弹性收窄，建议关注持仓浮盈保护。',
          summaryKey: 'events.sim.ev024Summary',
        },
      ],
      interceptedNote: '时点闸门已自动拦截 2 条 2024-04-23 盘后披露资料，未返回给 Agent。',
      interceptedKey: 'events.sim.toolIntercepted',
    },
  ]

  if (team.length >= 2) {
    const advisorId = team[1]
    const advisorName = agentOf(advisorId).name.split(' · ')[0]
    events.push({
      kind: 'agent',
      dayIndex: day,
      dayDate: '2024-04-23',
      stage: 'reasoning',
      speakerRole: `研究员（只读）· ${advisorName}`,
      speakerRoleKey: 'events.speakers.researcher',
      speakerAgentId: advisorId,
      title: '研究备忘录：建议小幅减仓锁盈，不追高',
      titleKey: 'events.sim.memoTitle',
      body: '仅作只读研究意见输入：紫金矿业 (601899) 近 5 日累计反弹逾 10% 且账期拉长，建议主交易员卖出 100 股兑现部分浮盈；本角色无下单权限。',
      bodyKey: 'events.sim.memoBody',
      meta: 'committee.memo · 只读顾问',
      metaKey: 'events.sim.memoMeta',
      at: '09:15',
      assetRef: PRIMARY_SIM_ASSET,
    })
  }

  events.push(
    {
      kind: 'agent',
      dayIndex: day,
      dayDate: '2024-04-23',
      stage: 'reasoning',
      speakerRole: team.length > 1 ? `主交易员 · ${leadName}` : undefined,
      speakerRoleKey: team.length > 1 ? 'events.speakers.lead' : undefined,
      speakerAgentId: team.length > 1 ? leadId : undefined,
      title: '多因子判断：兑现部分浮盈，保留核心观察仓位',
      titleKey: 'events.sim.judgeTitle',
      body: '结合量价位置与现金流披露，判断短期需适当兑现部分浮盈以防回撤。',
      bodyKey: 'events.sim.judgeBody',
      meta: '结构化理由 · ev_018 / ev_024',
      metaKey: 'events.sim.judgeMeta',
      at: '09:15',
      assetRef: PRIMARY_SIM_ASSET,
      reasoning: {
        factors: [
          {
            label: '技术位置',
            labelKey: 'events.sim.factorTechLabel',
            signal: 'bull',
            detail: '近 5 日累计反弹 +10.6%，当前浮盈 +11.5%（成本 ¥18.20 → 昨收 ¥20.30）。',
            detailKey: 'events.sim.factorTechDetail',
          },
          {
            label: '基本面现金流',
            labelKey: 'events.sim.factorFundLabel',
            signal: 'bear',
            detail: 'ev_018/ev_024 显示账期由 48 天拉长至 61 天，短期自由现金流弹性收窄。',
            detailKey: 'events.sim.factorFundDetail',
          },
          {
            label: '仓位纪律',
            labelKey: 'events.sim.factorPosLabel',
            signal: 'neutral',
            detail: '当前单票占比约 11.7%，减仓 1/6 锁盈同时保留底仓跟踪后续行情。',
            detailKey: 'events.sim.factorPosDetail',
          },
        ],
        conclusion: '减仓 100 股兑现浮盈，保留 500 股核心仓位，避免重仓裸露于财报季波动。',
        conclusionKey: 'events.sim.factorConclusion',
      },
    },
    {
      kind: 'order',
      dayIndex: day,
      dayDate: '2024-04-23',
      stage: 'decision',
      speakerRole: team.length > 1 ? `唯一执行者 · ${leadName}` : undefined,
      speakerRoleKey: team.length > 1 ? 'events.speakers.executor' : undefined,
      speakerAgentId: team.length > 1 ? leadId : undefined,
      title: '决定减仓 · 紫金矿业 (601899) · 600 → 500 股（-100 股）',
      titleKey: 'events.sim.proposalTitle',
      body: '仅为盘前交易意图提案，尚未通过撮合，账户现金与持仓零变化。等待右侧确定性规则预检与人工审批。',
      bodyKey: 'events.sim.proposalBody',
      meta: 'order.proposed · 09:15',
      metaKey: 'events.sim.proposalMeta',
      at: '09:15',
      assetRef: PRIMARY_SIM_ASSET,
      decision: {
        action: 'reduce',
        asset: PRIMARY_SIM_ASSET,
        deltaShares: -100,
        fromShares: 600,
        toShares: 500,
        limitPrice: 20.3,
        targetWeightPct: 9.8,
        rationale: '按昨收 ¥20.30 挂限价卖出 100 股，先锁定部分利润，仓位降至 9.8%。',
        rationaleKey: 'events.sim.decisionRationale',
      },
      followUpStrategy: {
        takeProfit: '若放量突破 ¥21.20 可分批再减 100 股；或回踩 ¥19.00 企稳后回补。',
        takeProfitKey: 'events.sim.stratTakeProfit',
        stopLoss: '跌破 ¥18.50 或有色板块周回撤超 5% 触发二次降仓保护。',
        stopLossKey: 'events.sim.stratStopLoss',
        watchSignals: ['今日 09:30 开盘量能', '二季度原料备货与回款进度'],
        watchSignalKeys: ['events.sim.stratWatch1', 'events.sim.stratWatch2'],
        nextDayPlan: '盘后结合收盘净值重估，决定是否把减仓资金转入高股息底仓。',
        nextDayPlanKey: 'events.sim.stratNextDay',
      },
    },
  )

  return events.map((e, i) => ({ ...e, id: i + 1 }))
}

/** 每次切 Agent 或开具新委托单都从这里构造干净的运行状态 */
export function createInitialRun(agent: AgentId = 'native', mandate?: Partial<MandatePayload>): RunState {
  const team: AgentId[] = mandate?.team && mandate.team.length > 0 ? mandate.team : [agent]
  const lead = team[0]
  const initial = mandate?.capital ?? 100000
  const cashDelta = initial - 100000
  const totalDays = mandate?.days ?? 20
  const day = Math.min(17, totalDays)

  return {
    kind: 'training',
    agent: lead,
    mandateNo: mandate?.no ?? '№ 0042',
    team,
    universeId: mandate?.universeId ?? 'csi300',
    universeLabel: mandate?.universeLabel ?? '沪深 300 成分池',
    cadenceId: mandate?.cadenceId ?? 'daily-3phase',
    cadenceLabel: mandate?.cadenceLabel ?? '日频三阶段（MVP 默认）',
    day,
    totalDays,
    phase: 'pre_market',
    pitCutoff: '2024-04-22 23:59',
    blindMask: mandate?.blindMask ?? false,
    interceptedCount: 2,
    initial,
    cash: 77028.6 + cashDelta,
    realized: 2168.6,
    fees: 200,
    status: 'active',
    mode: mandate?.mode ?? 'approval',
    collaboration: mandate?.mode === 'goal' ? '自主运行' : '人工确认',
    proposal: {
      status: 'pending',
      asset: PRIMARY_SIM_ASSET,
      side: '卖出',
      original: 100,
      quantity: 100,
      price: 20.3,
      evidence: 'ev_018 / ev_024',
      reason: '经营资料显示回款周期延长，建议减持 紫金矿业 (601899) 100 股锁盈，保留其余 500 股仓位。',
      reasonKey: 'events.sim.proposalReason',
    },
    clock: CLOCK_START,
    holdings: HOLDINGS.map((h) => ({ ...h })),
    trades: TRADES.map((t) => ({ ...t })),
    events: buildInitialEvents(team, day, totalDays),
  }
}
