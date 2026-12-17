import { useSyncExternalStore } from "react"

import { supabase } from "./lib/supabaseClient"

import * as realContracts from "./contracts"

export * from "./contractTypes"

import type { CommentRole, ProjectPhase, SprintProject } from "./contractTypes"

// ─── Empty value ──────────────────────────────────────────────────────────────

// The store's value until a real contract loads. A zero value, not demo data:
// every screen that renders contract details is gated behind
// isUsingRealContract() and shows its own empty state otherwise, so none of
// these fields reach the UI.
export const EMPTY_PROJECT: SprintProject = {
  id: "",
  project: "",
  client: "",
  developer: "",
  totalPhases: 0,
  deadline: "",
  daysLeft: 0,
  contractType: "",
  totalBudget: 0,
  phaseBudget: 0,
  phasePayout: 0,
  paidToDate: 0,
  started: "",
  platform: "",
  phases: [],
  notifications: [],
}

// ─── Store ─────────────────────────────────────────────────────────────────────

let project: SprintProject = EMPTY_PROJECT

// True once a real Supabase-backed contract has been loaded into `project`.
// While false, every mutator below is a no-op: there is nothing to mutate.
let realActive = false

// False until a load has actually resolved (success or "no contract found").
// Lets callers tell "haven't checked yet" apart from "checked, genuinely
// nothing there" — without this, a slow/racy first fetch right after sign-in
// could be mistaken for "no contract" and never get retried.
let contractLoadAttempted = false

export function isUsingRealContract(): boolean {
  return realActive
}

export function hasAttemptedContractLoad(): boolean {
  return contractLoadAttempted
}

// Every contract this user is party to (id/title/status), for the Active
// Contract switcher. fetchActiveContract only ever loads one contract's full
// detail at a time — this is the list to pick from.
let contractSummaries: realContracts.ContractSummary[] = []

export function getContractSummaries(): realContracts.ContractSummary[] {
  return contractSummaries
}

export function useContractSummaries(): realContracts.ContractSummary[] {
  return useSyncExternalStore(subscribeProjectStore, getContractSummaries)
}

// Remembers which contract the user picked so a later refresh (after
// approving a phase, adding a comment, etc.) reloads that same one instead
// of silently reverting to the newest — refreshRealProject() with no
// argument means "whatever's currently selected," not "always newest."
let selectedContractId: string | undefined

// Pushes the other side's submit/approve into both Sprint Dashboard (dev)
// and Milestone Tracking (enterprise) without a manual refresh — both read
// the same `project` from this store, so one subscription covers either
// direction.
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null

function subscribeToContractRealtime(contractId: string) {
  if (realtimeChannel && (realtimeChannel as unknown as { topic?: string }).topic?.endsWith(contractId)) return
  if (realtimeChannel) supabase.removeChannel(realtimeChannel)

  realtimeChannel = supabase
    .channel(`contract-phases-${contractId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "contract_phases", filter: `contract_id=eq.${contractId}` },
      () => void refreshRealProject(contractId),
    )
    .subscribe()
}

async function refreshRealProject(contractId?: string) {
  if (contractId) selectedContractId = contractId

  try {
    const sp = await realContracts.fetchActiveContract(contractId ?? selectedContractId)
    if (sp) {
      realActive = true
      project = sp
      selectedContractId = sp.id
      subscribeToContractRealtime(sp.id)
    } else {
      realActive = false
      project = EMPTY_PROJECT
    }
  } catch {
    realActive = false
    project = EMPTY_PROJECT
  }
  contractLoadAttempted = true

  if (realActive) {
    // Best-effort, non-blocking: the switcher list shouldn't delay or break
    // loading the contract itself.
    realContracts
      .fetchMyContractSummaries()
      .then((list) => {
        contractSummaries = list
        emit()
      })
      .catch(() => {})
  } else {
    contractSummaries = []
  }

  emit()
}

// Switches the loaded contract to a specific one from the summaries list
// (e.g. the Active Contract dropdown) rather than always the newest.
export function selectContract(contractId: string) {
  void refreshRealProject(contractId)
}

// Call after sign-in (or on demand) to load/refresh the current user's real
// contract. Resolves to the empty project when the user has none.
export function loadRealContractForCurrentUser() {
  void refreshRealProject()
}

export function clearRealContract() {
  contractLoadAttempted = false
  realActive = false
  contractSummaries = []
  selectedContractId = undefined
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel)
    realtimeChannel = null
  }
  realContracts.clearActiveContract()
  project = EMPTY_PROJECT
  emit()
}

const listeners = new Set<() => void>()

function emit() {
  // Error handling: one bad listener should not break others — best practice for external store
  listeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // ignore
    }
  })
}

export function subscribeProjectStore(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function getProjectSnapshot(): SprintProject {
  return project
}

export function useProjectStore() {
  return useSyncExternalStore(subscribeProjectStore, getProjectSnapshot)
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

// Optimistic local patch for a real (Supabase-backed) contract: applies the
// patch immediately so the UI responds on the keystroke/click instead of
// waiting on a network round trip, while the real write happens in the
// background. Callers still fire the real write themselves and should resync
// (refreshRealProject) on error.
function patchRealPhase(
  number: number,
  updater: (phase: ProjectPhase) => ProjectPhase,
) {
  try {
    if (!realActive) return
    if (!Array.isArray(project?.phases)) return
    if (typeof number !== "number" || !Number.isFinite(number)) return
    project = {
      ...project,
      phases: project.phases.map((p) => (p.number === number ? updater(p) : p)),
    }
    emit()
  } catch {
    // ignore
  }
}

export function formatPeso(n: number) {
  // Error handling: guard non-number input (e.g., NaN from corrupted budget)
  try {
    const val = typeof n === "number" && Number.isFinite(n) ? n : 0
    return `₱${val.toLocaleString("en-US")}`
  } catch {
    return "₱0"
  }
}

// ─── Actions ──────────────────────────────────────────────────────────────────
// Every action is a no-op without a loaded real contract — the UI already
// hides the controls that call these in that state.

export function submitPhase(number: number, repoLink: string, notes: string) {
  if (!realActive) return
  realContracts.submitPhase(number, repoLink, notes).then(() => refreshRealProject()).catch(() => {})
}

export function resubmitPhase(number: number, repoLink: string, notes: string) {
  if (!realActive) return
  realContracts.resubmitPhase(number, repoLink, notes).then(() => refreshRealProject()).catch(() => {})
}

export function reviseSubmission(number: number) {
  if (!realActive) return
  realContracts.reviseSubmission(number).then(() => refreshRealProject()).catch(() => {})
}

// Debounced background writer for the three dev-side text fields below: an
// un-debounced write-per-keystroke was hitting Supabase on every character,
// and the eventual refreshRealProject() replaying over local state while the
// user kept typing is what made characters appear dropped/reordered. Each
// field gets its own timer (keyed by phase+field) so edits to different
// fields/phases don't cancel each other.
const pendingFieldWrites = new Map<string, ReturnType<typeof setTimeout>>()
const FIELD_WRITE_DEBOUNCE_MS = 700

function writeFieldDebounced(key: string, write: () => Promise<unknown>) {
  const existing = pendingFieldWrites.get(key)
  if (existing) clearTimeout(existing)
  pendingFieldWrites.set(
    key,
    setTimeout(() => {
      pendingFieldWrites.delete(key)
      // Best-effort: on failure we don't refetch, since that would overwrite
      // whatever the user has typed since — the next edit's debounced write
      // will retry with the latest value anyway.
      write().catch(() => {})
    }, FIELD_WRITE_DEBOUNCE_MS),
  )
}

export function updateRepoLink(number: number, url: string) {
  if (!realActive) return
  patchRealPhase(number, (phase) => ({
    ...phase,
    dev: { ...phase.dev, repoLink: url },
  }))
  writeFieldDebounced(`repoLink:${number}`, () => realContracts.updateRepoLink(number, url))
}

export function updatePrototypeLink(number: number, url: string) {
  if (!realActive) return
  patchRealPhase(number, (phase) => ({
    ...phase,
    dev: { ...phase.dev, prototypeLink: url },
  }))
  writeFieldDebounced(`prototypeLink:${number}`, () => realContracts.updatePrototypeLink(number, url))
}

export function updateNotes(number: number, text: string) {
  if (!realActive) return
  patchRealPhase(number, (phase) => ({
    ...phase,
    dev: { ...phase.dev, updates: text },
  }))
  writeFieldDebounced(`notes:${number}`, () => realContracts.updateNotes(number, text))
}

export function addTask(number: number, label: string) {
  if (!realActive) return
  const tempId = `t${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  patchRealPhase(number, (phase) => ({
    ...phase,
    tasks: [...phase.tasks, { id: tempId, label, done: false }],
  }))
  // Reconciles the temp id with the real one once the write lands — UI
  // already reflects the add, so this refresh is invisible either way.
  realContracts.addTask(number, label).then(() => refreshRealProject()).catch(() => void refreshRealProject())
}

export function completeTask(number: number, taskId: string) {
  if (!realActive) return
  patchRealPhase(number, (phase) => ({
    ...phase,
    tasks: phase.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
  }))
  // Only resync on failure (rollback) — on success the optimistic state
  // above already matches the server, so no refetch is needed.
  realContracts.completeTask(taskId).catch(() => void refreshRealProject())
}

export function addComment(number: number, text: string, role: CommentRole) {
  // Error handling: validate inputs — throw so caller can surface inline error per Clarification 2
  // Edge: empty or whitespace-only text should throw
  if (typeof text !== "string" || text.trim().length === 0) {
    throw new Error("Message cannot be empty")
  }
  if (typeof number !== "number" || !Number.isFinite(number)) {
    throw new Error("Invalid phase number")
  }

  if (!realActive) return
  realContracts.addComment(number, text, role).then(() => refreshRealProject()).catch(() => {})
}

export function deleteComment(number: number, commentId: string) {
  if (!realActive) return
  patchRealPhase(number, (phase) => ({
    ...phase,
    comments: phase.comments.filter((c) => c.id !== commentId),
  }))
  // Rollback via resync if the server refuses the delete (e.g. not the
  // author) — RLS is the real guard, the UI just reflects the outcome.
  realContracts.deleteComment(commentId).catch(() => void refreshRealProject())
}

export function approvePhase(number: number, score = 5) {
  if (!realActive) return
  realContracts.approvePhase(number, score).then(() => refreshRealProject()).catch(() => {})
}

export function disputePhase(number: number, note: string) {
  if (!realActive) return
  realContracts.disputePhase(number, note).then(() => refreshRealProject()).catch(() => {})
}

export function markNotificationRead(id: string) {
  if (!realActive) return
  realContracts.markNotificationRead(id).then(() => refreshRealProject()).catch(() => {})
}

export function markAllNotificationsRead() {
  if (!realActive) return
  realContracts.markAllNotificationsRead().then(() => refreshRealProject()).catch(() => {})
}
