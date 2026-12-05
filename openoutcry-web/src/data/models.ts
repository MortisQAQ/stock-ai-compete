import type { AgentDraftOverride, ModelProviderId, TranslationKey } from '../types'

export interface ModelProviderPreset {
  id: ModelProviderId
  labelKey: TranslationKey
  baseUrl: string
  defaultModel: string
  models: readonly string[]
  demoLatencyMs: number
}

export const MODEL_PROVIDER_PRESETS: readonly ModelProviderPreset[] = [
  {
    id: 'deepseek',
    labelKey: 'connect.modelConfig.providers.deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    demoLatencyMs: 286,
  },
  {
    id: 'openai',
    labelKey: 'connect.modelConfig.providers.openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4.1',
    models: ['gpt-4.1', 'gpt-4o'],
    demoLatencyMs: 312,
  },
  {
    id: 'moonshot',
    labelKey: 'connect.modelConfig.providers.moonshot',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'kimi-k2-0905-preview',
    models: ['kimi-k2-0905-preview', 'moonshot-v1-128k'],
    demoLatencyMs: 264,
  },
  {
    id: 'dashscope',
    labelKey: 'connect.modelConfig.providers.dashscope',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen3-max',
    models: ['qwen3-max', 'qwen-plus'],
    demoLatencyMs: 248,
  },
  {
    id: 'anthropic',
    labelKey: 'connect.modelConfig.providers.anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-5',
    models: ['claude-sonnet-4-5'],
    demoLatencyMs: 328,
  },
  {
    id: 'custom',
    labelKey: 'connect.modelConfig.providers.custom',
    baseUrl: '',
    defaultModel: '',
    models: [],
    demoLatencyMs: 295,
  },
] as const

export const RERUN_MODEL_OPTIONS = [
  'deepseek-chat',
  'deepseek-reasoner',
  'gpt-4.1',
  'gpt-4o',
  'kimi-k2-0905-preview',
  'qwen3-max',
  'claude-sonnet-4-5',
] as const

export const DEMO_API_KEY = 'sk-demo-openoutcry-9a4f'

export interface ResolvedNativeModelConfig {
  provider: ModelProviderId
  model: string
  baseUrl: string
  apiKey: string
  connectionVerified: boolean
  connectionLatencyMs?: number
}

export const DEFAULT_NATIVE_MODEL_CONFIG: ResolvedNativeModelConfig = {
  provider: 'deepseek',
  model: 'deepseek-chat',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  connectionVerified: false,
}

const PROVIDER_IDS = MODEL_PROVIDER_PRESETS.map((p) => p.id)

export function isModelProviderId(value: string): value is ModelProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(value)
}

export function providerPresetOf(id?: ModelProviderId): ModelProviderPreset {
  return MODEL_PROVIDER_PRESETS.find((p) => p.id === id) ?? MODEL_PROVIDER_PRESETS[0]
}

export function resolveNativeModelDraft(override?: AgentDraftOverride): ResolvedNativeModelConfig {
  const provider = override?.provider ?? DEFAULT_NATIVE_MODEL_CONFIG.provider
  const preset = providerPresetOf(provider)
  return {
    provider,
    model: override?.model?.trim() || preset.defaultModel || DEFAULT_NATIVE_MODEL_CONFIG.model,
    baseUrl:
      override?.baseUrl !== undefined
        ? override.baseUrl.trim()
        : preset.baseUrl || DEFAULT_NATIVE_MODEL_CONFIG.baseUrl,
    apiKey: override?.apiKey?.trim() ?? '',
    connectionVerified: Boolean(override?.connectionVerified),
    connectionLatencyMs: override?.connectionLatencyMs,
  }
}

/**
 * 脱敏展示 API Key，绝不返回完整明文密钥。
 * 例：sk-demo-openoutcry-9a4f -> sk-••••••9a4f
 */
export function maskApiKey(raw?: string): string {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) return ''
  if (trimmed.length <= 4) return '••••••'
  if (trimmed.length <= 9) {
    return `${trimmed.slice(0, 2)}••••••${trimmed.slice(-2)}`
  }
  return `${trimmed.slice(0, 3)}••••••${trimmed.slice(-4)}`
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}
