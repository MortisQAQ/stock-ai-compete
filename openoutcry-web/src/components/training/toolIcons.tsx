import type { ComponentType } from 'react'
import {
  Activity,
  ChartCandlestick,
  CheckCircle2,
  Database,
  FileSearch,
  FileText,
  ReceiptText,
  Terminal,
} from 'lucide-react'

import type { RunEvent } from '../../types'

export type TraceIconComponent = ComponentType<{
  size?: number | string
  strokeWidth?: number | string
  'aria-hidden'?: boolean
  className?: string
}>

/** 根据 MCP 工具名匹配真实语义图标 */
export function toolIconFor(toolName: string): TraceIconComponent {
  const lower = toolName.toLowerCase()
  if (lower.startsWith('filings.') || lower.includes('search')) return FileSearch
  if (lower.startsWith('market.') || lower.startsWith('quote.')) return ChartCandlestick
  if (lower.startsWith('flow.')) return Activity
  if (lower.startsWith('screener.')) return Database
  return Terminal
}

/** 根据事件的首个工具调用或元信息匹配折叠行图标 */
export function eventToolIconFor(event: RunEvent): TraceIconComponent {
  const firstTool = event.toolCalls?.[0]?.name
  if (firstTool) return toolIconFor(firstTool)

  const meta = event.meta.toLowerCase()
  if (meta.includes('search') || meta.includes('filings')) return FileSearch
  if (meta.includes('quote') || meta.includes('market')) return ChartCandlestick
  return Terminal
}

/** 根据交易/建议事件状态匹配折叠行图标 */
export function eventOrderIconFor(event: RunEvent, isLive: boolean): TraceIconComponent {
  if (event.meta.toLowerCase().includes('filled')) return CheckCircle2
  return isLive ? FileText : ReceiptText
}
