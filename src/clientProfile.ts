import { useSyncExternalStore } from "react"

import { getCachedAuthProfile } from "./supabaseAuth"
import { supabase } from "./lib/supabaseClient"

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ClientIdentity {
  name: string

  initials: string

  avatarColors: [string, string]

  business: string

  barangay: string

  permit: string

  email: string

  verificationStatus: VerificationStatus
}

export type VerificationStatus = "Verified" | "Pending Review" | "Under Review" | "Rejected"

// ─── Empty value ──────────────────────────────────────────────────────────────

// Zero value until a real enterprise profile is applied — never placeholder
// business details (permit numbers, business names) that could be mistaken
// for the signed-in user's own.
const EMPTY_CLIENT: ClientIdentity = {
  name: "",

  initials: "",

  avatarColors: ["#F1F5F9", "#475569"],

  business: "",

  barangay: "",

  permit: "",

  email: "",

  verificationStatus: "Pending Review",
}

// ─── Store ─────────────────────────────────────────────────────────────────────

let state: ClientIdentity = { ...EMPTY_CLIENT }

const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function subscribeClientStore(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function getClientSnapshot(): ClientIdentity {
  return state
}

export function useClientProfile(): ClientIdentity {
  return useSyncExternalStore(subscribeClientStore, getClientSnapshot)
}

export function signInAsClient(email?: string) {
  const key = email?.trim().toLowerCase()

  // Only a real Supabase-backed enterprise profile is authoritative; there is
  // no offline roster. Signing out (no email) resets to the empty client.
  const cached = getCachedAuthProfile()
  if (!cached || cached.role !== "enterprise" || cached.email.trim().toLowerCase() !== key) {
    state = { ...EMPTY_CLIENT }
    emit()
    return
  }

  state = {
    ...EMPTY_CLIENT,
    name: cached.name,
    initials: cached.initials || cached.name.slice(0, 2).toUpperCase(),
    avatarColors: ["#ECFDF5", "#065F46"],
    business: cached.business || "",
    barangay: cached.barangay || "",
    permit: cached.permit || "",
    email: cached.email,
    verificationStatus: cached.verificationStatus,
  }

  emit()
}

// Editable identity fields (Settings page) — name/business/barangay.
// Local state first, then the Supabase write for real enterprise accounts.
export function updateClientIdentity(patch: { name?: string; business?: string; barangay?: string }) {
  const allowed: Partial<ClientIdentity> = {}
  if (typeof patch.name === "string" && patch.name.trim()) allowed.name = patch.name.trim()
  if (typeof patch.business === "string") allowed.business = patch.business.trim()
  if (typeof patch.barangay === "string") allowed.barangay = patch.barangay.trim()
  if (Object.keys(allowed).length === 0) return

  if (allowed.name) {
    const parts = allowed.name.split(/\s+/).filter(Boolean)
    allowed.initials =
      parts.length === 0
        ? state.initials
        : parts.length === 1
          ? parts[0].slice(0, 2).toUpperCase()
          : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  state = { ...state, ...allowed }
  emit()

  const me = getCachedAuthProfile()
  if (!me || me.role !== "enterprise") return

  if (allowed.name) {
    supabase.from("profiles").update({ name: allowed.name, initials: allowed.initials }).eq("id", me.id).then(undefined, () => {})
  }
  const entPatch: Record<string, unknown> = {}
  if (allowed.business !== undefined) entPatch.business = allowed.business
  if (allowed.barangay !== undefined) entPatch.barangay = allowed.barangay
  if (Object.keys(entPatch).length > 0) {
    supabase.from("enterprise_profiles").update(entPatch).eq("profile_id", me.id).then(undefined, () => {})
  }
}
