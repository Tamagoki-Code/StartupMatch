import { useSyncExternalStore } from "react"

import { getCachedAuthProfile } from "./supabaseAuth"
import { supabase } from "./lib/supabaseClient"

// ─── Types ─────────────────────────────────────────────────────────────────────

export type VerificationStatus = "Verified" | "Pending Review" | "Under Review" | "Rejected"

export type ProjectStatus = "Completed" | "Disputed" | "Active"

export type BidStatus = "Pending" | "Awarded" | "Declined"

export interface DevLink {
  icon: "github" | "linkedin" | "globe"

  label: string

  href: string
}

export interface DevProject {
  id: string

  name: string

  client: string

  date: string

  status: ProjectStatus

  budget: string

  summary: string

  tech: string[]
}

export interface PeerReview {
  id: string

  name: string

  role: string

  rating: number

  comment: string

  projectId: string
}

export interface DevBid {
  id: string

  projectId: string

  project: string

  client: string

  amount: string

  status: BidStatus

  placedAt: string

  editCount: number
}

export interface MarketplaceProject {
  id: string

  title: string

  business: string

  barangay: string

  tags: string[]

  budget: string

  deadline: string

  phases: number

  postedAt: string

  // Owner account, used by "Message Owner".
  enterpriseId?: string

  avatarUrl?: string | null
}

export interface DevIdentity {
  name: string

  initials: string

  avatarColors: [string, string]

  title: string

  school: string

  chapter: string

  academicId?: string

  email: string

  verificationStatus: VerificationStatus
}

export interface DeveloperProfileData extends DevIdentity {
  availability: boolean

  stats: { projectsCompleted: number; peerScore: string; responseRate: string }

  skills: string[]

  tools: string[]

  links: DevLink[]

  projects: DevProject[]

  reviews: PeerReview[]
}

// ─── Empty value ──────────────────────────────────────────────────────────────

// Empty stand-in for everything loaded from Supabase (skills, portfolio,
// reviews, stats). A real account starts from this, so a slow — or failed —
// real fetch never renders anyone else's data under the wrong name.
const EMPTY_DEV_EXTRAS: Pick<
  DeveloperProfileData,
  "skills" | "tools" | "availability" | "stats" | "links" | "projects" | "reviews"
> = {
  skills: [],

  tools: [],

  availability: true,

  stats: { projectsCompleted: 0, peerScore: "—", responseRate: "—" },

  links: [],

  projects: [],

  reviews: [],
}

const EMPTY_DEVELOPER_PROFILE: DeveloperProfileData = {
  name: "",

  initials: "",

  avatarColors: ["#F1F5F9", "#475569"],

  title: "",

  school: "",

  chapter: "",

  email: "",

  verificationStatus: "Pending Review",

  ...EMPTY_DEV_EXTRAS,
}

// ─── Store ─────────────────────────────────────────────────────────────────────

interface DevState {
  profile: DeveloperProfileData
}

let state: DevState = { profile: EMPTY_DEVELOPER_PROFILE }

const listeners = new Set<() => void>()

function emit() {
  // Error handling: one bad listener should not break others
  listeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // ignore listener errors — best practice for external store
    }
  })
}

export function subscribeDevStore(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function getDevSnapshot(): DevState {
  return state
}

export function useDevProfile() {
  return useSyncExternalStore(subscribeDevStore, () => getDevSnapshot().profile)
}

// ─── Real profile data (skills, tools, portfolio, reviews) ──────────────────
// True once real student_profiles/student_projects/peer_reviews data has
// been loaded for the current account.
let realDevActive = false

export function isUsingRealDevProfile(): boolean {
  return realDevActive
}

function formatMonthYear(d: string | null): string {
  if (!d) return "—"
  try {
    return new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric" })
  } catch {
    return d
  }
}

interface RawStudentProfile {
  skills: string[] | null
  tools: string[] | null
  availability: boolean | null
  response_rate: string | null
}

interface RawStudentLink {
  icon: "github" | "linkedin" | "globe"
  label: string
  href: string
}

interface RawStudentProject {
  id: string
  name: string
  client: string
  project_date: string | null
  status: ProjectStatus
  budget: string | null
  summary: string | null
  tech: string[] | null
}

interface RawPeerReview {
  id: string
  reviewer_name: string
  reviewer_role: string | null
  rating: number
  comment: string | null
  project_id: string | null
}

async function fetchRealDevExtras(profileId: string): Promise<
  Pick<DeveloperProfileData, "skills" | "tools" | "availability" | "stats" | "links" | "projects" | "reviews">
> {
  const [{ data: sp }, { data: links }, { data: projects }, { data: reviews }] = await Promise.all([
    supabase
      .from("student_profiles")
      .select("skills, tools, availability, response_rate")
      .eq("profile_id", profileId)
      .maybeSingle(),
    supabase.from("student_links").select("icon, label, href").eq("student_id", profileId),
    supabase
      .from("student_projects")
      .select("id, name, client, project_date, status, budget, summary, tech")
      .eq("student_id", profileId)
      .order("project_date", { ascending: false }),
    supabase
      .from("peer_reviews")
      .select("id, reviewer_name, reviewer_role, rating, comment, project_id")
      .eq("student_id", profileId)
      .order("created_at", { ascending: false }),
  ])

  const studentProfile = sp as RawStudentProfile | null
  const rawProjects = (projects ?? []) as RawStudentProject[]
  const rawReviews = (reviews ?? []) as RawPeerReview[]

  const completedCount = rawProjects.filter((p) => p.status === "Completed").length
  const peerScore = rawReviews.length
    ? (rawReviews.reduce((sum, r) => sum + r.rating, 0) / rawReviews.length).toFixed(1)
    : "—"

  return {
    skills: studentProfile?.skills ?? [],
    tools: studentProfile?.tools ?? [],
    availability: studentProfile?.availability ?? true,
    stats: {
      projectsCompleted: completedCount,
      peerScore,
      responseRate: studentProfile?.response_rate || "—",
    },
    links: ((links ?? []) as RawStudentLink[]).map((l) => ({
      icon: l.icon,
      label: l.label,
      href: l.href,
    })),
    projects: rawProjects.map((p) => ({
      id: p.id,
      name: p.name,
      client: p.client,
      date: formatMonthYear(p.project_date),
      status: p.status,
      budget: p.budget || "",
      summary: p.summary || "",
      tech: p.tech ?? [],
    })),
    reviews: rawReviews.map((r) => ({
      id: r.id,
      name: r.reviewer_name,
      role: r.reviewer_role || "",
      rating: r.rating,
      comment: r.comment || "",
      projectId: r.project_id || "",
    })),
  }
}

// Call after sign-in to overlay real skills/tools/portfolio/reviews on top
// of the identity fields signInAs() already applied. No-ops for enterprise
// accounts (they have no student_profiles row).
export function loadRealDevProfileForCurrentUser() {
  const me = getCachedAuthProfile()
  if (!me || me.role === "enterprise") return

  fetchRealDevExtras(me.id)
    .then((extras) => {
      realDevActive = true
      state = { ...state, profile: { ...state.profile, ...extras } }
      emit()
    })
    .catch(() => {
      // A failed fetch must not leave stale portfolio/reviews/stats showing
      // under a real account's name — fall back to empty extras.
      state = { ...state, profile: { ...state.profile, ...EMPTY_DEV_EXTRAS } }
      emit()
    })
}

export function clearRealDevProfile() {
  realDevActive = false
}

export function signInAs(email?: string) {
  try {
    const key = email?.trim().toLowerCase()
    const cached = getCachedAuthProfile()

    // Only a real Supabase-backed profile is authoritative here — there is no
    // offline roster. Signing out (no email) resets to the empty profile.
    if (!cached || cached.role === "enterprise" || cached.email.trim().toLowerCase() !== key) {
      state = { ...state, profile: EMPTY_DEVELOPER_PROFILE }
      emit()
      return
    }

    state = {
      ...state,
      profile: {
        ...EMPTY_DEVELOPER_PROFILE,
        name: cached.name,
        initials: cached.initials || cached.name.slice(0, 2).toUpperCase(),
        avatarColors: ["#DBEAFE", "#1D4ED8"],
        title: cached.title || "",
        school: cached.school || "",
        chapter: cached.chapter || "",
        academicId: cached.academicId || undefined,
        email: cached.email,
        verificationStatus: cached.verificationStatus,
      },
    }

    emit()
  } catch {
    // fail closed — empty profile rather than a stale one
    try {
      state = { ...state, profile: EMPTY_DEVELOPER_PROFILE }
      emit()
    } catch {
      // ignore
    }
  }
}

export function setAvailability(open: boolean) {
  // Error handling: coerce to boolean, guard unexpected type
  try {
    const next = Boolean(open)
    state = { ...state, profile: { ...state.profile, availability: next } }
    emit()

    const me = getCachedAuthProfile()
    if (me && me.role !== "enterprise") {
      supabase.from("student_profiles").update({ availability: next }).eq("profile_id", me.id).then(undefined, () => {})
    }
  } catch {
    // fail silently — best practice for UI toggle
  }
}

export function updateDevProfile(patch: Partial<DeveloperProfileData>) {
  // Error handling: validate patch shape — fail closed on bad input
  // Best practice: narrow to editable fields only (skills/tools/availability)
  // Edge: no duplicate/length limit per Clarification 1 — keep simple split
  try {
    if (!patch || typeof patch !== "object") return
    const allowed: Partial<DeveloperProfileData> = {}
    if (Array.isArray(patch.skills)) {
      // Validate each skill is string — edge: null from corrupted storage
      allowed.skills = patch.skills.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    }
    if (Array.isArray(patch.tools)) {
      allowed.tools = patch.tools.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    }
    if (typeof patch.availability === "boolean") allowed.availability = patch.availability
    if (Object.keys(allowed).length === 0) return
    state = { ...state, profile: { ...state.profile, ...allowed } }
    emit()

    const me = getCachedAuthProfile()
    if (me && me.role !== "enterprise") {
      const dbPatch: Record<string, unknown> = {}
      if (allowed.skills) dbPatch.skills = allowed.skills
      if (allowed.tools) dbPatch.tools = allowed.tools
      if (typeof allowed.availability === "boolean") dbPatch.availability = allowed.availability
      supabase.from("student_profiles").update(dbPatch).eq("profile_id", me.id).then(undefined, () => {})
    }
  } catch {
    // ignore — fail silently to avoid breaking UI
  }
}

// Links & Repositories (GitHub / LinkedIn / portfolio) — full-replace, same
// pattern as skills/tools: local state first, then best-effort persistence.
export function updateDevLinks(links: { icon: DevLink["icon"]; href: string }[]) {
  try {
    const labelFor: Record<DevLink["icon"], string> = {
      github: "GitHub",
      linkedin: "LinkedIn",
      globe: "Portfolio",
    }
    const cleaned: DevLink[] = links
      .filter((l) => typeof l.href === "string" && l.href.trim().length > 0)
      .map((l) => ({ icon: l.icon, href: l.href.trim(), label: labelFor[l.icon] }))

    state = { ...state, profile: { ...state.profile, links: cleaned } }
    emit()

    const me = getCachedAuthProfile()
    if (me && me.role !== "enterprise") {
      ;(async () => {
        await supabase.from("student_links").delete().eq("student_id", me.id)
        if (cleaned.length > 0) {
          await supabase
            .from("student_links")
            .insert(cleaned.map((l) => ({ student_id: me.id, icon: l.icon, label: l.label, href: l.href })))
        }
      })().catch(() => {})
    }
  } catch {
    // ignore — fail silently to avoid breaking UI
  }
}

// Editable identity fields (Settings page) — name/school/chapter/title.
export function updateDevIdentity(patch: { name?: string; school?: string; chapter?: string; title?: string }) {
  try {
    const allowed: Partial<DeveloperProfileData> = {}
    if (typeof patch.name === "string" && patch.name.trim()) allowed.name = patch.name.trim()
    if (typeof patch.school === "string") allowed.school = patch.school.trim()
    if (typeof patch.chapter === "string") allowed.chapter = patch.chapter.trim()
    if (typeof patch.title === "string") allowed.title = patch.title.trim()
    if (Object.keys(allowed).length === 0) return

    if (allowed.name) {
      const parts = allowed.name.split(/\s+/).filter(Boolean)
      allowed.initials =
        parts.length === 0
          ? state.profile.initials
          : parts.length === 1
            ? parts[0].slice(0, 2).toUpperCase()
            : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }

    state = { ...state, profile: { ...state.profile, ...allowed } }
    emit()

    const me = getCachedAuthProfile()
    if (!me || me.role === "enterprise") return

    if (allowed.name) {
      supabase.from("profiles").update({ name: allowed.name, initials: allowed.initials }).eq("id", me.id).then(undefined, () => {})
    }
    const stuPatch: Record<string, unknown> = {}
    if (allowed.school !== undefined) stuPatch.school = allowed.school
    if (allowed.chapter !== undefined) stuPatch.chapter = allowed.chapter
    if (allowed.title !== undefined) stuPatch.title = allowed.title
    if (Object.keys(stuPatch).length > 0) {
      supabase.from("student_profiles").update(stuPatch).eq("profile_id", me.id).then(undefined, () => {})
    }
  } catch {
    // ignore — fail silently to avoid breaking UI
  }
}
