import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Sparkles } from 'lucide-react'

import {
  DEMO_API_KEY,
  MODEL_PROVIDER_PRESETS,
  isValidHttpUrl,
  providerPresetOf,
  resolveNativeModelDraft,
} from '../../data/models'
import { cn } from '../../lib/utils'
import { useToast } from '../../store/ToastProvider'
import type { AgentDraftOverride, AgentId, ModelProviderId, TranslationKey } from '../../types'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Label } from '../ui/Label'

interface Props {
  agentId: AgentId
  shortName: string
  savedOverride?: AgentDraftOverride
  onSave: (patch: Partial<AgentDraftOverride>) => void
}

/**
 * 内置 Agent 模板（openOutcry · 研究员）的内联 BYOK 模型与接口配置面板。
 * 通过 syncKey 与 AgentConfigDialog 共享同一份 draftOverrides 状态。
 */
export function BuiltinModelConfigPanel({ agentId, shortName, savedOverride, onSave }: Props) {
  const resolved = resolveNativeModelDraft(savedOverride)
  const syncKey = [
    agentId,
    resolved.provider,
    resolved.model,
    resolved.baseUrl,
    resolved.apiKey,
    resolved.connectionVerified ? '1' : '0',
    resolved.connectionLatencyMs ?? '',
  ].join('|')

  return (
    <BuiltinModelConfigPanelInner
      key={syncKey}
      shortName={shortName}
      resolved={resolved}
      onSave={onSave}
    />
  )
}

function BuiltinModelConfigPanelInner({
  shortName,
  resolved,
  onSave,
}: {
  shortName: string
  resolved: ReturnType<typeof resolveNativeModelDraft>
  onSave: (patch: Partial<AgentDraftOverride>) => void
}) {
  const { t } = useTranslation()
  const { notifyKey } = useToast()

  const [provider, setProvider] = useState<ModelProviderId>(resolved.provider)
  const [model, setModel] = useState(resolved.model)
  const [baseUrl, setBaseUrl] = useState(resolved.baseUrl)
  const [apiKey, setApiKey] = useState(resolved.apiKey)
  const [showKey, setShowKey] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const preset = providerPresetOf(provider)
  const isDirty =
    provider !== resolved.provider ||
    model.trim() !== resolved.model ||
    baseUrl.trim() !== resolved.baseUrl ||
    apiKey.trim() !== resolved.apiKey
  const isVerifiedClean = resolved.connectionVerified && !isDirty
  const latencyMs = resolved.connectionLatencyMs ?? preset.demoLatencyMs

  const selectProvider = (nextId: ModelProviderId) => {
    const nextPreset = providerPresetOf(nextId)
    setProvider(nextId)
    setErrorKey(null)
    if (nextId !== 'custom') {
      setBaseUrl(nextPreset.baseUrl)
      setModel(nextPreset.defaultModel)
    } else if (!baseUrl.trim()) {
      setBaseUrl('')
    }
  }

  const handleSave = () => {
    const trimmedModel = model.trim()
    const trimmedUrl = baseUrl.trim()
    const trimmedKey = apiKey.trim()

    if (!trimmedModel) {
      setErrorKey('connect.modelConfig.errEmptyModel')
      return
    }
    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setErrorKey('connect.modelConfig.errInvalidUrl')
      return
    }

    setErrorKey(null)
    onSave({
      provider,
      model: trimmedModel,
      baseUrl: trimmedUrl,
      apiKey: trimmedKey,
      connectionVerified: isDirty ? false : resolved.connectionVerified,
      connectionLatencyMs: isDirty ? undefined : resolved.connectionLatencyMs,
    })
    notifyKey('toasts.modelConfigSaved', 'success', { i18nParams: { name: shortName } })
  }

  const handleTest = () => {
    if (isTesting) return
    const trimmedModel = model.trim()
    const trimmedUrl = baseUrl.trim()
    const trimmedKey = apiKey.trim()

    if (!isValidHttpUrl(trimmedUrl)) {
      setErrorKey('connect.modelConfig.errInvalidUrl')
      return
    }
    if (!trimmedModel) {
      setErrorKey('connect.modelConfig.errEmptyModel')
      return
    }
    if (!trimmedKey) {
      setErrorKey('connect.modelConfig.errEmptyKey')
      return
    }

    setErrorKey(null)
    setIsTesting(true)
    const simulatedMs = preset.demoLatencyMs
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      setIsTesting(false)
      onSave({
        provider,
        model: trimmedModel,
        baseUrl: trimmedUrl,
        apiKey: trimmedKey,
        connectionVerified: true,
        connectionLatencyMs: simulatedMs,
      })
      notifyKey('toasts.connectionVerified', 'success', { i18nParams: { ms: simulatedMs } })
    }, 360)
  }

  const fillDemoKey = () => {
    setApiKey(DEMO_API_KEY)
    setErrorKey(null)
  }

  return (
    <div
      className={cn(
        'rounded-xl border p-4 transition-colors',
        isVerifiedClean
          ? 'border-[var(--line-lime)] bg-[var(--bg-1)]'
          : 'border-[var(--line-soft)] bg-[var(--bg-1)]',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <KeyRound size={15} aria-hidden className="shrink-0 text-[var(--lime)]" />
            <span className="font-sans text-note font-semibold text-[var(--fg-0)]">
              {t('connect.modelConfig.title')}
            </span>
          </div>
          <p className="mt-0.5 text-micro text-[var(--fg-2)]">{t('connect.modelConfig.subtitle')}</p>
        </div>

        {isVerifiedClean ? (
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--line-lime)] bg-[var(--lime-soft)] px-2.5 py-1 font-mono text-micro font-medium text-[var(--lime)]">
            <CheckCircle2 size={13} aria-hidden />
            {t('connect.modelConfig.statusVerified', { ms: latencyMs })}
          </span>
        ) : apiKey.trim() ? (
          <Badge variant="outline">{t('connect.modelConfig.statusConfigured')}</Badge>
        ) : (
          <Badge variant="outline">{t('connect.modelConfig.statusDemo')}</Badge>
        )}
      </div>

      <div className="mt-4 space-y-3.5">
        {/* 服务商预设 */}
        <div className="flex flex-col gap-1.5">
          <Label>{t('connect.modelConfig.providerLabel')}</Label>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {MODEL_PROVIDER_PRESETS.map((item) => {
              const active = provider === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectProvider(item.id)}
                  className={cn(
                    'truncate rounded-md border px-2.5 py-1.5 text-left text-micro transition-colors',
                    active
                      ? 'border-[var(--line-lime)] bg-[var(--lime-soft)] font-semibold text-[var(--fg-0)]'
                      : 'border-[var(--line-soft)] bg-[var(--bg-2)] text-[var(--fg-2)] hover:border-[var(--line)] hover:text-[var(--fg-0)]',
                  )}
                >
                  {t(item.labelKey)}
                </button>
              )
            })}
          </div>
        </div>

        {/* 模型 ID + 推荐预设快捷切换 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="builtin-model-id">{t('connect.modelConfig.modelLabel')}</Label>
            <Input
              id="builtin-model-id"
              type="text"
              value={model}
              onChange={(e) => {
                setModel(e.target.value)
                setErrorKey(null)
              }}
              placeholder={t('connect.modelConfig.modelPlaceholder')}
              className="font-mono text-micro"
            />
            {preset.models.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {preset.models.map((m) => {
                  const active = model.trim() === m
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setModel(m)
                        setErrorKey(null)
                      }}
                      className={cn(
                        'rounded border px-2 py-0.5 font-mono text-[11px] transition-colors',
                        active
                          ? 'border-[var(--line-lime)] bg-[var(--lime-soft)] text-[var(--lime)]'
                          : 'border-[var(--line-soft)] bg-[var(--bg-2)] text-[var(--fg-2)] hover:border-[var(--line)] hover:text-[var(--fg-0)]',
                      )}
                    >
                      {m}
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="builtin-base-url">{t('connect.modelConfig.baseUrlLabel')}</Label>
            <Input
              id="builtin-base-url"
              type="url"
              value={baseUrl}
              onChange={(e) => {
                setBaseUrl(e.target.value)
                setErrorKey(null)
              }}
              placeholder={t('connect.modelConfig.baseUrlPlaceholder')}
              className="font-mono text-micro"
            />
          </div>
        </div>

        {/* API Key 密码框 + 显示/隐藏 + 一键演示 Key */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="builtin-api-key">{t('connect.modelConfig.apiKeyLabel')}</Label>
            <button
              type="button"
              onClick={fillDemoKey}
              className="inline-flex items-center gap-1 text-micro font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
            >
              <Sparkles size={12} aria-hidden />
              {t('connect.modelConfig.fillDemoKey')}
            </button>
          </div>
          <div className="relative flex items-center">
            <Input
              id="builtin-api-key"
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value)
                setErrorKey(null)
              }}
              placeholder={t('connect.modelConfig.apiKeyPlaceholder')}
              className="pr-10 font-mono text-micro"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              aria-label={
                showKey ? t('connect.modelConfig.hideKeyAria') : t('connect.modelConfig.showKeyAria')
              }
              className="absolute right-1.5 inline-flex size-7 items-center justify-center rounded text-[var(--fg-2)] transition-colors hover:bg-[var(--bg-2)] hover:text-[var(--fg-0)]"
            >
              {showKey ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}
            </button>
          </div>
        </div>

        {/* 校验错误或连通结果反馈 */}
        {errorKey ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-[var(--warn)]/35 bg-[var(--warn-soft)] px-3 py-2 text-micro text-[var(--warn)]"
          >
            <AlertCircle size={14} aria-hidden className="shrink-0" />
            <span>{t(errorKey)}</span>
          </div>
        ) : isVerifiedClean ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--line-lime)] bg-[var(--lime-soft)] px-3 py-2 font-mono text-micro text-[var(--lime)]">
            <CheckCircle2 size={14} aria-hidden className="shrink-0" />
            <span>
              {t('connect.modelConfig.testSuccess', {
                ms: latencyMs,
                model: resolved.model,
              })}
            </span>
          </div>
        ) : null}

        {/* 操作按钮行 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isTesting}
              onClick={handleTest}
            >
              {isTesting ? <Loader2 size={14} aria-hidden className="animate-spin" /> : null}
              {isTesting ? t('connect.modelConfig.btnTesting') : t('connect.modelConfig.btnTest')}
            </Button>
            <Button type="button" size="sm" variant="ver" onClick={handleSave}>
              {t('connect.modelConfig.btnSave')}
            </Button>
          </div>

          {isDirty ? (
            <span className="text-micro text-[var(--warn)]">
              {t('connect.modelConfig.unsavedHint')}
            </span>
          ) : null}
        </div>

        {/* 安全提示 */}
        <div className="flex items-start gap-2 border-t border-[var(--line-soft)] pt-3 text-micro leading-relaxed text-[var(--fg-2)]">
          <ShieldCheck size={14} aria-hidden className="mt-0.5 shrink-0 text-[var(--lime)]" />
          <span>{t('connect.modelConfig.securityNote')}</span>
        </div>
      </div>
    </div>
  )
}
