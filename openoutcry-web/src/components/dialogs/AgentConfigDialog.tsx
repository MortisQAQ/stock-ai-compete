import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles } from 'lucide-react'

import { agentOf } from '../../data/agents'
import {
  DEMO_API_KEY,
  MODEL_PROVIDER_PRESETS,
  RERUN_MODEL_OPTIONS,
  isModelProviderId,
  providerPresetOf,
  resolveNativeModelDraft,
} from '../../data/models'
import { formatAgent } from '../../i18n/helpers'
import { cn } from '../../lib/utils'
import { useDialog } from '../../store/DialogProvider'
import { useToast } from '../../store/ToastProvider'
import { useTraining } from '../../store/TrainingProvider'
import type { AgentId, ModelProviderId } from '../../types'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Label } from '../ui/Label'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'

export function AgentConfigDialog({
  open,
  agentId,
  mode = 'rerun',
}: {
  open: boolean
  agentId: AgentId
  mode?: 'draft' | 'rerun'
}) {
  const { i18n } = useTranslation()
  return (
    <AgentConfigDialogInner
      key={`${open}:${agentId}:${mode}:${i18n.language}`}
      open={open}
      agentId={agentId}
      mode={mode}
    />
  )
}

function AgentConfigDialogInner({
  open,
  agentId,
  mode,
}: {
  open: boolean
  agentId: AgentId
  mode: 'draft' | 'rerun'
}) {
  const { close } = useDialog()
  const { notifyKey } = useToast()
  const { addCompareVariant, draftOverrides, saveAgentDraft } = useTraining()
  const { t } = useTranslation()
  const rawAgent = agentOf(agentId)
  const saved = draftOverrides[agentId]
  const agent = formatAgent(agentId, t, saved)
  const isDraft = mode === 'draft'
  const isBuiltinDraft = isDraft && rawAgent.builtin
  const resolvedNative = resolveNativeModelDraft(saved)

  const [name, setName] = useState(isDraft ? agent.name : agent.name + ' · v2')
  const [provider, setProvider] = useState<ModelProviderId>(resolvedNative.provider)
  const [model, setModel] = useState<string>(() => {
    if (isBuiltinDraft) return resolvedNative.model
    if (saved?.model?.trim()) return saved.model.trim()
    return rawAgent.model === '未上报' ? RERUN_MODEL_OPTIONS[0] : rawAgent.model
  })
  const [baseUrl, setBaseUrl] = useState(resolvedNative.baseUrl)
  const [apiKey, setApiKey] = useState(resolvedNative.apiKey)
  const [showKey, setShowKey] = useState(false)
  const [stopLoss, setStopLoss] = useState(String(saved?.stopLoss ?? 4))
  const [maxPosPct, setMaxPosPct] = useState(String(saved?.maxPositionPct ?? rawAgent.maxPositionPct))
  const [prompt, setPrompt] = useState(
    () => saved?.prompt ?? (agent.persona || t('dialogs.agentConfig.defaultPrompt')),
  )

  const currentPreset = providerPresetOf(provider)
  const rerunOptions = (RERUN_MODEL_OPTIONS as readonly string[]).includes(model)
    ? RERUN_MODEL_OPTIONS
    : ([model, ...RERUN_MODEL_OPTIONS] as readonly string[])

  const handleProviderChange = (nextVal: string) => {
    if (!isModelProviderId(nextVal)) return
    setProvider(nextVal)
    const nextPreset = providerPresetOf(nextVal)
    if (nextVal !== 'custom') {
      setBaseUrl(nextPreset.baseUrl)
      setModel(nextPreset.defaultModel)
    }
  }

  const submit = () => {
    const stopNum = Number(stopLoss) || 4
    const pctNum = Number(maxPosPct) || 20

    if (isDraft) {
      if (isBuiltinDraft) {
        const trimmedModel = model.trim() || resolvedNative.model
        const trimmedUrl = baseUrl.trim()
        const trimmedKey = apiKey.trim()
        const endpointChanged =
          provider !== resolvedNative.provider ||
          trimmedModel !== resolvedNative.model ||
          trimmedUrl !== resolvedNative.baseUrl ||
          trimmedKey !== resolvedNative.apiKey

        saveAgentDraft(agentId, {
          provider,
          model: trimmedModel,
          baseUrl: trimmedUrl,
          apiKey: trimmedKey,
          connectionVerified: endpointChanged ? false : resolvedNative.connectionVerified,
          connectionLatencyMs: endpointChanged ? undefined : resolvedNative.connectionLatencyMs,
          stopLoss: stopNum,
          maxPositionPct: pctNum,
          prompt,
        })
      } else {
        saveAgentDraft(agentId, {
          stopLoss: stopNum,
          maxPositionPct: pctNum,
          prompt,
        })
      }
      notifyKey('toasts.draftSaved', 'success', { i18nParams: { name: agent.shortName } })
      close()
      return
    }

    const delta =
      (5 - stopNum) * 0.28 +
      (model === 'claude-sonnet-4-5' || model === 'deepseek-reasoner' ? 0.55 : 0.15)
    const ret = Number((3.76 + delta).toFixed(2))
    const alpha = Number((ret + 0.76).toFixed(2))
    const dd = Number((-Math.max(0.55, 1.18 - (5 - stopNum) * 0.16)).toFixed(2))
    const variantName = name.trim() || agent.name

    addCompareVariant({
      label: `${variantName}（新对照变体）`,
      labelKey: 'compare.customVariantLabel',
      labelParams: { name: variantName },
      variableChanged: `单一改动：模型 ${model} / 止损 -${stopNum}% / 单票上限 ${pctNum}%`,
      variableChangedKey: 'compare.customVariantVariable',
      variableChangedParams: { model, stop: stopNum, cap: pctNum },
      returnPct: ret,
      alphaPct: alpha,
      maxDrawdownPct: dd,
      trades: 6,
      fees: 234,
    })
    notifyKey('toasts.controlledRerunAdded', 'success')
    close()
  }

  return (
    <Modal
      open={open}
      kicker={isDraft ? t('dialogs.agentConfig.draftKicker') : t('dialogs.agentConfig.kicker')}
      title={isDraft ? t('dialogs.agentConfig.draftTitle') : t('dialogs.agentConfig.title')}
      onClose={close}
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={close}>
            {t('dialogs.cancel')}
          </Button>
          <Button size="sm" variant="solid" onClick={submit}>
            {isDraft ? t('dialogs.agentConfig.btnSaveDraft') : t('dialogs.agentConfig.btnLaunch')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        {!isDraft ? (
          <div className="rounded-lg border border-[var(--line-lime)] bg-[var(--lime-soft)] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 font-mono text-micro font-semibold text-[var(--lime)]">
              <Lock size={13} aria-hidden />
              {t('dialogs.agentConfig.lockedTitle')}
            </div>
            <p className="mt-1 font-mono text-micro text-[var(--fg-0)]">
              {t('dialogs.agentConfig.lockedSpec')}
            </p>
          </div>
        ) : null}

        {isBuiltinDraft ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="agent-provider">{t('dialogs.agentConfig.providerLabel')}</Label>
                <Select
                  id="agent-provider"
                  value={provider}
                  data-autofocus
                  onChange={(e) => handleProviderChange(e.target.value)}
                >
                  {MODEL_PROVIDER_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t(p.labelKey)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="agent-model-input">{t('dialogs.agentConfig.varModel')}</Label>
                <Input
                  id="agent-model-input"
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={t('connect.modelConfig.modelPlaceholder')}
                  className="font-mono text-micro"
                />
                {currentPreset.models.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {currentPreset.models.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModel(m)}
                        className={cn(
                          'rounded border px-1.5 py-0.5 font-mono text-[11px] transition-colors',
                          model.trim() === m
                            ? 'border-[var(--line-lime)] bg-[var(--lime-soft)] text-[var(--lime)]'
                            : 'border-[var(--line-soft)] bg-[var(--bg-2)] text-[var(--fg-2)] hover:text-[var(--fg-0)]',
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="agent-baseurl">{t('dialogs.agentConfig.baseUrlLabel')}</Label>
                <Input
                  id="agent-baseurl"
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={t('connect.modelConfig.baseUrlPlaceholder')}
                  className="font-mono text-micro"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="agent-apikey">{t('dialogs.agentConfig.apiKeyLabel')}</Label>
                  <button
                    type="button"
                    onClick={() => setApiKey(DEMO_API_KEY)}
                    className="inline-flex items-center gap-1 text-micro font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                  >
                    <Sparkles size={11} aria-hidden />
                    {t('connect.modelConfig.fillDemoKey')}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Input
                    id="agent-apikey"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={t('connect.modelConfig.apiKeyPlaceholder')}
                    className="pr-9 font-mono text-micro"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={
                      showKey
                        ? t('connect.modelConfig.hideKeyAria')
                        : t('connect.modelConfig.showKeyAria')
                    }
                    className="absolute right-1.5 inline-flex size-7 items-center justify-center rounded text-[var(--fg-2)] hover:bg-[var(--bg-2)] hover:text-[var(--fg-0)]"
                  >
                    {showKey ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : isDraft ? (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--line-soft)] bg-[var(--bg-2)] px-3.5 py-2.5 text-micro leading-relaxed text-[var(--fg-1)]">
            <ShieldCheck size={15} aria-hidden className="mt-0.5 shrink-0 text-[var(--lime)]" />
            <span>{t('dialogs.agentConfig.externalKeyManaged')}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="agent-name">{t('dialogs.agentConfig.variantLabel')}</Label>
              <Input
                id="agent-name"
                type="text"
                value={name}
                data-autofocus
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="agent-model">{t('dialogs.agentConfig.varModel')}</Label>
              <Select id="agent-model" value={model} onChange={(e) => setModel(e.target.value)}>
                {rerunOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="agent-stop">{t('dialogs.agentConfig.varStopLoss')}</Label>
            <Input
              id="agent-stop"
              type="number"
              min="1"
              max="15"
              value={stopLoss}
              data-autofocus={isDraft && !isBuiltinDraft ? true : undefined}
              onChange={(e) => setStopLoss(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="agent-cap">{t('dialogs.agentConfig.varMaxPos')}</Label>
            <Input
              id="agent-cap"
              type="number"
              min="5"
              max="50"
              value={maxPosPct}
              onChange={(e) => setMaxPosPct(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="agent-prompt">{t('dialogs.agentConfig.systemPrompt')}</Label>
          <Textarea
            id="agent-prompt"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="text-note"
          />
        </div>

        <div className="note">
          {isBuiltinDraft
            ? t('connect.modelConfig.securityNote')
            : isDraft
              ? t('dialogs.agentConfig.draftNote')
              : t('dialogs.agentConfig.note')}
        </div>
      </div>
    </Modal>
  )
}
