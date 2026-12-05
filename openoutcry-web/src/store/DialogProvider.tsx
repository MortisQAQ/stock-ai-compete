import { create } from 'zustand'

import type { AgentId, WorkspaceKind } from '../types'

export type DialogState =
  | { kind: 'none' }
  | { kind: 'snapshot'; scope?: WorkspaceKind }
  | { kind: 'replay'; scope?: WorkspaceKind }
  | { kind: 'detail'; id: string; scope?: WorkspaceKind }
  | { kind: 'abort'; scope?: WorkspaceKind }
  | { kind: 'goal'; scope?: WorkspaceKind }
  | { kind: 'modify'; scope?: WorkspaceKind }
  | { kind: 'editHolding'; name?: string; scope?: WorkspaceKind }
  | { kind: 'agent'; agentId: AgentId; mode?: 'draft' | 'rerun'; scope?: WorkspaceKind }
  | { kind: 'switchAgent'; agentId: AgentId; scope?: WorkspaceKind }
  | { kind: 'onboard'; scope?: WorkspaceKind }

export interface DialogContextValue {
  dialog: DialogState
  open: (d: DialogState) => void
  close: () => void
}

let restoreTarget: HTMLElement | null = null

/**
 * 全站弹窗路由 + 焦点归还。
 */
export const useDialogStore = create<DialogContextValue>((set) => ({
  dialog: { kind: 'none' },

  open: (next: DialogState) => {
    const active = typeof document === 'undefined' ? null : document.activeElement
    restoreTarget =
      typeof HTMLElement !== 'undefined' && active instanceof HTMLElement ? active : null
    set({ dialog: next })
  },

  close: () => {
    set({ dialog: { kind: 'none' } })
    const target = restoreTarget
    restoreTarget = null
    if (!target || !target.isConnected) return
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => target.focus())
    } else {
      target.focus()
    }
  },
}))

export function useDialog(): DialogContextValue {
  return useDialogStore()
}
