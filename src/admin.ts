import { useCallback, useEffect, useState } from "react"

import { supabase } from "./lib/supabaseClient"
import type { SupabaseRole } from "./supabaseAuth"

export interface AdminProfileRow {
  id: string
  role: SupabaseRole
  name: string
  email: string
  verificationStatus: "Verified" | "Pending Review" | "Under Review" | "Rejected"
  createdAt: string
  documentUrl: string | null
  establishmentPhotoUrl: string | null
  lastSeenAt: string | null
  // Academic ID (student) or business permit / DTI no. (enterprise), as typed at signup.
  idNumber: string | null
  school: string | null
  business: string | null
  barangay: string | null
}

async function fetchAllProfiles(): Promise<AdminProfileRow[]> {
  const [profilesRes, documentsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, role, name, email, verification_status, created_at, last_seen_at, student_profiles(academic_id, school), enterprise_profiles(business, permit, barangay)",
      )
      .order("created_at", { ascending: false }),
    supabase.from("verification_documents").select("profile_id, document_url, establishment_photo_url"),
  ])

  if (profilesRes.error) throw profilesRes.error

  const docByProfile = new Map(
    (documentsRes.data ?? []).map((d) => [
      d.profile_id,
      { documentUrl: d.document_url as string | null, establishmentPhotoUrl: d.establishment_photo_url as string | null },
    ]),
  )

  // One-to-one embeds can come back as an object or a one-item array.
  const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null))

  return (profilesRes.data ?? []).map((row) => {
    const stu = one(row.student_profiles)
    const ent = one(row.enterprise_profiles)
    return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email,
    verificationStatus: row.verification_status,
    createdAt: row.created_at,
    documentUrl: docByProfile.get(row.id)?.documentUrl ?? null,
    establishmentPhotoUrl: docByProfile.get(row.id)?.establishmentPhotoUrl ?? null,
    lastSeenAt: row.last_seen_at,
    idNumber: (row.role === "enterprise" ? ent?.permit : stu?.academic_id) || null,
    school: stu?.school || null,
    business: ent?.business || null,
    barangay: ent?.barangay || null,
    }
  })
}

// Real-accounts admin roster. RLS still gates the underlying writes (only an
// admin can update someone else's profile) — this hook just drives the UI.
export function useAllProfiles() {
  const [profiles, setProfiles] = useState<AdminProfileRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(() => {
    setLoading(true)
    setError(null)
    fetchAllProfiles()
      .then(setProfiles)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load accounts"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { profiles, loading, error, refresh }
}

// ─── All-projects sprint progress (Sprint Dashboard, admin view) ───────────
// Admin has no contract of their own, so the Sprint Dashboard page would
// otherwise just show "no active contract" forever. This gives moderators
// the oversight view the role actually needs: every real contract's phase
// progress at a glance. RLS already grants admin full read on these tables.

export interface AdminContractProgressRow {
  contractId: string
  projectId: string
  projectTitle: string
  studentName: string
  businessName: string
  totalPhases: number
  completedPhases: number
  currentPhaseStatus: string | null
  currentPhaseNumber: number | null
  deadline: string | null
  projectDeletedAt: string | null
  forfeitStatus: "none" | "requested" | "approved" | "denied"
  forfeitReason: string | null
  startedAt: string
  lastActivityAt: string
}

async function fetchAllContractProgress(): Promise<AdminContractProgressRow[]> {
  const { data: contracts, error: cErr } = await supabase
    .from("contracts")
    .select("id, project_id, student_id, total_phases, deadline, forfeit_status, forfeit_reason, started")
    .order("started", { ascending: false })
  if (cErr) throw cErr
  if (!contracts || contracts.length === 0) return []

  const projectIds = [...new Set(contracts.map((c) => c.project_id))]
  const studentIds = [...new Set(contracts.map((c) => c.student_id))]
  const contractIds = contracts.map((c) => c.id)

  const [projectsRes, studentsRes, phasesRes] = await Promise.all([
    supabase.from("marketplace_projects").select("id, title, enterprise_id, deleted_at").in("id", projectIds),
    supabase.from("profiles").select("id, name").in("id", studentIds),
    supabase.from("contract_phases").select("contract_id, number, status, submitted_at, approved_at").in("contract_id", contractIds),
  ])
  if (projectsRes.error) throw projectsRes.error
  if (studentsRes.error) throw studentsRes.error
  if (phasesRes.error) throw phasesRes.error

  const enterpriseIds = [...new Set((projectsRes.data ?? []).map((p) => p.enterprise_id))]
  const { data: enterpriseProfiles, error: eErr } = await supabase
    .from("enterprise_profiles")
    .select("profile_id, business")
    .in("profile_id", enterpriseIds)
  if (eErr) throw eErr

  const projectById = new Map((projectsRes.data ?? []).map((p) => [p.id, p]))
  const studentNameById = new Map((studentsRes.data ?? []).map((s) => [s.id, s.name as string]))
  const businessByEnterprise = new Map((enterpriseProfiles ?? []).map((e) => [e.profile_id, e.business as string]))

  return contracts.map((c) => {
    const phases = (phasesRes.data ?? [])
      .filter((p) => p.contract_id === c.id)
      .sort((a, b) => a.number - b.number)
    const completedPhases = phases.filter((p) => p.status === "completed").length
    const current = phases.find((p) => p.status !== "completed") ?? phases[phases.length - 1] ?? null
    const project = projectById.get(c.project_id)
    const activityTimestamps = phases
      .flatMap((p) => [p.submitted_at, p.approved_at])
      .filter((t): t is string => !!t)
    const lastActivityAt = activityTimestamps.length > 0
      ? activityTimestamps.reduce((latest, t) => (t > latest ? t : latest))
      : c.started

    return {
      contractId: c.id,
      projectId: c.project_id,
      projectTitle: project?.title ?? "Untitled Project",
      studentName: studentNameById.get(c.student_id) ?? "Unknown",
      businessName: project ? businessByEnterprise.get(project.enterprise_id) ?? "Unknown Business" : "Unknown Business",
      totalPhases: c.total_phases,
      completedPhases,
      currentPhaseStatus: current?.status ?? null,
      currentPhaseNumber: current?.number ?? null,
      deadline: c.deadline,
      projectDeletedAt: (project as { deleted_at?: string | null } | undefined)?.deleted_at ?? null,
      forfeitStatus: (c.forfeit_status ?? "none") as AdminContractProgressRow["forfeitStatus"],
      forfeitReason: c.forfeit_reason ?? null,
      startedAt: c.started,
      lastActivityAt,
    }
  })
}

export function useAllContractProgress() {
  const [rows, setRows] = useState<AdminContractProgressRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(() => {
    setLoading(true)
    setError(null)
    fetchAllContractProgress()
      .then(setRows)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load sprint progress"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { rows, loading, error, refresh }
}

export async function setVerificationStatus(
  profileId: string,
  status: AdminProfileRow["verificationStatus"],
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ verification_status: status })
    .eq("id", profileId)

  if (error) throw error
}

export async function promoteToAdmin(profileId: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ role: "admin", verification_status: "Verified" })
    .eq("id", profileId)

  if (error) throw error
}

// Removes the account's profile row. FK cascades (student/enterprise
// profile, their projects, bids, contracts, etc.) take care of the rest —
// the underlying Supabase Auth user itself can't be deleted from the client
// SDK and may remain orphaned.
export async function removeAccount(profileId: string): Promise<void> {
  const { error } = await supabase.from("profiles").delete().eq("id", profileId)
  if (error) throw error
}

// Soft-delete a project: it's archived (deleted_at set), not gone. Covers
// both "archive after completion" (enterprise) and "delete" (admin) — same
// mechanism, different trigger point.
export async function archiveProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from("marketplace_projects")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", projectId)
  if (error) throw error
}

export async function restoreProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from("marketplace_projects")
    .update({ deleted_at: null })
    .eq("id", projectId)
  if (error) throw error
}

// Only ever removes a project that's already archived — permanent deletion
// is a second, separate step from archiving, never a shortcut around it.
export async function permanentlyDeleteProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from("marketplace_projects")
    .delete()
    .eq("id", projectId)
    .not("deleted_at", "is", null)
  if (error) throw error
}

export async function resolveForfeitRequest(contractId: string, approve: boolean): Promise<void> {
  const { error } = await supabase
    .from("contracts")
    .update({ forfeit_status: approve ? "approved" : "denied" })
    .eq("id", contractId)
  if (error) throw error
}
