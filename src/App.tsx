import { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import AuthPage from "./AuthPage";

import {
  useDevProfile,
  useDevBids,
  placeBid,
  signInAs,
  setAvailability,
  updateDevProfile,
  updateDevIdentity,
  updateDevLinks,
  MARKETPLACE_PROJECTS,
  loadRealDevProfileForCurrentUser,
  clearRealDevProfile,
} from "./devProfile";

import type { DevProject, DevLink, DevBid } from "./devProfile";

import {
  useProjectStore,
  submitPhase,
  resubmitPhase,
  reviseSubmission,
  updateRepoLink,
  updatePrototypeLink,
  updateNotes,
  addTask,
  completeTask,
  addComment,
  deleteComment,
  approvePhase,
  disputePhase,
  markNotificationRead,
  markAllNotificationsRead,
  resetDemo,
  formatPeso,
  isUsingRealContract,
  loadRealContractForCurrentUser,
  clearRealContract,
  hasAttemptedContractLoad,
  useContractSummaries,
  selectContract,
} from "./projectStore";

import type { SprintPhaseStatus } from "./projectStore";

// ─── Role-based access (Option B: Strict Separation) ─────────────────────────

// Sprint Dashboard (dev) → student only; Milestone Tracking (enterprise) → enterprise only;

// Admin (PSITS Moderator) sees both + Verification Queue & Analytics + own Developer Profile.

import {
  PAGE_META,
  ALL_SWITCHER_PAGES,
  ROLE_PAGE_MAP,
  isPageAllowed,
  resolveRole,
  isPendingVerification,
  getAllowedPages,
} from "./roleAccess";

import type { AppPage, AppRole } from "./roleAccess";

import { useClientProfile, signInAsClient, updateClientIdentity } from "./clientProfile";

import { restoreSession, signOutUser, getCachedAuthProfile, changePassword } from "./supabaseAuth";

import { supabase } from "./lib/supabaseClient";

import { useLiveActivityHeartbeat, isRecentlyActive } from "./presence";

import {
  useMarketplaceProjects,
  useMyBids,
  placeBidOnProject,
  updateBidAmount,
  MAX_BID_EDITS,
  createMarketplaceProject,
  fetchMyDraftProjects,
  publishDraftProject,
  deleteDraftProject,
  fetchMyPostedProjects,
} from "./marketplace";
import type { DraftProject, PostedProject } from "./marketplace";

import {
  useAllProfiles,
  setVerificationStatus,
  promoteToAdmin,
  useAllContractProgress,
  removeAccount,
  archiveProject,
  restoreProject,
  permanentlyDeleteProject,
  resolveForfeitRequest,
} from "./admin";
import type { AdminProfileRow, AdminContractProgressRow } from "./admin";
import { usePlatformAnalytics } from "./analytics";
import { useAuditLog } from "./auditLog";
import type { AuditLogRow, AuditStatus } from "./auditLog";
import { useNotifications } from "./notifications";
import {
  useConversations,
  useMessages,
  sendMessage,
  startConversationWith,
  markConversationRead,
  searchMessageableProfiles,
} from "./messages";
import type { MessageableProfile } from "./messages";
import { HelpButton, FloatingHelpButton, SupportTicketsPage } from "./SupportTickets";
import { projectDuration, projectTimeline } from "./timeline";
import { uploadVerificationDocument } from "./cloudinary";
import { useMyAvatarUrl, setMyAvatarUrl } from "./avatar";

import * as contractsApi from "./contracts";

const ResumeCheckPage = lazy(() => import("./resume/ResumeCheckPage"));

const ApplicantRankingPanel = lazy(() => import("./resume/ApplicantRankingPanel"));

// ─── Icons ─────────────────────────────────────────────────────────────────────

function IconDashboard({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect
        x="2"
        y="2"
        width="7"
        height="7"
        rx="1.5"
        fill="currentColor"
        opacity=".9"
      />
      <rect
        x="11"
        y="2"
        width="7"
        height="7"
        rx="1.5"
        fill="currentColor"
        opacity=".4"
      />
      <rect
        x="2"
        y="11"
        width="7"
        height="7"
        rx="1.5"
        fill="currentColor"
        opacity=".4"
      />
      <rect
        x="11"
        y="11"
        width="7"
        height="7"
        rx="1.5"
        fill="currentColor"
        opacity=".4"
      />
    </svg>
  );
}

function IconShield({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M10 2L3.5 5v5c0 3.6 2.8 6.9 6.5 7.8C13.7 16.9 16.5 13.6 16.5 10V5L10 2z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M7 10l2 2 4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconChart({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M3 14l4-4 3 3 4-5 3 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="2"
        y="2"
        width="16"
        height="16"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function IconKanban({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect x="2" y="3" width="4.5" height="14" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="7.75" y="3" width="4.5" height="9" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="13.5" y="3" width="4.5" height="11.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconLogs({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect
        x="3"
        y="3"
        width="14"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M6 7h8M6 10h6M6 13h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconSettings({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 2v2M10 16v2M2 10h2M16 10h2M4.22 4.22l1.42 1.42M14.36 14.36l1.42 1.42M4.22 15.78l1.42-1.42M14.36 5.64l1.42-1.42"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconSearch({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M10.5 10.5L14 14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconCheck({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <path
        d="M2 6l3 3 5-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconX({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <path
        d="M3 3l6 6M9 3l-6 6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconChevron({
  size = 14,

  dir = "down",
}: {
  size?: number;

  dir?: "down" | "up" | "right" | "left";
}) {
  const rot = dir === "up" ? 180 : dir === "right" ? -90 : dir === "left" ? 90 : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      style={{ transform: `rotate(${rot}deg)` }}
    >
      <path
        d="M3 5l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconClose({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <path
        d="M4 4l10 10M14 4L4 14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconMenu({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M3 5h14M3 10h14M3 15h14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconFilter({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <path
        d="M1 2h12l-5 6v4l-2-1V8L1 2z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconBell({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <path
        d="M9 2a5 5 0 00-5 5v3l-1.5 2h13L14 10V7A5 5 0 009 2z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 15a1.5 1.5 0 003 0"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconMarket({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M6 10h8M10 6v8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconMessages({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M17 13.5A1.5 1.5 0 0115.5 15H6l-3 3V4.5A1.5 1.5 0 014.5 3h11A1.5 1.5 0 0117 4.5v9z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconBids({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M3 3h5l9 9-6 6-9-9V3z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.5" cy="6.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

function IconStar({
  size = 14,

  filled = false,
}: {
  size?: number;

  filled?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill={filled ? "#F59E0B" : "none"}
    >
      <path
        d="M7 1l1.545 3.13L12 4.635l-2.5 2.435.59 3.43L7 8.885 4.91 10.5l.59-3.43L3 4.635l3.455-.505L7 1z"
        stroke="#F59E0B"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconExternal({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 13 13" fill="none">
      <path
        d="M3 10L10 3M10 3H5.5M10 3v4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconGlobe({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 3c-2.5 3-4 5.5-4 9s1.5 6 4 9M12 3c2.5 3 4 5.5 4 9s-1.5 6-4 9M3 12h18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function IconLinkedin({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function IconGithub({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.342-3.369-1.342-.454-1.155-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
    </svg>
  );
}

function IconEdit({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <path
        d="M2.5 10.5l1.2 1.2 6.8-6.8-1.2-1.2-6.8 6.8zM8.1 2.7l2.8 2.8"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 3.2l1.3-1.3a1 1 0 011.4 1.4L10.9 4.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 12.5h3l-1-1-1-1H2v2z"
        fill="currentColor"
        opacity=".9"
      />
    </svg>
  );
}

// ─── Shared primitives ──────────────────────────────────────────────────────────

function Card({
  children,

  style = {},
}: {
  children: React.ReactNode;

  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: "#fff",

        border: "1px solid #E2E8F0",

        borderRadius: 12,

        boxShadow: "0px 1px 3px rgba(0,0,0,0.08)",

        ...style,
      }}
    >
      {children}
    </div>
  );
}

// Countdown wording used everywhere: never a negative "days left".
function daysLeftText(days: number): string {
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  return `${days}d left`;
}

type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

// The design system's five status tones: every lifecycle status maps to one.
const STATUS_TONE: Record<StatusTone, { bg: string; color: string; border: string; dot: string }> = {
  success: { bg: "#F0FDF4", color: "#15803D", border: "#BBF7D0", dot: "#16A34A" },
  warning: { bg: "#FFFBEB", color: "#B45309", border: "#FDE68A", dot: "#D97706" },
  danger: { bg: "#FEF2F2", color: "#B91C1C", border: "#FECACA", dot: "#DC2626" },
  info: { bg: "#EFF6FF", color: "#1D4ED8", border: "#BFDBFE", dot: "#2563EB" },
  neutral: { bg: "#F8FAFC", color: "#475569", border: "#E2E8F0", dot: "#94A3B8" },
};

const STATUS_TONE_OF: Record<string, StatusTone> = {
  Verified: "success",
  Active: "success",
  Awarded: "success",
  Approved: "success",
  Completed: "success",
  "Pending Review": "warning",
  Pending: "warning",
  "In Review": "warning",
  Rejected: "danger",
  Suspended: "danger",
  Declined: "danger",
  Disputed: "danger",
  "Under Review": "info",
  Open: "info",
  Closed: "neutral",
  Draft: "neutral",
};

// Plain-language text shown instead of raw lifecycle status strings,
// so non-technical users never see internal jargon like "Disputed".
const STATUS_LABEL_OF: Record<string, string> = {
  Disputed: "Needs Your Review",
  "Under Review": "Being Reviewed",
};

function StatusPill({ status }: { status: string }) {
  const c = STATUS_TONE[STATUS_TONE_OF[status] ?? "neutral"];
  const label = STATUS_LABEL_OF[status] ?? status;

  return (
    <span
      style={{
        display: "inline-flex",

        alignItems: "center",

        gap: 5,

        padding: "3px 10px",

        borderRadius: 99,

        background: c.bg,

        color: c.color,

        border: `1px solid ${c.border}`,

        fontSize: 11.5,

        fontWeight: 600,

        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: 5,

          height: 5,

          borderRadius: "50%",

          background: c.dot,

          flexShrink: 0,
        }}
      />
      {label}
    </span>
  );
}

// Shared confirmation dialog replacing window.confirm/window.prompt for
// destructive or notable actions (forfeit, archive, delete), so the
// message reads clearly instead of as a browser popup.
function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  onConfirm,
  onCancel,
  textInput,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  textInput?: { value: string; onChange: (v: string) => void; placeholder?: string };
}) {
  if (!open) return null;
  const textMissing = !!textInput && textInput.value.trim().length === 0;
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
      onClick={onCancel}
    >
      <div
        style={{ background: "#fff", borderRadius: 12, padding: 24, width: 420, maxWidth: "90vw", boxShadow: "0 10px 40px rgba(0,0,0,0.2)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", marginBottom: 8 }}>{title}</div>
        <div style={{ fontSize: 13.5, color: "#475569", lineHeight: 1.5, marginBottom: textInput ? 12 : 20 }}>{message}</div>
        {textInput && (
          <textarea
            value={textInput.value}
            onChange={(e) => textInput.onChange(e.target.value)}
            placeholder={textInput.placeholder}
            rows={3}
            autoFocus
            style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13, fontFamily: "Inter, sans-serif", marginBottom: 20, resize: "vertical", boxSizing: "border-box" }}
          />
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button
            onClick={onCancel}
            style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#475569", fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={textMissing}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: danger ? "#DC2626" : "#2563EB",
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
              cursor: textMissing ? "default" : "pointer",
              opacity: textMissing ? 0.5 : 1,
              fontFamily: "Inter, sans-serif",
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function SkillTag({ label }: { label: string }) {
  return (
    <span
      style={{
        display: "inline-flex",

        alignItems: "center",

        padding: "2px 8px",

        borderRadius: 99,

        background: "#EFF6FF",

        border: "1px solid #BFDBFE",

        fontSize: 11,

        fontWeight: 600,

        color: "#2563EB",
      }}
    >
      {label}
    </span>
  );
}


// Admin's single nav list, covering every page the role can reach (Option B
// grants admin developer/admin/sprint/milestone/analytics — see
// ROLE_PAGE_MAP). AdminSidebar renders this on every one of those pages, so
// admin never needs the floating bottom page switcher the way student/
// enterprise don't.
const adminNavItems = [
  { icon: IconDashboard, label: "Developer Profile", id: "profile" },

  { icon: IconShield, label: "Verification Queue", id: "verification" },

  { icon: IconKanban, label: "Sprint Dashboard", id: "sprint" },

  { icon: IconBids, label: "Milestone Tracking", id: "milestone" },

  { icon: IconChart, label: "Enterprise Analytics", id: "analytics" },

  { icon: IconLogs, label: "Audit Logs", id: "auditlogs" },

  { icon: IconMessages, label: "Support Tickets", id: "support" },

  { icon: IconSettings, label: "Settings", id: "settings" },
];

// ─── Admin Sidebar ───────────────────────────────────────────────────────────

function AdminSidebar({
  active,

  onNav,

  collapsed,
}: {
  active: string;

  onNav: (id: string) => void;

  collapsed: boolean;
}) {
  const profile = useDevProfile();

  return (
    <aside
      style={{
        width: collapsed ? 72 : 260,

        minHeight: "100vh",

        background: "#fff",

        borderRight: "1px solid #E2E8F0",

        display: "flex",

        flexDirection: "column",

        flexShrink: 0,

        transition: "width 0.2s ease",

        position: "sticky",

        top: 0,

        height: "100vh",
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: collapsed ? "20px 0" : "20px 22px",

          display: "flex",

          alignItems: "center",

          gap: 10,

          borderBottom: "1px solid #F1F5F9",
        }}
      >
        <div
          style={{
            width: 36,

            height: 36,

            borderRadius: 8,

            flexShrink: 0,

            background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",

            display: "flex",

            alignItems: "center",

            justifyContent: "center",

            marginLeft: collapsed ? "auto" : 0,

            marginRight: collapsed ? "auto" : 0,
          }}
        >
          <svg width="22" height="22" viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <path d="M13 6.66a7.5 7.5 0 010 12.68 7.5 7.5 0 010-12.68z" fill="#93C5FD" />
            <circle cx="9" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
            <circle cx="17" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
          </svg>
        </div>
        {!collapsed && (
          <div>
            <div
              style={{
                fontWeight: 700,

                fontSize: 14,

                color: "#0F172A",

                letterSpacing: "-0.02em",
              }}
            >
              StartupMatch
            </div>
            <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>
              Regional Admin · Tagum
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ padding: "10px 10px", flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        {adminNavItems.map(({ icon: Icon, label, id }) => {
          const isActive = active === id;

          return (
            <button
              key={id}
              onClick={() => onNav(id)}
              title={collapsed ? label : undefined}
              style={{
                width: "100%",

                display: "flex",

                alignItems: "center",

                gap: 11,

                padding: collapsed ? "11px 0" : "11px 12px",

                justifyContent: collapsed ? "center" : "flex-start",

                border: "none",

                background: isActive ? "#EFF6FF" : "transparent",

                color: isActive ? "#2563EB" : "#475569",

                cursor: "pointer",

                fontFamily: "Inter, sans-serif",

                fontSize: 13.5,

                fontWeight: isActive ? 600 : 500,

                transition: "all 0.12s ease",

                borderRadius: 8,
              }}
              onMouseEnter={(e) => {
                if (!isActive)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "#F8FAFC";
              }}
              onMouseLeave={(e) => {
                if (!isActive)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "transparent";
              }}
            >
              <Icon size={18} />
              {!collapsed && label}
            </button>
          );
        })}
      </nav>

      {/* Admin user */}
      {!collapsed && (
        <div
          style={{
            padding: "14px 18px",

            borderTop: "1px solid #F1F5F9",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,

                height: 32,

                borderRadius: "50%",

                flexShrink: 0,

                background: "linear-gradient(135deg, #1E3A5F, #2563EB)",

                display: "flex",

                alignItems: "center",

                justifyContent: "center",

                fontSize: 11,

                fontWeight: 700,

                color: "#fff",
              }}
            >
              <MyAvatar kind="person" size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>
                {profile.name}
              </div>
              <div style={{ fontSize: 11, color: "#64748B" }}>
                Regional Administrator
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}


// ─── Audit Logs Page ─────────────────────────────────────────────────────────

function AuditLogsPage() {
  const { rows, loading, error } = useAuditLog(100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1
          style={{
            margin: "0 0 6px",
            fontSize: 26,
            fontWeight: 700,
            color: "#0F172A",
            letterSpacing: "-0.03em",
          }}
        >
          Audit Logs
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
          A real, append-only record of verification, contract, and milestone events across the platform — written directly by the database whenever one of these happens, so it can't be forged or skipped.
        </p>
      </div>
      <Card style={{ overflow: "hidden", padding: 0 }}>
        {loading ? (
          <EmptyState variant="loading" message="Loading audit log…" />
        ) : error ? (
          <EmptyState variant="error" message={`Failed to load: ${error}`} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<IconLogs size={20} />} message="No audit events yet. They'll show up here as verifications, awards, and milestone reviews happen." />
        ) : (
          <AuditTable rows={rows} />
        )}
      </Card>
    </div>
  );
}

// ─── Verification Queue Page ────────────────────────────────────────────────────

function VerificationQueue({
  isMobile,
}: {
  isMobile: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"students" | "enterprises" | "all">(
    "students",
  );

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");

  const { profiles, loading, error, refresh } = useAllProfiles();

  const isPending = (status: string) =>
    status === "Pending Review" || status === "Under Review";

  const pendingStudents = profiles.filter(
    (p) => p.role === "student" && isPending(p.verificationStatus),
  ).length;

  const pendingEnterprises = profiles.filter(
    (p) => p.role === "enterprise" && isPending(p.verificationStatus),
  ).length;

  const countFor = (role: "student" | "enterprise") =>
    profiles.filter((p) => p.role === role).length;

  const statusOptions = [
    "All",

    "Pending Review",

    "Under Review",

    "Verified",

    "Rejected",
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Page header */}
      <div style={{ marginBottom: 24 }}>
        <div
          style={{
            display: "flex",

            alignItems: "flex-start",

            justifyContent: "space-between",

            gap: 16,

            flexWrap: "wrap",

            marginBottom: 16,
          }}
        >
          <div>
            <h1
              style={{
                margin: "0 0 6px",

                fontSize: isMobile ? 22 : 26,

                fontWeight: 700,

                color: "#0F172A",

                letterSpacing: "-0.03em",
              }}
            >
              Verification & Vetting Queue
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
              Review and approve student developers and local enterprise
              accounts before granting platform access.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",

                alignItems: "center",

                gap: 6,

                padding: "6px 14px",

                borderRadius: 99,

                background: "#FFFBEB",

                border: "1px solid #FDE68A",

                color: "#D97706",

                fontSize: 12.5,

                fontWeight: 700,
              }}
            >
              <span
                style={{
                  width: 7,

                  height: 7,

                  borderRadius: "50%",

                  background: "#D97706",

                  animation: "pulse 2s infinite",
                }}
              />
              {pendingStudents} Pending Students
            </span>
            <span
              style={{
                display: "inline-flex",

                alignItems: "center",

                gap: 6,

                padding: "6px 14px",

                borderRadius: 99,

                background: "#EFF6FF",

                border: "1px solid #BFDBFE",

                color: "#2563EB",

                fontSize: 12.5,

                fontWeight: 700,
              }}
            >
              <span
                style={{
                  width: 7,

                  height: 7,

                  borderRadius: "50%",

                  background: "#2563EB",
                }}
              />
              {pendingEnterprises} Pending Enterprises
            </span>
          </div>
        </div>

        {/* Search + filter row */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <span
              style={{
                position: "absolute",

                left: 12,

                top: "50%",

                transform: "translateY(-50%)",

                color: "#94A3B8",

                lineHeight: 0,
              }}
            >
              <IconSearch size={15} />
            </span>
            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",

                padding: "9px 12px 9px 36px",

                border: "1px solid #E2E8F0",

                borderRadius: 8,

                fontFamily: "Inter, sans-serif",

                fontSize: 13.5,

                color: "#334155",

                outline: "none",

                background: "#fff",

                boxSizing: "border-box",
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#2563EB")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "#E2E8F0")}
            />
          </div>
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",

                left: 10,

                top: "50%",

                transform: "translateY(-50%)",

                color: "#94A3B8",

                lineHeight: 0,

                pointerEvents: "none",
              }}
            >
              <IconFilter size={13} />
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: "9px 28px 9px 30px",

                border: "1px solid #E2E8F0",

                borderRadius: 8,

                fontFamily: "Inter, sans-serif",

                fontSize: 13,

                color: "#334155",

                background: "#fff",

                outline: "none",

                cursor: "pointer",

                appearance: "none",
              }}
            >
              {statusOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <span
              style={{
                position: "absolute",

                right: 9,

                top: "50%",

                transform: "translateY(-50%)",

                color: "#94A3B8",

                pointerEvents: "none",

                lineHeight: 0,
              }}
            >
              <IconChevron size={13} />
            </span>
          </div>
        </div>
      </div>

      {/* Tabs — horizontally scrollable so all three stay reachable on a
          narrow viewport instead of the last tab(s) being clipped. */}
      <div
        style={{
          borderBottom: "1px solid #E2E8F0",

          marginBottom: 20,

          display: "flex",

          gap: 0,

          overflowX: "auto",
        }}
      >
        {(
          [
            {
              id: "students",

              label: "Student Developers (PSITS Members)",

              count: countFor("student"),
            },

            {
              id: "enterprises",

              label: "Local Enterprises (MSMEs)",

              count: countFor("enterprise"),
            },

            {
              id: "all",

              label: "All Accounts",

              count: profiles.length,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: "none",

              border: "none",

              cursor: "pointer",

              padding: "10px 18px 11px",

              fontFamily: "Inter, sans-serif",

              fontSize: 13.5,

              fontWeight: activeTab === tab.id ? 600 : 500,

              color: activeTab === tab.id ? "#2563EB" : "#64748B",

              borderBottom:
                activeTab === tab.id
                  ? "2.5px solid #2563EB"
                  : "2.5px solid transparent",

              marginBottom: -1,

              transition: "all 0.12s",

              display: "flex",

              alignItems: "center",

              gap: 8,

              whiteSpace: "nowrap",
            }}
          >
            {tab.label}
            <span
              style={{
                background: activeTab === tab.id ? "#EFF6FF" : "#F1F5F9",

                color: activeTab === tab.id ? "#2563EB" : "#94A3B8",

                borderRadius: 99,

                fontSize: 11,

                fontWeight: 700,

                padding: "1px 7px",
              }}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <RealAccountsPanel
        profiles={profiles}
        loading={loading}
        error={error}
        refresh={refresh}
        roleFilter={activeTab === "all" ? undefined : activeTab === "students" ? "student" : "enterprise"}
        search={search}
        statusFilter={statusFilter}
      />
    </div>
  );
}

// ─── Real Accounts Panel (live Supabase data) ────────────────────────────────
// Lets an admin verify/reject real registered accounts and promote someone
// to admin — without ever touching the database directly.

function RealAccountsPanel({
  profiles,
  loading,
  error,
  refresh,
  roleFilter,
  search,
  statusFilter,
}: {
  profiles: AdminProfileRow[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  roleFilter?: "student" | "enterprise";
  search: string;
  statusFilter: string;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const me = getCachedAuthProfile();

  const filtered = profiles.filter((p) => {
    if (roleFilter && p.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || [p.name, p.email, p.idNumber, p.business].some((v) => v?.toLowerCase().includes(q));
    const matchStatus = statusFilter === "All" || p.verificationStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  async function runAction(id: string, action: () => Promise<void>) {
    setBusyId(id);
    try {
      await action();
      refresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  const statusColors: Record<string, { bg: string; border: string; color: string }> = {
    Verified: { bg: "#F0FDF4", border: "#BBF7D0", color: "#16A34A" },
    "Pending Review": { bg: "#FFFBEB", border: "#FDE68A", color: "#D97706" },
    "Under Review": { bg: "#EFF6FF", border: "#BFDBFE", color: "#2563EB" },
    Rejected: { bg: "#FEF2F2", border: "#FECACA", color: "#DC2626" },
  };

  return (
    <Card style={{ overflow: "hidden", padding: 0 }}>
      {loading ? (
        <div style={{ padding: 24 }}>
          <EmptyState variant="loading" message="Loading real accounts…" />
        </div>
      ) : error ? (
        <div style={{ padding: 24 }}>
          <EmptyState variant="error" message={`Failed to load: ${error}`} />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 24 }}>
          <EmptyState
            message={
              profiles.length === 0
                ? "No one has registered a real account yet."
                : "No accounts match your search."
            }
          />
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F8FAFC" }}>
                {["Name", "Email", "Role", "ID Number", "Status", "Joined", "Uploaded Documents", "Actions"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 16px",
                      textAlign: "left",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#94A3B8",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      borderBottom: "1px solid #E2E8F0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => {
                const sc = statusColors[p.verificationStatus] ?? statusColors["Pending Review"];
                const isBusy = busyId === p.id;
                const isSelf = me?.id === p.id;

                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: i < filtered.length - 1 ? "1px solid #F1F5F9" : "none",
                    }}
                  >
                    <td style={{ padding: "13px 16px", fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>
                      <span
                        title={isRecentlyActive(p.lastSeenAt) ? "Online now" : p.lastSeenAt ? `Last seen ${new Date(p.lastSeenAt).toLocaleString()}` : "Never signed in"}
                        style={{
                          display: "inline-block",
                          width: 7,
                          height: 7,
                          borderRadius: 99,
                          background: isRecentlyActive(p.lastSeenAt) ? "#16A34A" : "#CBD5E1",
                          marginRight: 7,
                        }}
                      />
                      {p.name} {isSelf && <span style={{ color: "#94A3B8", fontWeight: 500 }}>(you)</span>}
                      {(p.business || p.school) && (
                        <div style={{ fontSize: 12, fontWeight: 500, color: "#64748B", marginTop: 2, paddingLeft: 14 }}>
                          {p.role === "enterprise"
                            ? [p.business, p.barangay].filter(Boolean).join(" · ")
                            : p.school}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "13px 16px", color: "#475569", whiteSpace: "nowrap" }}>{p.email}</td>
                    <td style={{ padding: "13px 16px", color: "#475569", textTransform: "capitalize" }}>
                      {p.role}
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      {p.idNumber ? (
                        <>
                          <div style={{ fontWeight: 600, color: "#0F172A", fontFamily: "ui-monospace, monospace", fontSize: 12.5 }}>
                            {p.idNumber}
                          </div>
                          <div style={{ fontSize: 11, color: "#94A3B8" }}>
                            {p.role === "enterprise" ? "Permit / DTI No." : "Academic ID"}
                          </div>
                        </>
                      ) : (
                        <span style={{ color: "#CBD5E1", fontSize: 12.5 }}>Not provided</span>
                      )}
                    </td>
                    <td style={{ padding: "13px 16px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          padding: "3px 10px",
                          borderRadius: 99,
                          background: sc.bg,
                          border: `1px solid ${sc.border}`,
                          color: sc.color,
                          fontSize: 11.5,
                          fontWeight: 700,
                        }}
                      >
                        {p.verificationStatus}
                      </span>
                    </td>
                    <td style={{ padding: "13px 16px", color: "#64748B", whiteSpace: "nowrap" }}>
                      {new Date(p.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td style={{ padding: "13px 16px" }}>
                      {p.documentUrl || p.establishmentPhotoUrl ? (
                        <div style={{ display: "flex", gap: 8 }}>
                          {[
                            { url: p.documentUrl, label: p.role === "enterprise" ? "Permit" : "Academic ID" },
                            { url: p.establishmentPhotoUrl, label: "Storefront" },
                          ]
                            .filter((d): d is { url: string; label: string } => !!d.url)
                            .map((d) => (
                              <a
                                key={d.label}
                                href={d.url}
                                target="_blank"
                                rel="noreferrer"
                                title={`Open ${d.label} full size`}
                                style={{ display: "flex", flexDirection: "column", gap: 3, textDecoration: "none" }}
                              >
                                <img
                                  src={d.url}
                                  alt={`${p.name} — ${d.label}`}
                                  loading="lazy"
                                  style={{
                                    width: 64,
                                    height: 44,
                                    objectFit: "cover",
                                    borderRadius: 6,
                                    border: "1px solid #E2E8F0",
                                    background: "#F1F5F9",
                                    display: "block",
                                  }}
                                />
                                <span style={{ color: "#2563EB", fontSize: 11, fontWeight: 600 }}>{d.label}</span>
                              </a>
                            ))}
                        </div>
                      ) : (
                        <span style={{ color: "#CBD5E1", fontSize: 12.5 }}>None uploaded</span>
                      )}
                    </td>
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {p.verificationStatus !== "Verified" && (
                          <button
                            disabled={isBusy}
                            onClick={() =>
                              runAction(p.id, () => setVerificationStatus(p.id, "Verified"))
                            }
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid #BBF7D0",
                              background: "#F0FDF4",
                              color: "#16A34A",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: isBusy ? "default" : "pointer",
                              fontFamily: "Inter, sans-serif",
                            }}
                          >
                            Verify
                          </button>
                        )}
                        {p.verificationStatus !== "Rejected" && (
                          <button
                            disabled={isBusy}
                            onClick={() =>
                              runAction(p.id, () => setVerificationStatus(p.id, "Rejected"))
                            }
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid #FECACA",
                              background: "#FEF2F2",
                              color: "#DC2626",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: isBusy ? "default" : "pointer",
                              fontFamily: "Inter, sans-serif",
                            }}
                          >
                            Reject
                          </button>
                        )}
                        {p.role !== "admin" && (
                          <button
                            disabled={isBusy}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Make "${p.name}" (${p.email}) a Regional Administrator? They will get full admin access immediately.`,
                                )
                              ) {
                                runAction(p.id, () => promoteToAdmin(p.id));
                              }
                            }}
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid #BFDBFE",
                              background: "#EFF6FF",
                              color: "#2563EB",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: isBusy ? "default" : "pointer",
                              fontFamily: "Inter, sans-serif",
                            }}
                          >
                            Promote to Admin
                          </button>
                        )}
                        {p.role !== "admin" && (
                          <button
                            disabled={isBusy}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Permanently remove "${p.name}" (${p.email})'s account? This deletes their profile and everything tied to it (projects, bids, contracts). This cannot be undone.`,
                                )
                              ) {
                                runAction(p.id, () => removeAccount(p.id));
                              }
                            }}
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid #FECACA",
                              background: "#fff",
                              color: "#DC2626",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: isBusy ? "default" : "pointer",
                              fontFamily: "Inter, sans-serif",
                            }}
                          >
                            Remove Account
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}







// ─── Shared small components ──────────────────────────────────────────────────

// Shown when Supabase redirects back here after a password-reset email link
// (App.tsx detects the "PASSWORD_RECOVERY" auth event and renders this in
// place of the normal auth/dashboard flow until the user sets a new password).
function SetNewPasswordScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await changePassword(password);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#F8FAFC",
        fontFamily: "Inter, sans-serif",
        padding: 24,
      }}
    >
      <div
        style={{
          background: "#fff",
          border: "1px solid #E2E8F0",
          borderRadius: 12,
          boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          padding: 28,
          width: "100%",
          maxWidth: 380,
        }}
      >
        <h1 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 700, color: "#0F172A" }}>
          Set a new password
        </h1>
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748B" }}>
          Choose a new password for your account.
        </p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min. 8 characters)"
          style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13.5, marginBottom: 8 }}
        />
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm new password"
          style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13.5, marginBottom: 8 }}
        />
        {error && <p style={{ fontSize: 12.5, color: "#DC2626", margin: "0 0 8px" }}>{error}</p>}
        <button
          disabled={submitting}
          onClick={handleSubmit}
          style={{
            width: "100%",
            background: "#2563EB",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "10px 16px",
            fontSize: 13.5,
            fontWeight: 600,
            cursor: submitting ? "default" : "pointer",
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? "Updating…" : "Update password"}
        </button>
      </div>
    </div>
  );
}

function IconInbox({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 13l2.6-7.2A2 2 0 017.5 4.5h9a2 2 0 011.9 1.3L21 13" />
      <path d="M3 13v5a2 2 0 002 2h14a2 2 0 002-2v-5h-5l-1.5 2.5h-5L7 13H3z" />
    </svg>
  );
}

// One component for the three "nothing to show yet" situations: still
// loading (skeleton lines), failed (red, announced), or genuinely empty.
function EmptyState({
  message,
  variant = "empty",
  icon,
}: {
  message: string;
  variant?: "empty" | "loading" | "error";
  icon?: React.ReactNode;
}) {
  if (variant === "loading") {
    return (
      <div role="status" aria-busy="true" style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
        {[92, 68, 80].map((w) => (
          <div key={w} className="sm-skeleton" style={{ height: 12, width: `${w}%` }} />
        ))}
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{message}</span>
      </div>
    );
  }
  const isError = variant === "error";
  return (
    <div role={isError ? "alert" : undefined} style={{ padding: "44px 24px", textAlign: "center" }}>
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          background: isError ? "#FEF2F2" : "#F1F5F9",
          margin: "0 auto 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: isError ? "#DC2626" : "#64748B",
        }}
      >
        {isError ? (
          <svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8.7 3.4L1.9 15a1.5 1.5 0 001.3 2.2h13.6a1.5 1.5 0 001.3-2.2L11.3 3.4a1.5 1.5 0 00-2.6 0z" />
            <path d="M10 8v3.4M10 14.2v.1" />
          </svg>
        ) : (
          icon ?? <IconInbox />
        )}
      </div>
      <p
        style={{
          margin: "0 auto",
          maxWidth: 380,
          fontSize: 13.5,
          lineHeight: 1.55,
          color: isError ? "#B91C1C" : "#64748B",
          fontWeight: 500,
        }}
      >
        {message}
      </p>
    </div>
  );
}

// ─── Developer Profile Page (Screen 1) ────────────────────────────────────────

// One shared item list for both the Developer Profile and Sprint Dashboard
// sidebars, so a student sees the same nav regardless of which of those two
// top-level pages they're currently on. Every destination appears exactly
// once — Bids/Messages/Settings used to be duplicated across two separate
// lists (devNavItems/sprintNavItems), and crossing between the two pages
// required the bottom page switcher. "sprintoverview"/"sprint" jump to the
// Sprint Dashboard page; everything else stays on (or returns to) Developer
// Profile. See the onNav wiring at each sidebar's call site for the mapping.
const studentNavItems = [
  { icon: IconDashboard, label: "Developer Profile", id: "profile" },

  { icon: IconMarket, label: "Marketplace", id: "marketplace" },

  { icon: IconChart, label: "Sprint Overview", id: "sprintoverview" },

  { icon: IconKanban, label: "Sprint Board", id: "sprint" },

  { icon: IconBids, label: "Bids", id: "bids" },

  { icon: IconLogs, label: "Resume Check", id: "resumecheck" },

  { icon: IconMessages, label: "Messages", id: "messages" },

  { icon: IconSettings, label: "Settings", id: "settings" },
];

function DevStatusPill({ status }: { status: string }) {
  const cfg =
    status === "Completed"
      ? { bg: "#F0FDF4", color: "#16A34A", border: "#BBF7D0" }
      : status === "Active"
        ? { bg: "#EFF6FF", color: "#2563EB", border: "#BFDBFE" }
        : { bg: "#FFFBEB", color: "#D97706", border: "#FDE68A" };

  return (
    <span
      style={{
        display: "inline-flex",

        alignItems: "center",

        gap: 4,

        padding: "2px 10px",

        borderRadius: 99,

        background: cfg.bg,

        color: cfg.color,

        border: `1px solid ${cfg.border}`,

        fontSize: 12,

        fontWeight: 600,
      }}
    >
      <span
        style={{
          width: 6,

          height: 6,

          borderRadius: "50%",

          background: cfg.color,

          flexShrink: 0,
        }}
      />
      {status}
    </span>
  );
}

function DevSkillTag({
  label,

  muted = false,
}: {
  label: string;

  muted?: boolean;
}) {
  return (
    <span
      style={{
        display: "inline-flex",

        alignItems: "center",

        padding: muted ? "3px 10px" : "4px 12px",

        borderRadius: 99,

        background: muted ? "#F8FAFC" : "#F1F5F9",

        border: `1px solid ${muted ? "#E2E8F0" : "#CBD5E1"}`,

        fontSize: muted ? 12 : 13,

        fontWeight: 500,

        color: muted ? "#64748B" : "#334155",
      }}
    >
      {label}
    </span>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <IconStar key={i} filled={i <= rating} />
      ))}
    </span>
  );
}

function EditPortfolioModal({
  onClose,
  onSave,
  initialSkills,
  initialTools,
  initialLinks,
  onSaveLinks,
}: {
  onClose: () => void;
  onSave: (skills: string[], tools: string[]) => void;
  initialSkills: string[];
  initialTools: string[];
  initialLinks: DevLink[];
  onSaveLinks: (links: { icon: DevLink["icon"]; href: string }[]) => void;
}) {
  // Best practice: guard null/undefined initials from corrupted storage — Clarification 1 keeps no duplicate limit
  const [skillsText, setSkillsText] = useState(() => (Array.isArray(initialSkills) ? initialSkills : []).join(", "));
  const [toolsText, setToolsText] = useState(() => (Array.isArray(initialTools) ? initialTools : []).join(", "));
  const linkByIcon = (icon: DevLink["icon"]) =>
    (Array.isArray(initialLinks) ? initialLinks : []).find((l) => l.icon === icon)?.href ?? "";
  const [githubUrl, setGithubUrl] = useState(() => linkByIcon("github"));
  const [linkedinUrl, setLinkedinUrl] = useState(() => linkByIcon("linkedin"));
  const [websiteUrl, setWebsiteUrl] = useState(() => linkByIcon("globe"));
  const [saveError, setSaveError] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-portfolio-title"
      onClick={(e) => {
        // Edge: overlayRef may be null on unmount — guard
        if (overlayRef.current && e.target === overlayRef.current) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.48)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 520,
          boxShadow: "0px 8px 24px rgba(0,0,0,0.16)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid #F1F5F9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div id="edit-portfolio-title" style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Edit Portfolio</div>
          <button onClick={onClose} aria-label="Close edit portfolio" style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", lineHeight: 0 }}>
            <IconClose size={18} />
          </button>
        </div>
        {/* Inline error — preserved per edge case handling */}
        {saveError && (
          <div role="alert" style={{ margin: "0 24px", padding: "8px 12px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, color: "#DC2626", fontSize: 12 }}>
            {saveError}
          </div>
        )}
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Technical Skills (comma separated)</div>
            <textarea
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, TypeScript, Node.js..."
              style={{ width: "100%", minHeight: 70, padding: "10px 12px", border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 13, color: "#334155", resize: "vertical", boxSizing: "border-box" }}
            />
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Frameworks & Tools (comma separated)</div>
            <textarea
              value={toolsText}
              onChange={(e) => setToolsText(e.target.value)}
              placeholder="Vite, Prisma, Docker..."
              style={{ width: "100%", minHeight: 70, padding: "10px 12px", border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 13, color: "#334155", resize: "vertical", boxSizing: "border-box" }}
            />
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Links & Repositories</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", lineHeight: 0 }}>
                  <IconGithub size={15} />
                </span>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/your-username"
                  style={{ width: "100%", padding: "9px 12px 9px 34px", border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 13, color: "#334155", boxSizing: "border-box" }}
                />
              </div>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", lineHeight: 0 }}>
                  <IconLinkedin size={15} />
                </span>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/your-name"
                  style={{ width: "100%", padding: "9px 12px 9px 34px", border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 13, color: "#334155", boxSizing: "border-box" }}
                />
              </div>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", lineHeight: 0 }}>
                  <IconGlobe size={15} />
                </span>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://your-portfolio.com"
                  style={{ width: "100%", padding: "9px 12px 9px 34px", border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 13, color: "#334155", boxSizing: "border-box" }}
                />
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding: "16px 24px", borderTop: "1px solid #F1F5F9", display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ background: "transparent", color: "#475569", border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>Cancel</button>
          <button
            onClick={() => {
              // Error handling: guard split on non-string, surface inline per Clarification 2 pattern
              try {
                setSaveError(null);
                const skills = typeof skillsText === "string" ? skillsText.split(",").map((s) => s.trim()).filter(Boolean) : [];
                const tools = typeof toolsText === "string" ? toolsText.split(",").map((s) => s.trim()).filter(Boolean) : [];
                // Intentionally no duplicate/length limit per Clarification 1 — keep simple split
                onSave(skills, tools);
                onSaveLinks([
                  { icon: "github", href: githubUrl },
                  { icon: "linkedin", href: linkedinUrl },
                  { icon: "globe", href: websiteUrl },
                ]);
                onClose();
              } catch (e) {
                setSaveError(e instanceof Error ? e.message : "Failed to save — please retry");
              }
            }}
            style={{ background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

function BidModal({
  projectTitle,
  onClose,
  onSubmit,
  initialAmount,
  editMode = false,
}: {
  projectTitle: string;
  onClose: () => void;
  onSubmit: (amount: number) => Promise<void>;
  initialAmount?: number;
  editMode?: boolean;
}) {
  const [amountText, setAmountText] = useState(initialAmount != null ? String(initialAmount) : "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose, submitting]);

  const submit = async () => {
    const amount = Number(amountText.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid bid amount.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(amount);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : editMode ? "Failed to update bid" : "Failed to place bid");
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bid-modal-title"
      onClick={(e) => {
        if (overlayRef.current && e.target === overlayRef.current && !submitting) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.48)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 420,
          boxShadow: "0px 8px 24px rgba(0,0,0,0.16)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid #F1F5F9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div id="bid-modal-title" style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>
            {editMode ? "Edit Your Bid" : "Place a Bid"}
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            aria-label="Close bid dialog"
            style={{ background: "none", border: "none", cursor: submitting ? "default" : "pointer", color: "#94A3B8", lineHeight: 0 }}
          >
            <IconClose size={18} />
          </button>
        </div>
        {error && (
          <div role="alert" style={{ margin: "16px 24px 0", padding: "8px 12px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, color: "#DC2626", fontSize: 12 }}>
            {error}
          </div>
        )}
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 12.5, color: "#64748B" }}>
            Your proposed amount for <span style={{ fontWeight: 600, color: "#334155" }}>"{projectTitle}"</span>
          </div>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 14, color: "#94A3B8", fontWeight: 600 }}>
              PHP
            </span>
            <input
              autoFocus
              type="text"
              inputMode="decimal"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
              placeholder="15,000"
              style={{
                width: "100%",
                height: 44,
                padding: "0 14px 0 46px",
                border: "1px solid #E2E8F0",
                borderRadius: 8,
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                color: "#0F172A",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>
        <div style={{ padding: "16px 24px", borderTop: "1px solid #F1F5F9", display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button
            onClick={onClose}
            disabled={submitting}
            style={{ background: "transparent", color: "#475569", border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: submitting ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={submitting}
            style={{ background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: submitting ? "default" : "pointer", fontFamily: "Inter, sans-serif", opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? (editMode ? "Saving…" : "Placing…") : editMode ? "Save Changes" : "Place Bid"}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeveloperProfile({
  isMobile,

  // isTablet kept optional for backward compatibility; not used in this view but retained to avoid breaking callers that pass it

  isTablet: _isTablet,

  isOwnProfile = true,
}: {
  isMobile: boolean;

  isTablet?: boolean;

  isOwnProfile?: boolean;
}) {
  void _isTablet;

  const p = useDevProfile();
  const [editOpen, setEditOpen] = useState(false);
  const [detailProject, setDetailProject] = useState<DevProject | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const canEditPhoto = isOwnProfile && !!getCachedAuthProfile();

  const verified = p.verificationStatus === "Verified";

  const reviewCount = p.reviews.length;
  const avgRatingRounded = Math.round(Number(p.stats.peerScore)) || 0;
  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => {
    const count = p.reviews.filter((r) => r.rating === star).length;
    return { label: String(star), count, pct: reviewCount ? Math.round((count / reviewCount) * 100) : 0 };
  });

  const linkIcons: Record<string, React.ReactNode> = {
    github: <IconGithub size={18} />,

    linkedin: <IconLinkedin size={18} />,

    globe: <IconGlobe size={18} />,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Header card */}
      <Card style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",

            flexDirection: isMobile ? "column" : "row",

            alignItems: isMobile ? "center" : "flex-start",

            gap: isMobile ? 16 : 20,
          }}
        >
          <div style={{ position: "relative", flexShrink: 0 }}>
            <button
              type="button"
              onClick={canEditPhoto ? () => setPhotoOpen(true) : undefined}
              disabled={!canEditPhoto}
              aria-label="View or change profile photo"
              title={canEditPhoto ? "View or change profile photo" : undefined}
              style={{
                padding: 0,
                cursor: canEditPhoto ? "pointer" : "default",
                font: "inherit",
                width: 96,

                height: 96,

                borderRadius: "50%",

                background: `linear-gradient(135deg, ${p.avatarColors[0]} 0%, ${p.avatarColors[1]} 60%, ${p.avatarColors[0]} 100%)`,

                display: "flex",

                alignItems: "center",

                justifyContent: "center",

                fontSize: 28,

                fontWeight: 700,

                color: "#fff",

                border: "3px solid #fff",

                boxShadow: "0 0 0 2px #E2E8F0",
              }}
            >
              {isOwnProfile ? <MyAvatar kind="person" size={52} /> : <AvatarIcon kind="person" size={52} />}
            </button>
            {photoOpen && (
              <ProfilePhotoViewer name={p.name} isBusiness={false} isMobile={isMobile} onClose={() => setPhotoOpen(false)} />
            )}
            <div
              style={{
                position: "absolute",

                bottom: 2,

                right: 2,

                width: 22,

                height: 22,

                borderRadius: "50%",

                background: verified ? "#16A34A" : "#D97706",

                border: "2.5px solid #fff",

                display: "flex",

                alignItems: "center",

                justifyContent: "center",
              }}
            >
              <IconCheck size={11} />
            </div>
          </div>
          <div style={{ flex: 1, textAlign: isMobile ? "center" : "left" }}>
            <div
              style={{
                display: "flex",

                alignItems: "center",

                gap: 10,

                flexWrap: "wrap",

                justifyContent: isMobile ? "center" : "flex-start",

                marginBottom: 4,
              }}
            >
              <h1
                style={{
                  margin: 0,

                  fontSize: 24,

                  fontWeight: 700,

                  color: "#0F172A",

                  letterSpacing: "-0.03em",
                }}
              >
                {p.name}
              </h1>
              {verified ? (
                <span
                  style={{
                    display: "inline-flex",

                    alignItems: "center",

                    gap: 4,

                    padding: "3px 10px",

                    borderRadius: 99,

                    background: "#F0FDF4",

                    border: "1px solid #BBF7D0",

                    color: "#16A34A",

                    fontSize: 11,

                    fontWeight: 700,
                  }}
                >
                  <IconCheck size={10} /> PSITS VERIFIED
                </span>
              ) : (
                <StatusPill status={p.verificationStatus} />
              )}
              <button
                onClick={() => setAvailability(!p.availability)}
                style={{
                  display: "inline-flex",

                  alignItems: "center",

                  gap: 5,

                  padding: "3px 10px",

                  borderRadius: 99,

                  cursor: "pointer",

                  background: p.availability ? "#F0FDF4" : "#F1F5F9",

                  border: `1px solid ${p.availability ? "#BBF7D0" : "#E2E8F0"}`,

                  color: p.availability ? "#16A34A" : "#64748B",

                  fontFamily: "Inter, sans-serif",

                  fontSize: 11,

                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: 6,

                    height: 6,

                    borderRadius: "50%",

                    background: p.availability ? "#16A34A" : "#94A3B8",
                  }}
                />
                {p.availability ? "Open to Work" : "Not Open to Work"}
              </button>
            </div>
            <p
              style={{
                margin: "0 0 12px",

                fontSize: 14,

                color: "#64748B",

                fontWeight: 500,
              }}
            >
              {[p.title, p.school].filter(Boolean).join(" · ") ||
                (isOwnProfile ? "Add your course and school in Settings so clients know who you are." : "")}
            </p>
            {p.academicId && (
              <p
                style={{
                  margin: "0 0 12px",
                  fontSize: 12.5,
                  color: "#94A3B8",
                  fontWeight: 500,
                  fontFamily: "monospace",
                }}
              >
                Academic ID: {p.academicId}
              </p>
            )}
            <div
              style={{
                display: "flex",

                gap: 24,

                flexWrap: "wrap",

                justifyContent: isMobile ? "center" : "flex-start",
              }}
            >
              {[
                {
                  value: String(p.stats.projectsCompleted),

                  label: "Projects Completed",
                },

                { value: p.stats.peerScore, label: "Client Review Score" },

                { value: p.stats.responseRate, label: "Response Rate" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{ textAlign: isMobile ? "center" : "left" }}
                >
                  <div
                    style={{
                      fontSize: 20,

                      fontWeight: 700,

                      color: "#0F172A",

                      letterSpacing: "-0.02em",
                    }}
                  >
                    {stat.value}
                  </div>
                  <div
                    style={{
                      fontSize: 11,

                      color: "#64748B",

                      fontWeight: 500,

                      marginTop: 2,
                    }}
                  >
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div
            style={{
              display: "flex",

              gap: 8,

              flexShrink: 0,

              flexDirection: isMobile ? "row" : "column",
            }}
          >
            {isOwnProfile ? (
              <button
                onClick={() => setEditOpen(true)}
                style={{
                  background: "transparent",
                  color: "#2563EB",
                  border: "1.5px solid #2563EB",
                  borderRadius: 8,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                }}
              >
                <IconEdit size={14} /> View Portfolio
              </button>
            ) : (
              <>
                <button
                  style={{
                    background: "#2563EB",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "9px 18px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Contact Developer
                </button>
                <button
                  style={{
                    background: "transparent",
                    color: "#2563EB",
                    border: "1.5px solid #2563EB",
                    borderRadius: 8,
                    padding: "9px 18px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  View Portfolio
                </button>
              </>
            )}
          </div>
          {editOpen && (
            <EditPortfolioModal
              initialSkills={p.skills}
              initialTools={p.tools}
              initialLinks={p.links}
              onClose={() => setEditOpen(false)}
              onSave={(skills, tools) => updateDevProfile({ skills, tools })}
              onSaveLinks={(links) => updateDevLinks(links)}
            />
          )}
        </div>
      </Card>

      <div
        style={{
          display: "grid",

          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",

          gap: 20,
        }}
      >
        <Card style={{ padding: 24 }}>
          <h2
            style={{
              margin: "0 0 16px",

              fontSize: 16,

              fontWeight: 700,

              color: "#0F172A",
            }}
          >
            Technical Proficiencies
          </h2>
          {p.skills.length === 0 && p.tools.length === 0 ? (
            <EmptyState icon={<IconChart size={20} />} message="No skills added yet. Add your core skills and tools in Edit Portfolio." />
          ) : (
            <>
              <div
                style={{
                  display: "flex",

                  flexWrap: "wrap",

                  gap: 8,

                  marginBottom: 16,
                }}
              >
                {p.skills.length === 0 ? (
                  <span style={{ fontSize: 13, color: "#94A3B8", fontWeight: 500 }}>
                    No skills added yet.
                  </span>
                ) : (
                  p.skills.map((s) => <DevSkillTag key={s} label={s} />)
                )}
              </div>
              <div
                style={{
                  fontSize: 12,

                  fontWeight: 600,

                  color: "#94A3B8",

                  textTransform: "uppercase",

                  letterSpacing: "0.07em",

                  marginBottom: 8,
                }}
              >
                Frameworks & Tools
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {p.tools.length === 0 ? (
                  <span style={{ fontSize: 13, color: "#94A3B8", fontWeight: 500 }}>
                    No tools added yet.
                  </span>
                ) : (
                  p.tools.map((t) => <DevSkillTag key={t} label={t} muted />)
                )}
              </div>
            </>
          )}
        </Card>
        <Card style={{ padding: 24 }}>
          <h2
            style={{
              margin: "0 0 16px",

              fontSize: 16,

              fontWeight: 700,

              color: "#0F172A",
            }}
          >
            Links & Repositories
          </h2>
          {p.links.length === 0 ? (
            <EmptyState icon={<IconExternal size={18} />} message="No links added yet. Add your GitHub, LinkedIn, or portfolio in Edit Portfolio." />
          ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {p.links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",

                  alignItems: "center",

                  gap: 12,

                  padding: "10px 12px",

                  borderRadius: 8,

                  color: "#334155",

                  textDecoration: "none",

                  fontSize: 14,

                  fontWeight: 500,
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#F8FAFC")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                <span style={{ color: "#64748B", flexShrink: 0 }}>
                  {linkIcons[link.icon]}
                </span>
                <span style={{ flex: 1 }}>{link.label}</span>
                <IconExternal size={13} />
              </a>
            ))}
          </div>
          )}
        </Card>
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <div
          style={{
            padding: "20px 24px 16px",

            borderBottom: "1px solid #F1F5F9",

            display: "flex",

            alignItems: "center",

            justifyContent: "space-between",
          }}
        >
          <h2
            style={{
              margin: 0,

              fontSize: 16,

              fontWeight: 700,

              color: "#0F172A",
            }}
          >
            Project Fulfillment History
          </h2>
          <span style={{ fontSize: 12, color: "#64748B", fontWeight: 500 }}>
            {p.projects.length} projects
          </span>
        </div>
        {p.projects.length === 0 ? (
          <EmptyState icon={<IconBids size={20} />} message="No completed projects yet. Bid on a project in the Marketplace to start building your track record." />
        ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
          >
            <thead>
              <tr style={{ background: "#F8FAFC" }}>
                {["Project Name", "Client", "Completed", "Status", ""].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        padding: "10px 24px",

                        textAlign: "left",

                        fontSize: 11,

                        fontWeight: 600,

                        color: "#94A3B8",

                        textTransform: "uppercase",

                        letterSpacing: "0.06em",

                        borderBottom: "1px solid #E2E8F0",

                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {p.projects.map((proj, i) => (
                <tr
                  key={proj.id}
                  style={{
                    borderBottom:
                      i < p.projects.length - 1 ? "1px solid #F1F5F9" : "none",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "#FAFCFF")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <td
                    style={{
                      padding: "14px 24px",

                      fontWeight: 600,

                      color: "#0F172A",

                      whiteSpace: "nowrap",
                    }}
                  >
                    {proj.name}
                  </td>
                  <td style={{ padding: "14px 24px", color: "#475569", whiteSpace: "nowrap" }}>
                    {proj.client}
                  </td>
                  <td
                    style={{
                      padding: "14px 24px",

                      color: "#64748B",

                      whiteSpace: "nowrap",
                    }}
                  >
                    {proj.date}
                  </td>
                  <td style={{ padding: "14px 24px" }}>
                    <DevStatusPill status={proj.status} />
                  </td>
                  <td style={{ padding: "14px 24px" }}>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setDetailProject(proj);
                      }}
                      style={{
                        color: "#2563EB",

                        fontSize: 13,

                        fontWeight: 600,

                        textDecoration: "none",
                      }}
                    >
                      View Details
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </Card>

      <Card style={{ padding: 24 }}>
        <h2
          style={{
            margin: "0 0 20px",

            fontSize: 16,

            fontWeight: 700,

            color: "#0F172A",
          }}
        >
          Client Reviews
        </h2>
        <div
          style={{
            display: "flex",

            gap: 32,

            flexWrap: "wrap",

            marginBottom: 24,

            alignItems: "center",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: 52,

                fontWeight: 800,

                color: "#0F172A",

                letterSpacing: "-0.04em",

                lineHeight: 1,
              }}
            >
              {p.stats.peerScore}
            </div>
            <Stars rating={avgRatingRounded} />
            <div
              style={{
                fontSize: 12,

                color: "#64748B",

                marginTop: 4,

                fontWeight: 500,
              }}
            >
              from {reviewCount} review{reviewCount === 1 ? "" : "s"}
            </div>
          </div>
          <div
            style={{
              flex: 1,

              minWidth: 200,

              display: "flex",

              flexDirection: "column",

              gap: 7,
            }}
          >
            {ratingBreakdown.map((row) => (
              <div
                key={row.label}
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <span
                  style={{
                    fontSize: 12,

                    color: "#64748B",

                    width: 10,

                    textAlign: "right",

                    fontWeight: 600,
                  }}
                >
                  {row.label}
                </span>
                <div
                  style={{
                    flex: 1,

                    height: 8,

                    background: "#F1F5F9",

                    borderRadius: 4,

                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${row.pct}%`,

                      height: "100%",

                      background: "#F59E0B",

                      borderRadius: 4,
                    }}
                  />
                </div>
                <span
                  style={{
                    fontSize: 11,

                    color: "#94A3B8",

                    width: 14,

                    fontWeight: 500,
                  }}
                >
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {reviewCount === 0 && (
            <EmptyState icon={<IconStar size={20} />} message="No peer reviews yet. These come in once you complete projects for clients." />
          )}
          {p.reviews.map((r) => (
            <div
              key={r.id}
              style={{
                background: "#F8FAFC",

                border: "1px solid #E2E8F0",

                borderRadius: 10,

                padding: "14px 16px",
              }}
            >
              <div
                style={{
                  display: "flex",

                  alignItems: "flex-start",

                  justifyContent: "space-between",

                  gap: 8,

                  marginBottom: 6,

                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div
                    style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}
                  >
                    {r.name}
                  </div>
                  <div
                    style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}
                  >
                    {r.role}
                  </div>
                </div>
                <Stars rating={r.rating} />
              </div>
              <p
                style={{
                  margin: 0,

                  fontSize: 13,

                  color: "#475569",

                  lineHeight: 1.55,
                }}
              >
                {r.comment}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <div
        style={{
          textAlign: "center",

          padding: "8px 0 24px",

          fontSize: 12,

          color: "#CBD5E1",
        }}
      >
        StartupMatch · Tagum City Developer Platform · © 2025
      </div>
      {detailProject && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailProject(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.48)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 16,
              width: "100%",
              maxWidth: 480,
              maxHeight: "80vh",
              overflow: "auto",
              boxShadow: "0px 8px 24px rgba(0,0,0,0.16)",
              padding: 24,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 4 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>{detailProject.name}</div>
              <button
                onClick={() => setDetailProject(null)}
                aria-label="Close"
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", fontSize: 18 }}
              >
                ×
              </button>
            </div>
            <div style={{ fontSize: 12.5, color: "#64748B", marginBottom: 16 }}>
              {detailProject.client} · {detailProject.date}
            </div>
            <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" }}>Budget</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{detailProject.budget || "—"}</div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" }}>Status</div>
                <DevStatusPill status={detailProject.status} />
              </div>
            </div>
            {detailProject.summary && (
              <p style={{ margin: "0 0 16px", fontSize: 13, color: "#334155", lineHeight: 1.6 }}>{detailProject.summary}</p>
            )}
            {detailProject.tech.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {detailProject.tech.map((t) => (
                  <DevSkillTag key={t} label={t} muted />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Developer Marketplace & Bids ─────────────────────────────────────────────

function BusinessAvatar({ name, url, size = 44 }: { name: string; url?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const box: React.CSSProperties = { width: size, height: size, borderRadius: 10, flexShrink: 0 };
  if (url && !broken) {
    return (
      <img
        src={url}
        alt={`${name} logo`}
        onError={() => setBroken(true)}
        style={{ ...box, objectFit: "cover", border: "1px solid #E2E8F0", background: "#fff" }}
      />
    );
  }
  const palette = ["#2563EB", "#0F766E", "#7C3AED", "#C2410C", "#BE185D", "#15803D"];
  const color = palette[[...name].reduce((h, ch) => h + ch.charCodeAt(0), 0) % palette.length];
  return (
    <div
      aria-hidden="true"
      style={{
        ...box,
        background: color,
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <AvatarIcon kind="business" size={Math.round(size * 0.56)} />
    </div>
  );
}

// Default picture until someone uploads a photo: a person or a building,
// drawn in the surrounding circle's text color.
function AvatarIcon({ kind, size }: { kind: "person" | "business"; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {kind === "person" ? (
        <>
          <circle cx="12" cy="8" r="4.25" />
          <path d="M3.75 21c0-4.4 3.7-7.5 8.25-7.5s8.25 3.1 8.25 7.5z" />
        </>
      ) : (
        <path
          fillRule="evenodd"
          d="M5 3.5A1.5 1.5 0 016.5 2h11A1.5 1.5 0 0119 3.5V20h1.25a.75.75 0 010 1.5H3.75a.75.75 0 010-1.5H5zM8 5.5h2.5V8H8zm5.5 0H16V8h-2.5zM8 10h2.5v2.5H8zm5.5 0H16v2.5h-2.5zM10 15.5h4V20h-4z"
        />
      )}
    </svg>
  );
}

function AvatarContent({ kind, url, size }: { kind: "person" | "business"; url?: string | null; size: number }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  if (url && url !== brokenUrl) {
    return (
      <img
        src={url}
        alt=""
        onError={() => setBrokenUrl(url)}
        style={{ width: "100%", height: "100%", borderRadius: "inherit", objectFit: "cover", display: "block" }}
      />
    );
  }
  return <AvatarIcon kind={kind} size={size} />;
}

function MyAvatar({ kind, size }: { kind: "person" | "business"; size: number }) {
  return <AvatarContent kind={kind} url={useMyAvatarUrl()} size={size} />;
}

function MarketplaceFeed({
  isMobile,
  onMessageOwner,
}: {
  isMobile: boolean;
  onMessageOwner?: (enterpriseId: string) => Promise<void>;
}) {
  const [placed, setPlaced] = useState<Record<string, boolean>>({});
  const [bidTarget, setBidTarget] = useState<{ id: string; title: string } | null>(null);
  const [messaging, setMessaging] = useState<string | null>(null);
  const [messageError, setMessageError] = useState<{ id: string; text: string } | null>(null);

  const authProfile = getCachedAuthProfile();
  const isRealAccount = !!authProfile;
  const { projects: realProjects, refresh: refreshProjects } = useMarketplaceProjects(isRealAccount);
  const projects = isRealAccount ? realProjects : MARKETPLACE_PROJECTS;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div
        style={{
          display: "flex",

          alignItems: "flex-start",

          justifyContent: "space-between",

          gap: 16,

          flexWrap: "wrap",

          marginBottom: 4,
        }}
      >
        <div>
          <h1
            style={{
              margin: "0 0 6px",

              fontSize: 24,

              fontWeight: 700,

              color: "#0F172A",

              letterSpacing: "-0.03em",
            }}
          >
            Project Marketplace
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
            Verified projects posted by local MSMEs. Place a structured bid to
            get started.
          </p>
        </div>
        <span
          style={{
            display: "inline-flex",

            alignItems: "center",

            gap: 6,

            padding: "5px 13px",

            borderRadius: 99,

            background: "#EFF6FF",

            border: "1px solid #BFDBFE",

            color: "#2563EB",

            fontSize: 12.5,

            fontWeight: 700,
          }}
        >
          <span
            style={{
              width: 7,

              height: 7,

              borderRadius: "50%",

              background: "#2563EB",
            }}
          />
          {projects.length} Open {projects.length === 1 ? "Project" : "Projects"}
        </span>
      </div>

      <div
        style={{
          display: "grid",

          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",

          gap: 16,
        }}
      >
        {projects.map((project) => (
          <Card
            key={project.id}
            style={{
              padding: 20,

              display: "flex",

              flexDirection: "column",

              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <BusinessAvatar name={project.business} url={project.avatarUrl} />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 15,

                    fontWeight: 700,

                    color: "#0F172A",

                    letterSpacing: "-0.01em",
                  }}
                >
                  {project.title}
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#1E293B", marginTop: 2 }}>
                  {project.business}
                </div>
                {project.barangay && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.barangay}, Tagum City, Davao del Norte`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open in Google Maps"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      marginTop: 3,
                      fontSize: 12.5,
                      color: "#2563EB",
                      textDecoration: "none",
                    }}
                  >
                    <svg width={13} height={13} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M10 18s6-5.3 6-10a6 6 0 10-12 0c0 4.7 6 10 6 10z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                      <circle cx="10" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                    {project.barangay}, Tagum City
                  </a>
                )}
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {project.tags.map((t) => (
                <SkillTag key={t} label={t} />
              ))}
            </div>
            <div
              style={{
                display: "flex",

                gap: 18,

                flexWrap: "wrap",

                paddingTop: 12,

                borderTop: "1px solid #F1F5F9",
              }}
            >
              {[
                { label: "Budget", value: project.budget },

                {
                  label: "Timeline",
                  value: projectTimeline(project.postedAt, project.deadline) ?? `Due ${project.deadline}`,
                },

                { label: "Duration", value: projectDuration(project.postedAt, project.deadline) ?? "—" },

                { label: "Phases", value: String(project.phases) },
              ].map((stat) => (
                <div key={stat.label}>
                  <div
                    style={{
                      fontSize: 10.5,

                      fontWeight: 700,

                      color: "#94A3B8",

                      textTransform: "uppercase",

                      letterSpacing: "0.06em",
                    }}
                  >
                    {stat.label}
                  </div>
                  <div
                    style={{
                      fontSize: 13,

                      fontWeight: 600,

                      color: "#0F172A",

                      marginTop: 3,
                    }}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: "auto", display: "flex", gap: 8 }}>
            {project.enterpriseId && onMessageOwner && (
              <button
                onClick={async () => {
                  setMessaging(project.id);
                  setMessageError(null);
                  try {
                    await onMessageOwner(project.enterpriseId!);
                  } catch (e) {
                    setMessageError({ id: project.id, text: e instanceof Error ? e.message : "Could not open the conversation" });
                    setMessaging(null);
                  }
                }}
                disabled={messaging === project.id}
                aria-label={`Message the owner of ${project.business}`}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 8,
                  cursor: messaging === project.id ? "default" : "pointer",
                  background: "#fff",
                  color: "#2563EB",
                  border: "1.5px solid #BFDBFE",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 13,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <IconMessages size={15} /> {messaging === project.id ? "Opening…" : "Message Owner"}
              </button>
            )}
            <button
              onClick={() => {
                if (isRealAccount) {
                  setBidTarget({ id: project.id, title: project.title });
                  return;
                }

                placeBid(project.id);

                setPlaced((s) => ({ ...s, [project.id]: true }));
              }}
              disabled={placed[project.id]}
              style={{
                flex: 1,

                height: 40,

                borderRadius: 8,

                cursor: placed[project.id] ? "default" : "pointer",

                background: placed[project.id] ? "#F0FDF4" : "#2563EB",

                color: placed[project.id] ? "#16A34A" : "#fff",

                border: placed[project.id] ? "1px solid #BBF7D0" : "none",

                fontFamily: "Inter, sans-serif",

                fontSize: 13,

                fontWeight: 700,

                display: "flex",

                alignItems: "center",

                justifyContent: "center",

                gap: 6,
              }}
            >
              {placed[project.id] ? (
                <>
                  <IconCheck size={12} /> Bid Placed
                </>
              ) : (
                <>
                  Place Bid <IconChevron size={14} dir="right" />
                </>
              )}
            </button>
            </div>
            {messageError?.id === project.id && (
              <div role="alert" style={{ fontSize: 12, color: "#B91C1C" }}>{messageError.text}</div>
            )}
          </Card>
        ))}
      </div>
      {bidTarget && (
        <BidModal
          projectTitle={bidTarget.title}
          onClose={() => setBidTarget(null)}
          onSubmit={async (amount) => {
            await placeBidOnProject(bidTarget.id, amount);
            setPlaced((s) => ({ ...s, [bidTarget.id]: true }));
            refreshProjects();
          }}
        />
      )}
    </div>
  );
}

function BidsView({ isMobile = false }: { isMobile?: boolean }) {
  const mockBids = useDevBids();
  const authProfile = getCachedAuthProfile();
  const isRealAccount = !!authProfile;
  const { bids: realBids, refresh: refreshBids } = useMyBids(isRealAccount);
  const bids = isRealAccount ? realBids : mockBids;
  const [editTarget, setEditTarget] = useState<DevBid | null>(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1
          style={{
            margin: "0 0 6px",

            fontSize: 24,

            fontWeight: 700,

            color: "#0F172A",

            letterSpacing: "-0.03em",
          }}
        >
          My Bids
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
          Track the status of proposals you have placed on marketplace projects.
        </p>
      </div>
      {bids.length === 0 ? (
        <Card>
          <EmptyState icon={<IconBids size={20} />} message="You have not placed any bids yet. Browse the marketplace to get started." />
        </Card>
      ) : isMobile ? (
        // Phones: one card per bid so the amount and status are never off-screen.
        <Card style={{ padding: 0, overflow: "hidden" }}>
          {bids.map((bid, i) => (
            <div
              key={bid.id}
              style={{
                padding: "14px 16px",
                borderBottom: i < bids.length - 1 ? "1px solid #F1F5F9" : "none",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", minWidth: 0, overflowWrap: "anywhere" }}>
                  {bid.project}
                </div>
                <StatusPill status={bid.status} />
              </div>
              <div style={{ fontSize: 12.5, color: "#64748B" }}>{bid.client}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 12.5 }}>
                <span style={{ fontWeight: 700, color: "#0F172A", fontSize: 14 }} data-numeric>
                  {bid.amount}
                </span>
                <span style={{ color: "#64748B" }}>Placed {bid.placedAt}</span>
              </div>
              {isRealAccount && bid.status === "Pending" && bid.editCount < MAX_BID_EDITS && (
                <button
                  onClick={() => setEditTarget(bid)}
                  style={{ alignSelf: "flex-start", background: "none", border: "none", color: "#2563EB", fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0, fontFamily: "Inter, sans-serif" }}
                >
                  Edit bid ({MAX_BID_EDITS - bid.editCount} left)
                </button>
              )}
            </div>
          ))}
        </Card>
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",

                borderCollapse: "collapse",

                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ background: "#F8FAFC" }}>
                  {["Project", "Client", "Bid Amount", "Placed", "Status", "Actions"].map(
                    (h) => (
                      <th
                        key={h}
                        style={{
                          padding: "10px 20px",

                          textAlign: "left",

                          fontSize: 11,

                          fontWeight: 600,

                          color: "#94A3B8",

                          textTransform: "uppercase",

                          letterSpacing: "0.06em",

                          borderBottom: "1px solid #E2E8F0",

                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {bids.map((bid, i) => (
                  <tr
                    key={bid.id}
                    style={{
                      borderBottom:
                        i < bids.length - 1 ? "1px solid #F1F5F9" : "none",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#FAFCFF")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "transparent")
                    }
                  >
                    <td
                      style={{
                        padding: "14px 20px",

                        fontWeight: 600,

                        color: "#0F172A",

                        whiteSpace: "nowrap",
                      }}
                    >
                      {bid.project}
                    </td>
                    <td style={{ padding: "14px 20px", color: "#475569", whiteSpace: "nowrap" }}>
                      {bid.client}
                    </td>
                    <td
                      style={{
                        padding: "14px 20px",

                        fontWeight: 700,

                        color: "#0F172A",

                        whiteSpace: "nowrap",
                      }}
                    >
                      {bid.amount}
                    </td>
                    <td
                      style={{
                        padding: "14px 20px",

                        color: "#64748B",

                        whiteSpace: "nowrap",
                      }}
                    >
                      {bid.placedAt}
                    </td>
                    <td style={{ padding: "14px 20px" }}>
                      <StatusPill status={bid.status} />
                    </td>
                    <td style={{ padding: "14px 20px", whiteSpace: "nowrap" }}>
                      {isRealAccount && bid.status === "Pending" && bid.editCount < MAX_BID_EDITS ? (
                        <button
                          onClick={() => setEditTarget(bid)}
                          style={{ background: "none", border: "1px solid #E2E8F0", borderRadius: 6, padding: "5px 10px", color: "#2563EB", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
                        >
                          Edit ({MAX_BID_EDITS - bid.editCount} left)
                        </button>
                      ) : (
                        <span style={{ color: "#CBD5E1", fontSize: 12.5 }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {editTarget && (
        <BidModal
          projectTitle={editTarget.project}
          editMode
          initialAmount={Number(editTarget.amount.replace(/[^0-9.]/g, "")) || undefined}
          onClose={() => setEditTarget(null)}
          onSubmit={async (amount) => {
            await updateBidAmount(editTarget.id, amount);
            refreshBids();
          }}
        />
      )}
    </div>
  );
}

// ─── Sprint Dashboard ──────────────────────────────────────────────────────────

const activityRoleLabel: Record<string, string> = {
  developer: "Developer",
  client: "Client",
  admin: "Platform Admin",
};


const notifBg = { warning: "#FFFBEB", success: "#F0FDF4", info: "#EFF6FF" };

const notifBorder = { warning: "#FDE68A", success: "#BBF7D0", info: "#BFDBFE" };

// Drawn in the matching status colour; one stroke weight, no emoji.
const notifIcon: Record<"warning" | "success" | "info", React.ReactNode> = {
  warning: (
    <svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke="#D97706" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8.7 3.4L1.9 15a1.5 1.5 0 001.3 2.2h13.6a1.5 1.5 0 001.3-2.2L11.3 3.4a1.5 1.5 0 00-2.6 0z" />
      <path d="M10 8v3.4M10 14.2v.1" />
    </svg>
  ),
  success: (
    <svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke="#16A34A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  ),
  info: (
    <svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke="#2563EB" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 9.5c0-3.3 2.9-6 6.5-6s6.5 2.7 6.5 6-2.9 6-6.5 6c-.9 0-1.8-.2-2.6-.5L3.5 16l1-3.1c-.6-1-1-2.1-1-3.4z" />
    </svg>
  ),
};

// ─── Notification Bell (shared across every top bar) ─────────────────────────

// Two lines when collapsed; "Show more" only appears if the text is actually cut off.
function ClampedText({ text, expanded, read }: { text: string; expanded: boolean; read: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [clamped, setClamped] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !expanded) setClamped(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);

  return (
    <>
      <span
        ref={ref}
        style={{
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: expanded ? "unset" : 2,
          overflow: "hidden",
          fontSize: 12.5,
          lineHeight: 1.5,
          color: read ? "#475569" : "#0F172A",
          fontWeight: read ? 500 : 600,
          overflowWrap: "anywhere",
        }}
      >
        {text}
      </span>
      {clamped && (
        <span style={{ fontSize: 11.5, fontWeight: 600, color: "#2563EB" }}>{expanded ? "Show less" : "Show more"}</span>
      )}
    </>
  );
}

function NotificationBell() {
  const { notifications, refresh, setRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open]);

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => {
          setOpen((o) => !o);
          if (!open) refresh();
        }}
        style={{
          background: "none",
          border: "1px solid #E2E8F0",
          borderRadius: 8,
          padding: "6px 8px",
          cursor: "pointer",
          color: "#64748B",
          lineHeight: 0,
          position: "relative",
        }}
      >
        <IconBell size={16} />
        {unread > 0 && (
          <span
            style={{
              position: "absolute",
              top: 5,
              right: 5,
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#DC2626",
              border: "1.5px solid #fff",
            }}
          />
        )}
      </button>
      {open && (
        <>
          <div
            ref={overlayRef}
            onClick={() => setOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 90 }}
          />
          <div
            style={{
              // Phones: span the screen under the top bar instead of hanging off the bell.
              ...(window.innerWidth < 640
                ? { position: "fixed" as const, top: 64, left: 12, right: 12 }
                : { position: "absolute" as const, top: "calc(100% + 8px)", right: 0, width: 360 }),
              maxHeight: window.innerWidth < 640 ? "calc(100dvh - 88px)" : 440,
              overflowY: "auto",
              background: "#fff",
              border: "1px solid #E2E8F0",
              borderRadius: 12,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              zIndex: 91,
            }}
          >
            <div
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid #F1F5F9",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                position: "sticky",
                top: 0,
                background: "#fff",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>
                Notifications
              </span>
              {unread > 0 && (
                <button
                  onClick={markAllRead}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563EB",
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                  }}
                >
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <EmptyState icon={<IconBell size={18} />} message="No notifications yet." />
            ) : (
              notifications.map((n, i) => {
                const expanded = expandedId === n.id;
                return (
                  <div
                    key={n.id}
                    style={{
                      display: "flex",
                      gap: 10,
                      padding: "12px 14px 12px 16px",
                      background: n.read ? "#fff" : "#F5F9FF",
                      borderBottom: i < notifications.length - 1 ? "1px solid #F1F5F9" : "none",
                    }}
                  >
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        flexShrink: 0,
                        background: notifBg[n.type],
                        border: `1px solid ${notifBorder[n.type]}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                      }}
                    >
                      {notifIcon[n.type]}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <button
                        onClick={() => {
                          setExpandedId(expanded ? null : n.id);
                          if (!n.read) setRead(n.id, true);
                        }}
                        aria-expanded={expanded}
                        style={{
                          display: "block",
                          width: "100%",
                          padding: 0,
                          border: "none",
                          background: "none",
                          textAlign: "left",
                          cursor: "pointer",
                          fontFamily: "Inter, sans-serif",
                        }}
                      >
                        <ClampedText text={n.text} expanded={expanded} read={n.read} />
                      </button>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                        <span style={{ fontSize: 11, color: "#94A3B8", fontWeight: 500 }}>{n.time}</span>
                        <span style={{ fontSize: 11, color: "#CBD5E1" }}>·</span>
                        <button
                          onClick={() => setRead(n.id, !n.read)}
                          style={{
                            padding: 0,
                            border: "none",
                            background: "none",
                            fontSize: 11,
                            fontWeight: 600,
                            color: "#64748B",
                            cursor: "pointer",
                            fontFamily: "Inter, sans-serif",
                          }}
                        >
                          {n.read ? "Mark as unread" : "Mark as read"}
                        </button>
                      </div>
                    </div>
                    {!n.read && (
                      <span
                        aria-label="Unread"
                        title="Unread"
                        style={{ width: 8, height: 8, borderRadius: "50%", background: "#2563EB", flexShrink: 0, marginTop: 6 }}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

const sidebarCardLink: React.CSSProperties = {
  marginTop: 8,
  padding: 0,
  border: "none",
  background: "none",
  color: "#2563EB",
  fontSize: 12,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "Inter, sans-serif",
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
};

// The one sidebar for every student page, so the menu and the Active
// Project card never change or disappear as you move between pages.
function StudentSidebar({
  active,

  onNav,

  collapsed,
}: {
  active: string;

  onNav: (id: string) => void;

  collapsed: boolean;
}) {
  // Admin never renders this sidebar (it gets AdminSidebar instead).
  const visibleItems = studentNavItems;
  const project = useProjectStore();
  // Demo sessions show the seed project; a real user only once a real contract is loaded.
  const hasProject = !getCachedAuthProfile() || isUsingRealContract();
  const contracts = useContractSummaries();

  const profile = useDevProfile();

  return (
    <aside
      style={{
        width: collapsed ? 72 : 260,

        minHeight: "100vh",

        background: "#fff",

        borderRight: "1px solid #E2E8F0",

        display: "flex",

        flexDirection: "column",

        flexShrink: 0,

        transition: "width 0.2s ease",

        position: "sticky",

        top: 0,

        height: "100vh",

        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: collapsed ? "20px 0" : "20px 24px",

          display: "flex",

          alignItems: "center",

          gap: 10,

          borderBottom: "1px solid #F1F5F9",
        }}
      >
        <div
          style={{
            width: 36,

            height: 36,

            borderRadius: 8,

            flexShrink: 0,

            background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",

            display: "flex",

            alignItems: "center",

            justifyContent: "center",

            marginLeft: collapsed ? "auto" : 0,

            marginRight: collapsed ? "auto" : 0,
          }}
        >
          <svg width="22" height="22" viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <path d="M13 6.66a7.5 7.5 0 010 12.68 7.5 7.5 0 010-12.68z" fill="#93C5FD" />
            <circle cx="9" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
            <circle cx="17" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
          </svg>
        </div>
        {!collapsed && (
          <div>
            <div
              style={{
                fontWeight: 700,

                fontSize: 15,

                color: "#0F172A",

                letterSpacing: "-0.02em",
              }}
            >
              StartupMatch
            </div>
            <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>
              Developer Portal
            </div>
          </div>
        )}
      </div>

      {!collapsed && (
        <div
          style={{
            margin: "12px 16px 4px",
            padding: "10px 12px",
            background: "#F0F7FF",
            border: "1px solid #BFDBFE",
            borderRadius: 10,
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "#2563EB",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: 3,
            }}
          >
            Active Project
          </div>
          {hasProject ? (
            <>
              {contracts.length > 1 ? (
                <select
                  aria-label="Switch active project"
                  value={project.id}
                  onChange={(e) => selectContract(e.target.value)}
                  style={{
                    width: "100%",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#0F172A",
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                  }}
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} {c.status === "Completed" ? "(Completed)" : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <div style={{ fontSize: 12, fontWeight: 600, color: "#0F172A", lineHeight: 1.3 }}>
                  {project.project}
                </div>
              )}
              <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{project.client}</div>
              {active !== "sprint" && (
                <button onClick={() => onNav("sprint")} style={sidebarCardLink}>
                  Open Sprint Board <IconChevron size={12} dir="right" />
                </button>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.4 }}>
                No active project yet. Win a bid to start one.
              </div>
              {active !== "marketplace" && (
                <button onClick={() => onNav("marketplace")} style={sidebarCardLink}>
                  Browse Marketplace <IconChevron size={12} dir="right" />
                </button>
              )}
            </>
          )}
        </div>
      )}

      <nav style={{ padding: "8px 10px", flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        {visibleItems.map(({ icon: Icon, label, id }) => {
          const isActive = active === id;

          return (
            <button
              key={id}
              onClick={() => onNav(id)}
              title={collapsed ? label : undefined}
              style={{
                width: "100%",

                display: "flex",

                alignItems: "center",

                gap: 12,

                padding: collapsed ? "10px 0" : "10px 12px",

                justifyContent: collapsed ? "center" : "flex-start",

                border: "none",

                background: isActive ? "#EFF6FF" : "transparent",

                color: isActive ? "#2563EB" : "#475569",

                cursor: "pointer",

                fontFamily: "Inter, sans-serif",

                fontSize: 13.5,

                fontWeight: isActive ? 600 : 500,

                transition: "all 0.12s ease",

                borderRadius: 8,
              }}
              onMouseEnter={(e) => {
                if (!isActive)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "#F8FAFC";
              }}
              onMouseLeave={(e) => {
                if (!isActive)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "transparent";
              }}
            >
              <Icon size={19} />
              {!collapsed && label}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div style={{ padding: "14px 18px", borderTop: "1px solid #F1F5F9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                flexShrink: 0,
                background: `linear-gradient(135deg, ${profile.avatarColors[0]}, ${profile.avatarColors[1]})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
              }}
            >
              <MyAvatar kind="person" size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{profile.name}</div>
              <div style={{ fontSize: 11, color: profile.availability ? "#16A34A" : "#64748B", fontWeight: 600 }}>
                {profile.availability ? "● Open to Work" : "● Not Open to Work"}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

// ─── Admin Sprint Progress (oversight view, replaces the Sprint Dashboard's
// "no active contract" dead end for a moderator) ────────────────────────────

const PHASE_STATUS_LABEL: Record<string, string> = {
  completed: "Completed",
  active: "In Progress",
  in_review: "Awaiting Client Review",
  disputed: "Disputed",
  revision: "Needs Revision",
  upcoming: "Not Started",
};

const PHASE_STATUS_COLOR: Record<string, string> = {
  completed: "#16A34A",
  active: "#2563EB",
  in_review: "#2563EB",
  disputed: "#DC2626",
  revision: "#D97706",
  upcoming: "#94A3B8",
};

function AdminSprintProgressView() {
  const { rows, loading, error, refresh } = useAllContractProgress();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ type: "archive" | "delete"; projectId: string; projectTitle: string } | null>(null);
  const [sortBy, setSortBy] = useState<"created" | "modified" | "alphabetical">("created");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [showArchived, setShowArchived] = useState(false);

  const activeRows = useMemo(() => rows.filter((r) => !r.projectDeletedAt), [rows]);
  const archivedRows = useMemo(() => rows.filter((r) => r.projectDeletedAt), [rows]);

  function sortRows(list: AdminContractProgressRow[]): AdminContractProgressRow[] {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === "alphabetical") return a.projectTitle.localeCompare(b.projectTitle) * dir;
      if (sortBy === "modified") return (a.lastActivityAt < b.lastActivityAt ? -1 : a.lastActivityAt > b.lastActivityAt ? 1 : 0) * dir;
      return (a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : 0) * dir;
    });
  }

  const sortedActiveRows = useMemo(() => sortRows(activeRows), [activeRows, sortBy, sortDir]);
  const sortedArchivedRows = useMemo(() => sortRows(archivedRows), [archivedRows, sortBy, sortDir]);

  async function runAction(id: string, action: () => Promise<void>) {
    setBusyId(id);
    try {
      await action();
      refresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.03em" }}>
          Sprint Dashboard
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
          Phase progress across every active contract on the platform.
        </p>
      </div>
      {!loading && !error && rows.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "#64748B" }}>Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #E2E8F0", fontSize: 12.5, fontFamily: "Inter, sans-serif", background: "#fff", color: "#0F172A" }}
          >
            <option value="created">Creation Date</option>
            <option value="modified">Last Modified</option>
            <option value="alphabetical">Alphabetical</option>
          </select>
          <button
            onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
            style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", color: "#475569", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
          >
            {sortDir === "asc" ? "Ascending ↑" : "Descending ↓"}
          </button>
          {archivedRows.length > 0 && (
            <button
              onClick={() => setShowArchived((v) => !v)}
              style={{ marginLeft: "auto", padding: "6px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: showArchived ? "#F8FAFC" : "#fff", color: "#475569", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
            >
              {showArchived ? "Hide" : "Show"} Archived Projects ({archivedRows.length})
            </button>
          )}
        </div>
      )}
      <Card style={{ overflow: "hidden" }}>
        {loading ? (
          <EmptyState variant="loading" message="Loading sprint progress…" />
        ) : error ? (
          <EmptyState variant="error" message={`Failed to load: ${error}`} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<IconKanban size={20} />} message="No active contracts yet. They'll show up here once a bid is awarded." />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#F8FAFC" }}>
                  {["Project", "Student", "Business", "Progress", "Current Phase", "Forfeit", "Actions"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "10px 16px",
                        textAlign: "left",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#94A3B8",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        borderBottom: "1px solid #E2E8F0",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(showArchived ? [...sortedActiveRows, ...sortedArchivedRows] : sortedActiveRows).map((r: AdminContractProgressRow) => {
                  const isBusy = busyId === r.contractId || busyId === r.projectId;
                  return (
                  <tr key={r.contractId} style={{ borderBottom: "1px solid #F1F5F9" }}>
                    <td style={{ padding: "13px 16px", fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>
                      {r.projectTitle}
                      {r.projectDeletedAt && (
                        <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: "#DC2626" }}>
                          Archived
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "13px 16px", color: "#475569", whiteSpace: "nowrap" }}>{r.studentName}</td>
                    <td style={{ padding: "13px 16px", color: "#475569", whiteSpace: "nowrap" }}>{r.businessName}</td>
                    <td style={{ padding: "13px 16px", color: "#0F172A", whiteSpace: "nowrap" }}>
                      {r.completedPhases}/{r.totalPhases} phases
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      {r.currentPhaseStatus ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            color: PHASE_STATUS_COLOR[r.currentPhaseStatus] ?? "#64748B",
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              background: PHASE_STATUS_COLOR[r.currentPhaseStatus] ?? "#94A3B8",
                            }}
                          />
                          Sprint {r.currentPhaseNumber}: {PHASE_STATUS_LABEL[r.currentPhaseStatus] ?? r.currentPhaseStatus}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      {r.forfeitStatus === "requested" ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span
                            title={r.forfeitReason ?? undefined}
                            style={{ fontSize: 11.5, fontWeight: 700, color: "#D97706" }}
                          >
                            Requested
                          </span>
                          <button
                            disabled={isBusy}
                            onClick={() => runAction(r.contractId, () => resolveForfeitRequest(r.contractId, true))}
                            style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #BBF7D0", background: "#F0FDF4", color: "#16A34A", fontSize: 11.5, fontWeight: 700, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                          >
                            Approve
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => runAction(r.contractId, () => resolveForfeitRequest(r.contractId, false))}
                            style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #FECACA", background: "#FEF2F2", color: "#DC2626", fontSize: 11.5, fontWeight: 700, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                          >
                            Deny
                          </button>
                        </div>
                      ) : r.forfeitStatus !== "none" ? (
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: r.forfeitStatus === "approved" ? "#DC2626" : "#64748B" }}>
                          {r.forfeitStatus === "approved" ? "Forfeited" : "Forfeit Denied"}
                        </span>
                      ) : (
                        <span style={{ color: "#CBD5E1", fontSize: 12.5 }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {r.projectDeletedAt ? (
                          <>
                            <button
                              disabled={isBusy}
                              onClick={() => runAction(r.projectId, () => restoreProject(r.projectId))}
                              style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #BFDBFE", background: "#EFF6FF", color: "#2563EB", fontSize: 11.5, fontWeight: 700, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                            >
                              Restore
                            </button>
                            <button
                              disabled={isBusy}
                              onClick={() => setConfirmModal({ type: "delete", projectId: r.projectId, projectTitle: r.projectTitle })}
                              style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #FECACA", background: "#fff", color: "#DC2626", fontSize: 11.5, fontWeight: 700, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                            >
                              Delete Permanently
                            </button>
                          </>
                        ) : (
                          <button
                            disabled={isBusy}
                            onClick={() => setConfirmModal({ type: "archive", projectId: r.projectId, projectTitle: r.projectTitle })}
                            style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", color: "#64748B", fontSize: 11.5, fontWeight: 700, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ConfirmModal
        open={!!confirmModal}
        title={confirmModal?.type === "delete" ? "Permanently Delete Project" : "Delete Project"}
        message={
          confirmModal?.type === "delete"
            ? `Permanently delete "${confirmModal?.projectTitle}"? This cannot be undone.`
            : `Delete "${confirmModal?.projectTitle}"? It will be archived first and can be restored.`
        }
        confirmLabel={confirmModal?.type === "delete" ? "Delete Permanently" : "Delete"}
        danger
        onCancel={() => setConfirmModal(null)}
        onConfirm={() => {
          if (!confirmModal) return;
          const { type, projectId } = confirmModal;
          setConfirmModal(null);
          runAction(projectId, () => (type === "delete" ? permanentlyDeleteProject(projectId) : archiveProject(projectId)));
        }}
      />
    </div>
  );
}

function SprintDashboard({
  isMobile,

  isTablet,

  appRole,
}: {
  isMobile: boolean;

  isTablet: boolean;

  appRole?: AppRole;
}) {
  const project = useProjectStore();

  const profile = useDevProfile();

  const [expandedPhase, setExpandedPhase] = useState<number | null>(2);

  const [taskInput, setTaskInput] = useState<Record<number, string>>({});

  const [commentInput, setCommentInput] = useState<Record<number, string>>({});

  // Admin has no contract of their own — give them the oversight view
  // instead of the "no active contract" dead end every other viewer gets.
  if (appRole === "admin") {
    return <AdminSprintProgressView />;
  }

  // A real account with no awarded contract yet has nothing to show here —
  // don't display the demo project as if it were theirs.
  if (getCachedAuthProfile() && !isUsingRealContract()) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.03em" }}>
            Sprint Dashboard
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
            Track milestones once a client awards you a project.
          </p>
        </div>
        <Card>
          <EmptyState
            message={
              hasAttemptedContractLoad()
                ? "No active contract yet. Bid on a project in the Marketplace — once a client awards your bid, it shows up here."
                : "Loading your contract…"
            }
          />
        </Card>
      </div>
    );
  }

  const stacked = isMobile || isTablet;

  const phases = project.phases;

  const activityFeed = phases
    .flatMap((p) => p.comments.map((c) => ({ ...c, phaseNumber: p.number })))
    .slice(-8)
    .reverse();

  const completedPhases = phases.filter((p) => p.status === "completed").length;

  const pct = Math.round((completedPhases / project.totalPhases) * 100);

  const phaseStatusCfg: Record<
    SprintPhaseStatus,
    {
      bg: string;
      color: string;
      border: string;
      label: string;
    }
  > = {
    completed: {
      bg: "#F0FDF4",

      color: "#16A34A",

      border: "#BBF7D0",

      label: "Completed",
    },

    active: {
      bg: "#EFF6FF",

      color: "#2563EB",

      border: "#BFDBFE",

      label: "Active Sprint",
    },

    in_review: {
      bg: "#EFF6FF",

      color: "#2563EB",

      border: "#93C5FD",

      label: "Under Review",
    },

    disputed: {
      bg: "#FEF2F2",

      color: "#DC2626",

      border: "#FECACA",

      label: "Needs Revision",
    },

    revision: {
      bg: "#FEF2F2",

      color: "#DC2626",

      border: "#FECACA",

      label: "Needs Revision",
    },

    upcoming: {
      bg: "#F8FAFC",

      color: "#94A3B8",

      border: "#E2E8F0",

      label: "Upcoming",
    },
  };

  const velocity = {
    completed: phases.filter((p) => p.status === "completed").length,

    inReview: phases.filter(
      (p) => p.status === "in_review" || p.status === "revision",
    ).length,

    onTrack: phases.filter((p) => p.status === "active").length,

    atRisk: phases.filter((p) => p.status === "disputed").length,
  };

  const dueLabel = (daysLeft: number, status: SprintPhaseStatus, deadline: string) => {
    if (status === "completed") return "Delivered";

    if (!deadline || deadline === "TBD") return "No deadline set";

    return daysLeftText(daysLeft);
  };

  const postComment = (number: number) => {
    const text = (commentInput[number] ?? "").trim();

    if (!text) return;

    addComment(number, text, "developer");

    setCommentInput((s) => ({ ...s, [number]: "" }));
  };

  const addPhaseTask = (number: number) => {
    const label = (taskInput[number] ?? "").trim();

    if (!label) return;

    addTask(number, label);

    setTaskInput((s) => ({ ...s, [number]: "" }));
  };

  const burndownData = phases.map((p) => {
    const done = p.tasks.filter((t) => t.done).length;

    return { name: `S${p.number}`, done, remaining: p.tasks.length - done };
  });

  const paidPhases = phases.filter((p) => p.status === "completed");

  const paidPct = Math.round((project.paidToDate / project.totalBudget) * 100);

  const unreadNotifs = project.notifications.filter((n) => !n.read);

  return (
    <div
      style={{
        display: "flex",

        flexDirection: stacked ? "column" : "row",

        gap: 20,

        alignItems: "flex-start",
      }}
    >
      {/* ── LEFT COLUMN ─────────────────────────────────────────────────────── */}
      <div
        style={{
          flex: stacked ? "unset" : "0 0 calc(66.67% - 10px)",

          width: stacked ? "100%" : undefined,

          display: "flex",

          flexDirection: "column",

          gap: 20,
        }}
      >
        {/* Project Header Card */}
        <Card style={{ padding: 24 }}>
          {/* Top row */}
          <div
            style={{
              display: "flex",

              alignItems: "flex-start",

              justifyContent: "space-between",

              gap: 12,

              flexWrap: "wrap",

              marginBottom: 20,
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",

                  alignItems: "center",

                  gap: 10,

                  flexWrap: "wrap",

                  marginBottom: 5,
                }}
              >
                <h2
                  style={{
                    margin: 0,

                    fontSize: 20,

                    fontWeight: 700,

                    color: "#0F172A",

                    letterSpacing: "-0.02em",
                  }}
                >
                  {project.project}
                </h2>
                {/* In Progress pill */}
                <span
                  style={{
                    display: "inline-flex",

                    alignItems: "center",

                    gap: 5,

                    padding: "3px 11px",

                    borderRadius: 99,

                    background: "#EFF6FF",

                    border: "1px solid #BFDBFE",

                    color: "#2563EB",

                    fontSize: 11.5,

                    fontWeight: 700,
                  }}
                >
                  <span
                    style={{
                      width: 6,

                      height: 6,

                      borderRadius: "50%",

                      background: "#2563EB",

                      animation: "none",
                    }}
                  />
                  In Progress
                </span>
              </div>
              <div
                style={{
                  fontSize: 13.5,

                  color: "#64748B",

                  display: "flex",

                  alignItems: "center",

                  flexWrap: "wrap",

                  gap: "2px 6px",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M7 1.5C4 1.5 1.5 4 1.5 7S4 12.5 7 12.5 12.5 10 12.5 7 10 1.5 7 1.5z"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M7 4v3l2 2"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span style={{ whiteSpace: "nowrap" }}>
                  Client:{" "}
                  <span style={{ fontWeight: 600, color: "#334155" }}>
                    {project.client}
                  </span>
                </span>
                <span style={{ color: "#CBD5E1" }}>·</span>
                <span style={{ whiteSpace: "nowrap" }}>
                  Due{" "}
                  <span
                    style={{
                      fontWeight: 600,

                      color: project.daysLeft < 7 ? "#DC2626" : "#334155",
                    }}
                  >
                    {project.deadline}
                  </span>
                </span>
              </div>
            </div>
            {/* Stat chips */}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <div
                style={{
                  textAlign: "center",

                  padding: "8px 16px",

                  background: "#F8FAFC",

                  border: "1px solid #E2E8F0",

                  borderRadius: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 20,

                    fontWeight: 800,

                    color: "#0F172A",

                    letterSpacing: "-0.03em",
                  }}
                >
                  {completedPhases}/{project.totalPhases}
                </div>
                <div
                  style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}
                >
                  Phases Done
                </div>
              </div>
              <div
                style={{
                  textAlign: "center",

                  padding: "8px 16px",

                  background: project.daysLeft < 7 ? "#FEF2F2" : "#F8FAFC",

                  border: `1px solid ${
                    project.daysLeft < 7 ? "#FECACA" : "#E2E8F0"
                  }`,

                  borderRadius: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 20,

                    fontWeight: 800,

                    color: project.daysLeft < 7 ? "#DC2626" : "#0F172A",

                    letterSpacing: "-0.03em",
                  }}
                >
                  {Math.abs(project.daysLeft)}d
                </div>
                <div
                  style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}
                >
                  {project.daysLeft < 0 ? "Overdue" : "Days Left"}
                </div>
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div
              style={{
                display: "flex",

                justifyContent: "space-between",

                alignItems: "center",

                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
                Phase {completedPhases} of {project.totalPhases} Completed
              </span>
              <span
                style={{
                  fontSize: 14,

                  fontWeight: 800,

                  color: "#2563EB",

                  letterSpacing: "-0.02em",
                }}
              >
                {pct}%
              </span>
            </div>
            <div
              style={{
                height: 10,

                background: "#F1F5F9",

                borderRadius: 99,

                overflow: "hidden",

                position: "relative",
              }}
            >
              <div
                style={{
                  width: `${pct}%`,

                  height: "100%",

                  background:
                    "linear-gradient(90deg, #2563EB 0%, #3B82F6 100%)",

                  borderRadius: 99,

                  transition: "width 0.6s ease",
                }}
              />
            </div>
            {/* Phase tick marks */}
            <div
              style={{
                display: "flex",

                justifyContent: "space-between",

                marginTop: 6,
              }}
            >
              {phases.map((p) => (
                <span
                  key={p.number}
                  style={{
                    fontSize: 10.5,

                    fontWeight: 600,

                    color: p.status === "completed" ? "#2563EB" : "#CBD5E1",
                  }}
                >
                  S{p.number}
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Milestone Accordion */}
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div
            style={{
              padding: "18px 24px 14px",

              borderBottom: "1px solid #F1F5F9",

              display: "flex",

              alignItems: "center",

              justifyContent: "space-between",
            }}
          >
            <h2
              style={{
                margin: 0,

                fontSize: 16,

                fontWeight: 700,

                color: "#0F172A",

                letterSpacing: "-0.02em",
              }}
            >
              Sprint Milestones
            </h2>
            <span style={{ fontSize: 12, color: "#64748B", fontWeight: 500 }}>
              {phases.length} phases · Agile
            </span>
          </div>

          <div>
            {phases.map((phase, idx) => {
              const cfg = phaseStatusCfg[phase.status];

              const isExpanded = expandedPhase === phase.number;

              const isActive = phase.status === "active";

              const isCompleted = phase.status === "completed";

              const isRevision =
                phase.status === "disputed" || phase.status === "revision";

              const isInReview = phase.status === "in_review";

              const isLast = idx === phases.length - 1;

              const doneCount = phase.tasks.filter((t) => t.done).length;

              const hasRepo = phase.dev.repoLink.trim().length > 0;

              // A one-word note like "done" tells the client nothing about
              // what's actually ready to check — require a short real
              // description before a submission is allowed through.
              const hasMeaningfulNotes = phase.dev.updates.trim().split(/\s+/).filter(Boolean).length >= 5;

              return (
                <div
                  key={phase.number}
                  style={{
                    borderBottom: isLast ? "none" : "1px solid #F1F5F9",
                  }}
                >
                  {/* Accordion header */}
                  <button
                    onClick={() =>
                      setExpandedPhase(isExpanded ? null : phase.number)
                    }
                    style={{
                      width: "100%",

                      display: "flex",

                      alignItems: "center",

                      gap: 14,

                      padding: "16px 24px",

                      background: isExpanded ? "#FAFCFF" : "transparent",

                      border: "none",

                      cursor: "pointer",

                      textAlign: "left",

                      transition: "background 0.12s",

                      fontFamily: "Inter, sans-serif",
                    }}
                    onMouseEnter={(e) => {
                      if (!isExpanded)
                        (
                          e.currentTarget as HTMLButtonElement
                        ).style.background = "#FAFCFF";
                    }}
                    onMouseLeave={(e) => {
                      if (!isExpanded)
                        (
                          e.currentTarget as HTMLButtonElement
                        ).style.background = "transparent";
                    }}
                  >
                    {/* Phase number circle */}
                    <div
                      style={{
                        width: 36,

                        height: 36,

                        borderRadius: "50%",

                        flexShrink: 0,

                        background: isCompleted
                          ? "#F0FDF4"
                          : isActive || isInReview
                            ? "#EFF6FF"
                            : isRevision
                              ? "#FEF2F2"
                              : "#F8FAFC",

                        border: `1.5px solid ${
                          isCompleted
                            ? "#BBF7D0"
                            : isActive || isInReview
                              ? "#BFDBFE"
                              : isRevision
                                ? "#FECACA"
                                : "#E2E8F0"
                        }`,

                        display: "flex",

                        alignItems: "center",

                        justifyContent: "center",

                        color: isCompleted
                          ? "#16A34A"
                          : isActive || isInReview
                            ? "#2563EB"
                            : isRevision
                              ? "#DC2626"
                              : "#CBD5E1",
                      }}
                    >
                      {isCompleted ? (
                        <IconCheck size={14} />
                      ) : isRevision ? (
                        <span style={{ fontSize: 12 }}>⚠️</span>
                      ) : (
                        <span style={{ fontSize: 13, fontWeight: 700 }}>
                          {phase.number}
                        </span>
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",

                          alignItems: "center",

                          gap: 8,

                          flexWrap: "wrap",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 14,

                            fontWeight: 600,

                            color:
                              phase.status === "upcoming"
                                ? "#94A3B8"
                                : "#0F172A",
                          }}
                        >
                          Sprint {phase.number}: {phase.dev.title}
                        </span>
                        <span
                          style={{
                            display: "inline-flex",

                            alignItems: "center",

                            gap: 4,

                            padding: "2px 8px",

                            borderRadius: 99,

                            background: cfg.bg,

                            border: `1px solid ${cfg.border}`,

                            color: cfg.color,

                            fontSize: 11,

                            fontWeight: 700,
                          }}
                        >
                          {cfg.label}
                        </span>
                        {isActive && phase.dev.daysLeft <= 5 && (
                          <span
                            style={{
                              fontSize: 11,

                              fontWeight: 700,

                              color: "#DC2626",

                              background: "#FEF2F2",

                              border: "1px solid #FECACA",

                              padding: "2px 8px",

                              borderRadius: 99,
                            }}
                          >
                            {daysLeftText(phase.dev.daysLeft)}
                          </span>
                        )}
                        {isRevision && (
                          <span
                            style={{
                              fontSize: 11,

                              fontWeight: 700,

                              color: "#D97706",

                              background: "#FFFBEB",

                              border: "1px solid #FDE68A",

                              padding: "2px 8px",

                              borderRadius: 99,
                            }}
                          >
                            Revisions needed
                          </span>
                        )}
                        {phase.tasks.length > 0 && (
                          <span
                            style={{
                              fontSize: 11,

                              fontWeight: 600,

                              color: "#64748B",

                              background: "#F8FAFC",

                              border: "1px solid #E2E8F0",

                              padding: "2px 8px",

                              borderRadius: 99,
                            }}
                          >
                            {doneCount}/{phase.tasks.length} tasks
                          </span>
                        )}
                      </div>
                      <div
                        style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}
                      >
                        {isCompleted
                          ? `Approved ${phase.approvedAt}`
                          : `Deadline: ${phase.dev.deadline}`}
                      </div>
                    </div>

                    <div style={{ color: "#94A3B8", flexShrink: 0 }}>
                      <IconChevron size={16} dir={isExpanded ? "up" : "down"} />
                    </div>
                  </button>

                  {/* Expanded body */}
                  {isExpanded && (
                    <div
                      style={{
                        padding: "0 24px 24px",

                        borderTop: "1px solid #F1F5F9",

                        background: "#FAFCFF",
                      }}
                    >
                      <div
                        style={{
                          paddingTop: 20,

                          display: "flex",

                          flexDirection: "column",

                          gap: 16,
                        }}
                      >
                        {/* Milestone description */}
                        <div>
                          <div
                            style={{
                              fontSize: 11,

                              fontWeight: 700,

                              color: "#94A3B8",

                              textTransform: "uppercase",

                              letterSpacing: "0.07em",

                              marginBottom: 6,
                            }}
                          >
                            Milestone Target
                          </div>
                          <p
                            style={{
                              margin: 0,

                              fontSize: 13.5,

                              color: "#334155",

                              lineHeight: 1.6,

                              background: "#fff",

                              border: "1px solid #E2E8F0",

                              borderRadius: 8,

                              padding: "12px 14px",
                            }}
                          >
                            {phase.dev.description}
                          </p>
                        </div>

                        {/* Deadline + countdown */}
                        <div
                          style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
                        >
                          <div
                            style={{
                              flex: 1,

                              minWidth: 160,

                              background: "#fff",

                              border: "1px solid #E2E8F0",

                              borderRadius: 8,

                              padding: "12px 14px",
                            }}
                          >
                            <div
                              style={{
                                fontSize: 11,

                                fontWeight: 700,

                                color: "#94A3B8",

                                textTransform: "uppercase",

                                letterSpacing: "0.06em",

                                marginBottom: 4,
                              }}
                            >
                              Deadline
                            </div>
                            <div
                              style={{
                                fontSize: 14,

                                fontWeight: 700,

                                color: "#0F172A",
                              }}
                            >
                              {phase.dev.deadline}
                            </div>
                          </div>
                          <div
                            style={{
                              flex: 1,

                              minWidth: 160,

                              borderRadius: 8,

                              padding: "12px 14px",

                              background:
                                (isActive || isInReview || isRevision) &&
                                phase.dev.daysLeft <= 3
                                  ? "#FEF2F2"
                                  : "#fff",

                              border: `1px solid ${
                                (isActive || isInReview || isRevision) &&
                                phase.dev.daysLeft <= 3
                                  ? "#FECACA"
                                  : "#E2E8F0"
                              }`,
                            }}
                          >
                            <div
                              style={{
                                fontSize: 11,

                                fontWeight: 700,

                                color: "#94A3B8",

                                textTransform: "uppercase",

                                letterSpacing: "0.06em",

                                marginBottom: 4,
                              }}
                            >
                              Countdown
                            </div>
                            <div
                              style={{
                                fontSize: 14,

                                fontWeight: 700,

                                color:
                                  (isActive || isInReview || isRevision) &&
                                  phase.dev.daysLeft <= 3
                                    ? "#DC2626"
                                    : "#0F172A",
                              }}
                            >
                              {dueLabel(phase.dev.daysLeft, phase.status, phase.dev.deadline)}
                            </div>
                          </div>
                        </div>

                        {/* Needs revision banner */}
                        {isRevision && (
                          <div
                            style={{
                              display: "flex",

                              gap: 10,

                              alignItems: "flex-start",

                              padding: "12px 14px",

                              background: "#FFFBEB",

                              border: "1.5px solid #FDE68A",

                              borderRadius: 10,
                            }}
                          >
                            <span style={{ fontSize: 16, flexShrink: 0 }}>
                              ⚠️
                            </span>
                            <div>
                              <div
                                style={{
                                  fontSize: 13,

                                  fontWeight: 700,

                                  color: "#B45309",

                                  marginBottom: 3,
                                }}
                              >
                                Client requested revisions
                              </div>
                              <p
                                style={{
                                  margin: 0,

                                  fontSize: 12.5,

                                  color: "#92400E",

                                  lineHeight: 1.55,
                                }}
                              >
                                {phase.revisionReason ||
                                  "The client flagged this milestone and requested changes before approval. Review the feedback, update the deliverable, then resubmit."}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Repo link */}
                        <div>
                          <div
                            style={{
                              fontSize: 11,

                              fontWeight: 700,

                              color: "#94A3B8",

                              textTransform: "uppercase",

                              letterSpacing: "0.07em",

                              marginBottom: 6,
                            }}
                          >
                            Deliverable Repository Link
                          </div>
                          <div
                            style={{
                              display: "flex",

                              gap: 8,

                              alignItems: "center",
                            }}
                          >
                            <div style={{ position: "relative", flex: 1 }}>
                              <span
                                style={{
                                  position: "absolute",

                                  left: 11,

                                  top: "50%",

                                  transform: "translateY(-50%)",

                                  color: "#94A3B8",

                                  lineHeight: 0,
                                }}
                              >
                                <IconGithub size={15} />
                              </span>
                              <input
                                type="url"
                                placeholder="https://github.com/your-repo/branch-or-tag"
                                value={phase.dev.repoLink}
                                readOnly={isCompleted || isInReview}
                                onChange={(e) =>
                                  updateRepoLink(phase.number, e.target.value)
                                }
                                style={{
                                  width: "100%",

                                  padding: "9px 12px 9px 34px",

                                  border: "1px solid #E2E8F0",

                                  borderRadius: 8,

                                  fontFamily: "monospace",

                                  fontSize: 12.5,

                                  color: "#334155",

                                  outline: "none",

                                  background: isCompleted ? "#F8FAFC" : "#fff",

                                  boxSizing: "border-box",
                                }}
                                onFocus={(e) => {
                                  if (!isCompleted && !isInReview)
                                    e.currentTarget.style.borderColor =
                                      "#2563EB";
                                }}
                                onBlur={(e) => {
                                  e.currentTarget.style.borderColor = "#E2E8F0";
                                }}
                              />
                            </div>
                            {(isCompleted || isInReview) &&
                              phase.dev.repoLink && (
                                <a
                                  href={phase.dev.repoLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    display: "flex",

                                    alignItems: "center",

                                    gap: 4,

                                    padding: "9px 12px",

                                    background: "#F8FAFC",

                                    border: "1px solid #E2E8F0",

                                    borderRadius: 8,

                                    color: "#2563EB",

                                    fontSize: 12,

                                    fontWeight: 600,

                                    textDecoration: "none",

                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  View <IconExternal size={11} />
                                </a>
                              )}
                          </div>
                        </div>

                        {/* Prototype / demo URL */}
                        {isActive && (
                          <div>
                            <div
                              style={{
                                fontSize: 11,

                                fontWeight: 700,

                                color: "#94A3B8",

                                textTransform: "uppercase",

                                letterSpacing: "0.07em",

                                marginBottom: 6,
                              }}
                            >
                              Live Preview / Demo URL (optional)
                            </div>
                            <input
                              type="url"
                              placeholder="https://staging.example.com"
                              value={phase.dev.prototypeLink ?? ""}
                              onChange={(e) =>
                                updatePrototypeLink(
                                  phase.number,

                                  e.target.value,
                                )
                              }
                              style={{
                                width: "100%",

                                padding: "9px 12px",

                                boxSizing: "border-box",

                                border: "1px solid #E2E8F0",

                                borderRadius: 8,

                                fontFamily: "monospace",

                                fontSize: 12.5,

                                color: "#334155",

                                outline: "none",
                              }}
                              onFocus={(e) =>
                                (e.currentTarget.style.borderColor = "#2563EB")
                              }
                              onBlur={(e) =>
                                (e.currentTarget.style.borderColor = "#E2E8F0")
                              }
                            />
                          </div>
                        )}

                        {/* Progress notes */}
                        {!isCompleted && (
                          <div>
                            <div
                              style={{
                                fontSize: 11,

                                fontWeight: 700,

                                color: "#94A3B8",

                                textTransform: "uppercase",

                                letterSpacing: "0.07em",

                                marginBottom: 6,
                              }}
                            >
                              Current Sprint Progress Update
                            </div>
                            <textarea
                              placeholder="Describe what has been completed so far, blockers, and what's remaining before submission…"
                              value={phase.dev.updates}
                              readOnly={isInReview}
                              onChange={(e) =>
                                updateNotes(phase.number, e.target.value)
                              }
                              style={{
                                width: "100%",

                                minHeight: 96,

                                padding: "10px 12px",

                                border: "1px solid #E2E8F0",

                                borderRadius: 8,

                                fontFamily: "Inter, sans-serif",

                                fontSize: 13,

                                color: "#334155",

                                resize: "vertical",

                                outline: "none",

                                background: isInReview ? "#F8FAFC" : "#fff",

                                boxSizing: "border-box",

                                lineHeight: 1.55,
                              }}
                              onFocus={(e) => {
                                if (!isInReview)
                                  e.currentTarget.style.borderColor = "#2563EB";
                              }}
                              onBlur={(e) => {
                                e.currentTarget.style.borderColor = "#E2E8F0";
                              }}
                            />
                          </div>
                        )}

                        {/* Completed notes read-only */}
                        {isCompleted && (
                          <div>
                            <div
                              style={{
                                fontSize: 11,

                                fontWeight: 700,

                                color: "#94A3B8",

                                textTransform: "uppercase",

                                letterSpacing: "0.07em",

                                marginBottom: 6,
                              }}
                            >
                              Completion Notes
                            </div>
                            <p
                              style={{
                                margin: 0,

                                fontSize: 13,

                                color: "#475569",

                                lineHeight: 1.6,

                                background: "#fff",

                                border: "1px solid #E2E8F0",

                                borderRadius: 8,

                                padding: "12px 14px",
                              }}
                            >
                              {phase.dev.updates}
                            </p>
                            {phase.score != null && (
                              <div
                                style={{
                                  marginTop: 8,

                                  fontSize: 12,

                                  color: "#16A34A",

                                  fontWeight: 700,
                                }}
                              >
                                Client phase score: {phase.score}/5
                              </div>
                            )}
                          </div>
                        )}

                        {/* Task checklist */}
                        {(isActive ||
                          isRevision ||
                          isInReview ||
                          isCompleted) && (
                          <div>
                            <div
                              style={{
                                display: "flex",

                                alignItems: "center",

                                justifyContent: "space-between",

                                marginBottom: 8,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 11,

                                  fontWeight: 700,

                                  color: "#94A3B8",

                                  textTransform: "uppercase",

                                  letterSpacing: "0.07em",
                                }}
                              >
                                Milestone Task Checklist
                              </span>
                              <span
                                style={{
                                  fontSize: 11.5,

                                  fontWeight: 700,

                                  color: "#2563EB",
                                }}
                              >
                                {doneCount}/{phase.tasks.length} done
                              </span>
                            </div>
                            <div
                              style={{
                                display: "flex",

                                flexDirection: "column",

                                gap: 6,
                              }}
                            >
                              {phase.tasks.map((t) => (
                                <button
                                  key={t.id}
                                  onClick={() =>
                                    completeTask(phase.number, t.id)
                                  }
                                  disabled={isCompleted}
                                  style={{
                                    display: "flex",

                                    alignItems: "center",

                                    gap: 10,

                                    padding: "8px 12px",

                                    border: "1px solid #E2E8F0",

                                    borderRadius: 8,

                                    background: t.done ? "#F0FDF4" : "#fff",

                                    cursor: isCompleted ? "default" : "pointer",

                                    textAlign: "left",

                                    fontFamily: "Inter, sans-serif",

                                    transition: "background 0.1s",
                                  }}
                                  onMouseEnter={(e) => {
                                    if (!isCompleted)
                                      (
                                        e.currentTarget as HTMLButtonElement
                                      ).style.background = t.done
                                        ? "#F0FDF4"
                                        : "#F8FAFC";
                                  }}
                                  onMouseLeave={(e) => {
                                    if (!isCompleted)
                                      (
                                        e.currentTarget as HTMLButtonElement
                                      ).style.background = t.done
                                        ? "#F0FDF4"
                                        : "#fff";
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 16,

                                      height: 16,

                                      borderRadius: 4,

                                      flexShrink: 0,

                                      background: t.done ? "#16A34A" : "#fff",

                                      border: `1.5px solid ${
                                        t.done ? "#16A34A" : "#CBD5E1"
                                      }`,

                                      display: "flex",

                                      alignItems: "center",

                                      justifyContent: "center",

                                      color: "#fff",
                                    }}
                                  >
                                    {t.done && <IconCheck size={9} />}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: 13,

                                      color: t.done ? "#16A34A" : "#334155",

                                      fontWeight: t.done ? 600 : 500,

                                      textDecoration: t.done
                                        ? "line-through"
                                        : "none",
                                    }}
                                  >
                                    {t.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                            {!isCompleted && (
                              <div
                                style={{
                                  display: "flex",

                                  gap: 8,

                                  marginTop: 8,
                                }}
                              >
                                <input
                                  value={taskInput[phase.number] ?? ""}
                                  onChange={(e) =>
                                    setTaskInput((s) => ({
                                      ...s,

                                      [phase.number]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();

                                      addPhaseTask(phase.number);
                                    }
                                  }}
                                  placeholder="Add a task…"
                                  style={{
                                    flex: 1,

                                    padding: "8px 12px",

                                    border: "1px solid #E2E8F0",

                                    borderRadius: 8,

                                    fontFamily: "Inter, sans-serif",

                                    fontSize: 12.5,

                                    outline: "none",
                                  }}
                                  onFocus={(e) =>
                                    (e.currentTarget.style.borderColor =
                                      "#2563EB")
                                  }
                                  onBlur={(e) =>
                                    (e.currentTarget.style.borderColor =
                                      "#E2E8F0")
                                  }
                                />
                                <button
                                  onClick={() => addPhaseTask(phase.number)}
                                  style={{
                                    padding: "8px 14px",

                                    borderRadius: 8,

                                    border: "none",

                                    background: "#EFF6FF",

                                    color: "#2563EB",

                                    fontSize: 12.5,

                                    fontWeight: 700,

                                    cursor: "pointer",

                                    fontFamily: "Inter, sans-serif",
                                  }}
                                >
                                  Add
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Comment thread */}
                        {phase.status !== "upcoming" && (
                          <div>
                            <div
                              style={{
                                fontSize: 11,

                                fontWeight: 700,

                                color: "#94A3B8",

                                textTransform: "uppercase",

                                letterSpacing: "0.07em",

                                marginBottom: 8,
                              }}
                            >
                              Discussion
                            </div>
                            {phase.comments.length === 0 && (
                              <p
                                style={{
                                  margin: "0 0 8px",

                                  fontSize: 12.5,

                                  color: "#94A3B8",
                                }}
                              >
                                No comments yet. Start the conversation.
                              </p>
                            )}
                            <div
                              style={{
                                display: "flex",

                                flexDirection: "column",

                                gap: 8,
                              }}
                            >
                              {phase.comments.map((c) => (
                                <div
                                  key={c.id}
                                  style={{
                                    display: "flex",

                                    gap: 8,

                                    alignItems: "flex-start",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: 26,

                                      height: 26,

                                      borderRadius: "50%",

                                      flexShrink: 0,

                                      background: `linear-gradient(135deg, ${c.avatarBg[0]}, ${c.avatarBg[0]})`,

                                      border: `1.5px solid ${c.avatarBg[1]}30`,

                                      display: "flex",

                                      alignItems: "center",

                                      justifyContent: "center",

                                      fontSize: 9,

                                      fontWeight: 700,

                                      color: c.avatarBg[1],
                                    }}
                                  >
                                    {c.avatar}
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      style={{
                                        display: "flex",

                                        alignItems: "baseline",

                                        gap: 6,
                                      }}
                                    >
                                      <span
                                        style={{
                                          fontSize: 12,

                                          fontWeight: 700,

                                          color: "#334155",
                                        }}
                                      >
                                        {c.author}
                                      </span>
                                      <span
                                        style={{
                                          fontSize: 10.5,

                                          color: "#94A3B8",
                                        }}
                                      >
                                        {c.role} · {c.time}
                                      </span>
                                      {(getCachedAuthProfile()
                                        ? c.authorId === getCachedAuthProfile()?.id
                                        : c.role === "developer") && (
                                        <button
                                          onClick={() => deleteComment(phase.number, c.id)}
                                          title="Delete comment"
                                          style={{
                                            marginLeft: "auto",
                                            background: "none",
                                            border: "none",
                                            cursor: "pointer",
                                            color: "#94A3B8",
                                            padding: 2,
                                            lineHeight: 0,
                                          }}
                                        >
                                          <IconX size={10} />
                                        </button>
                                      )}
                                    </div>
                                    <div
                                      style={{
                                        marginTop: 2,

                                        padding: "8px 11px",

                                        borderRadius: "4px 12px 12px 12px",

                                        background: "#F8FAFC",

                                        border: "1px solid #E2E8F0",

                                        fontSize: 12.5,

                                        color: "#334155",

                                        lineHeight: 1.5,
                                      }}
                                    >
                                      {c.text}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {!isCompleted && (
                              <div
                                style={{
                                  display: "flex",

                                  gap: 8,

                                  marginTop: 10,
                                }}
                              >
                                <input
                                  value={commentInput[phase.number] ?? ""}
                                  onChange={(e) =>
                                    setCommentInput((s) => ({
                                      ...s,

                                      [phase.number]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();

                                      postComment(phase.number);
                                    }
                                  }}
                                  placeholder={`Comment as ${profile.name}…`}
                                  style={{
                                    flex: 1,

                                    padding: "9px 12px",

                                    border: "1.5px solid #E2E8F0",

                                    borderRadius: 8,

                                    fontFamily: "Inter, sans-serif",

                                    fontSize: 12.5,

                                    outline: "none",
                                  }}
                                  onFocus={(e) =>
                                    (e.currentTarget.style.borderColor =
                                      "#2563EB")
                                  }
                                  onBlur={(e) =>
                                    (e.currentTarget.style.borderColor =
                                      "#E2E8F0")
                                  }
                                />
                                <button
                                  onClick={() => postComment(phase.number)}
                                  style={{
                                    padding: "9px 16px",

                                    borderRadius: 8,

                                    border: "none",

                                    background: (
                                      commentInput[phase.number] ?? ""
                                    ).trim()
                                      ? "#2563EB"
                                      : "#F1F5F9",

                                    color: (
                                      commentInput[phase.number] ?? ""
                                    ).trim()
                                      ? "#fff"
                                      : "#94A3B8",

                                    fontSize: 12.5,

                                    fontWeight: 700,

                                    cursor: "pointer",

                                    fontFamily: "Inter, sans-serif",
                                  }}
                                >
                                  Post
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Submit / status area */}
                        {isActive && (
                          <div
                            style={{
                              display: "flex",

                              flexDirection: "column",

                              gap: 8,

                              paddingTop: 4,
                            }}
                          >
                            {phase.tasks.length > 0 && doneCount === 0 && (
                              <p
                                style={{
                                  margin: 0,

                                  fontSize: 12,

                                  color: "#D97706",
                                }}
                              >
                                Tip: complete at least one task in the checklist
                                before submitting.
                              </p>
                            )}
                            {!hasMeaningfulNotes && (
                              <p
                                style={{
                                  margin: 0,

                                  fontSize: 12,

                                  color: "#D97706",
                                }}
                              >
                                Tip: the client only sees your notes above — write
                                a sentence or two about what's actually ready for
                                them to check, not just "done".
                              </p>
                            )}
                            <div
                              style={{
                                display: "flex",

                                justifyContent: "flex-end",
                              }}
                            >
                              <button
                                onClick={() => {
                                  if (hasRepo && hasMeaningfulNotes)
                                    submitPhase(
                                      phase.number,

                                      phase.dev.repoLink,

                                      phase.dev.updates,
                                    );
                                }}
                                style={{
                                  display: "inline-flex",

                                  alignItems: "center",

                                  gap: 8,

                                  padding: "10px 22px",

                                  borderRadius: 8,

                                  background: hasRepo && hasMeaningfulNotes ? "#2563EB" : "#94A3B8",

                                  color: "#fff",

                                  border: "none",

                                  fontSize: 13.5,

                                  fontWeight: 700,

                                  cursor: hasRepo && hasMeaningfulNotes ? "pointer" : "not-allowed",

                                  fontFamily: "Inter, sans-serif",

                                  transition: "background 0.15s",

                                  boxShadow: hasRepo && hasMeaningfulNotes
                                    ? "0 2px 8px rgba(37,99,235,0.3)"
                                    : "none",
                                }}
                                onMouseEnter={(e) => {
                                  if (hasRepo && hasMeaningfulNotes)
                                    (
                                      e.currentTarget as HTMLButtonElement
                                    ).style.background = "#1D4ED8";
                                }}
                                onMouseLeave={(e) => {
                                  if (hasRepo && hasMeaningfulNotes)
                                    (
                                      e.currentTarget as HTMLButtonElement
                                    ).style.background = "#2563EB";
                                }}
                              >
                                <svg
                                  width="15"
                                  height="15"
                                  viewBox="0 0 15 15"
                                  fill="none"
                                >
                                  <path
                                    d="M7.5 1L9.5 5.5H14L10.5 8.5l1.5 4.5-4.5-3-4.5 3 1.5-4.5L1 5.5h4.5L7.5 1z"
                                    stroke="currentColor"
                                    strokeWidth="1.2"
                                    strokeLinejoin="round"
                                    fill="none"
                                  />
                                </svg>
                                Submit Milestone for Verification
                              </button>
                            </div>
                          </div>
                        )}

                        {isInReview && (
                          <div
                            style={{
                              display: "flex",

                              justifyContent: "flex-end",

                              alignItems: "center",

                              gap: 10,

                              paddingTop: 4,
                            }}
                          >
                            <span
                              style={{
                                display: "inline-flex",

                                alignItems: "center",

                                gap: 6,

                                padding: "10px 18px",

                                borderRadius: 8,

                                background: "#EFF6FF",

                                border: "1px solid #BFDBFE",

                                color: "#2563EB",

                                fontSize: 13,

                                fontWeight: 700,
                              }}
                            >
                              <IconCheck size={13} /> Submitted for Verification
                              {phase.submittedAt
                                ? ` · ${phase.submittedAt}`
                                : ""}
                            </span>
                            <button
                              onClick={() => reviseSubmission(phase.number)}
                              style={{
                                padding: "9px 14px",

                                borderRadius: 8,

                                border: "1.5px solid #CBD5E1",

                                background: "#fff",

                                color: "#475569",

                                fontSize: 12.5,

                                fontWeight: 700,

                                cursor: "pointer",

                                fontFamily: "Inter, sans-serif",
                              }}
                            >
                              Revise Submission
                            </button>
                          </div>
                        )}

                        {isRevision && (
                          <div
                            style={{
                              display: "flex",

                              justifyContent: "flex-end",

                              paddingTop: 4,
                            }}
                          >
                            <button
                              onClick={() => {
                                if (hasRepo && hasMeaningfulNotes)
                                  resubmitPhase(
                                    phase.number,

                                    phase.dev.repoLink,

                                    phase.dev.updates,
                                  );
                              }}
                              style={{
                                display: "inline-flex",

                                alignItems: "center",

                                gap: 8,

                                padding: "10px 22px",

                                borderRadius: 8,

                                background: hasRepo && hasMeaningfulNotes ? "#D97706" : "#94A3B8",

                                color: "#fff",

                                border: "none",

                                fontSize: 13.5,

                                fontWeight: 700,

                                cursor: hasRepo && hasMeaningfulNotes ? "pointer" : "not-allowed",

                                fontFamily: "Inter, sans-serif",

                                transition: "background 0.15s",

                                boxShadow: hasRepo && hasMeaningfulNotes
                                  ? "0 2px 8px rgba(217,119,6,0.3)"
                                  : "none",
                              }}
                              onMouseEnter={(e) => {
                                if (hasRepo && hasMeaningfulNotes)
                                  (
                                    e.currentTarget as HTMLButtonElement
                                  ).style.background = "#B45309";
                              }}
                              onMouseLeave={(e) => {
                                if (hasRepo && hasMeaningfulNotes)
                                  (
                                    e.currentTarget as HTMLButtonElement
                                  ).style.background = "#D97706";
                              }}
                            >
                              Resubmit Milestone
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* ── RIGHT COLUMN ────────────────────────────────────────────────────── */}
      <div
        style={{
          flex: stacked ? "unset" : "0 0 calc(33.33% - 10px)",

          width: stacked ? "100%" : undefined,

          display: "flex",

          flexDirection: "column",

          gap: 16,
        }}
      >
        {/* Velocity mini card */}
        <Card style={{ padding: 20 }}>
          <div
            style={{
              fontSize: 11,

              fontWeight: 700,

              color: "#94A3B8",

              textTransform: "uppercase",

              letterSpacing: "0.07em",

              marginBottom: 12,
            }}
          >
            Sprint Velocity
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
            {[
              {
                label: "Completed",

                value: velocity.completed,

                color: "#16A34A",

                bg: "#F0FDF4",

                border: "#BBF7D0",
              },

              {
                label: "In Review",

                value: velocity.inReview,

                color: "#2563EB",

                bg: "#EFF6FF",

                border: "#BFDBFE",
              },

              {
                label: "On Track",

                value: velocity.onTrack,

                color: "#D97706",

                bg: "#FFFBEB",

                border: "#FDE68A",
              },

              {
                label: "At Risk",

                value: velocity.atRisk,

                color: "#DC2626",

                bg: "#FEF2F2",

                border: "#FECACA",
              },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  background: s.bg,

                  border: `1px solid ${s.border}`,

                  borderRadius: 8,

                  padding: "10px 12px",

                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: 22,

                    fontWeight: 800,

                    color: s.color,

                    letterSpacing: "-0.03em",
                  }}
                >
                  {s.value}
                </div>
                <div
                  style={{
                    fontSize: 11,

                    color: s.color,

                    fontWeight: 600,

                    marginTop: 2,
                  }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Task burndown */}
        <Card style={{ padding: 20 }}>
          <div
            style={{
              fontSize: 11,

              fontWeight: 700,

              color: "#94A3B8",

              textTransform: "uppercase",

              letterSpacing: "0.07em",

              marginBottom: 8,
            }}
          >
            Milestone Burndown
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={burndownData} barSize={16}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#F1F5F9"
              />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: "#94A3B8" }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: "#94A3B8" }}
                width={26}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar
                dataKey="done"
                name="Done"
                fill="#2563EB"
                radius={[3, 3, 0, 0]}
              />
              <Bar
                dataKey="remaining"
                name="Remaining"
                fill="#CBD5E1"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Reminder Alerts (Supabase-backed) */}
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div
            style={{
              padding: "16px 20px 12px",

              borderBottom: "1px solid #F1F5F9",

              display: "flex",

              alignItems: "center",

              gap: 10,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 10.5C2 8 3.5 4.5 6 3L5 7l3-1.5L6.5 12c1.5-1 3-3.5 2-6 1 1.5 2 4 1 6.5"
                stroke="#F59E0B"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h3
              style={{
                margin: 0,

                fontSize: 13.5,

                fontWeight: 700,

                color: "#0F172A",

                whiteSpace: "nowrap",
              }}
            >
              Reminder Alerts
            </h3>
            {unreadNotifs.length > 0 && (
              <span
                style={{
                  background: "#EFF6FF",
                  border: "1px solid #BFDBFE",
                  color: "#1D4ED8",
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: "2px 7px",
                  borderRadius: 99,
                  whiteSpace: "nowrap",
                }}
              >
                {unreadNotifs.length} new
              </span>
            )}
            <button
              onClick={markAllNotificationsRead}
              style={{
                marginLeft: "auto",

                whiteSpace: "nowrap",

                background: "none",

                border: "none",

                color: "#2563EB",

                fontSize: 11,

                fontWeight: 600,

                cursor: "pointer",

                fontFamily: "Inter, sans-serif",

                padding: 0,

                flexShrink: 0,
              }}
            >
              Mark all read
            </button>
          </div>
          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {project.notifications.map((n, i) => {
              const bg = notifBg[n.type];

              const border = notifBorder[n.type];

              const icon = notifIcon[n.type];

              return (
                <button
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  style={{
                    width: "100%",

                    display: "flex",

                    gap: 10,

                    textAlign: "left",

                    padding: "12px 16px",

                    border: "none",

                    background: "#fff",

                    cursor: "pointer",

                    borderBottom:
                      i < project.notifications.length - 1
                        ? "1px solid #F8FAFC"
                        : "none",


                    fontFamily: "Inter, sans-serif",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "#FAFCFF")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "#fff")
                  }
                >
                  <div
                    style={{
                      width: 28,

                      height: 28,

                      borderRadius: 8,

                      flexShrink: 0,

                      background: bg,

                      border: `1px solid ${border}`,

                      display: "flex",

                      alignItems: "center",

                      justifyContent: "center",

                      fontSize: 13,
                    }}
                  >
                    {icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        margin: "0 0 3px",

                        fontSize: 12.5,

                        color: n.read ? "#475569" : "#0F172A",

                        lineHeight: 1.5,

                        fontWeight: n.read ? 500 : 600,
                      }}
                    >
                      {n.text}
                    </p>
                    <span
                      style={{
                        fontSize: 11,

                        color: "#94A3B8",

                        fontWeight: 500,
                      }}
                    >
                      {n.time}
                    </span>
                  </div>
                  {!n.read && (
                    <span
                      style={{
                        width: 7,

                        height: 7,

                        borderRadius: "50%",

                        background: "#2563EB",

                        flexShrink: 0,

                        marginTop: 6,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Payment history */}
        <Card style={{ padding: 20 }}>
          <div
            style={{
              display: "flex",

              alignItems: "baseline",

              justifyContent: "space-between",

              marginBottom: 12,
            }}
          >
            <span
              style={{
                fontSize: 11,

                fontWeight: 700,

                color: "#94A3B8",

                textTransform: "uppercase",

                letterSpacing: "0.07em",
              }}
            >
              Payment History
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#16A34A" }}>
              {formatPeso(project.paidToDate)}{" "}
              <span style={{ color: "#94A3B8", fontWeight: 500 }}>
                ({paidPct}%)
              </span>
            </span>
          </div>
          {paidPhases.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: "#94A3B8" }}>
              No completed milestones yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {paidPhases.map((p) => (
                <div
                  key={p.number}
                  style={{ display: "flex", alignItems: "flex-start", gap: 10 }}
                >
                  <div
                    style={{
                      width: 30,

                      height: 30,

                      borderRadius: 8,

                      flexShrink: 0,

                      background: "#F0FDF4",

                      border: "1px solid #BBF7D0",

                      display: "flex",

                      alignItems: "center",

                      justifyContent: "center",

                      color: "#16A34A",
                    }}
                  >
                    <IconCheck size={13} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,

                        fontWeight: 600,

                        color: "#334155",
                      }}
                    >
                      Phase {p.number} · {p.dev.title}
                    </div>
                    <div
                      style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 1 }}
                    >
                      Released {p.approvedAt}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 13,

                      fontWeight: 700,

                      color: "#16A34A",

                      flexShrink: 0,
                    }}
                  >
                    {formatPeso(project.phasePayout)}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div
            style={{
              marginTop: 12,

              paddingTop: 10,

              borderTop: "1px solid #F1F5F9",

              display: "flex",

              justifyContent: "space-between",

              fontSize: 12,
            }}
          >
            <span style={{ color: "#64748B", fontWeight: 500 }}>
              Remaining on contract
            </span>
            <span style={{ color: "#0F172A", fontWeight: 700 }}>
              {formatPeso(project.totalBudget - project.paidToDate)}
            </span>
          </div>
        </Card>

        {/* Recent Activity */}
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div
            style={{
              padding: "16px 20px 12px",

              borderBottom: "1px solid #F1F5F9",

              display: "flex",

              alignItems: "center",

              justifyContent: "space-between",
            }}
          >
            <h3
              style={{
                margin: 0,

                fontSize: 13.5,

                fontWeight: 700,

                color: "#0F172A",
              }}
            >
              Recent Activity
            </h3>
            <span style={{ fontSize: 11.5, color: "#64748B", fontWeight: 500 }}>
              {activityFeed.length} update{activityFeed.length === 1 ? "" : "s"}
            </span>
          </div>
          {activityFeed.length === 0 ? (
            <EmptyState icon={<IconLogs size={20} />} message="No activity yet. Comments and milestone updates will show up here." />
          ) : (
            <div style={{ padding: "6px 0" }}>
              {activityFeed.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: "flex",

                    alignItems: "center",

                    gap: 10,

                    padding: "10px 16px",

                    transition: "background 0.1s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "#F8FAFC")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <div
                    style={{
                      width: 34,

                      height: 34,

                      borderRadius: "50%",

                      flexShrink: 0,

                      background: a.avatarBg[0],

                      border: "1.5px solid #E2E8F0",

                      display: "flex",

                      alignItems: "center",

                      justifyContent: "center",

                      fontSize: 11,

                      fontWeight: 700,

                      color: a.avatarBg[1],
                    }}
                  >
                    {a.avatar}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13,

                        fontWeight: 600,

                        color: "#0F172A",

                        whiteSpace: "nowrap",

                        overflow: "hidden",

                        textOverflow: "ellipsis",
                      }}
                    >
                      {a.author}
                    </div>
                    <div
                      style={{
                        fontSize: 11,

                        color: "#64748B",

                        whiteSpace: "nowrap",

                        overflow: "hidden",

                        textOverflow: "ellipsis",
                      }}
                    >
                      {activityRoleLabel[a.role] ?? a.role} · Phase{" "}
                      {a.phaseNumber}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 11,

                      color: "#94A3B8",

                      fontWeight: 600,

                      whiteSpace: "nowrap",

                      flexShrink: 0,
                    }}
                  >
                    {a.time}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Project metadata */}
        <Card style={{ padding: 20 }}>
          <div
            style={{
              fontSize: 11,

              fontWeight: 700,

              color: "#94A3B8",

              textTransform: "uppercase",

              letterSpacing: "0.07em",

              marginBottom: 12,
            }}
          >
            Project Metadata
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {[
              { label: "Contract Type", value: project.contractType },

              { label: "Total Budget", value: formatPeso(project.totalBudget) },

              {
                label: "Paid to Date",

                value: `${formatPeso(project.paidToDate)} (${paidPct}%)`,
              },

              { label: "Platform", value: project.platform },

              { label: "Started", value: project.started },

              { label: "Est. Completion", value: project.deadline },
            ].map((m) => (
              <div
                key={m.label}
                style={{
                  display: "flex",

                  justifyContent: "space-between",

                  alignItems: "center",

                  fontSize: 12.5,
                }}
              >
                <span style={{ color: "#64748B", fontWeight: 500 }}>
                  {m.label}
                </span>
                <span style={{ color: "#0F172A", fontWeight: 600 }}>
                  {m.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Sprint Overview (Dashboard nav item) ──────────────────────────────────────

function SprintOverview({
  isMobile,

  isTablet,

  onNavigate,
}: {
  isMobile: boolean;

  isTablet: boolean;

  onNavigate: () => void;
}) {
  const project = useProjectStore();

  // A real account with no awarded contract yet has nothing to show here —
  // don't display the demo/seed project as if it were theirs (same class
  // of bug already fixed on SprintDashboard and the enterprise Overview).
  if (getCachedAuthProfile() && !isUsingRealContract()) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <Card>
          <EmptyState
            message={
              hasAttemptedContractLoad()
                ? "No active contract yet. Bid on a project in the Marketplace — once a client awards your bid, it shows up here."
                : "Loading your contract…"
            }
          />
        </Card>
      </div>
    );
  }

  const stacked = isMobile || isTablet;

  const completed = project.phases.filter(
    (p) => p.status === "completed",
  ).length;

  const pct = Math.round((completed / project.totalPhases) * 100);

  const inReview = project.phases.filter(
    (p) => p.status === "in_review" || p.status === "revision",
  ).length;

  const atRisk = project.phases.filter((p) => p.status === "disputed").length;

  const nextPhase = project.phases.find(
    (p) =>
      p.status === "active" ||
      p.status === "in_review" ||
      p.status === "disputed",
  );

  const unread = project.notifications.filter((n) => !n.read).length;

  const paidPct = Math.round((project.paidToDate / project.totalBudget) * 100);

  const tiles = [
    {
      label: "Phases Completed",

      value: `${completed}/${project.totalPhases}`,

      color: "#0F172A",

      bg: "#F0FDF4",

      border: "#BBF7D0",
    },

    {
      label: "In Review",

      value: String(inReview),

      // Only colored when it asks for attention.
      color: inReview > 0 ? "#B45309" : "#0F172A",

      bg: "#EFF6FF",

      border: "#BFDBFE",
    },

    {
      label: "Next Deadline",

      value: nextPhase && nextPhase.dev.deadline !== "TBD" ? daysLeftText(nextPhase.dev.daysLeft) : "—",

      color: nextPhase && nextPhase.dev.deadline !== "TBD" && nextPhase.dev.daysLeft < 0 ? "#B91C1C" : "#0F172A",

      bg: "#FFFBEB",

      border: "#FDE68A",
    },

    {
      label: "Paid to Date",

      value: formatPeso(project.paidToDate),

      color: "#0F172A",

      bg: "#F0FDF4",

      border: "#BBF7D0",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <Card style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",

            alignItems: "flex-start",

            justifyContent: "space-between",

            gap: 12,

            flexWrap: "wrap",

            marginBottom: 18,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",

                alignItems: "center",

                gap: 10,

                flexWrap: "wrap",

                marginBottom: 5,
              }}
            >
              <h2
                style={{
                  margin: 0,

                  fontSize: 20,

                  fontWeight: 700,

                  color: "#0F172A",

                  letterSpacing: "-0.02em",
                }}
              >
                {project.project}
              </h2>
              <span
                style={{
                  display: "inline-flex",

                  alignItems: "center",

                  gap: 5,

                  padding: "3px 11px",

                  borderRadius: 99,

                  background: "#EFF6FF",

                  border: "1px solid #BFDBFE",

                  color: "#2563EB",

                  fontSize: 11.5,

                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: 6,

                    height: 6,

                    borderRadius: "50%",

                    background: "#2563EB",
                  }}
                />
                In Progress
              </span>
            </div>
            <div style={{ fontSize: 13.5, color: "#64748B" }}>
              Client:{" "}
              <span style={{ fontWeight: 600, color: "#334155" }}>
                {project.client}
              </span>
              <span style={{ color: "#CBD5E1" }}> · </span>
              Due{" "}
              <span
                style={{
                  fontWeight: 600,

                  color: project.daysLeft < 7 ? "#DC2626" : "#334155",
                }}
              >
                {project.deadline}
              </span>
            </div>
          </div>
          <button
            onClick={onNavigate}
            style={{
              padding: "9px 18px",

              borderRadius: 8,

              border: "none",

              background: "#2563EB",

              color: "#fff",

              fontSize: 13,

              fontWeight: 700,

              cursor: "pointer",

              fontFamily: "Inter, sans-serif",

              boxShadow: "0 2px 8px rgba(37,99,235,0.3)",
            }}
          >
            Open Sprint Milestones →
          </button>
        </div>
        <div>
          <div
            style={{
              display: "flex",

              justifyContent: "space-between",

              alignItems: "center",

              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
              Overall progress
            </span>
            <span
              style={{
                fontSize: 14,

                fontWeight: 800,

                color: "#2563EB",

                letterSpacing: "-0.02em",
              }}
            >
              {pct}%
            </span>
          </div>
          <div
            style={{
              height: 10,

              background: "#F1F5F9",

              borderRadius: 99,

              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${pct}%`,

                height: "100%",

                background: "linear-gradient(90deg, #2563EB 0%, #3B82F6 100%)",

                borderRadius: 99,

                transition: "width 0.6s ease",
              }}
            />
          </div>
        </div>
      </Card>

      {/* KPI tiles */}
      <div
        style={{
          display: "grid",

          gridTemplateColumns: stacked ? "1fr 1fr" : "repeat(4, 1fr)",

          gap: 12,
        }}
      >
        {tiles.map((t) => (
          <div
            key={t.label}
            style={{
              background: "#fff",

              border: "1px solid #E2E8F0",

              borderRadius: 12,

              padding: "18px 20px",

              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            }}
          >
            <div
              style={{
                fontSize: 22,

                fontWeight: 800,

                color: t.color,

                letterSpacing: "-0.03em",
              }}
            >
              {t.value}
            </div>
            <div
              style={{
                fontSize: 11.5,

                color: "#94A3B8",

                fontWeight: 600,

                marginTop: 4,
              }}
            >
              {t.label}
            </div>
          </div>
        ))}
      </div>

      {/* Recent activity + quick actions */}
      <div
        style={{
          display: "flex",

          flexDirection: stacked ? "column" : "row",

          gap: 20,

          alignItems: "flex-start",
        }}
      >
        <Card
          style={{
            flex: 1,

            width: stacked ? "100%" : undefined,

            padding: 0,

            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "16px 20px 12px",

              borderBottom: "1px solid #F1F5F9",

              display: "flex",

              alignItems: "center",

              justifyContent: "space-between",
            }}
          >
            <h3
              style={{
                margin: 0,

                fontSize: 13.5,

                fontWeight: 700,

                color: "#0F172A",
              }}
            >
              Recent Activity
            </h3>
            {unread > 0 && (
              <span
                style={{
                  background: "#FEF2F2",

                  border: "1px solid #FECACA",

                  color: "#DC2626",

                  fontSize: 10.5,

                  fontWeight: 700,

                  padding: "2px 7px",

                  borderRadius: 99,
                }}
              >
                {unread} unread
              </span>
            )}
          </div>
          <div>
            {project.notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                style={{
                  display: "flex",

                  gap: 10,

                  padding: "12px 16px",

                  borderBottom: "1px solid #F8FAFC",

                  background: n.read ? "#fff" : "#FAFCFF",
                }}
              >
                <div
                  style={{
                    width: 26,

                    height: 26,

                    borderRadius: 8,

                    flexShrink: 0,

                    background: notifBg[n.type],

                    border: `1px solid ${notifBorder[n.type]}`,

                    display: "flex",

                    alignItems: "center",

                    justifyContent: "center",

                    fontSize: 12,
                  }}
                >
                  {notifIcon[n.type]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: "0 0 2px",

                      fontSize: 12.5,

                      color: "#0F172A",

                      lineHeight: 1.5,
                    }}
                  >
                    {n.text}
                  </p>
                  <span
                    style={{ fontSize: 11, color: "#94A3B8", fontWeight: 500 }}
                  >
                    {n.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card
          style={{ width: stacked ? "100%" : 260, padding: 20, flexShrink: 0 }}
        >
          <div
            style={{
              fontSize: 11,

              fontWeight: 700,

              color: "#94A3B8",

              textTransform: "uppercase",

              letterSpacing: "0.07em",

              marginBottom: 12,
            }}
          >
            Quick Actions
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              onClick={onNavigate}
              style={{
                display: "flex",

                alignItems: "center",

                justifyContent: "space-between",

                padding: "11px 14px",

                border: "1px solid #E2E8F0",

                borderRadius: 10,

                background: "#fff",

                color: "#334155",

                fontSize: 13,

                fontWeight: 600,

                cursor: "pointer",

                fontFamily: "Inter, sans-serif",

                textAlign: "left",
              }}
            >
              Sprint Milestones <IconChevron size={13} dir="right" />
            </button>
            {!getCachedAuthProfile() && (
            <button
              onClick={resetDemo}
              style={{
                display: "flex",

                alignItems: "center",

                justifyContent: "space-between",

                padding: "11px 14px",

                border: "1px solid #E2E8F0",

                borderRadius: 10,

                background: "#fff",

                color: "#334155",

                fontSize: 13,

                fontWeight: 600,

                cursor: "pointer",

                fontFamily: "Inter, sans-serif",

                textAlign: "left",
              }}
            >
              Reset demo data <IconChevron size={13} dir="right" />
            </button>
            )}
          </div>
          <div
            style={{
              marginTop: 14,

              paddingTop: 12,

              borderTop: "1px solid #F1F5F9",

              display: "flex",

              flexDirection: "column",

              gap: 6,
            }}
          >
            <div
              style={{
                display: "flex",

                justifyContent: "space-between",

                fontSize: 12.5,
              }}
            >
              <span style={{ color: "#64748B", fontWeight: 500 }}>
                Total budget
              </span>
              <span style={{ color: "#0F172A", fontWeight: 700 }}>
                {formatPeso(project.totalBudget)}
              </span>
            </div>
            <div
              style={{
                display: "flex",

                justifyContent: "space-between",

                fontSize: 12.5,
              }}
            >
              <span style={{ color: "#64748B", fontWeight: 500 }}>
                Paid to date
              </span>
              <span style={{ color: "#16A34A", fontWeight: 700 }}>
                {formatPeso(project.paidToDate)} ({paidPct}%)
              </span>
            </div>
            <div
              style={{
                display: "flex",

                justifyContent: "space-between",

                fontSize: 12.5,
              }}
            >
              <span style={{ color: "#64748B", fontWeight: 500 }}>
                Milestones at risk
              </span>
              <span
                style={{
                  color: atRisk ? "#DC2626" : "#16A34A",

                  fontWeight: 700,
                }}
              >
                {atRisk}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Project Spec Form ────────────────────────────────────────────────────────

// Replaces asking a non-technical business owner to pick specific
// technologies (React, Django, etc. — meaningless to someone who isn't a
// developer) with plain outcomes. Each maps to a reasonable starting tag
// set; students still read the full description for the real detail, and
// these tags are display/filter-only (not an input to resume matching).
const PROJECT_OUTCOMES: { label: string; description: string; tags: string[] }[] = [
  {
    label: "A website customers can visit",
    description: "A public site — landing page, catalog, booking page, etc.",
    tags: ["React", "Tailwind CSS"],
  },
  {
    label: "A mobile app",
    description: "An app customers or staff install on their phone.",
    tags: ["React Native", "Android", "iOS"],
  },
  {
    label: "A system to manage my business",
    description: "Inventory, orders, bookings, staff — an internal tool.",
    tags: ["React", "Node.js", "PostgreSQL"],
  },
  {
    label: "A way to accept online payments or orders",
    description: "Customers pay or order through the system itself.",
    tags: ["Node.js", "REST API"],
  },
  {
    label: "An admin dashboard for my team",
    description: "A private panel to view and manage data.",
    tags: ["React", "PostgreSQL"],
  },
  {
    label: "Not sure — let the student suggest the best approach",
    description: "The student will recommend the right technology for you.",
    tags: [],
  },
];

const BARANGAYS = [
  "Barangay Apokon",

  "Barangay Mankilam",

  "Barangay Magugpo West",

  "Barangay Magugpo North",

  "Barangay Magugpo South",

  "Barangay Canocotan",

  "Barangay Visayan Village",

  "Other Tagum City Zone",
];

interface Milestone {
  id: string;

  phase: number;

  title: string;

  dueDate: string;
}

function FormLabel({
  children,

  required,
}: {
  children: React.ReactNode;

  required?: boolean;
}) {
  return (
    <label
      style={{
        display: "block",

        fontSize: 13,

        fontWeight: 600,

        color: "#374151",

        marginBottom: 6,
      }}
    >
      {children}
      {required && <span style={{ color: "#DC2626", marginLeft: 3 }}>*</span>}
    </label>
  );
}

function FormHint({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        margin: "5px 0 0",

        fontSize: 12,

        color: "#94A3B8",

        lineHeight: 1.45,
      }}
    >
      {children}
    </p>
  );
}

function TextInput({
  value,

  onChange,

  placeholder,

  readOnly,

  prefix,

  type = "text",
}: {
  value: string;

  onChange?: (v: string) => void;

  placeholder?: string;

  readOnly?: boolean;

  prefix?: string;

  type?: string;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <div
      style={{
        display: "flex",

        alignItems: "center",

        border: `1.5px solid ${focused ? "#2563EB" : "#E2E8F0"}`,

        borderRadius: 8,

        background: readOnly ? "#F8FAFC" : "#fff",

        transition: "border-color 0.15s",

        boxShadow: focused ? "0 0 0 3px rgba(37,99,235,0.08)" : "none",
      }}
    >
      {prefix && (
        <span
          style={{
            padding: "0 10px 0 12px",

            fontSize: 13.5,

            color: "#94A3B8",

            fontWeight: 600,

            flexShrink: 0,

            borderRight: "1px solid #E2E8F0",

            height: "100%",

            display: "flex",

            alignItems: "center",
          }}
        >
          {prefix}
        </span>
      )}
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          flex: 1,

          padding: prefix ? "10px 12px" : "10px 14px",

          border: "none",

          outline: "none",

          background: "transparent",

          fontSize: 13.5,

          color: readOnly ? "#64748B" : "#0F172A",

          fontFamily: "Inter, sans-serif",
        }}
      />
      {readOnly && (
        <span style={{ padding: "0 12px", color: "#16A34A", flexShrink: 0 }}>
          <IconCheck size={13} />
        </span>
      )}
    </div>
  );
}

function SelectInput({
  value,

  onChange,

  options,

  placeholder,
}: {
  value: string;

  onChange: (v: string) => void;

  options: string[];

  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <div style={{ position: "relative" }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: "100%",

          padding: "10px 36px 10px 14px",

          appearance: "none",

          border: `1.5px solid ${focused ? "#2563EB" : "#E2E8F0"}`,

          borderRadius: 8,

          background: "#fff",

          fontSize: 13.5,

          color: value ? "#0F172A" : "#94A3B8",

          fontFamily: "Inter, sans-serif",

          outline: "none",

          cursor: "pointer",

          boxShadow: focused ? "0 0 0 3px rgba(37,99,235,0.08)" : "none",

          transition: "border-color 0.15s",
        }}
      >
        {placeholder && (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <span
        style={{
          position: "absolute",

          right: 12,

          top: "50%",

          transform: "translateY(-50%)",

          color: "#94A3B8",

          pointerEvents: "none",

          lineHeight: 0,
        }}
      >
        <IconChevron size={14} />
      </span>
    </div>
  );
}

function SectionDivider({
  number,

  title,

  description,
}: {
  number: number;

  title: string;

  description: string;
}) {
  return (
    <div
      style={{
        display: "flex",

        alignItems: "flex-start",

        gap: 14,

        paddingBottom: 20,

        borderBottom: "1px solid #F1F5F9",

        marginBottom: 4,
      }}
    >
      <div
        style={{
          width: 30,

          height: 30,

          borderRadius: "50%",

          flexShrink: 0,

          background: "linear-gradient(135deg, #EFF6FF, #DBEAFE)",

          border: "1.5px solid #BFDBFE",

          display: "flex",

          alignItems: "center",

          justifyContent: "center",

          fontSize: 13,

          fontWeight: 800,

          color: "#2563EB",

          marginTop: 1,
        }}
      >
        {number}
      </div>
      <div>
        <div
          style={{
            fontSize: 15,

            fontWeight: 700,

            color: "#0F172A",

            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 12.5, color: "#64748B", marginTop: 2 }}>
          {description}
        </div>
      </div>
    </div>
  );
}

function FieldGroup({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {children}
    </div>
  );
}

function ProjectSpecForm({
  isMobile,

  onBack,
}: {
  isMobile: boolean;

  onBack: () => void;
}) {
  // Form state

  const authProfile = getCachedAuthProfile();
  const bizName = authProfile?.business || "Apokon Hardware MSME";

  const [barangay, setBarangay] = useState("");
  const [termsOpen, setTermsOpen] = useState(false);

  const [repName, setRepName] = useState(authProfile?.name || "Ernesto Dela Vega");

  const [repEmail, setRepEmail] = useState(authProfile?.email || "ernesto@apokonhardware.com");

  const [projTitle, setProjTitle] = useState("");

  const [scope, setScope] = useState("");

  const [selectedOutcomes, setSelectedOutcomes] = useState<string[]>([]);
  const selectedTags = useMemo(
    () => [...new Set(PROJECT_OUTCOMES.filter((o) => selectedOutcomes.includes(o.label)).flatMap((o) => o.tags))],
    [selectedOutcomes],
  );
  function toggleOutcome(label: string) {
    setSelectedOutcomes((prev) => (prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]));
  }

  const [numPhases, setNumPhases] = useState("3");

  const [deadline, setDeadline] = useState("");

  const [milestones, setMilestones] = useState<Milestone[]>([
    { id: "m1", phase: 1, title: "", dueDate: "" },

    { id: "m2", phase: 2, title: "", dueDate: "" },

    { id: "m3", phase: 3, title: "", dueDate: "" },
  ]);

  const [budget, setBudget] = useState("");

  const [agreed, setAgreed] = useState(false);

  const [saved, setSaved] = useState(false);

  const [published, setPublished] = useState(false);

  const [drafts, setDrafts] = useState<DraftProject[]>([]);

  const refreshDrafts = () => {
    fetchMyDraftProjects()
      .then(setDrafts)
      .catch(() => {});
  };

  useEffect(refreshDrafts, []);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [scopeFocused, setScopeFocused] = useState(false);

  // Sync milestone count to numPhases

  useEffect(() => {
    const n = Math.max(1, Math.min(8, parseInt(numPhases) || 1));

    setMilestones((prev) => {
      if (prev.length === n) return prev;

      if (prev.length < n) {
        const added = Array.from({ length: n - prev.length }, (_, i) => ({
          id: `m${Date.now()}-${i}`,

          phase: prev.length + i + 1,

          title: "",

          dueDate: "",
        }));

        return [...prev, ...added];
      }

      return prev.slice(0, n);
    });
  }, [numPhases]);

  function updateMilestone(
    id: string,

    field: "title" | "dueDate",

    value: string,
  ) {
    setMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    );
  }

  function addMilestone() {
    setMilestones((prev) => [
      ...prev,

      { id: `m${Date.now()}`, phase: prev.length + 1, title: "", dueDate: "" },
    ]);

    setNumPhases(String(milestones.length + 1));
  }

  function removeMilestone(id: string) {
    if (milestones.length <= 1) return;

    setMilestones((prev) => {
      const next = prev.filter((m) => m.id !== id);

      return next.map((m, i) => ({ ...m, phase: i + 1 }));
    });

    setNumPhases(String(milestones.length - 1));
  }

  function validate() {
    const e: Record<string, string> = {};

    if (!projTitle.trim()) e.projTitle = "Project title is required.";

    if (!scope.trim()) e.scope = "Project scope description is required.";

    if (!barangay) e.barangay = "Please select a barangay.";

    if (!deadline) e.deadline = "Final deadline is required.";

    if (!budget.trim()) e.budget = "Proposed budget is required.";

    if (!agreed) e.agreed = "You must agree to the terms before publishing.";

    setErrors(e);

    return Object.keys(e).length === 0;
  }

  async function handlePublish() {
    if (!validate()) return;

    const authProfile = getCachedAuthProfile();
    if (authProfile && authProfile.role === "enterprise") {
      try {
        const numericBudget = Number(budget.replace(/[^0-9.]/g, "")) || null;
        await createMarketplaceProject({
          title: projTitle,
          description: scope,
          tags: selectedTags,
          budget: numericBudget,
          deadline,
          phases: Math.max(1, Math.min(8, parseInt(numPhases) || 1)),
          barangay,
          milestones: milestones.map((m) => ({ title: m.title, dueDate: m.dueDate })),
        });
      } catch (err) {
        window.alert(err instanceof Error ? err.message : "Failed to publish project");
        return;
      }
    }

    setPublished(true);
  }

  async function handleSaveDraft() {
    if (!projTitle.trim()) {
      setErrors((e) => ({ ...e, projTitle: "Add a project title before saving a draft." }));
      return;
    }

    const authProfile = getCachedAuthProfile();
    if (authProfile && authProfile.role === "enterprise") {
      try {
        const numericBudget = Number(budget.replace(/[^0-9.]/g, "")) || null;
        await createMarketplaceProject({
          title: projTitle,
          description: scope,
          tags: selectedTags,
          budget: numericBudget,
          deadline,
          phases: Math.max(1, Math.min(8, parseInt(numPhases) || 1)),
          barangay,
          milestones: milestones.map((m) => ({ title: m.title, dueDate: m.dueDate })),
          status: "Draft",
        });
        refreshDrafts();
      } catch (err) {
        window.alert(err instanceof Error ? err.message : "Failed to save draft");
        return;
      }
    }

    setSaved(true);
  }

  async function handlePublishDraft(id: string) {
    try {
      await publishDraftProject(id);
      refreshDrafts();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to publish draft");
    }
  }

  async function handleDeleteDraft(id: string) {
    try {
      await deleteDraftProject(id);
      refreshDrafts();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to delete draft");
    }
  }

  if (published) {
    return (
      <div
        style={{
          minHeight: "100vh",

          display: "flex",

          alignItems: "center",

          justifyContent: "center",

          background: "#F8FAFC",

          padding: 24,
        }}
      >
        <div style={{ textAlign: "center", maxWidth: 440 }}>
          <div
            style={{
              width: 72,

              height: 72,

              borderRadius: "50%",

              background: "#F0FDF4",

              border: "2px solid #BBF7D0",

              display: "flex",

              alignItems: "center",

              justifyContent: "center",

              margin: "0 auto 20px",

              fontSize: 32,
            }}
          >
            ✅
          </div>
          <h2
            style={{
              margin: "0 0 10px",

              fontSize: 22,

              fontWeight: 800,

              color: "#0F172A",

              letterSpacing: "-0.03em",
            }}
          >
            Project Published!
          </h2>
          <p
            style={{
              margin: "0 0 24px",

              fontSize: 14,

              color: "#64748B",

              lineHeight: 1.6,
            }}
          >
            Your project requirement has been submitted for admin review.
            Verified PSITS student developers can now place structured bids
            within 24 hours.
          </p>
          <button
            onClick={() => setPublished(false)}
            style={{
              padding: "10px 24px",

              background: "#2563EB",

              color: "#fff",

              border: "none",

              borderRadius: 8,

              fontFamily: "Inter, sans-serif",

              fontSize: 13.5,

              fontWeight: 700,

              cursor: "pointer",
            }}
          >
            Post Another Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",

        background: "#F8FAFC",

        display: "flex",

        flexDirection: "column",
      }}
    >
      {/* ── Form body ───────────────────────────────────────────────── */}
      <div
        style={{
          flex: 1,

          padding: isMobile ? "24px 16px 120px" : "40px 24px 120px",

          overflowY: "auto",
        }}
      >
        <div style={{ maxWidth: 768, margin: "0 auto" }}>
          <button
            onClick={onBack}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 13.5,
              fontWeight: 600,
              color: "#475569",
              fontFamily: "Inter, sans-serif",
              padding: 0,
              marginBottom: 16,
              whiteSpace: "nowrap",
              transition: "color 0.12s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#2563EB")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#475569")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L5 8l5-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {isMobile ? "Back" : "Back to Client Dashboard"}
          </button>
          {/* Progress indicator */}
          <div
            style={{
              display: "flex",

              alignItems: "center",

              gap: 8,

              marginBottom: 24,

              flexWrap: "wrap",
            }}
          >
            {["Corporate Info", "Project Scope", "Milestones", "Budget"].map(
              (step, i) => (
                <div
                  key={step}
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 5 }}
                  >
                    <div
                      style={{
                        width: 20,

                        height: 20,

                        borderRadius: "50%",

                        flexShrink: 0,

                        background: "#EFF6FF",

                        border: "1.5px solid #BFDBFE",

                        display: "flex",

                        alignItems: "center",

                        justifyContent: "center",

                        fontSize: 10,

                        fontWeight: 800,

                        color: "#2563EB",
                      }}
                    >
                      {i + 1}
                    </div>
                    <span
                      style={{
                        fontSize: 12,

                        fontWeight: 600,

                        color: "#64748B",

                        whiteSpace: "nowrap",
                      }}
                    >
                      {step}
                    </span>
                  </div>
                  {i < 3 && (
                    <span style={{ color: "#CBD5E1", fontSize: 12 }}>›</span>
                  )}
                </div>
              ),
            )}
          </div>

          {/* Main form card */}
          <div
            style={{
              background: "#fff",

              border: "1px solid #E2E8F0",

              borderRadius: 16,

              padding: isMobile ? "24px 20px" : "36px 40px",

              boxShadow: "0px 1px 3px rgba(0,0,0,0.08)",
            }}
          >
            {/* Form header */}
            <div
              style={{
                marginBottom: 36,

                paddingBottom: 24,

                borderBottom: "1px solid #F1F5F9",
              }}
            >
              <div
                style={{
                  display: "inline-flex",

                  alignItems: "center",

                  gap: 6,

                  padding: "4px 12px",

                  borderRadius: 99,

                  background: "#EFF6FF",

                  border: "1px solid #BFDBFE",

                  color: "#2563EB",

                  fontSize: 11.5,

                  fontWeight: 700,

                  marginBottom: 12,
                }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <rect
                    x="1"
                    y="1"
                    width="10"
                    height="10"
                    rx="1.5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M3 4h6M3 6h4M3 8h5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
                Enterprise Client Portal
              </div>
              <h1
                style={{
                  margin: "0 0 8px",

                  fontSize: isMobile ? 22 : 26,

                  fontWeight: 800,

                  color: "#0F172A",

                  letterSpacing: "-0.03em",

                  lineHeight: 1.2,
                }}
              >
                Post a New Project Requirement
              </h1>
              <p
                style={{
                  margin: 0,

                  fontSize: 14,

                  color: "#64748B",

                  lineHeight: 1.6,

                  maxWidth: 560,
                }}
              >
                Create a verified technical specification to begin receiving
                structured project bids from local PSITS student developers.
              </p>
            </div>

            {drafts.length > 0 && (
              <div
                style={{
                  marginBottom: 28,
                  padding: 16,
                  borderRadius: 10,
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#64748B",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    marginBottom: 10,
                  }}
                >
                  Saved Drafts ({drafts.length})
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {drafts.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        display: "flex",
                        flexDirection: isMobile ? "column" : "row",
                        alignItems: isMobile ? "flex-start" : "center",
                        justifyContent: "space-between",
                        gap: isMobile ? 10 : 10,
                        padding: "10px 12px",
                        background: "#fff",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>
                          {d.title}
                        </div>
                        <div style={{ fontSize: 11.5, color: "#94A3B8" }}>
                          {d.budget} · Saved {d.savedAt}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0, width: isMobile ? "100%" : "auto" }}>
                        <button
                          onClick={() => handlePublishDraft(d.id)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: 6,
                            border: "1px solid #BFDBFE",
                            background: "#EFF6FF",
                            color: "#2563EB",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "Inter, sans-serif",
                            flex: isMobile ? 1 : "unset",
                          }}
                        >
                          Publish
                        </button>
                        <button
                          onClick={() => handleDeleteDraft(d.id)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: 6,
                            border: "1px solid #E2E8F0",
                            background: "#fff",
                            color: "#DC2626",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            fontFamily: "Inter, sans-serif",
                            flex: isMobile ? 1 : "unset",
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Group 1: Corporate & Demographic Info ───────────────── */}
            <div style={{ marginBottom: 36 }}>
              <SectionDivider
                number={1}
                title="Corporate & Demographic Information"
                description="Confirm your registered business details and representative contact."
              />
              <div style={{ marginTop: 20 }}>
                <FieldGroup>
                  <div>
                    <FormLabel>Business / Organization Name</FormLabel>
                    <TextInput value={bizName} readOnly placeholder="" />
                    <FormHint>
                      Auto-filled from your verified enterprise profile.
                    </FormHint>
                  </div>

                  <div>
                    <FormLabel required>Local Business Location</FormLabel>
                    <SelectInput
                      value={barangay}
                      onChange={setBarangay}
                      options={BARANGAYS}
                      placeholder="Select your barangay / zone…"
                    />
                    {errors.barangay && (
                      <p
                        style={{
                          margin: "5px 0 0",

                          fontSize: 12,

                          color: "#DC2626",
                        }}
                      >
                        {errors.barangay}
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      display: "grid",

                      gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",

                      gap: 14,
                    }}
                  >
                    <div>
                      <FormLabel required>Project Representative</FormLabel>
                      <TextInput
                        value={repName}
                        onChange={setRepName}
                        placeholder="Full name"
                      />
                    </div>
                    <div>
                      <FormLabel required>Contact Email</FormLabel>
                      <TextInput
                        value={repEmail}
                        onChange={setRepEmail}
                        placeholder="representative@company.ph"
                        type="email"
                      />
                    </div>
                  </div>
                </FieldGroup>
              </div>
            </div>

            {/* ── Group 2: Technical Project Scope ─────────────────────── */}
            <div style={{ marginBottom: 36 }}>
              <SectionDivider
                number={2}
                title="Technical Project Scope"
                description="Define the project deliverables and the technologies needed."
              />
              <div style={{ marginTop: 20 }}>
                <FieldGroup>
                  <div>
                    <FormLabel required>Project Title</FormLabel>
                    <TextInput
                      value={projTitle}
                      onChange={setProjTitle}
                      placeholder="e.g., Automated Contact & Inventory Tracking System"
                    />
                    {errors.projTitle && (
                      <p
                        style={{
                          margin: "5px 0 0",

                          fontSize: 12,

                          color: "#DC2626",
                        }}
                      >
                        {errors.projTitle}
                      </p>
                    )}
                  </div>

                  <div>
                    <FormLabel required>
                      Detailed Project Scope & Objectives
                    </FormLabel>
                    <textarea
                      rows={6}
                      value={scope}
                      onChange={(e) => setScope(e.target.value)}
                      onFocus={() => setScopeFocused(true)}
                      onBlur={() => setScopeFocused(false)}
                      placeholder="Describe the full scope of the project: key features, integrations, target users, business goals, and any technical constraints. Be specific — the more detail you provide, the better matched your bids will be."
                      style={{
                        width: "100%",

                        padding: "12px 14px",

                        minHeight: 148,

                        border: `1.5px solid ${
                          scopeFocused ? "#2563EB" : "#E2E8F0"
                        }`,

                        borderRadius: 8,

                        resize: "vertical",

                        outline: "none",

                        fontFamily: "Inter, sans-serif",

                        fontSize: 13.5,

                        color: "#0F172A",

                        lineHeight: 1.6,

                        background: "#fff",

                        boxSizing: "border-box",

                        boxShadow: scopeFocused
                          ? "0 0 0 3px rgba(37,99,235,0.08)"
                          : "none",

                        transition: "border-color 0.15s, box-shadow 0.15s",
                      }}
                    />
                    <div
                      style={{
                        display: "flex",

                        justifyContent: "space-between",

                        alignItems: "center",

                        marginTop: 4,
                      }}
                    >
                      {errors.scope ? (
                        <p
                          style={{ margin: 0, fontSize: 12, color: "#DC2626" }}
                        >
                          {errors.scope}
                        </p>
                      ) : (
                        <FormHint>Minimum 100 characters recommended.</FormHint>
                      )}
                      <span
                        style={{
                          fontSize: 11.5,

                          color: scope.length < 100 ? "#D97706" : "#16A34A",

                          fontWeight: 600,
                        }}
                      >
                        {scope.length} chars
                      </span>
                    </div>
                  </div>

                  {/* Plain-language project type picker — a business owner
                      shouldn't need to know what React or Django are to post
                      a project. Each option maps to a sensible tag set
                      internally; students still read the scope description
                      above for the real detail. */}
                  <div>
                    <FormLabel>What kind of project is this?</FormLabel>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {PROJECT_OUTCOMES.map((outcome) => {
                        const checked = selectedOutcomes.includes(outcome.label);
                        return (
                          <label
                            key={outcome.label}
                            style={{
                              display: "flex",

                              alignItems: "flex-start",

                              gap: 10,

                              padding: "12px 14px",

                              borderRadius: 10,

                              border: `1.5px solid ${checked ? "#2563EB" : "#E2E8F0"}`,

                              background: checked ? "#EFF6FF" : "#fff",

                              cursor: "pointer",

                              transition: "all 0.12s",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleOutcome(outcome.label)}
                              style={{ marginTop: 2, cursor: "pointer" }}
                            />
                            <div>
                              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0F172A" }}>
                                {outcome.label}
                              </div>
                              <div style={{ fontSize: 12.5, color: "#64748B", marginTop: 2 }}>
                                {outcome.description}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                    <FormHint>
                      Pick whatever applies — a student will confirm the exact approach with you.
                    </FormHint>
                  </div>
                </FieldGroup>
              </div>
            </div>

            {/* ── Group 3: Agile Milestone & Schedule ──────────────────── */}
            <div style={{ marginBottom: 36 }}>
              <SectionDivider
                number={3}
                title="Project Timeline & Milestones"
                description="Break the project into milestones and set a final delivery date."
              />
              <div style={{ marginTop: 20 }}>
                <FieldGroup>
                  <div
                    style={{
                      display: "grid",

                      gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",

                      gap: 14,
                    }}
                  >
                    <div>
                      <FormLabel required>Number of Milestones</FormLabel>
                      <div
                        style={{
                          display: "flex",

                          alignItems: "center",

                          gap: 0,

                          border: "1.5px solid #E2E8F0",

                          borderRadius: 8,

                          overflow: "hidden",

                          background: "#fff",
                        }}
                      >
                        <button
                          onClick={() =>
                            setNumPhases((s) =>
                              String(Math.max(1, (parseInt(s) || 1) - 1)),
                            )
                          }
                          style={{
                            width: 40,

                            background: "#F8FAFC",

                            border: "none",

                            borderRight: "1px solid #E2E8F0",

                            cursor: "pointer",

                            fontSize: 18,

                            color: "#64748B",

                            height: 42,

                            display: "flex",

                            alignItems: "center",

                            justifyContent: "center",

                            flexShrink: 0,
                          }}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={numPhases}
                          onChange={(e) => setNumPhases(e.target.value)}
                          style={{
                            flex: 1,

                            border: "none",

                            outline: "none",

                            textAlign: "center",

                            fontSize: 15,

                            fontWeight: 700,

                            color: "#0F172A",

                            fontFamily: "Inter, sans-serif",

                            height: 42,

                            background: "transparent",
                          }}
                        />
                        <button
                          onClick={() =>
                            setNumPhases((s) =>
                              String(Math.min(8, (parseInt(s) || 1) + 1)),
                            )
                          }
                          style={{
                            width: 40,

                            background: "#F8FAFC",

                            border: "none",

                            borderLeft: "1px solid #E2E8F0",

                            cursor: "pointer",

                            fontSize: 18,

                            color: "#64748B",

                            height: 42,

                            display: "flex",

                            alignItems: "center",

                            justifyContent: "center",

                            flexShrink: 0,
                          }}
                        >
                          +
                        </button>
                      </div>
                      <FormHint>Between 1 and 8 milestones.</FormHint>
                    </div>
                    <div>
                      <FormLabel required>
                        Final Project Delivery Deadline
                      </FormLabel>
                      <div style={{ position: "relative" }}>
                        <input
                          type="date"
                          value={deadline}
                          onChange={(e) => setDeadline(e.target.value)}
                          min={new Date().toISOString().split("T")[0]}
                          style={{
                            width: "100%",

                            padding: "10px 14px",

                            border: `1.5px solid ${
                              errors.deadline ? "#DC2626" : "#E2E8F0"
                            }`,

                            borderRadius: 8,

                            fontSize: 13.5,

                            color: deadline ? "#0F172A" : "#94A3B8",

                            fontFamily: "Inter, sans-serif",

                            outline: "none",

                            background: "#fff",

                            boxSizing: "border-box",
                          }}
                          onFocus={(e) =>
                            (e.currentTarget.style.borderColor = "#2563EB")
                          }
                          onBlur={(e) =>
                            (e.currentTarget.style.borderColor = errors.deadline
                              ? "#DC2626"
                              : "#E2E8F0")
                          }
                        />
                      </div>
                      {errors.deadline && (
                        <p
                          style={{
                            margin: "5px 0 0",

                            fontSize: 12,

                            color: "#DC2626",
                          }}
                        >
                          {errors.deadline}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Dynamic milestone builder */}
                  <div>
                    <FormLabel>Milestone Details</FormLabel>
                    <div
                      style={{
                        display: "flex",

                        flexDirection: "column",

                        gap: 10,
                      }}
                    >
                      {milestones.map((m, idx) => (
                        <div
                          key={m.id}
                          style={{
                            padding: "16px",

                            border: "1px solid #E2E8F0",

                            borderRadius: 10,

                            background: "#FAFCFF",

                            position: "relative",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",

                              alignItems: "center",

                              gap: 8,

                              marginBottom: 12,
                            }}
                          >
                            <div
                              style={{
                                width: 24,

                                height: 24,

                                borderRadius: "50%",

                                flexShrink: 0,

                                background:
                                  "linear-gradient(135deg, #EFF6FF, #DBEAFE)",

                                border: "1.5px solid #BFDBFE",

                                display: "flex",

                                alignItems: "center",

                                justifyContent: "center",

                                fontSize: 11,

                                fontWeight: 800,

                                color: "#2563EB",
                              }}
                            >
                              {m.phase}
                            </div>
                            <span
                              style={{
                                fontSize: 12.5,

                                fontWeight: 700,

                                color: "#475569",
                              }}
                            >
                              Milestone {m.phase}
                            </span>
                            {milestones.length > 1 && (
                              <button
                                onClick={() => removeMilestone(m.id)}
                                style={{
                                  marginLeft: "auto",

                                  background: "none",

                                  border: "none",

                                  cursor: "pointer",

                                  color: "#CBD5E1",

                                  padding: 2,

                                  lineHeight: 0,
                                }}
                                onMouseEnter={(e) =>
                                  (e.currentTarget.style.color = "#DC2626")
                                }
                                onMouseLeave={(e) =>
                                  (e.currentTarget.style.color = "#CBD5E1")
                                }
                              >
                                <IconClose size={14} />
                              </button>
                            )}
                          </div>
                          <div
                            style={{
                              display: "grid",

                              gridTemplateColumns: isMobile
                                ? "1fr"
                                : "1fr auto",

                              gap: isMobile ? 10 : 12,

                              alignItems: "start",
                            }}
                          >
                            <div>
                              {isMobile && (
                                <div
                                  style={{
                                    fontSize: 11.5,

                                    fontWeight: 600,

                                    color: "#94A3B8",

                                    marginBottom: 5,
                                  }}
                                >
                                  Milestone Title
                                </div>
                              )}
                              <input
                                type="text"
                                value={m.title}
                                onChange={(e) =>
                                  updateMilestone(m.id, "title", e.target.value)
                                }
                                placeholder={`e.g., ${["Homepage ready to review", "Can accept test orders", "Final changes and handover", "Live and ready to launch"][idx] || "What will be ready at this milestone…"}`}
                                style={{
                                  width: "100%",

                                  padding: "9px 12px",

                                  border: "1.5px solid #E2E8F0",

                                  borderRadius: 7,

                                  fontSize: 13,

                                  fontFamily: "Inter, sans-serif",

                                  color: "#0F172A",

                                  outline: "none",

                                  background: "#fff",

                                  boxSizing: "border-box",
                                }}
                                onFocus={(e) =>
                                  (e.currentTarget.style.borderColor =
                                    "#2563EB")
                                }
                                onBlur={(e) =>
                                  (e.currentTarget.style.borderColor =
                                    "#E2E8F0")
                                }
                              />
                            </div>
                            <div style={{ width: isMobile ? "100%" : 160 }}>
                              {isMobile && (
                                <div
                                  style={{
                                    fontSize: 11.5,

                                    fontWeight: 600,

                                    color: "#94A3B8",

                                    marginBottom: 5,
                                  }}
                                >
                                  Due Date
                                </div>
                              )}
                              <input
                                type="date"
                                value={m.dueDate}
                                onChange={(e) =>
                                  updateMilestone(
                                    m.id,

                                    "dueDate",

                                    e.target.value,
                                  )
                                }
                                style={{
                                  width: "100%",

                                  padding: "9px 12px",

                                  border: "1.5px solid #E2E8F0",

                                  borderRadius: 7,

                                  fontSize: 13,

                                  fontFamily: "Inter, sans-serif",

                                  color: m.dueDate ? "#0F172A" : "#94A3B8",

                                  outline: "none",

                                  background: "#fff",

                                  boxSizing: "border-box",
                                }}
                                onFocus={(e) =>
                                  (e.currentTarget.style.borderColor =
                                    "#2563EB")
                                }
                                onBlur={(e) =>
                                  (e.currentTarget.style.borderColor =
                                    "#E2E8F0")
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add milestone */}
                    {milestones.length < 8 && (
                      <button
                        onClick={addMilestone}
                        style={{
                          marginTop: 10,

                          display: "flex",

                          alignItems: "center",

                          gap: 6,

                          background: "none",

                          border: "1.5px dashed #CBD5E1",

                          borderRadius: 10,

                          width: "100%",

                          padding: "11px 16px",

                          cursor: "pointer",

                          fontFamily: "Inter, sans-serif",

                          fontSize: 13.5,

                          fontWeight: 600,

                          color: "#64748B",

                          transition: "all 0.15s",

                          justifyContent: "center",
                        }}
                        onMouseEnter={(e) => {
                          (
                            e.currentTarget as HTMLButtonElement
                          ).style.borderColor = "#2563EB";
                          (e.currentTarget as HTMLButtonElement).style.color =
                            "#2563EB";
                          (
                            e.currentTarget as HTMLButtonElement
                          ).style.background = "#F0F7FF";
                        }}
                        onMouseLeave={(e) => {
                          (
                            e.currentTarget as HTMLButtonElement
                          ).style.borderColor = "#CBD5E1";
                          (e.currentTarget as HTMLButtonElement).style.color =
                            "#64748B";
                          (
                            e.currentTarget as HTMLButtonElement
                          ).style.background = "transparent";
                        }}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 14 14"
                          fill="none"
                        >
                          <path
                            d="M7 2v10M2 7h10"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                        </svg>
                        + Add Another Milestone
                      </button>
                    )}
                  </div>
                </FieldGroup>
              </div>
            </div>

            {/* ── Group 4: Budget & Agreement ───────────────────────────── */}
            <div style={{ marginBottom: 8 }}>
              <SectionDivider
                number={4}
                title="Budget & Agreement Terms"
                description="Set your budget and accept the platform terms."
              />
              <div style={{ marginTop: 20 }}>
                <FieldGroup>
                  <div>
                    <FormLabel required>
                      Your Budget for This Project
                    </FormLabel>
                    <TextInput
                      value={budget}
                      onChange={setBudget}
                      placeholder="e.g., 28,000.00"
                      prefix="PHP"
                    />
                    {errors.budget ? (
                      <p
                        style={{
                          margin: "5px 0 0",

                          fontSize: 12,

                          color: "#DC2626",
                        }}
                      >
                        {errors.budget}
                      </p>
                    ) : (
                      <FormHint>
                        Suggested range: PHP 5,000 – PHP 50,000 for student
                        developer engagements.
                      </FormHint>
                    )}
                  </div>

                  {/* Checkbox */}
                  <div>
                    <label
                      style={{
                        display: "flex",

                        alignItems: "flex-start",

                        gap: 12,

                        cursor: "pointer",

                        padding: "14px 16px",

                        borderRadius: 10,

                        background: agreed
                          ? "#F0FDF4"
                          : errors.agreed
                            ? "#FEF2F2"
                            : "#F8FAFC",

                        border: `1.5px solid ${
                          agreed
                            ? "#BBF7D0"
                            : errors.agreed
                              ? "#FECACA"
                              : "#E2E8F0"
                        }`,

                        transition: "all 0.15s",
                      }}
                    >
                      <div
                        onClick={() => setAgreed((v) => !v)}
                        style={{
                          width: 20,

                          height: 20,

                          borderRadius: 5,

                          flexShrink: 0,

                          marginTop: 1,

                          background: agreed ? "#16A34A" : "#fff",

                          border: `2px solid ${
                            agreed
                              ? "#16A34A"
                              : errors.agreed
                                ? "#DC2626"
                                : "#CBD5E1"
                          }`,

                          display: "flex",

                          alignItems: "center",

                          justifyContent: "center",

                          cursor: "pointer",

                          transition: "all 0.15s",
                        }}
                      >
                        {agreed && (
                          <svg
                            width="11"
                            height="11"
                            viewBox="0 0 11 11"
                            fill="none"
                          >
                            <path
                              d="M2 5.5l2.5 2.5 4.5-5"
                              stroke="#fff"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                      <div onClick={() => setAgreed((v) => !v)}>
                        <p
                          style={{
                            margin: "0 0 3px",

                            fontSize: 13.5,

                            fontWeight: 600,

                            color: "#0F172A",

                            lineHeight: 1.4,
                          }}
                        >
                          I agree to Startup-Match's project terms.
                        </p>
                        <p
                          style={{
                            margin: 0,

                            fontSize: 12,

                            color: "#64748B",

                            lineHeight: 1.4,
                          }}
                        >
                          This is a real project listing, and a PSITS admin can
                          step in to help if you and the student disagree about
                          a milestone.{" "}
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              setTermsOpen(true);
                            }}
                            style={{ color: "#2563EB", fontWeight: 600 }}
                          >
                            Read full terms →
                          </a>
                        </p>
                      </div>
                    </label>
                    {errors.agreed && (
                      <p
                        style={{
                          margin: "6px 0 0",

                          fontSize: 12,

                          color: "#DC2626",
                        }}
                      >
                        {errors.agreed}
                      </p>
                    )}
                  </div>
                </FieldGroup>
              </div>
            </div>
          </div>

          {/* ── Sticky footer actions ─────────────────────────────────── */}
          <div
            style={{
              position: "sticky",

              bottom: 0,

              zIndex: 40,

              background: "rgba(248,250,252,0.95)",

              backdropFilter: "blur(8px)",

              borderTop: "1px solid #E2E8F0",

              marginTop: 0,

              padding: isMobile ? "14px 16px" : "16px 40px",

              display: "flex",

              alignItems: "center",

              justifyContent: "space-between",

              gap: 12,

              flexWrap: isMobile ? "wrap" : "nowrap",
            }}
          >
            <p style={{ margin: 0, fontSize: 12, color: "#94A3B8", flex: 1 }}>
              {Object.keys(errors).length > 0 ? (
                <span style={{ color: "#DC2626", fontWeight: 600 }}>
                  ⚠ Please fix {Object.keys(errors).length} field
                  {Object.keys(errors).length > 1 ? "s" : ""} before publishing.
                </span>
              ) : (
                "All fields marked * are required before publishing."
              )}
            </p>
            <div
              style={{
                display: "flex",

                gap: 10,

                flexShrink: 0,

                width: isMobile ? "100%" : "auto",
              }}
            >
              <button
                onClick={handleSaveDraft}
                style={{
                  flex: isMobile ? 1 : "unset",

                  padding: "10px 22px",

                  borderRadius: 8,

                  background: saved ? "#F0FDF4" : "#fff",

                  color: saved ? "#16A34A" : "#475569",

                  border: `1.5px solid ${saved ? "#BBF7D0" : "#E2E8F0"}`,

                  fontSize: 13.5,

                  fontWeight: 700,

                  cursor: "pointer",

                  fontFamily: "Inter, sans-serif",

                  transition: "all 0.15s",

                  whiteSpace: "nowrap",

                  display: "flex",

                  alignItems: "center",

                  gap: 6,
                }}
                onMouseEnter={(e) => {
                  if (!saved)
                    (e.currentTarget as HTMLButtonElement).style.borderColor =
                      "#CBD5E1";
                }}
                onMouseLeave={(e) => {
                  if (!saved)
                    (e.currentTarget as HTMLButtonElement).style.borderColor =
                      "#E2E8F0";
                }}
              >
                {saved ? (
                  <>
                    <IconCheck size={13} /> Saved
                  </>
                ) : (
                  "Save as Draft"
                )}
              </button>
              <button
                onClick={handlePublish}
                style={{
                  flex: isMobile ? 1 : "unset",

                  padding: "10px 24px",

                  borderRadius: 8,

                  background: "#2563EB",

                  color: "#fff",

                  border: "none",

                  fontSize: 13.5,

                  fontWeight: 700,

                  cursor: "pointer",

                  fontFamily: "Inter, sans-serif",

                  transition: "background 0.15s",

                  whiteSpace: "nowrap",

                  display: "flex",

                  alignItems: "center",

                  gap: 7,

                  boxShadow: "0 2px 8px rgba(37,99,235,0.28)",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#1D4ED8")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "#2563EB")
                }
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M2 7l4 4 6-8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Publish Project Requirement
              </button>
            </div>
          </div>
        </div>
      </div>
      {termsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="specform-terms-title"
          onClick={() => setTermsOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.48)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 560, maxHeight: "80vh", overflow: "auto", boxShadow: "0px 8px 24px rgba(0,0,0,0.16)", padding: 24 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div id="specform-terms-title" style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Project Terms, in Plain Language</div>
              <button onClick={() => setTermsOpen(false)} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", fontSize: 18 }}>×</button>
            </div>
            <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
              <ul style={{ margin: "0 0 16px", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 10 }}>
                <li>You have <strong>5 business days</strong> to review each milestone the student submits. If you don't, a PSITS admin can step in so the student isn't stuck waiting.</li>
                <li>The student gets a <strong>3-day grace period</strong> past a deadline before it's considered late, and can ask for extra time during exams or school events.</li>
                <li>Each milestone includes <strong>2 free rounds of changes</strong>. Anything beyond that is a new, separately priced request.</li>
                <li>Once you approve a milestone, that payment is <strong>final</strong> — it can't be clawed back by a dispute on a later milestone.</li>
                <li>If you and the student disagree, either of you can ask a <strong>PSITS admin to step in</strong> and make the call, usually within 5 business days.</li>
              </ul>
              <details>
                <summary style={{ cursor: "pointer", fontWeight: 600, color: "#2563EB", marginBottom: 10 }}>Read the full terms</summary>
                <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
                  <p><strong>1. Your review window</strong><br />Once a Student submits a milestone, you have 5 business days to Approve or Dispute it. A milestone you leave un-reviewed past that window may be escalated by the Student for PSITS Moderator review — the Student is not penalized for a delay on your side, and the Moderator may approve the milestone on the Student's behalf if you remain unresponsive.</p>
                  <p><strong>2. The Student's grace period</strong><br />A Student's deadline is not treated as missed until 3 calendar days after the stated date. Only a submission still outstanding past that grace period is automatically flagged as overdue — the platform does not penalize a Student for being a day or two late with no advance notice.</p>
                  <p><strong>3. Deadline extensions for academic conflicts</strong><br />Students may request an extension for officially declared school activities (examinations, required events). You're expected to accommodate a reasonable, good-faith request; declining one without reason can itself be raised to a Moderator.</p>
                  <p><strong>4. Scope stays fixed at award</strong><br />The milestone titles, deadlines, and budget you set when publishing (and that the awarded bid accepted) are the agreed scope. Asking for materially more than that scope requires either adjusting the deadline, the payout, or both — agreed with the Student, not assumed.</p>
                  <p><strong>5. Revisions</strong><br />Up to 2 revision rounds per milestone are included within the original deadline. A third round or later is a new, separately scoped request.</p>
                  <p><strong>6. Payment is non-revocable once approved</strong><br />Once you mark a milestone "Approved," that phase's payout is considered earned by the Student. A later dispute on a different milestone cannot claw back payment already approved on this one.</p>
                  <p><strong>7. Disagreements</strong><br />Either you or the Student may raise a disagreement on a specific milestone. PSITS Moderators mediate using the platform's activity history (submission timestamps, comments, status history) as the record of what happened, and aim to respond within 5 business days.</p>
                  <p>For full terms contact your PSITS chapter administrator.</p>
                </div>
              </details>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button onClick={() => setTermsOpen(false)} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Milestone Tracking Dashboard ────────────────────────────────────────────

const clientNavItems = [
  { icon: IconDashboard, label: "Overview", id: "overview" },

  { icon: IconBids, label: "Milestone Tracking", id: "milestones" },

  { icon: IconLogs, label: "Project Contracts", id: "contracts" },

  { icon: IconBell, label: "Disputes", id: "disputes" },

  { icon: IconMarket, label: "Post a Project", id: "specform" },

  { icon: IconMessages, label: "Messages", id: "messages" },

  { icon: IconSettings, label: "Settings", id: "settings" },
];

const phaseCfg = {
  completed: {
    border: "#16A34A",

    bg: "#F0FDF4",

    badgeBg: "#F0FDF4",

    badgeColor: "#16A34A",

    badgeBorder: "#BBF7D0",

    label: "Completed",

    dot: "#16A34A",
  },

  review: {
    border: "#2563EB",

    bg: "#EFF6FF",

    badgeBg: "#EFF6FF",

    badgeColor: "#2563EB",

    badgeBorder: "#BFDBFE",

    label: "Ready for Review",

    dot: "#2563EB",
  },

  disputed: {
    border: "#DC2626",

    bg: "#FEF2F2",

    badgeBg: "#FFF7ED",

    badgeColor: "#D97706",

    badgeBorder: "#FDE68A",

    label: "Flagged for Changes",

    dot: "#DC2626",
  },

  upcoming: {
    border: "#E2E8F0",

    bg: "#F8FAFC",

    badgeBg: "#F8FAFC",

    badgeColor: "#94A3B8",

    badgeBorder: "#E2E8F0",

    label: "Upcoming",

    dot: "#CBD5E1",
  },

  inprogress: {
    border: "#CBD5E1",

    bg: "#F8FAFC",

    badgeBg: "#F1F5F9",

    badgeColor: "#475569",

    badgeBorder: "#E2E8F0",

    label: "In Progress",

    dot: "#94A3B8",
  },
};

function ClientSidebar({
  active,

  onNav,

  collapsed,
}: {
  active: string;

  onNav: (id: string) => void;

  collapsed: boolean;
}) {
  const client = useClientProfile();
  const project = useProjectStore();
  const contracts = useContractSummaries();
  const hasRealContract = isUsingRealContract();
  const isReal = !!getCachedAuthProfile();
  // The widget used to hide entirely whenever there was no AWARDED contract
  // yet, even if the enterprise had posted projects waiting on bids — so
  // "Active Contract" only ever reflected a subset of what they'd posted.
  const [postedCount, setPostedCount] = useState(0);
  useEffect(() => {
    if (!isReal || hasRealContract) return;
    fetchMyPostedProjects().then((p) => setPostedCount(p.length)).catch(() => {});
  }, [isReal, hasRealContract]);
  const showActiveContract = !isReal || hasRealContract || postedCount > 0;
  // Admin never renders this sidebar (it gets AdminSidebar instead, same as
  // every other page it can reach — see the page === "milestone" branch).
  const visibleItems = clientNavItems;

  return (
    <aside
      style={{
        width: collapsed ? 72 : 260,

        minHeight: "100vh",

        background: "#fff",

        borderRight: "1px solid #E2E8F0",

        display: "flex",

        flexDirection: "column",

        flexShrink: 0,

        transition: "width 0.2s ease",

        position: "sticky",

        top: 0,

        height: "100vh",

        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: collapsed ? "20px 0" : "20px 22px",

          display: "flex",

          alignItems: "center",

          gap: 10,

          borderBottom: "1px solid #F1F5F9",
        }}
      >
        <div
          style={{
            width: 36,

            height: 36,

            borderRadius: 8,

            flexShrink: 0,

            background: "linear-gradient(135deg, #2563EB, #1D4ED8)",

            display: "flex",

            alignItems: "center",

            justifyContent: "center",

            marginLeft: collapsed ? "auto" : 0,

            marginRight: collapsed ? "auto" : 0,
          }}
        >
          <svg width="22" height="22" viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <path d="M13 6.66a7.5 7.5 0 010 12.68 7.5 7.5 0 010-12.68z" fill="#93C5FD" />
            <circle cx="9" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
            <circle cx="17" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
          </svg>
        </div>
        {!collapsed && (
          <div>
            <div
              style={{
                fontWeight: 700,

                fontSize: 14,

                color: "#0F172A",

                letterSpacing: "-0.02em",
              }}
            >
              StartupMatch
            </div>
            <div style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>
              Enterprise Client Portal
            </div>
          </div>
        )}
      </div>

      {!collapsed && showActiveContract && (
        <div
          style={{
            margin: "12px 14px 4px",

            padding: "10px 12px",

            background: "#FFFBEB",

            border: "1px solid #FDE68A",

            borderRadius: 10,
          }}
        >
          <div
            style={{
              fontSize: 10,

              fontWeight: 700,

              color: "#D97706",

              textTransform: "uppercase",

              letterSpacing: "0.06em",

              marginBottom: 3,
            }}
          >
            {hasRealContract ? "Active Contract" : "Posted Projects"}
          </div>
          {!hasRealContract && isReal ? (
            <div style={{ fontSize: 12, fontWeight: 700, color: "#0F172A", lineHeight: 1.3 }}>
              {postedCount} posted, none awarded yet
            </div>
          ) : hasRealContract && contracts.length > 1 ? (
            <select
              value={project.id}
              onChange={(e) => selectContract(e.target.value)}
              style={{
                width: "100%",
                fontSize: 12,
                fontWeight: 700,
                color: "#0F172A",
                background: "transparent",
                border: "none",
                padding: 0,
                cursor: "pointer",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} {c.status === "Completed" ? "(Completed)" : ""}
                </option>
              ))}
            </select>
          ) : (
            <div
              style={{
                fontSize: 12,

                fontWeight: 700,

                color: "#0F172A",

                lineHeight: 1.3,
              }}
            >
              {hasRealContract ? project.project : "E-Commerce Inventory Portal"}
            </div>
          )}
          <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>
            {hasRealContract ? `${project.developer} · PSITS Dev` : "Marco Ramirez · PSITS Dev"}
          </div>
        </div>
      )}

      <nav style={{ padding: "8px 10px", flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        {visibleItems.map(({ icon: Icon, label, id }) => {
          const isActive = active === id;

          return (
            <button
              key={id}
              onClick={() => onNav(id)}
              title={collapsed ? label : undefined}
              style={{
                width: "100%",

                display: "flex",

                alignItems: "center",

                gap: 11,

                padding: collapsed ? "10px 0" : "10px 12px",

                justifyContent: collapsed ? "center" : "flex-start",

                border: "none",

                background: isActive ? "#EFF6FF" : "transparent",

                color: isActive ? "#2563EB" : "#475569",

                cursor: "pointer",

                fontFamily: "Inter, sans-serif",

                fontSize: 13.5,

                fontWeight: isActive ? 600 : 500,

                transition: "all 0.12s",

                borderRadius: 8,
              }}
              onMouseEnter={(e) => {
                if (!isActive)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "#F8FAFC";
              }}
              onMouseLeave={(e) => {
                if (!isActive)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "transparent";
              }}
            >
              <Icon size={18} />
              {!collapsed && label}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div style={{ padding: "14px 16px", borderTop: "1px solid #F1F5F9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,

                height: 32,

                borderRadius: "50%",

                flexShrink: 0,

                background: "linear-gradient(135deg, #ECFDF5, #6EE7B7)",

                border: "1.5px solid #A7F3D0",

                display: "flex",

                alignItems: "center",

                justifyContent: "center",

                fontSize: 11,

                fontWeight: 700,

                color: "#065F46",
              }}
            >
              <MyAvatar kind="business" size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>
                {client.name}
              </div>
              <div style={{ fontSize: 11, color: "#64748B" }}>
                {client.business}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

function BidsReceivedPanel() {
  const [bids, setBids] = useState<contractsApi.PendingBidRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rankingProject, setRankingProject] = useState<{ id: string; title: string; tags: string[] } | null>(null);

  const refresh = () => {
    setLoading(true);
    contractsApi
      .fetchPendingBidsForEnterprise()
      .then(setBids)
      .catch(() => setBids([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
  }, []);

  const projectGroups = useMemo(() => {
    const map = new Map<string, { title: string; tags: string[]; bids: contractsApi.PendingBidRow[] }>();
    for (const b of bids) {
      const g = map.get(b.projectId);
      if (g) g.bids.push(b);
      else map.set(b.projectId, { title: b.projectTitle, tags: b.projectTags, bids: [b] });
    }
    return [...map.entries()];
  }, [bids]);

  async function handleAward(bidId: string, studentName: string, projectTitle: string) {
    if (
      !window.confirm(
        `Award "${projectTitle}" to ${studentName}? This creates the contract and declines all other bids on this project.`,
      )
    ) {
      return;
    }
    setBusyId(bidId);
    try {
      await contractsApi.awardBid(bidId);
      loadRealContractForCurrentUser();
      refresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to award bid");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return null;
  if (bids.length === 0) return null;

  return (
    <Card style={{ padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>
        Bids Received
      </div>
      <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#64748B" }}>
        Award a bid to start the contract, or rank applicants by resume fit first — this declines the
        other bids on that project once you award one.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {projectGroups.map(([projectId, group]) => (
          <div key={projectId} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#334155" }}>{group.title}</div>
              {group.bids.length >= 1 && (
                <button
                  onClick={() => setRankingProject({ id: projectId, title: group.title, tags: group.tags })}
                  style={{
                    padding: "5px 10px",
                    borderRadius: 6,
                    border: "1px solid #BFDBFE",
                    background: "#EFF6FF",
                    color: "#2563EB",
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                    whiteSpace: "nowrap",
                  }}
                >
                  Rank Applicants
                </button>
              )}
            </div>
            {group.bids.map((b) => (
              <div
                key={b.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  padding: "10px 14px",
                  border: "1px solid #E2E8F0",
                  borderRadius: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{b.studentName}</div>
                  <div style={{ fontSize: 12, color: "#64748B" }}>
                    {formatPeso(b.amount)} · {b.placedAt}
                  </div>
                </div>
                <button
                  disabled={busyId === b.id}
                  onClick={() => handleAward(b.id, b.studentName, b.projectTitle)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: "#2563EB",
                    color: "#fff",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: busyId === b.id ? "default" : "pointer",
                    fontFamily: "Inter, sans-serif",
                    flexShrink: 0,
                  }}
                >
                  {busyId === b.id ? "Awarding…" : "Award Bid"}
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>

      {rankingProject && (
        <Suspense fallback={null}>
          <ApplicantRankingPanel
            projectId={rankingProject.id}
            projectTitle={rankingProject.title}
            projectTags={rankingProject.tags}
            onClose={() => setRankingProject(null)}
          />
        </Suspense>
      )}
    </Card>
  );
}

function ClientOverview({ isMobile, onNavigate }: { isMobile: boolean; onNavigate: (id: string) => void }) {
  // Error handling: useProjectStore may be empty during reset — fallback to safe defaults
  // Performance: derived counts memoized inline — O(4) small array, cheap
  const project = useProjectStore();
  const client = useClientProfile();
  // Edge: guard against corrupted project.phases being non-array
  const phases = Array.isArray(project?.phases) ? project.phases : [];
  const verified = phases.filter((p) => p.status === "completed").length;
  const total = phases.length || 1;
  const pct = Math.round((verified / total) * 100);
  // Edge: remaining could go negative if overpaid — clamp to 0
  const remaining = Math.max(0, (project?.totalBudget ?? 0) - (project?.paidToDate ?? 0));
  const needsReview = phases.filter((p) => p.status === "in_review").length;
  const needsAttention = phases.filter((p) => p.status === "disputed").length;
  const hasRealContractForBanner = !getCachedAuthProfile() || isUsingRealContract();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1 style={{ margin: "0 0 6px", fontSize: isMobile ? 22 : 26, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.03em" }}>Client Dashboard</h1>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
          {getCachedAuthProfile()?.role === "admin"
            ? "Reviewing enterprise activity as Regional Administrator"
            : [client.business, client.barangay, client.permit].filter(Boolean).join(" · ")}
        </p>
      </div>
      {hasRealContractForBanner && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 16px",
            borderRadius: 10,
            background: needsAttention > 0 ? "#FEF2F2" : needsReview > 0 ? "#FFFBEB" : "#F0FDF4",
            border: `1px solid ${needsAttention > 0 ? "#FECACA" : needsReview > 0 ? "#FDE68A" : "#BBF7D0"}`,
            color: needsAttention > 0 ? "#B91C1C" : needsReview > 0 ? "#92400E" : "#166534",
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          <span>{needsAttention > 0 ? "⚠" : needsReview > 0 ? "📝" : "✅"}</span>
          <span>
            {needsAttention > 0
              ? `${needsAttention} milestone${needsAttention > 1 ? "s need" : " needs"} your attention — a change was requested.`
              : needsReview > 0
                ? `You have ${needsReview} milestone${needsReview > 1 ? "s" : ""} waiting for your review.`
                : "Nothing needs your attention right now."}
          </span>
        </div>
      )}
      <BidsReceivedPanel />
      {/* Contract/budget/activity cards show real data only — hidden for a
          real enterprise user with no real contract, instead of the demo
          seed project (same class of bug as the sidebar/header chips). */}
      {!getCachedAuthProfile() || isUsingRealContract() ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 1fr", gap: 16 }}>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>Active Contract</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>{project.project}</div>
              <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>{project.client} · Due {project.deadline} ({daysLeftText(project.daysLeft)})</div>
              <span style={{ display: "inline-flex", marginTop: 10, fontSize: 11, color: "#94A3B8" }}>Pay as milestones are completed</span>
            </Card>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>Budget</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0F172A" }}>{formatPeso(project.totalBudget)}</div>
              <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>Paid {formatPeso(project.paidToDate)} · Remaining {formatPeso(remaining)}</div>
              <div style={{ marginTop: 12, height: 6, background: "#E2E8F0", borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${Math.round((project.paidToDate / project.totalBudget) * 100)}%`, height: "100%", background: "#2563EB", borderRadius: 3 }} /></div>
            </Card>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>Milestone Progress</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0F172A" }}>{verified}/{total} · {pct}%</div>
              <div style={{ marginTop: 12, height: 6, background: "#E2E8F0", borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "#16A34A", borderRadius: 3 }} /></div>
              <div style={{ fontSize: 11, color: "#64748B", marginTop: 6 }}>Started {project.started} · {project.platform}</div>
            </Card>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 12 }}>Recent Activity</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {project.notifications.slice(0, 3).map((n) => (
                  <div key={n.id} style={{ padding: "8px 10px", background: n.type === "success" ? "#F0FDF4" : n.type === "warning" ? "#FFFBEB" : "#EFF6FF", border: `1px solid ${n.type === "success" ? "#BBF7D0" : n.type === "warning" ? "#FDE68A" : "#BFDBFE"}`, borderRadius: 8, fontSize: 12, color: "#334155" }}>{n.text}</div>
                ))}
              </div>
            </Card>
            <Card style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>Quick Actions</div>
              <button onClick={() => onNavigate("specform")} style={{ padding: "10px 16px", borderRadius: 8, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "Inter, sans-serif", display: "inline-flex", alignItems: "center", gap: 8, justifyContent: "center" }}><IconMarket size={16}/> Post a Project</button>
              <button onClick={() => onNavigate("contracts")} style={{ padding: "10px 16px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: "#fff", color: "#475569", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>View Contract</button>
            </Card>
          </div>
        </>
      ) : (
        <Card style={{ padding: 0 }}>
          <EmptyState icon={<IconKanban size={20} />} message="No active contract yet. Award a bid on one of your postings to start tracking it here." />
        </Card>
      )}
    </div>
  );
}

// Every flagged/disputed milestone across all of this client's projects,
// in one place — Milestone Tracking only ever shows one contract at a time.
function DisputesPage({ onSelectContract }: { onSelectContract?: (contractId: string) => void }) {
  const [rows, setRows] = useState<contractsApi.DisputedPhaseRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    contractsApi
      .fetchMyDisputedPhases()
      .then((r) => {
        if (!cancelled) setRows(r);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, flex: 1, minWidth: 0 }}>
      <div>
        <h1 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.03em" }}>Disputes</h1>
        <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>Every milestone across your projects that's been flagged for changes, in one place.</p>
      </div>
      <Card style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 20, fontSize: 13, color: "#64748B" }}>Loading…</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<IconBell size={20} />} message="Nothing flagged right now. Disputed milestones across your projects will show up here." />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ background: "#F8FAFC" }}>{["Project", "Milestone", "Reason", ""].map((h) => (<th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1px solid #E2E8F0", whiteSpace: "nowrap" }}>{h}</th>))}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.contractId}-${r.phaseNumber}-${i}`} style={{ borderBottom: "1px solid #F1F5F9" }}>
                    <td style={{ padding: "14px 16px", fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>{r.projectTitle}</td>
                    <td style={{ padding: "14px 16px", color: "#475569", whiteSpace: "nowrap" }}>Milestone {r.phaseNumber}: {r.title}</td>
                    <td style={{ padding: "14px 16px", color: "#64748B" }}>{r.reason || "—"}</td>
                    <td style={{ padding: "14px 16px", whiteSpace: "nowrap" }}>
                      <button
                        onClick={() => onSelectContract?.(r.contractId)}
                        style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #BFDBFE", background: "#EFF6FF", color: "#2563EB", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function ProjectContractsView({ onPostProject, onSelectContract, isMobile }: { onPostProject: () => void; onSelectContract?: (contractId: string) => void; isMobile?: boolean }) {
  // Error handling: guard against empty project during reset
  const project = useProjectStore();
  const safeProject = project ?? { project: "—", client: "—", totalBudget: 0, started: "—" } as unknown as typeof project;
  // A real signed-in user only ever sees their own real contract (or none —
  // never the fabricated demo history below, which previously showed for
  // every real account regardless of whether it had any contract at all).
  const isReal = !!getCachedAuthProfile();

  // Every project the enterprise has posted — not just ones that already
  // have an awarded contract, which previously made a freshly published
  // project (with no bids yet) invisible here.
  const [posted, setPosted] = useState<PostedProject[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [archiveModal, setArchiveModal] = useState<{ id: string; title: string } | null>(null);
  const [forfeitModal, setForfeitModal] = useState<{ id: string; contractId: string; title: string; reason: string } | null>(null);
  const refreshPosted = useCallback(() => {
    if (!isReal) return;
    fetchMyPostedProjects().then(setPosted).catch(() => {});
  }, [isReal]);
  useEffect(() => {
    refreshPosted();
  }, [refreshPosted]);

  // Project -> awarded contract id, so a row for an Awarded project can jump
  // straight to its Milestone Tracking instead of doing nothing on click.
  const contractSummaries = useContractSummaries();
  const contractIdByProject = new Map(contractSummaries.map((c) => [c.projectId, c.id]));
  const forfeitStatusByProject = new Map(contractSummaries.map((c) => [c.projectId, c.forfeitStatus]));

  async function runAction(id: string, action: () => Promise<void>) {
    setBusyId(id);
    try {
      await action();
      refreshPosted();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  const contracts = isReal
    ? posted.map((p) => ({
        id: p.id,
        title: p.title,
        client: safeProject.client,
        status: p.status === "Open" ? "Open" : p.status === "Awarded" ? "Active" : "Closed",
        budget: p.budget,
        date: p.postedAt,
        bidCount: p.bidCount,
        contractId: contractIdByProject.get(p.id),
        forfeitStatus: forfeitStatusByProject.get(p.id) ?? "none",
      }))
    : [
        { id: "c1", title: safeProject.project, client: safeProject.client, status: "Active", budget: formatPeso(safeProject.totalBudget), date: safeProject.started, bidCount: 0, contractId: undefined as string | undefined, forfeitStatus: "none" as const },
        { id: "c2", title: "Retail POS & Inventory System", client: "CityMall Tagum", status: "Completed", budget: "₱32,000", date: "Jul 2025", bidCount: 0, contractId: undefined as string | undefined, forfeitStatus: "none" as const },
        { id: "c3", title: "Harvest Yield Analytics", client: "Mindanao Agri Holdings", status: "Pending Review", budget: "₱18,000", date: "Aug 2025", bidCount: 0, contractId: undefined as string | undefined, forfeitStatus: "none" as const },
      ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: "0 0 6px", fontSize: isMobile ? 22 : 26, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.03em" }}>Project Contracts</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>Manage your posted projects and awarded contracts.</p>
        </div>
        <button onClick={onPostProject} style={{ padding: "10px 16px", borderRadius: 8, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "Inter, sans-serif", display: "inline-flex", alignItems: "center", gap: 7 }}><IconMarket size={16}/> Post a Project</button>
      </div>
      {isReal && <BidsReceivedPanel />}
      <Card style={{ overflow: "hidden" }}>
        {contracts.length === 0 ? (
          <EmptyState icon={<IconMarket size={20} />} message="No projects yet. Post a project to see it here." />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ background: "#F8FAFC" }}>{["Project", "Client", "Date", "Status", "Budget", "Bids", "Actions"].map((h) => (<th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1px solid #E2E8F0", whiteSpace: "nowrap" }}>{h}</th>))}</tr></thead>
              <tbody>
                {contracts.map((c) => {
                  const isBusy = busyId === c.id;
                  return (
                  <tr
                    key={c.id}
                    onClick={c.contractId ? () => onSelectContract?.(c.contractId!) : undefined}
                    style={{ borderBottom: "1px solid #F1F5F9", cursor: c.contractId ? "pointer" : "default" }}
                    title={c.contractId ? "Open this project's Milestone Tracking" : undefined}
                  >
                    <td style={{ padding: "14px 16px", fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>{c.title}</td>
                    <td style={{ padding: "14px 16px", color: "#475569", whiteSpace: "nowrap" }}>{c.client}</td>
                    <td style={{ padding: "14px 16px", color: "#64748B", whiteSpace: "nowrap" }}>{c.date}</td>
                    <td style={{ padding: "14px 16px" }}><StatusPill status={c.status} /></td>
                    <td style={{ padding: "14px 16px", color: "#0F172A", fontWeight: 600, whiteSpace: "nowrap" }}>{c.budget}</td>
                    <td style={{ padding: "14px 16px", color: "#475569" }}>{c.bidCount}</td>
                    <td style={{ padding: "14px 16px", whiteSpace: "nowrap" }} onClick={(e) => e.stopPropagation()}>
                      {isReal && c.status === "Closed" && (
                        <button
                          disabled={isBusy}
                          onClick={() => setArchiveModal({ id: c.id, title: c.title })}
                          style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", color: "#64748B", fontSize: 12, fontWeight: 700, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                        >
                          Archive
                        </button>
                      )}
                      {isReal && c.status === "Active" && c.contractId && c.forfeitStatus === "none" && (
                        <button
                          disabled={isBusy}
                          onClick={() => setForfeitModal({ id: c.id, contractId: c.contractId!, title: c.title, reason: "" })}
                          style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", color: "#DC2626", fontSize: 12, fontWeight: 600, cursor: isBusy ? "default" : "pointer", fontFamily: "Inter, sans-serif" }}
                        >
                          Forfeit
                        </button>
                      )}
                      {c.forfeitStatus === "requested" && (
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#D97706" }}>Forfeit Pending</span>
                      )}
                      {c.forfeitStatus === "approved" && (
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#DC2626" }}>Forfeited</span>
                      )}
                      {c.forfeitStatus === "denied" && (
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#64748B" }}>Forfeit Denied</span>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ConfirmModal
        open={!!archiveModal}
        title="Archive Project"
        message={`Archive "${archiveModal?.title}"? It will be hidden from this list and can be restored by an admin.`}
        confirmLabel="Archive"
        danger
        onCancel={() => setArchiveModal(null)}
        onConfirm={() => {
          if (!archiveModal) return;
          const { id } = archiveModal;
          setArchiveModal(null);
          runAction(id, () => archiveProject(id));
        }}
      />
      <ConfirmModal
        open={!!forfeitModal}
        title="Forfeit Project"
        message={`Why are you forfeiting "${forfeitModal?.title}"? This is sent to a PSITS admin for confirmation.`}
        confirmLabel="Send Forfeit Request"
        danger
        textInput={{
          value: forfeitModal?.reason ?? "",
          onChange: (v) => setForfeitModal((m) => (m ? { ...m, reason: v } : m)),
          placeholder: "Reason for forfeiting this project...",
        }}
        onCancel={() => setForfeitModal(null)}
        onConfirm={() => {
          if (!forfeitModal || !forfeitModal.reason.trim()) return;
          const { id, contractId, reason } = forfeitModal;
          setForfeitModal(null);
          runAction(id, () => contractsApi.requestForfeit(contractId, reason.trim()));
        }}
      />
    </div>
  );
}

function NewMessageModal({
  onClose,
  onStart,
}: {
  onClose: () => void;
  onStart: (profileId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MessageableProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      searchMessageableProfiles(query)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);

  const roleLabel: Record<string, string> = { student: "Student", enterprise: "Enterprise", admin: "Admin" };

  return (
    <div
      ref={overlayRef}
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.48)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 420,
          maxHeight: "70vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0px 8px 24px rgba(0,0,0,0.16)",
        }}
      >
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 10 }}>
            New Message
          </div>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your contacts…"
            style={{
              width: "100%",
              padding: "9px 12px",
              border: "1px solid #E2E8F0",
              borderRadius: 8,
              fontFamily: "Inter, sans-serif",
              fontSize: 13,
              color: "#334155",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        <div style={{ overflowY: "auto", flex: 1 }}>
          {loading ? (
            <EmptyState variant="loading" message="Searching…" />
          ) : results.length === 0 ? (
            <EmptyState
              message={
                query.trim()
                  ? "No contacts match that name."
                  : "Your contacts appear here once you've exchanged bids. Students can also message a business from its marketplace listing."
              }
            />
          ) : (
            results.map((p) => (
              <button
                key={p.id}
                onClick={() => onStart(p.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 20px",
                  border: "none",
                  background: "#fff",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: "Inter, sans-serif",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#F8FAFC")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    flexShrink: 0,
                    background: "#EFF6FF",
                    border: "1px solid #BFDBFE",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#1D4ED8",
                  }}
                >
                  <AvatarContent kind={p.role === "enterprise" ? "business" : "person"} url={p.avatarUrl} size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{p.name}</div>
                  <div style={{ fontSize: 11.5, color: "#94A3B8" }}>{roleLabel[p.role] ?? p.role}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Contract Activity Log (Enterprise Client) ──────────────────────────────
// A per-contract audit trail for the business owner. Reuses the same
// phase/comment data already loaded for Milestone Tracking — no new table,
// no new RLS: the admin-only `audit_log` table has no contract_id and is
// readable by admins alone, so scoping *that* log per-contract would need a
// migration and a new policy. This derives an equivalent timeline client-side
// instead, rendered with the existing AuditTable component.
function ContractActivityLog({ isMobile, onBack }: { isMobile: boolean; onBack: () => void }) {
  const project = useProjectStore();

  const rows: AuditLogRow[] = useMemo(() => {
    const events: AuditLogRow[] = [];
    for (const phase of project.phases) {
      if (phase.submittedAt) {
        events.push({
          id: `${phase.number}-submitted`,
          ts: phase.submittedAt,
          event: `Milestone ${phase.number} Submitted for Review`,
          role: "Student Developer",
          user: project.developer,
          status: "info",
        });
      }
      for (const c of phase.comments) {
        events.push({
          id: c.id,
          ts: c.time,
          event:
            c.role === "admin"
              ? `Milestone ${phase.number} — Moderator Note`
              : c.role === "client"
                ? `Milestone ${phase.number} — Client Feedback`
                : `Milestone ${phase.number} — Developer Update`,
          role: c.role === "admin" ? "PSITS Moderator" : c.role === "client" ? "Enterprise Client" : "Student Developer",
          user: c.author,
          status: c.role === "admin" ? "warning" : "info",
        });
      }
      if (phase.status === "disputed" && phase.revisionReason) {
        events.push({
          id: `${phase.number}-disputed`,
          ts: phase.submittedAt ?? "—",
          event: `Milestone ${phase.number} Disputed: ${phase.revisionReason}`,
          role: "Enterprise Client",
          user: project.client,
          status: "warning",
        });
      }
      if (phase.approvedAt) {
        events.push({
          id: `${phase.number}-approved`,
          ts: phase.approvedAt,
          event: `Milestone ${phase.number} Verified${phase.score ? ` — Score ${phase.score}/5` : ""}`,
          role: "Enterprise Client",
          user: project.client,
          status: "success",
        });
      }
    }
    return events.reverse();
  }, [project]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: "0 0 6px", fontSize: isMobile ? 20 : 24, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em" }}>
            Activity History
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
            Every submission, comment, change request, and approval on {project.project}, in order.
          </p>
        </div>
        <button
          onClick={onBack}
          style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: "#fff", color: "#475569", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}
        >
          Back
        </button>
      </div>
      <Card style={{ overflow: "hidden", padding: 0 }}>
        {rows.length === 0 ? (
          <EmptyState icon={<IconLogs size={20} />} message="No activity yet. Submissions, comments, and milestone decisions will show up here." />
        ) : (
          <AuditTable rows={rows} />
        )}
      </Card>
    </div>
  );
}

function MessagesView({
  isMobile = false,
  initialConversationId = null,
}: {
  isMobile?: boolean;
  initialConversationId?: string | null;
}) {
  const { conversations, loading: conversationsLoading, refresh: refreshConversations } = useConversations();
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  // Mobile: list and thread are two views of the same panel, not a fixed
  // split — picking a conversation shows the thread; Back returns to the
  // list. Desktop keeps the always-visible side-by-side layout.
  const showThread = !isMobile || activeId !== null;
  const showList = !isMobile || activeId === null;
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);

  const { messages, loading: messagesLoading, refresh: refreshMessages } = useMessages(activeId);

  useEffect(() => {
    if (activeId) markConversationRead(activeId).then(refreshConversations).catch(() => {});
  }, [activeId, refreshConversations]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const active = conversations.find((c) => c.id === activeId) ?? null;

  async function handleSend() {
    const trimmed = draft.trim();
    if (!trimmed || !activeId) return;
    setSendError(null);
    try {
      await sendMessage(activeId, trimmed);
      setDraft("");
      refreshMessages();
      refreshConversations();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Failed to send — please retry");
    }
  }

  async function handleStartConversation(profileId: string) {
    try {
      const convId = await startConversationWith(profileId);
      setShowNewMessage(false);
      setActiveId(convId);
      refreshConversations();
    } catch {
      setShowNewMessage(false);
    }
  }

  const roleLabel: Record<string, string> = { student: "Student", enterprise: "Enterprise", admin: "Admin" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {showNewMessage && (
        <NewMessageModal onClose={() => setShowNewMessage(false)} onStart={handleStartConversation} />
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#0F172A" }}>Messages</h1>
        <button
          onClick={() => setShowNewMessage(true)}
          style={{
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            background: "#2563EB",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: "Inter, sans-serif",
          }}
        >
          New Message
        </button>
      </div>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", height: isMobile ? "max(420px, calc(100dvh - 190px))" : 560 }}>
          {/* Conversation list */}
          {showList && (
          <div style={{ width: isMobile ? "100%" : 260, flexShrink: 0, borderRight: isMobile ? "none" : "1px solid #F1F5F9", overflowY: "auto" }}>
            {conversationsLoading ? (
              <EmptyState variant="loading" message="Loading…" />
            ) : conversations.length === 0 ? (
              <div style={{ padding: 24 }}>
                <EmptyState icon={<IconMessages size={20} />} message="No conversations yet. Use Message Owner on a marketplace listing, or New Message to reach your contacts. For help from PSITS moderators, use the Help button." />
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 16px",
                    border: "none",
                    borderBottom: "1px solid #F8FAFC",
                    background: c.id === activeId ? "#EFF6FF" : "#fff",
                    cursor: "pointer",
                    textAlign: "left",
                    fontFamily: "Inter, sans-serif",
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      flexShrink: 0,
                      background: "#EFF6FF",
                      border: "1px solid #BFDBFE",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#1D4ED8",
                    }}
                  >
                    <AvatarContent kind={c.otherRole === "enterprise" ? "business" : "person"} url={c.otherAvatarUrl} size={19} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: isMobile ? 14 : 13,
                          fontWeight: c.unreadCount > 0 ? 700 : 600,
                          color: "#0F172A",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.otherName}
                      </span>
                      {c.unreadCount > 0 && (
                        <span
                          style={{
                            background: "#2563EB",
                            color: "#fff",
                            fontSize: 10,
                            fontWeight: 700,
                            borderRadius: 99,
                            padding: "1px 6px",
                            flexShrink: 0,
                          }}
                        >
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "#94A3B8",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {c.lastMessagePreview}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
          )}

          {/* Active thread */}
          {showThread && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            {!active ? (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <EmptyState icon={<IconMessages size={20} />} message="Select a conversation, or start a new one." />
              </div>
            ) : (
              <>
                <div
                  style={{
                    padding: "14px 20px",
                    borderBottom: "1px solid #F1F5F9",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  {isMobile && (
                    <button
                      onClick={() => setActiveId(null)}
                      aria-label="Back to conversations"
                      style={{ border: "none", background: "transparent", padding: 4, marginRight: 2, cursor: "pointer", color: "#475569", display: "flex", alignItems: "center" }}
                    >
                      <IconChevron size={16} dir="left" />
                    </button>
                  )}
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      background: "#EFF6FF",
                      border: "1px solid #BFDBFE",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#1D4ED8",
                    }}
                  >
                    <AvatarContent kind={active.otherRole === "enterprise" ? "business" : "person"} url={active.otherAvatarUrl} size={17} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A" }}>{active.otherName}</div>
                    <div style={{ fontSize: 11, color: "#94A3B8" }}>{roleLabel[active.otherRole] ?? active.otherRole}</div>
                  </div>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
                  {messagesLoading ? (
                    <EmptyState variant="loading" message="Loading…" />
                  ) : messages.length === 0 ? (
                    <EmptyState icon={<IconMessages size={20} />} message="No messages yet. Say hello." />
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          display: "flex",
                          justifyContent: m.isMine ? "flex-end" : "flex-start",
                        }}
                      >
                        <div style={{ maxWidth: "70%" }}>
                          <div
                            style={{
                              padding: "9px 13px",
                              borderRadius: 14,
                              background: m.isMine ? "#2563EB" : "#F1F5F9",
                              color: m.isMine ? "#fff" : "#0F172A",
                              fontSize: 13.5,
                              lineHeight: 1.5,
                            }}
                          >
                            {m.body}
                          </div>
                          <div
                            style={{
                              fontSize: 10.5,
                              color: "#94A3B8",
                              marginTop: 3,
                              textAlign: m.isMine ? "right" : "left",
                            }}
                          >
                            {m.time}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={feedEndRef} />
                </div>
                {sendError && (
                  <div
                    role="alert"
                    style={{
                      margin: "0 20px 10px",
                      padding: "8px 12px",
                      background: "#FEF2F2",
                      border: "1px solid #FECACA",
                      borderRadius: 8,
                      color: "#DC2626",
                      fontSize: 12,
                    }}
                  >
                    {sendError}
                  </div>
                )}
                <div style={{ padding: 16, borderTop: "1px solid #F1F5F9", display: "flex", gap: 8 }}>
                  <input
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      if (sendError) setSendError(null);
                    }}
                    placeholder="Type a message…"
                    style={{
                      flex: 1,
                      padding: "10px 12px",
                      border: "1px solid #E2E8F0",
                      borderRadius: 8,
                      fontFamily: "Inter, sans-serif",
                      fontSize: 13,
                      outline: "none",
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSend();
                    }}
                  />
                  <button
                    onClick={handleSend}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 8,
                      border: "none",
                      background: "#2563EB",
                      color: "#fff",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "Inter, sans-serif",
                    }}
                  >
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
          )}
        </div>
      </Card>
    </div>
  );
}

// Upload / remove the signed-in user's photo (business logo for enterprises).
// Shared by the Settings field and the profile photo viewer; avatar.ts makes
// every avatar on screen update as soon as it changes.
function useProfilePhotoActions(isBusiness: boolean) {
  const url = useMyAvatarUrl();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const noun = isBusiness ? "logo" : "photo";

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Please choose an image file (JPG or PNG).");
    if (file.size > 20 * 1024 * 1024) return setError("Please choose an image under 20 MB.");
    setBusy(true);
    try {
      await setMyAvatarUrl(await uploadVerificationDocument(file, isBusiness ? "business_logos" : "profile_photos"));
    } catch (e) {
      setError(e instanceof Error ? e.message : `Could not upload the ${noun} — please retry.`);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      aria-label={`Upload ${isBusiness ? "business logo" : "profile photo"}`}
      onChange={(e) => onPick(e.target.files?.[0])}
      style={{ display: "none" }}
    />
  );

  return {
    url,
    busy,
    error,
    fileInput,
    choose: () => inputRef.current?.click(),
    remove: () => {
      setError(null);
      setMyAvatarUrl(null).catch(() => setError(`Could not remove the ${noun} — please retry.`));
    },
    uploadLabel: `${url ? "Change" : "Upload"} ${isBusiness ? "Logo" : "Photo"}`,
  };
}

function ProfilePhotoField({ isBusiness }: { isBusiness: boolean }) {
  const photo = useProfilePhotoActions(isBusiness);

  const linkButton: React.CSSProperties = {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1.5px solid #E2E8F0",
    background: "#fff",
    color: "#475569",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: photo.busy ? "default" : "pointer",
    fontFamily: "Inter, sans-serif",
  };

  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
        {isBusiness ? "Business Logo" : "Profile Photo"}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: isBusiness ? 12 : "50%",
            flexShrink: 0,
            background: "#EFF6FF",
            border: "1px solid #BFDBFE",
            color: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <AvatarContent kind={isBusiness ? "business" : "person"} url={photo.url} size={30} />
        </div>
        {photo.fileInput}
        <button type="button" disabled={photo.busy} onClick={photo.choose} style={linkButton}>
          {photo.busy ? "Uploading…" : photo.uploadLabel}
        </button>
        {photo.url && !photo.busy && (
          <button type="button" onClick={photo.remove} style={{ ...linkButton, color: "#B91C1C" }}>
            Remove
          </button>
        )}
      </div>
      <div style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 6 }}>
        {isBusiness
          ? "Shown on your project listings and in messages. JPG or PNG, up to 20 MB."
          : "Shown on your profile and in messages. JPG or PNG, up to 20 MB."}
      </div>
      {photo.error && <div role="alert" style={{ fontSize: 12, color: "#B91C1C", marginTop: 4 }}>{photo.error}</div>}
    </div>
  );
}

// Facebook-style viewer: the current photo (or default icon) at full size,
// with upload / replace / remove beside it — below it on phones.
function ProfilePhotoViewer({
  name,
  isBusiness,
  isMobile,
  onClose,
}: {
  name: string;
  isBusiness: boolean;
  isMobile: boolean;
  onClose: () => void;
}) {
  const photo = useProfilePhotoActions(isBusiness);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);

  const action: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 8,
    border: "1.5px solid #E2E8F0",
    background: "#fff",
    color: "#0F172A",
    fontSize: 13.5,
    fontWeight: 600,
    cursor: photo.busy ? "default" : "pointer",
    fontFamily: "Inter, sans-serif",
    textAlign: "left",
  };
  const stage = isMobile ? "min(78vw, 340px)" : "min(56vh, 520px, calc(100vw - 340px))";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} ${isBusiness ? "logo" : "profile photo"}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        background: "rgba(15,23,42,0.88)",
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        alignItems: "center",
        justifyContent: "center",
        gap: isMobile ? 20 : 32,
        padding: 20,
        overflowY: "auto",
      }}
    >
      <div
        style={{
          width: stage,
          height: stage,
          flexShrink: 0,
          borderRadius: isBusiness ? 24 : "50%",
          overflow: "hidden",
          background: "linear-gradient(135deg, #93C5FD 0%, #1D4ED8 60%, #93C5FD 100%)",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 12px 40px rgba(0,0,0,0.4)",
        }}
      >
        <AvatarContent kind={isBusiness ? "business" : "person"} url={photo.url} size={isMobile ? 150 : 230} />
      </div>

      <div
        style={{
          width: isMobile ? "min(78vw, 340px)" : 260,
          background: "#fff",
          borderRadius: 14,
          padding: 18,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          fontFamily: "Inter, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", overflowWrap: "anywhere" }}>{name}</div>
            <div style={{ fontSize: 12.5, color: "#64748B" }}>
              {photo.url ? (isBusiness ? "Business logo" : "Profile photo") : "No photo yet — showing the default"}
            </div>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", fontSize: 22, lineHeight: 1 }}
          >
            ×
          </button>
        </div>
        {photo.fileInput}
        <button
          type="button"
          disabled={photo.busy}
          onClick={photo.choose}
          style={{ ...action, background: "#2563EB", color: "#fff", border: "none" }}
        >
          {photo.busy ? "Uploading…" : photo.uploadLabel}
        </button>
        {photo.url && !photo.busy && (
          <button type="button" onClick={photo.remove} style={{ ...action, color: "#B91C1C" }}>
            Remove {isBusiness ? "Logo" : "Photo"}
          </button>
        )}
        <div style={{ fontSize: 11.5, color: "#94A3B8" }}>JPG or PNG, up to 20 MB.</div>
        {photo.error && <div role="alert" style={{ fontSize: 12, color: "#B91C1C" }}>{photo.error}</div>}
      </div>
    </div>
  );
}

function SettingsView() {
  const client = useClientProfile();
  const dev = useDevProfile();
  const isEnterprise = getCachedAuthProfile()?.role === "enterprise";

  const [nameInput, setNameInput] = useState(isEnterprise ? client.name : dev.name);
  const [businessInput, setBusinessInput] = useState(client.business);
  const [barangayInput, setBarangayInput] = useState(client.barangay);
  const [schoolInput, setSchoolInput] = useState(dev.school);
  const [chapterInput, setChapterInput] = useState(dev.chapter);
  const [titleInput, setTitleInput] = useState(dev.title);
  const [detailsSaved, setDetailsSaved] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 12px",
    border: "1px solid #E2E8F0",
    borderRadius: 8,
    fontFamily: "Inter, sans-serif",
    fontSize: 13,
    color: "#334155",
    boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    color: "#334155",
    marginBottom: 6,
    display: "block",
  };

  const saveDetails = () => {
    if (isEnterprise) {
      updateClientIdentity({ name: nameInput, business: businessInput, barangay: barangayInput });
    } else {
      updateDevIdentity({ name: nameInput, school: schoolInput, chapter: chapterInput, title: titleInput });
    }
    setDetailsSaved(true);
    setTimeout(() => setDetailsSaved(false), 2500);
  };

  const savePassword = async () => {
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords don't match.");
      return;
    }
    setPasswordSaving(true);
    try {
      await changePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 2500);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 520 }}>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#0F172A" }}>Settings</h1>

      <Card style={{ padding: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>
          Profile Details
        </div>
        <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "#94A3B8" }}>
          {isEnterprise
            ? "Your business details, shown to student developers on your listings."
            : "Your identity, shown on your developer profile."}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <ProfilePhotoField isBusiness={isEnterprise} />
          <div>
            <label style={labelStyle}>Full Name</label>
            <input style={inputStyle} value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
          </div>
          {isEnterprise ? (
            <>
              <div>
                <label style={labelStyle}>Business / Organization Name</label>
                <input
                  style={inputStyle}
                  value={businessInput}
                  onChange={(e) => setBusinessInput(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Barangay</label>
                <SelectInput
                  value={barangayInput}
                  onChange={setBarangayInput}
                  options={BARANGAYS}
                  placeholder="Select your barangay / zone…"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label style={labelStyle}>School</label>
                <input style={inputStyle} value={schoolInput} onChange={(e) => setSchoolInput(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>PSITS Chapter</label>
                <input
                  style={inputStyle}
                  value={chapterInput}
                  onChange={(e) => setChapterInput(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Title / Course</label>
                <input style={inputStyle} value={titleInput} onChange={(e) => setTitleInput(e.target.value)} />
              </div>
            </>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              onClick={saveDetails}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: "none",
                background: "#2563EB",
                color: "#fff",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "Inter, sans-serif",
              }}
            >
              Save Changes
            </button>
            {detailsSaved && (
              <span style={{ fontSize: 12.5, color: "#16A34A", fontWeight: 600 }}>Saved</span>
            )}
          </div>
        </div>
      </Card>

      <Card style={{ padding: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>
          Change Password
        </div>
        <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "#94A3B8" }}>Minimum 8 characters.</p>
        {passwordError && (
          <div
            style={{
              marginBottom: 12,
              padding: "8px 12px",
              background: "#FEF2F2",
              border: "1px solid #FECACA",
              borderRadius: 8,
              color: "#DC2626",
              fontSize: 12,
            }}
          >
            {passwordError}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={labelStyle}>New Password</label>
            <input
              type="password"
              style={inputStyle}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Confirm New Password</label>
            <input
              type="password"
              style={inputStyle}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              onClick={savePassword}
              disabled={passwordSaving}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: "none",
                background: "#2563EB",
                color: "#fff",
                fontSize: 13,
                fontWeight: 700,
                cursor: passwordSaving ? "default" : "pointer",
                fontFamily: "Inter, sans-serif",
                opacity: passwordSaving ? 0.7 : 1,
              }}
            >
              {passwordSaving ? "Updating…" : "Update Password"}
            </button>
            {passwordSaved && (
              <span style={{ fontSize: 12.5, color: "#16A34A", fontWeight: 600 }}>
                Password updated
              </span>
            )}
          </div>
        </div>
      </Card>

      {!isEnterprise && (
        <Card style={{ padding: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 12 }}>
            Availability
          </div>
          <button
            onClick={() => setAvailability(!dev.availability)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #E2E8F0",
              background: dev.availability ? "#F0FDF4" : "#fff",
              color: dev.availability ? "#16A34A" : "#64748B",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "Inter, sans-serif",
            }}
          >
            {dev.availability ? "Open to Work" : "Not Open to Work"}
          </button>
        </Card>
      )}
    </div>
  );
}

function MilestoneTrackingPage({
  isMobile,

  isTablet,

  collapsed,

  sidebarOpen,

  setSidebarOpen,

  onLogout,

  appRole,

  onAdminNav,
}: {
  isMobile: boolean;

  isTablet: boolean;

  collapsed: boolean;

  sidebarOpen: boolean;

  setSidebarOpen: (v: boolean) => void;

  onLogout?: () => void;

  appRole?: AppRole;

  onAdminNav?: (id: string) => void;
}) {
  const [clientNav, setClientNav] = useState("overview");

  // Off by default: a non-technical business owner doesn't need (or want)
  // a raw GitHub repo link to judge whether work is done — the plain-
  // language developer notes and live preview link already cover that.
  // Remembered per-browser so they don't have to re-toggle every visit.
  const [showDevDetails, setShowDevDetails] = useState(() => {
    try {
      return localStorage.getItem("startupmatch_show_dev_details") === "1";
    } catch {
      return false;
    }
  });
  const toggleDevDetails = () => {
    setShowDevDetails((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("startupmatch_show_dev_details", next ? "1" : "0");
      } catch {
        // ignore — best-effort persistence only
      }
      return next;
    });
  };

  const [disputeOpen, setDisputeOpen] = useState<number | null>(null);

  const [disputeNote, setDisputeNote] = useState("");

  const [feedbackMsg, setFeedbackMsg] = useState("");

  const [panelOpen, setPanelOpen] = useState(false);

  // The Feedback panel only exists in the milestone-tracking view below (the
  // one reached when clientNav isn't any of the other named tabs) — the
  // button lived in the shared topbar above every tab, so pressing it on
  // Overview/Messages/Settings/etc. flipped panelOpen with nothing on
  // screen to show for it.
  const onMilestoneTab = !["overview", "specform", "contracts", "auditlog", "messages", "settings"].includes(clientNav);

  const feedEndRef = useRef<HTMLDivElement>(null);

  const project = useProjectStore();

  // A real user with no real contract loaded must never see the demo seed
  // project's dispute/comment state (same mock-data-leak class fixed in
  // StudentSidebar, ClientOverview, and ProjectContractsView).
  const hasRealOrDemoProject = !getCachedAuthProfile() || isUsingRealContract();

  // The discussion panel below always centers on "the phase currently in
  // play" — the first not-yet-completed phase, or the last phase if every
  // phase is done.
  const discussionPhaseNumber =
    project.phases.find((p) => p.status !== "completed")?.number ??
    project.phases[project.phases.length - 1]?.number ??
    1;

  const clientStatus = (
    s: SprintPhaseStatus,
  ): "review" | "completed" | "disputed" | "upcoming" | "inprogress" => {
    if (s === "completed") return "completed";

    if (s === "disputed" || s === "revision") return "disputed";

    if (s === "in_review") return "review";

    // "active" means the developer's turn — unlocked but not submitted yet.
    // Previously lumped in with "review", which showed the client an Approve
    // button for work nobody had submitted. This never showed up before
    // because nothing ever set a phase to "active" until the sprint
    // auto-advance fix started doing it.
    if (s === "active") return "inprogress";

    return "upcoming";
  };

  const clientPhases = project.phases.map((p) => ({
    num: p.number,

    title: p.client.title,

    deadline: p.client.deadline,

    status: clientStatus(p.status),

    // The "client_*" columns these used to read are never written by any
    // submission path (submitPhase/resubmitPhase/updateRepoLink/etc. all
    // write dev_*) — they were permanently empty, so the client always saw
    // a stale/blank link no matter what the developer actually submitted.
    repoLink: p.dev.repoLink,

    prototypeLink: p.dev.prototypeLink,

    devNotes: p.dev.updates,

    submittedAt: p.submittedAt,

    approvedAt: p.approvedAt,

    daysOverdue: p.client.daysLeft < 0 ? Math.abs(p.client.daysLeft) : 2,
  }));

  const messages = hasRealOrDemoProject
    ? (project.phases.find((p) => p.number === discussionPhaseNumber)?.comments ?? [])
    : [];

  function handleApprove(number: number) {
    // A moderator can override-approve on the client's behalf — confirm
    // first, since this immediately releases real payment.
    if (
      appRole === "admin" &&
      !window.confirm(
        `Approve Milestone ${number} as PSITS Moderator? This immediately releases the payment to the student, on the enterprise client's behalf.`,
      )
    ) {
      return;
    }
    // Error handling: guard approvePhase throw (e.g., corrupted project)
    try {
      approvePhase(number);
    } catch {
      // fail silently — best practice for UI action, no blank screen
    }
  }

  function handleDispute(number: number) {
    if (
      appRole === "admin" &&
      !window.confirm(
        `File this dispute as PSITS Moderator on Milestone ${number}? The student will be notified it was flagged by a moderator, not the client.`,
      )
    ) {
      return;
    }
    // Error handling: disputePhase may throw on bad note — keep UI consistent
    try {
      disputePhase(number, disputeNote);
    } catch {
      // ignore
    } finally {
      setDisputeOpen(null);
      setDisputeNote("");
    }
  }

  function sendMessage() {
    // Edge: empty or whitespace-only message ignored — fail closed
    try {
      if (!feedbackMsg.trim()) return;
      addComment(discussionPhaseNumber, feedbackMsg, "client");
      setFeedbackMsg("");
      // Performance: smooth scroll is cheap, guarded for missing ref
      setTimeout(
        () => {
          try {
            feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
          } catch {
            // ignore
          }
        },
        80,
      );
    } catch {
      // Error handling: corrupted store — surface no inline error here (MessagesView has its own)
    }
  }

  const verified = clientPhases.filter((p) => p.status === "completed").length;

  const total = clientPhases.length;

  const activePhase = clientPhases.find((p) => p.status === "review");

  const hasDispute = hasRealOrDemoProject && clientPhases.some((p) => p.status === "disputed");

  const stacked = isMobile || isTablet;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#F8FAFC" }}>
      {/* Sidebar overlay on mobile */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",

            inset: 0,

            background: "rgba(0,0,0,0.35)",

            zIndex: 40,
          }}
        />
      )}
      {(isMobile ? sidebarOpen : true) && (
        <div
          style={
            isMobile
              ? { position: "fixed", left: 0, top: 0, bottom: 0, zIndex: 50 }
              : {}
          }
        >
          {appRole === "admin" ? (
            // Same AdminSidebar as every other admin page — a different
            // sidebar shape here (ClientSidebar's own tabs) read as the
            // page switching out from under the admin on click.
            <AdminSidebar
              active="milestone"
              onNav={(id) => {
                onAdminNav?.(id);

                setSidebarOpen(false);
              }}
              collapsed={collapsed}
            />
          ) : (
            <ClientSidebar
              active={clientNav}
              onNav={(id) => {
                setClientNav(id);

                setSidebarOpen(false);
              }}
              collapsed={collapsed}
            />
          )}
        </div>
      )}

      {/* Main content */}
      <div
        style={{
          flex: 1,

          minWidth: 0,

          display: "flex",

          flexDirection: "column",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            background: "#fff",

            borderBottom: "1px solid #E2E8F0",

            padding: isMobile ? "12px 16px" : "13px 28px",

            display: "flex",

            alignItems: "center",

            justifyContent: "space-between",

            position: "sticky",

            top: 0,

            zIndex: 30,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(true)}
                style={{
                  background: "none",

                  border: "none",

                  cursor: "pointer",

                  color: "#94A3B8",

                  lineHeight: 0,

                  padding: 4,
                }}
              >
                <IconMenu size={20} />
              </button>
            )}
            <div>
              {!isMobile && (
                <div
                  style={{
                    fontSize: 11,

                    color: "#94A3B8",

                    fontWeight: 600,

                    textTransform: "uppercase",

                    letterSpacing: "0.05em",
                  }}
                >
                  {appRole === "admin" ? "Regional Admin Dashboard" : "Enterprise Client Portal"}
                </div>
              )}
              <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>
                Milestone Tracking
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {hasDispute && !isMobile && (
              <span
                style={{
                  display: "inline-flex",

                  alignItems: "center",

                  gap: 5,

                  padding: "4px 12px",

                  borderRadius: 99,

                  background: "#FEF2F2",

                  border: "1px solid #FECACA",

                  color: "#DC2626",

                  fontSize: 12,

                  fontWeight: 700,
                }}
              >
                ⚠ Needs Your Attention
              </span>
            )}
            {onMilestoneTab && (
              <button
                onClick={() => setPanelOpen((v) => !v)}
                style={{
                  display: "flex",

                  alignItems: "center",

                  gap: 6,

                  padding: "7px 14px",

                  borderRadius: 8,

                  background: panelOpen ? "#EFF6FF" : "#fff",

                  border: `1px solid ${panelOpen ? "#BFDBFE" : "#E2E8F0"}`,

                  color: panelOpen ? "#2563EB" : "#475569",

                  fontSize: 12.5,

                  fontWeight: 600,

                  cursor: "pointer",

                  fontFamily: "Inter, sans-serif",

                  transition: "all 0.12s",
                }}
              >
                <IconMessages size={15} />
                {!isMobile && "Feedback"}&nbsp;
                <span
                  style={{
                    background: "#DC2626",

                    color: "#fff",

                    borderRadius: 99,

                    fontSize: 10,

                    fontWeight: 700,

                    padding: "1px 5px",

                    minWidth: 16,

                    textAlign: "center",
                  }}
                >
                  {messages.length}
                </span>
              </button>
            )}
            <HelpButton /><NotificationBell />
            {onLogout && (
              <button
                onClick={onLogout}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "1.5px solid #E2E8F0",
                  background: "#fff",
                  color: "#475569",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                }}
              >
                Logout
              </button>
            )}
          </div>
        </div>

        <main
          style={{
            flex: 1,

            padding: isMobile ? "20px 14px 100px" : "28px 28px 100px",

            display: "flex",

            gap: 20,

            alignItems: "flex-start",
          }}
        >
          {clientNav === "overview" ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <ClientOverview isMobile={isMobile} onNavigate={setClientNav} />
            </div>
          ) : clientNav === "specform" ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <ProjectSpecForm isMobile={isMobile} onBack={() => setClientNav("overview")} />
            </div>
          ) : clientNav === "contracts" ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <ProjectContractsView
                isMobile={isMobile}
                onPostProject={() => setClientNav("specform")}
                onSelectContract={(contractId) => {
                  selectContract(contractId);
                  setClientNav("milestone");
                }}
              />
            </div>
          ) : clientNav === "disputes" ? (
            <DisputesPage
              onSelectContract={(contractId) => {
                selectContract(contractId);
                setClientNav("milestone");
              }}
            />
          ) : clientNav === "auditlog" ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <ContractActivityLog isMobile={isMobile} onBack={() => setClientNav("overview")} />
            </div>
          ) : clientNav === "messages" ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <MessagesView isMobile={isMobile} />
            </div>
          ) : clientNav === "settings" ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <SettingsView />
            </div>
          ) : getCachedAuthProfile() && !isUsingRealContract() ? (
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <h1 style={{ margin: "0 0 6px", fontSize: isMobile ? 20 : 24, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em" }}>
                  Milestone Tracking
                </h1>
                <p style={{ margin: 0, fontSize: 13.5, color: "#64748B" }}>
                  Award a bid from Overview to start tracking a real contract here.
                </p>
              </div>
              <Card>
                <EmptyState
                  message={
                    hasAttemptedContractLoad()
                      ? "No active contract yet. Once you award a bid on the Overview tab, the contract's milestones show up here."
                      : "Loading your contract…"
                  }
                />
              </Card>
            </div>
          ) : (
            <>
              <div
                style={{
                  flex: 1,

                  minWidth: 0,

                  display: "flex",

                  flexDirection: "column",

                  gap: 20,
                }}
              >
                {/* Project header */}
            <div
              style={{
                display: "flex",

                alignItems: "flex-start",

                justifyContent: "space-between",

                gap: 16,

                flexWrap: "wrap",
              }}
            >
              <div>
                <h1
                  style={{
                    margin: "0 0 6px",

                    fontSize: isMobile ? 20 : 24,

                    fontWeight: 800,

                    color: "#0F172A",

                    letterSpacing: "-0.03em",
                  }}
                >
                  {isUsingRealContract() ? project.project : "E-Commerce Inventory Portal"}
                </h1>
                <div
                  style={{
                    display: "flex",

                    alignItems: "center",

                    gap: 10,

                    flexWrap: "wrap",
                  }}
                >
                  {/* Developer avatars */}
                  <div style={{ display: "flex", alignItems: "center" }}>
                    {(isUsingRealContract()
                      ? [
                          {
                            initials:
                              project.developer
                                .trim()
                                .split(/\s+/)
                                .filter(Boolean)
                                .map((p) => p[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase() || "?",

                            bg: ["#DBEAFE", "#1D4ED8"],

                            name: project.developer,
                          },
                        ]
                      : [
                          {
                            initials: "MR",

                            bg: ["#DBEAFE", "#1D4ED8"],

                            name: "Marco Ramirez",
                          },

                          {
                            initials: "TL",

                            bg: ["#F5F3FF", "#6D28D9"],

                            name: "Tricia Lim",
                          },
                        ]
                    ).map((dev, i) => (
                      <div
                        key={dev.initials}
                        title={dev.name}
                        style={{
                          width: 28,

                          height: 28,

                          borderRadius: "50%",

                          flexShrink: 0,

                          background: `linear-gradient(135deg, ${dev.bg[0]}, ${dev.bg[0]})`,

                          border: `2px solid #fff`,

                          boxShadow: "0 0 0 1px #E2E8F0",

                          display: "flex",

                          alignItems: "center",

                          justifyContent: "center",

                          fontSize: 10,

                          fontWeight: 700,

                          color: dev.bg[1],

                          marginLeft: i > 0 ? -8 : 0,

                          zIndex: 2 - i,
                        }}
                      >
                        <AvatarIcon kind="person" size={16} />
                      </div>
                    ))}
                  </div>
                  <span
                    style={{ fontSize: 13, color: "#64748B", fontWeight: 500 }}
                  >
                    {isUsingRealContract() ? project.developer : "Marco Ramirez + 1"}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",

                      alignItems: "center",

                      gap: 4,

                      padding: "2px 8px",

                      borderRadius: 99,

                      background: "#F0FDF4",

                      border: "1px solid #BBF7D0",

                      color: "#16A34A",

                      fontSize: 11,

                      fontWeight: 700,
                    }}
                  >
                    <IconCheck size={10} /> PSITS Verified Team
                  </span>
                  <span
                    style={{
                      display: "inline-flex",

                      alignItems: "center",

                      gap: 4,

                      padding: "2px 10px",

                      borderRadius: 99,

                      background: "#EFF6FF",

                      border: "1px solid #BFDBFE",

                      color: "#2563EB",

                      fontSize: 11,

                      fontWeight: 700,
                    }}
                  >
                    ● Active Contract
                  </span>
                </div>
              </div>
              <label
                title="Shows the student's repository/codebase link. Off by default — you don't need it to tell whether work is done; the description and live preview link already cover that."
                style={{
                  display: "flex",

                  alignItems: "center",

                  gap: 8,

                  padding: "6px 10px",

                  borderRadius: 8,

                  border: "1px solid #E2E8F0",

                  background: "#fff",

                  cursor: "pointer",

                  userSelect: "none",

                  flexShrink: 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={showDevDetails}
                  onChange={toggleDevDetails}
                  style={{ cursor: "pointer" }}
                />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "#475569" }}>
                  Show developer details
                </span>
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    onClick={() => setClientNav("auditlog")}
                    style={{
                      padding: "8px 16px",

                      borderRadius: 8,

                      border: "1px solid #E2E8F0",

                      background: "#fff",

                      color: "#475569",

                      fontSize: 13,

                      fontWeight: 600,

                      cursor: "pointer",

                      fontFamily: "Inter, sans-serif",

                      display: "flex",

                      alignItems: "center",

                      gap: 6,
                    }}
                  >
                    <IconLogs size={14} /> Activity History
                  </button>
                  <button
                    onClick={() => setClientNav("contracts")}
                    style={{
                      padding: "8px 16px",

                      borderRadius: 8,

                      border: "none",

                      background: "#2563EB",

                      color: "#fff",

                      fontSize: 13,

                      fontWeight: 600,

                      cursor: "pointer",

                      fontFamily: "Inter, sans-serif",

                      display: "flex",

                      alignItems: "center",

                      gap: 6,
                    }}
                  >
                    <IconExternal size={13} /> View Contract
                  </button>
                </div>
            </div>

            {/* ── Plain-language answer banner ────────────────────── */}
            {(() => {
              const remainingBudget = Math.max(0, (project.totalBudget ?? 0) - (project.paidToDate ?? 0));
              const awaitingReview = clientPhases.filter((p) => p.status === "review").length;
              const isDone = verified === total;
              const whatToDo = hasDispute
                ? "Review the student's response to your change request."
                : awaitingReview > 0
                  ? `${awaitingReview} milestone${awaitingReview > 1 ? "s" : ""} ${awaitingReview > 1 ? "are" : "is"} waiting for your review.`
                  : "Nothing — you're all caught up.";
              return (
                <div
                  style={{
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    borderRadius: 12,
                    padding: "14px 18px",
                    display: "grid",
                    gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)",
                    gap: isMobile ? 10 : 20,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>Is it done?</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0F172A" }}>
                      {isDone ? "Yes — every milestone is delivered." : `Not yet — milestone ${Math.min(verified + 1, total)} of ${total} is in progress.`}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>What do I owe?</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0F172A" }}>
                      {remainingBudget > 0 ? `${formatPeso(remainingBudget)} left to pay.` : "Nothing — fully paid."}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>What do I need to do?</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: hasDispute || awaitingReview > 0 ? "#D97706" : "#0F172A" }}>{whatToDo}</div>
                  </div>
                </div>
              );
            })()}

            {/* ── Summary bar ─────────────────────────────────────── */}
            <div
              style={{
                background: "#fff",

                border: "1px solid #E2E8F0",

                borderRadius: 12,

                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",

                display: "grid",

                gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)",

                overflow: "hidden",
              }}
            >
              {[
                {
                  label: "Current Milestone",

                  value: `Milestone ${Math.min(verified + 1, total)} of ${total}`,

                  icon: "🔄",

                  accent: "#2563EB",
                },

                {
                  label: "Next Deadline",

                  value: activePhase?.deadline ?? "Aug 28, 2026",

                  icon: "📅",

                  accent: "#D97706",
                },

                {
                  label: "Milestones Verified",

                  value: `${verified} / ${total}`,

                  icon: "✅",

                  accent: "#16A34A",
                },

                {
                  label: "Status",

                  value: hasDispute
                    ? "Needs Your Review"
                    : verified === total
                      ? "Delivered"
                      : "On Schedule",

                  icon: hasDispute ? "⚠️" : "🟢",

                  accent: hasDispute ? "#DC2626" : "#16A34A",
                },
              ].map((m, i) => (
                <div
                  key={m.label}
                  style={{
                    padding: "18px 20px",

                    borderRight: i < 3 ? "1px solid #F1F5F9" : "none",

                    borderBottom:
                      isMobile && i < 2 ? "1px solid #F1F5F9" : "none",
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,

                      fontWeight: 600,

                      color: "#94A3B8",

                      textTransform: "uppercase",

                      letterSpacing: "0.06em",

                      marginBottom: 6,

                      display: "flex",

                      alignItems: "center",

                      gap: 6,
                    }}
                  >
                    <span>{m.icon}</span> {m.label}
                  </div>
                  <div
                    style={{
                      fontSize: isMobile ? 16 : 18,

                      fontWeight: 800,

                      color: m.accent,

                      letterSpacing: "-0.02em",
                    }}
                  >
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            {/* ── Overall progress bar ──────────────────────────── */}
            <div
              style={{
                background: "#fff",

                border: "1px solid #E2E8F0",

                borderRadius: 12,

                padding: "16px 20px",

                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
              }}
            >
              <div
                style={{
                  display: "flex",

                  justifyContent: "space-between",

                  marginBottom: 10,

                  alignItems: "center",

                  flexWrap: "wrap",

                  gap: 8,
                }}
              >
                <span
                  style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}
                >
                  Overall Contract Progress
                </span>
                <span
                  style={{
                    fontSize: 15,

                    fontWeight: 800,

                    color: "#2563EB",

                    letterSpacing: "-0.02em",
                  }}
                >
                  {Math.round((verified / total) * 100)}%
                </span>
              </div>
              <div
                style={{
                  height: 10,

                  background: "#F1F5F9",

                  borderRadius: 99,

                  overflow: "hidden",

                  position: "relative",
                }}
              >
                <div
                  style={{
                    width: `${(verified / total) * 100}%`,

                    height: "100%",

                    background: "linear-gradient(90deg, #2563EB, #3B82F6)",

                    borderRadius: 99,

                    transition: "width 0.5s ease",
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",

                  justifyContent: "space-between",

                  marginTop: 8,
                }}
              >
                {clientPhases.map((p) => {
                  const s = p.status;

                  return (
                    <div
                      key={p.num}
                      style={{
                        display: "flex",

                        flexDirection: "column",

                        alignItems: "center",

                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          width: 22,

                          height: 22,

                          borderRadius: "50%",

                          background:
                            s === "completed"
                              ? "#16A34A"
                              : s === "review"
                                ? "#2563EB"
                                : s === "disputed"
                                  ? "#DC2626"
                                  : "#F1F5F9",

                          border: `2px solid ${
                            s === "completed"
                              ? "#16A34A"
                              : s === "review"
                                ? "#2563EB"
                                : s === "disputed"
                                  ? "#DC2626"
                                  : "#E2E8F0"
                          }`,

                          display: "flex",

                          alignItems: "center",

                          justifyContent: "center",
                        }}
                      >
                        {s === "completed" && <IconCheck size={11} />}
                        {(s === "review" ||
                          s === "disputed" ||
                          s === "upcoming") && (
                          <span
                            style={{
                              fontSize: 9,

                              fontWeight: 800,

                              color: s === "upcoming" ? "#CBD5E1" : "#fff",
                            }}
                          >
                            {p.num}
                          </span>
                        )}
                      </div>
                      {!isMobile && (
                        <span
                          style={{
                            fontSize: 10,

                            color: "#94A3B8",

                            fontWeight: 600,

                            whiteSpace: "nowrap",
                          }}
                        >
                          M{p.num}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Phase cards ──────────────────────────────────── */}
            {/* The dots above are a quick overview; this list is the actual
                checklist — each milestone, its plain status, and what's left. */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: -4 }}>
              {clientPhases.map((p) => (
                <div
                  key={`checklist-${p.num}`}
                  style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#64748B" }}
                >
                  <span>
                    {p.status === "completed" ? "✅" : p.status === "disputed" ? "⚠️" : p.status === "review" ? "📝" : "⏳"}
                  </span>
                  <span style={{ fontWeight: 600, color: "#334155" }}>Milestone {p.num}: {p.title}</span>
                  <span>—</span>
                  <span>
                    {p.status === "completed"
                      ? "Done and paid"
                      : p.status === "disputed"
                        ? "Changes requested"
                        : p.status === "review"
                          ? "Waiting for your review"
                          : p.status === "inprogress"
                            ? "Developer is working on it"
                            : "Not started yet"}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {clientPhases.map((phase) => {
                const status = phase.status;

                const cfg = phaseCfg[status];

                const isReview = status === "review";

                const isCompleted = status === "completed";

                const isDisputed = status === "disputed";

                const isUpcoming = status === "upcoming";

                const isInProgress = status === "inprogress";

                return (
                  <div
                    key={phase.num}
                    style={{
                      background: "#fff",

                      border: `1px solid ${cfg.border}`,

                      borderRadius: 12,

                      overflow: "hidden",

                      boxShadow: "0 1px 3px rgba(0,0,0,0.08)",

                      opacity: isUpcoming ? 0.7 : 1,

                      transition: "opacity 0.15s",
                    }}
                  >
                    {/* Card header */}
                    <div
                      style={{
                        padding: "18px 22px",

                        display: "flex",

                        alignItems: "flex-start",

                        justifyContent: "space-between",

                        gap: 12,

                        flexWrap: "wrap",

                        borderBottom: isUpcoming ? "none" : "1px solid #F1F5F9",

                        background: cfg.bg,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",

                          alignItems: "center",

                          gap: 12,

                          flex: 1,

                          minWidth: 0,
                        }}
                      >
                        {/* Phase circle */}
                        <div
                          style={{
                            width: 38,

                            height: 38,

                            borderRadius: "50%",

                            flexShrink: 0,

                            background: isCompleted
                              ? "#F0FDF4"
                              : isReview
                                ? "#EFF6FF"
                                : isDisputed
                                  ? "#FEF2F2"
                                  : "#F8FAFC",

                            border: `2px solid ${cfg.border}`,

                            display: "flex",

                            alignItems: "center",

                            justifyContent: "center",
                          }}
                        >
                          {isCompleted ? (
                            <span style={{ color: "#16A34A", lineHeight: 0 }}>
                              <IconCheck size={16} />
                            </span>
                          ) : isDisputed ? (
                            <span style={{ fontSize: 16 }}>⚠️</span>
                          ) : (
                            <span
                              style={{
                                fontSize: 13,

                                fontWeight: 800,

                                color: cfg.border,
                              }}
                            >
                              {phase.num}
                            </span>
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              display: "flex",

                              alignItems: "center",

                              gap: 8,

                              flexWrap: "wrap",

                              marginBottom: 3,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 14,

                                fontWeight: 700,

                                color: "#0F172A",
                              }}
                            >
                              Milestone {phase.num}: {phase.title}
                            </span>
                            <span
                              style={{
                                display: "inline-flex",

                                alignItems: "center",

                                gap: 4,

                                padding: "2px 9px",

                                borderRadius: 99,

                                background: cfg.badgeBg,

                                border: `1px solid ${cfg.badgeBorder}`,

                                color: cfg.badgeColor,

                                fontSize: 11,

                                fontWeight: 700,

                                whiteSpace: "nowrap",
                              }}
                            >
                              <span
                                style={{
                                  width: 5,

                                  height: 5,

                                  borderRadius: "50%",

                                  background: cfg.dot,

                                  flexShrink: 0,
                                }}
                              />
                              {cfg.label}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: "#94A3B8" }}>
                            {isCompleted
                              ? `Approved ${phase.approvedAt}`
                              : `Deadline: ${phase.deadline}`}
                            {phase.submittedAt &&
                              !isCompleted &&
                              ` · Submitted ${phase.submittedAt}`}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card body */}
                    {!isUpcoming && (
                      <div
                        style={{
                          padding: "18px 22px",

                          display: "flex",

                          flexDirection: "column",

                          gap: 14,
                        }}
                      >
                        {/* Completed state */}
                        {isCompleted && (
                          <>
                            {showDevDetails && (
                              <div
                                style={{
                                  display: "flex",

                                  gap: 10,

                                  flexWrap: "wrap",

                                  alignItems: "flex-start",
                                }}
                              >
                                <div style={{ flex: 1, minWidth: 200 }}>
                                  <div
                                    style={{
                                      fontSize: 11,

                                      fontWeight: 700,

                                      color: "#94A3B8",

                                      textTransform: "uppercase",

                                      letterSpacing: "0.06em",

                                      marginBottom: 6,
                                    }}
                                  >
                                    Submitted Repository
                                  </div>
                                  <a
                                    href={phase.repoLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                      display: "inline-flex",

                                      alignItems: "center",

                                      gap: 7,

                                      padding: "8px 12px",

                                      background: "#F8FAFC",

                                      border: "1px solid #E2E8F0",

                                      borderRadius: 8,

                                      color: "#2563EB",

                                      fontSize: 13,

                                      fontWeight: 600,

                                      textDecoration: "none",

                                      maxWidth: "100%",

                                      overflow: "hidden",

                                      textOverflow: "ellipsis",

                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    <IconGithub size={14} />
                                    <span
                                      style={{
                                        overflow: "hidden",

                                        textOverflow: "ellipsis",
                                      }}
                                    >
                                      {phase.repoLink.replace("https://", "")}
                                    </span>
                                    <IconExternal size={11} />
                                  </a>
                                  <div
                                    style={{
                                      fontSize: 11.5,

                                      color: "#94A3B8",

                                      marginTop: 5,
                                    }}
                                  >
                                    Submitted {phase.submittedAt}
                                  </div>
                                </div>
                              </div>
                            )}
                            <div
                              style={{
                                display: "flex",

                                alignItems: "center",

                                gap: 8,

                                padding: "10px 14px",

                                background: "#F0FDF4",

                                border: "1px solid #BBF7D0",

                                borderRadius: 8,
                              }}
                            >
                              <span
                                style={{
                                  color: "#16A34A",

                                  lineHeight: 0,

                                  flexShrink: 0,
                                }}
                              >
                                <IconCheck size={16} />
                              </span>
                              <div>
                                <span
                                  style={{
                                    fontSize: 13,

                                    fontWeight: 700,

                                    color: "#16A34A",
                                  }}
                                >
                                  Verified & Approved by Client
                                </span>
                                <span
                                  style={{
                                    fontSize: 12,

                                    color: "#64748B",

                                    marginLeft: 8,
                                  }}
                                >
                                  {phase.approvedAt}
                                </span>
                              </div>
                            </div>
                            {phase.devNotes && (
                              <div>
                                <div
                                  style={{
                                    fontSize: 11,

                                    fontWeight: 700,

                                    color: "#94A3B8",

                                    textTransform: "uppercase",

                                    letterSpacing: "0.06em",

                                    marginBottom: 6,
                                  }}
                                >
                                  Developer Notes
                                </div>
                                <p
                                  style={{
                                    margin: 0,

                                    fontSize: 13,

                                    color: "#475569",

                                    lineHeight: 1.6,

                                    background: "#F8FAFC",

                                    border: "1px solid #E2E8F0",

                                    borderRadius: 8,

                                    padding: "12px 14px",
                                  }}
                                >
                                  {phase.devNotes}
                                </p>
                              </div>
                            )}
                          </>
                        )}

                        {/* Ready for review state */}
                        {isReview && (
                          <>
                            <div>
                              <div
                                style={{
                                  fontSize: 11,

                                  fontWeight: 700,

                                  color: "#94A3B8",

                                  textTransform: "uppercase",

                                  letterSpacing: "0.06em",

                                  marginBottom: 6,
                                }}
                              >
                                Developer Submission Notes
                              </div>
                              <div
                                style={{
                                  background: "#F8FAFC",

                                  border: "1.5px solid #BFDBFE",

                                  borderRadius: 10,

                                  padding: "14px 16px",
                                }}
                              >
                                <p
                                  style={{
                                    margin: "0 0 10px",

                                    fontSize: 13.5,

                                    color: "#334155",

                                    lineHeight: 1.65,
                                  }}
                                >
                                  {phase.devNotes}
                                </p>
                                <div
                                  style={{
                                    display: "flex",

                                    gap: 10,

                                    flexWrap: "wrap",
                                  }}
                                >
                                  {showDevDetails && (
                                    <a
                                      href={phase.repoLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{
                                        display: "inline-flex",

                                        alignItems: "center",

                                        gap: 6,

                                        padding: "7px 12px",

                                        background: "#fff",

                                        border: "1px solid #E2E8F0",

                                        borderRadius: 7,

                                        color: "#334155",

                                        fontSize: 12.5,

                                        fontWeight: 600,

                                        textDecoration: "none",
                                      }}
                                    >
                                      <IconGithub size={14} /> View Codebase{" "}
                                      <IconExternal size={11} />
                                    </a>
                                  )}
                                  {"prototypeLink" in phase &&
                                    phase.prototypeLink && (
                                      <a
                                        href={phase.prototypeLink as string}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          display: "inline-flex",

                                          alignItems: "center",

                                          gap: 6,

                                          padding: "7px 12px",

                                          background: "#EFF6FF",

                                          border: "1px solid #BFDBFE",

                                          borderRadius: 7,

                                          color: "#2563EB",

                                          fontSize: 12.5,

                                          fontWeight: 600,

                                          textDecoration: "none",
                                        }}
                                      >
                                        <IconGlobe size={14} /> Live Preview{" "}
                                        <IconExternal size={11} />
                                      </a>
                                    )}
                                </div>
                              </div>
                            </div>

                            {/* Dispute modal inline */}
                            {disputeOpen === phase.num && (
                              <div
                                style={{
                                  background: "#FFFBEB",

                                  border: "1.5px solid #FDE68A",

                                  borderRadius: 10,

                                  padding: "16px",
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: 13,

                                    fontWeight: 700,

                                    color: "#D97706",

                                    marginBottom: 10,
                                  }}
                                >
                                  📋 Describe the revision request
                                </div>
                                <textarea
                                  value={disputeNote}
                                  onChange={(e) =>
                                    setDisputeNote(e.target.value)
                                  }
                                  placeholder="Explain what needs to be revised or what the issue is…"
                                  rows={3}
                                  style={{
                                    width: "100%",

                                    padding: "10px 12px",

                                    border: "1.5px solid #FDE68A",

                                    borderRadius: 8,

                                    fontFamily: "Inter, sans-serif",

                                    fontSize: 13,

                                    outline: "none",

                                    resize: "vertical",

                                    boxSizing: "border-box",

                                    background: "#fff",

                                    color: "#0F172A",

                                    lineHeight: 1.55,
                                  }}
                                  onFocus={(e) =>
                                    (e.currentTarget.style.borderColor =
                                      "#D97706")
                                  }
                                  onBlur={(e) =>
                                    (e.currentTarget.style.borderColor =
                                      "#FDE68A")
                                  }
                                />
                                <div
                                  style={{
                                    display: "flex",

                                    gap: 8,

                                    marginTop: 10,

                                    justifyContent: "flex-end",
                                  }}
                                >
                                  <button
                                    onClick={() => setDisputeOpen(null)}
                                    style={{
                                      padding: "7px 14px",

                                      borderRadius: 7,

                                      border: "1px solid #E2E8F0",

                                      background: "#fff",

                                      color: "#475569",

                                      fontSize: 13,

                                      fontWeight: 600,

                                      cursor: "pointer",

                                      fontFamily: "Inter, sans-serif",
                                    }}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleDispute(phase.num)}
                                    style={{
                                      padding: "7px 14px",

                                      borderRadius: 7,

                                      border: "none",

                                      background: "#D97706",

                                      color: "#fff",

                                      fontSize: 13,

                                      fontWeight: 700,

                                      cursor: "pointer",

                                      fontFamily: "Inter, sans-serif",
                                    }}
                                  >
                                    Submit Request
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Client action buttons */}
                            {disputeOpen !== phase.num && (
                              <div
                                style={{
                                  display: "flex",

                                  gap: 10,

                                  flexWrap: stacked ? "wrap" : "nowrap",

                                  paddingTop: 4,
                                }}
                              >
                                <button
                                  onClick={() => handleApprove(phase.num)}
                                  style={{
                                    flex: stacked ? "1 1 100%" : "unset",

                                    display: "flex",

                                    alignItems: "center",

                                    justifyContent: "center",

                                    gap: 8,

                                    padding: "11px 24px",

                                    borderRadius: 8,

                                    border: "none",

                                    background: "#16A34A",

                                    color: "#fff",

                                    fontSize: 14,

                                    fontWeight: 700,

                                    cursor: "pointer",

                                    fontFamily: "Inter, sans-serif",

                                    transition: "background 0.15s",

                                    boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
                                  }}
                                  onMouseEnter={(e) =>
                                    (e.currentTarget.style.background =
                                      "#15803D")
                                  }
                                  onMouseLeave={(e) =>
                                    (e.currentTarget.style.background =
                                      "#16A34A")
                                  }
                                >
                                  <IconCheck size={15} /> Verify & Approve
                                  Milestone
                                </button>
                                <button
                                  onClick={() => setDisputeOpen(phase.num)}
                                  style={{
                                    flex: stacked ? "1 1 100%" : "unset",

                                    display: "flex",

                                    alignItems: "center",

                                    justifyContent: "center",

                                    gap: 8,

                                    padding: "11px 20px",

                                    borderRadius: 8,

                                    background: "transparent",

                                    color: "#D97706",

                                    border: "1.5px solid #D97706",

                                    fontSize: 14,

                                    fontWeight: 700,

                                    cursor: "pointer",

                                    fontFamily: "Inter, sans-serif",

                                    transition: "all 0.15s",
                                  }}
                                  onMouseEnter={(e) => {
                                    (
                                      e.currentTarget as HTMLButtonElement
                                    ).style.background = "#FFFBEB";
                                  }}
                                  onMouseLeave={(e) => {
                                    (
                                      e.currentTarget as HTMLButtonElement
                                    ).style.background = "transparent";
                                  }}
                                >
                                  <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 14 14"
                                    fill="none"
                                  >
                                    <path
                                      d="M7 2v5M7 9.5v1"
                                      stroke="currentColor"
                                      strokeWidth="1.8"
                                      strokeLinecap="round"
                                    />
                                    <circle
                                      cx="7"
                                      cy="7"
                                      r="6"
                                      stroke="currentColor"
                                      strokeWidth="1.3"
                                    />
                                  </svg>
                                  Request Changes
                                </button>
                                <button
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `Cancel the review on Milestone ${phase.num}? This sends it back to the student unreviewed — no approval or dispute is recorded, and they'll need to resubmit.`,
                                      )
                                    ) {
                                      reviseSubmission(phase.num);
                                    }
                                  }}
                                  style={{
                                    flex: stacked ? "1 1 100%" : "unset",

                                    display: "flex",

                                    alignItems: "center",

                                    justifyContent: "center",

                                    gap: 8,

                                    padding: "11px 20px",

                                    borderRadius: 8,

                                    background: "transparent",

                                    color: "#64748B",

                                    border: "1.5px solid #E2E8F0",

                                    fontSize: 14,

                                    fontWeight: 600,

                                    cursor: "pointer",

                                    fontFamily: "Inter, sans-serif",
                                  }}
                                >
                                  Cancel Review
                                </button>
                              </div>
                            )}
                          </>
                        )}

                        {/* In progress state — unlocked for the developer, nothing submitted yet */}
                        {isInProgress && (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              padding: "10px 14px",
                              background: "#F8FAFC",
                              border: "1px solid #E2E8F0",
                              borderRadius: 8,
                              color: "#64748B",
                              fontSize: 13,
                            }}
                          >
                            Unlocked — waiting on the developer to submit this milestone.
                          </div>
                        )}

                        {/* Disputed / overdue state */}
                        {isDisputed && (
                          <>
                            <div
                              style={{
                                display: "flex",

                                gap: 10,

                                alignItems: "flex-start",

                                padding: "14px 16px",

                                background: "#FEF2F2",

                                border: "1.5px solid #FECACA",

                                borderRadius: 10,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 20,

                                  flexShrink: 0,

                                  marginTop: -1,
                                }}
                              >
                                ⚠️
                              </span>
                              <div>
                                <div
                                  style={{
                                    fontSize: 13.5,

                                    fontWeight: 700,

                                    color: "#DC2626",

                                    marginBottom: 4,
                                  }}
                                >
                                  Milestone Overdue — Changes Requested
                                </div>
                                <p
                                  style={{
                                    margin: 0,

                                    fontSize: 13,

                                    color: "#7F1D1D",

                                    lineHeight: 1.55,
                                  }}
                                >
                                  This milestone has exceeded the allowed
                                  deadline grace period by{" "}
                                  <strong>
                                    {phase.daysOverdue ?? 2} day
                                    {(phase.daysOverdue ?? 2) !== 1 ? "s" : ""}
                                  </strong>
                                  . System audit logs have been notified and the
                                  dispute has been escalated to the Platform
                                  Administrator for mediation.
                                </p>
                              </div>
                            </div>
                            <div
                              style={{
                                display: "flex",

                                gap: 10,

                                flexWrap: "wrap",

                                alignItems: "center",

                                padding: "10px 14px",

                                background: "#FFFBEB",

                                border: "1px solid #FDE68A",

                                borderRadius: 8,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 12,

                                  color: "#92400E",

                                  fontWeight: 600,

                                  flex: 1,
                                }}
                              >
                                A PSITS moderator has been notified.
                                Expected resolution within 48 hours.
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {isUpcoming && (
                      <div style={{ padding: "12px 22px 14px" }}>
                        <span
                          style={{
                            fontSize: 12.5,

                            color: "#94A3B8",

                            fontWeight: 500,
                          }}
                        >
                          Awaiting previous milestone completion · Deadline:{" "}
                          {phase.deadline}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Feedback panel (side or bottom) ──────────────────────────── */}
          {(panelOpen || !stacked) && (
            <div
              style={{
                width: stacked ? "100%" : 320,

                flexShrink: 0,

                position: stacked ? "relative" : "sticky",

                top: stacked ? "auto" : 80,

                background: "#fff",

                border: "1px solid #E2E8F0",

                borderRadius: 12,

                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",

                display: "flex",

                flexDirection: "column",

                maxHeight: stacked ? "none" : "calc(100vh - 120px)",

                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "16px 18px 12px",

                  borderBottom: "1px solid #F1F5F9",

                  display: "flex",

                  alignItems: "center",

                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}
                  >
                    Collaboration Feed
                  </div>
                  <div
                    style={{ fontSize: 11.5, color: "#64748B", marginTop: 1 }}
                  >
                    Milestone {discussionPhaseNumber}
                  </div>
                </div>
                {stacked && (
                  <button
                    onClick={() => setPanelOpen(false)}
                    style={{
                      background: "none",

                      border: "none",

                      cursor: "pointer",

                      color: "#94A3B8",

                      lineHeight: 0,
                    }}
                  >
                    <IconClose size={16} />
                  </button>
                )}
              </div>

              {/* Messages */}
              <div
                style={{
                  flex: 1,

                  overflowY: "auto",

                  padding: "12px 16px",

                  display: "flex",

                  flexDirection: "column",

                  gap: 12,

                  minHeight: 200,
                }}
              >
                {messages.map((msg) => {
                  const isClient = msg.role === "client";

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: "flex",

                        flexDirection: isClient ? "row-reverse" : "row",

                        gap: 8,

                        alignItems: "flex-start",
                      }}
                    >
                      <div
                        style={{
                          width: 30,

                          height: 30,

                          borderRadius: "50%",

                          flexShrink: 0,

                          background: `linear-gradient(135deg, ${msg.avatarBg[0]}, ${msg.avatarBg[0]})`,

                          border: `1.5px solid ${msg.avatarBg[1]}30`,

                          display: "flex",

                          alignItems: "center",

                          justifyContent: "center",

                          fontSize: 10,

                          fontWeight: 700,

                          color: msg.avatarBg[1],
                        }}
                      >
                        {msg.avatar}
                      </div>
                      <div style={{ maxWidth: "78%" }}>
                        <div
                          style={{
                            display: "flex",

                            gap: 6,

                            alignItems: "baseline",

                            flexDirection: isClient ? "row-reverse" : "row",

                            marginBottom: 3,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 11.5,

                              fontWeight: 700,

                              color: "#334155",
                            }}
                          >
                            {msg.author}
                          </span>
                          <span style={{ fontSize: 10.5, color: "#94A3B8" }}>
                            {msg.time}
                          </span>
                          {(getCachedAuthProfile()
                            ? msg.authorId === getCachedAuthProfile()?.id
                            : msg.role === "client") && (
                            <button
                              onClick={() => deleteComment(discussionPhaseNumber, msg.id)}
                              title="Delete comment"
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                color: "#94A3B8",
                                padding: 2,
                                lineHeight: 0,
                              }}
                            >
                              <IconX size={10} />
                            </button>
                          )}
                        </div>
                        <div
                          style={{
                            padding: "9px 12px",

                            borderRadius: isClient
                              ? "12px 4px 12px 12px"
                              : "4px 12px 12px 12px",

                            background: isClient ? "#EFF6FF" : "#F8FAFC",

                            border: `1px solid ${
                              isClient ? "#BFDBFE" : "#E2E8F0"
                            }`,

                            fontSize: 13,

                            color: "#334155",

                            lineHeight: 1.55,
                          }}
                        >
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={feedEndRef} />
              </div>

              {/* Input */}
              <div
                style={{
                  padding: "12px 14px",

                  borderTop: "1px solid #F1F5F9",

                  display: "flex",

                  gap: 8,
                }}
              >
                <input
                  type="text"
                  value={feedbackMsg}
                  onChange={(e) => setFeedbackMsg(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();

                      sendMessage();
                    }
                  }}
                  placeholder="Leave structured feedback…"
                  style={{
                    flex: 1,

                    padding: "9px 12px",

                    border: "1.5px solid #E2E8F0",

                    borderRadius: 8,

                    fontFamily: "Inter, sans-serif",

                    fontSize: 13,

                    outline: "none",

                    color: "#0F172A",

                    background: "#fff",
                  }}
                  onFocus={(e) =>
                    (e.currentTarget.style.borderColor = "#2563EB")
                  }
                  onBlur={(e) =>
                    (e.currentTarget.style.borderColor = "#E2E8F0")
                  }
                />
                <button
                  onClick={sendMessage}
                  style={{
                    width: 38,

                    height: 38,

                    borderRadius: 8,

                    border: "none",

                    background: feedbackMsg.trim() ? "#2563EB" : "#F1F5F9",

                    color: feedbackMsg.trim() ? "#fff" : "#94A3B8",

                    cursor: feedbackMsg.trim() ? "pointer" : "default",

                    display: "flex",

                    alignItems: "center",

                    justifyContent: "center",

                    transition: "all 0.15s",

                    flexShrink: 0,
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M2 8l12-6-6 12V9L2 8z" fill="currentColor" />
                  </svg>
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

// ─── Enterprise Analytics ─────────────────────────────────────────────────────

// Categorical palette — 5 hues, fixed order, validated for CVD separation

const CAT5 = ["#2563EB", "#16A34A", "#D97706", "#7C3AED", "#0891B2"];


const auditStatusCfg = {
  success: {
    bg: "#F0FDF4",

    color: "#16A34A",

    border: "#BBF7D0",

    label: "Verified",
  },

  warning: {
    bg: "#FFFBEB",

    color: "#D97706",

    border: "#FDE68A",

    label: "Alert",
  },

  danger: {
    bg: "#FEF2F2",

    color: "#DC2626",

    border: "#FECACA",

    label: "Escalated",
  },

  info: {
    bg: "#EFF6FF",

    color: "#2563EB",

    border: "#BFDBFE",

    label: "Published",
  },
};

function AuditStatusBadge({ status }: { status: AuditStatus }) {
  const s = auditStatusCfg[status];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "3px 9px",
        borderRadius: 99,
        background: s.bg,
        border: `1px solid ${s.border}`,
        color: s.color,
        fontSize: 11.5,
        fontWeight: 700,
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          background: s.color,
          flexShrink: 0,
        }}
      />
      {s.label}
    </span>
  );
}

function AuditTable({ rows }: { rows: AuditLogRow[] }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ background: "#F8FAFC" }}>
            {["Timestamp", "Event", "User Role", "Triggered By", "Status"].map((h) => (
              <th
                key={h}
                style={{
                  padding: "10px 18px",
                  textAlign: "left",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#94A3B8",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  borderBottom: "1px solid #E2E8F0",
                  whiteSpace: "nowrap",
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id}
              style={{
                borderBottom: i < rows.length - 1 ? "1px solid #F8FAFC" : "none",
                transition: "background 0.1s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#FAFCFF")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <td
                style={{
                  padding: "13px 18px",
                  color: "#64748B",
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  fontFamily: "monospace",
                }}
              >
                {row.ts}
              </td>
              <td style={{ padding: "13px 18px", fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>{row.event}</td>
              <td style={{ padding: "13px 18px", color: "#64748B" }}>
                <span
                  style={{
                    background: "#F1F5F9",
                    color: "#475569",
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 99,
                  }}
                >
                  {row.role}
                </span>
              </td>
              <td style={{ padding: "13px 18px", color: "#475569" }}>{row.user}</td>
              <td style={{ padding: "13px 18px" }}>
                <AuditStatusBadge status={row.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Shared recharts tooltip style

const tooltipStyle: React.CSSProperties = {
  background: "#fff",

  border: "1px solid #E2E8F0",

  borderRadius: 8,

  padding: "8px 12px",

  fontSize: 12,

  fontFamily: "Inter, sans-serif",

  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
};

function ChartCard({
  title,

  subtitle,

  children,

  action,
}: {
  title: string;

  subtitle?: string;

  children: React.ReactNode;

  action?: React.ReactNode;
}) {
  return (
    <div
      style={{
        background: "#fff",

        border: "1px solid #E2E8F0",

        borderRadius: 12,

        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",

        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "18px 22px 14px",

          borderBottom: "1px solid #F1F5F9",

          display: "flex",

          alignItems: "flex-start",

          justifyContent: "space-between",

          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 14,

              fontWeight: 700,

              color: "#0F172A",

              letterSpacing: "-0.01em",
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>
              {subtitle}
            </div>
          )}
        </div>
        {action}
      </div>
      <div style={{ padding: "16px 22px 20px" }}>{children}</div>
    </div>
  );
}

// Admin's own sidebar (AdminSidebar, below) is reused here instead of a
// separate analytics-only sidebar — it already covers every page admin can
// reach, so this page needs no nav logic of its own.
function EnterpriseAnalyticsPage({
  isMobile,

  isTablet,

  collapsed,

  sidebarOpen,

  setSidebarOpen,

  onLogout,

  onAdminNav,
}: {
  isMobile: boolean;

  isTablet: boolean;

  collapsed: boolean;

  sidebarOpen: boolean;

  setSidebarOpen: (v: boolean) => void;

  onLogout?: () => void;

  onAdminNav?: (id: string) => void;
}) {
  const profile = useDevProfile();

  const [dateRange, setDateRange] = useState("Academic Year 2026");

  const isNarrow = isMobile || isTablet;

  const { data: analytics, loading: analyticsLoading, error: analyticsError } = usePlatformAnalytics();
  const { rows: auditLog, loading: auditLoading, error: auditError } = useAuditLog(5);

  const fulfillmentGood = (analytics?.kpis.fulfillmentRate ?? 0) >= 90;
  const onTimeGood = (analytics?.kpis.onTimeRate ?? 0) >= 90;

  const kpis = [
    {
      label: "Active Matching Agreements",

      value: analyticsLoading ? "…" : String(analytics?.kpis.activeAgreements ?? 0),

      sub: "Contracts currently in progress",

      subColor: "#64748B",

      icon: "🤝",

      trend: "neutral" as const,
    },

    {
      label: "Milestone Fulfillment Rate",

      value: analyticsLoading
        ? "…"
        : analytics?.kpis.fulfillmentRate != null
          ? `${analytics.kpis.fulfillmentRate}%`
          : "—",

      sub:
        !analyticsLoading && analytics?.kpis.fulfillmentSample
          ? `Across ${analytics.kpis.fulfillmentSample} reviewed milestones`
          : "No milestones reviewed yet",

      subColor: fulfillmentGood ? "#16A34A" : "#D97706",

      icon: "✅",

      trend: fulfillmentGood ? ("up" as const) : ("warning" as const),
    },

    {
      label: "Verified PSITS Developers",

      value: analyticsLoading ? "…" : String(analytics?.kpis.verifiedDevelopers ?? 0),

      sub: "Across Tagum campuses",

      subColor: "#64748B",

      icon: "👩‍💻",

      trend: "neutral" as const,
    },

    {
      label: "On-Time Sprint Delivery",

      value: analyticsLoading
        ? "…"
        : analytics?.kpis.onTimeRate != null
          ? `${analytics.kpis.onTimeRate}%`
          : "—",

      sub:
        !analyticsLoading && analytics?.kpis.onTimeSample
          ? `Based on ${analytics.kpis.onTimeSample} completed sprints with a deadline`
          : "No completed sprints with a deadline yet",

      subColor: onTimeGood ? "#16A34A" : "#D97706",

      icon: "⏱",

      trend: onTimeGood ? ("up" as const) : ("warning" as const),
    },
  ];

  const techStackData = analytics?.techStack ?? [];
  const barangayData = analytics?.barangays ?? [];
  const trajectoryData = analytics?.trajectory ?? [];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#F8FAFC" }}>
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",

            inset: 0,

            background: "rgba(0,0,0,0.5)",

            zIndex: 40,
          }}
        />
      )}
      {(isMobile ? sidebarOpen : true) && (
        <div
          style={
            isMobile
              ? { position: "fixed", left: 0, top: 0, bottom: 0, zIndex: 50 }
              : {}
          }
        >
          <AdminSidebar
            active="analytics"
            onNav={(id) => {
              onAdminNav?.(id);

              setSidebarOpen(false);
            }}
            collapsed={collapsed}
          />
        </div>
      )}

      <div
        style={{
          flex: 1,

          minWidth: 0,

          display: "flex",

          flexDirection: "column",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            background: "#fff",

            borderBottom: "1px solid #E2E8F0",

            padding: isMobile ? "12px 16px" : "13px 28px",

            display: "flex",

            alignItems: "center",

            justifyContent: "space-between",

            position: "sticky",

            top: 0,

            zIndex: 30,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(true)}
                style={{
                  background: "none",

                  border: "none",

                  cursor: "pointer",

                  color: "#94A3B8",

                  lineHeight: 0,

                  padding: 4,
                }}
              >
                <IconMenu size={20} />
              </button>
            )}
            <div>
              {!isMobile && (
                <div
                  style={{
                    fontSize: 11,

                    color: "#94A3B8",

                    fontWeight: 600,

                    textTransform: "uppercase",

                    letterSpacing: "0.05em",
                  }}
                >
                  Regional Admin Dashboard
                </div>
              )}
              <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>
                Enterprise Analytics
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <HelpButton /><NotificationBell />
            {onLogout && (
              <button
                onClick={onLogout}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "1.5px solid #E2E8F0",
                  background: "#fff",
                  color: "#475569",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                }}
              >
                Logout
              </button>
            )}
            {!isMobile && (
              <div
                style={{
                  display: "flex",

                  alignItems: "center",

                  gap: 8,

                  padding: "5px 12px 5px 5px",

                  border: "1px solid #E2E8F0",

                  borderRadius: 8,
                }}
              >
                <div
                  style={{
                    width: 28,

                    height: 28,

                    borderRadius: "50%",

                    background: "linear-gradient(135deg, #1E3A5F, #2563EB)",

                    display: "flex",

                    alignItems: "center",

                    justifyContent: "center",

                    fontSize: 11,

                    fontWeight: 700,

                    color: "#fff",
                  }}
                >
                  <MyAvatar kind="person" size={16} />
                </div>
                <span
                  style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}
                >
                  {profile.name}
                </span>
              </div>
            )}
          </div>
        </div>

        <main
          style={{
            flex: 1,

            padding: isMobile ? "18px 14px 80px" : "28px 28px 80px",

            display: "flex",

            flexDirection: "column",

            gap: 22,
          }}
        >
          {analyticsError && (
            <div
              style={{
                padding: "10px 16px",
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: 8,
                color: "#DC2626",
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              Couldn't load platform analytics: {analyticsError}
            </div>
          )}
          {/* Page header row */}
          <div
            style={{
              display: "flex",

              alignItems: "flex-start",

              justifyContent: "space-between",

              gap: 16,

              flexWrap: "wrap",
            }}
          >
            <div>
              <h1
                style={{
                  margin: "0 0 4px",

                  fontSize: isMobile ? 20 : 24,

                  fontWeight: 800,

                  color: "#0F172A",

                  letterSpacing: "-0.03em",
                }}
              >
                Regional Enterprise Project Analytics
              </h1>
              <p style={{ margin: 0, fontSize: 13, color: "#64748B" }}>
                Decision-support data for the Tagum City IT student ecosystem ·{" "}
                {dateRange}
              </p>
            </div>
            <div
              style={{
                display: "flex",

                gap: 8,

                flexWrap: "wrap",

                alignItems: "center",
              }}
            >
              {/* Date range filter */}
              <div style={{ position: "relative" }}>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  style={{
                    padding: "8px 32px 8px 12px",

                    border: "1px solid #E2E8F0",

                    borderRadius: 8,

                    background: "#fff",

                    fontSize: 13,

                    fontFamily: "Inter, sans-serif",

                    color: "#334155",

                    fontWeight: 600,

                    outline: "none",

                    cursor: "pointer",

                    appearance: "none",
                  }}
                >
                  {["Last 30 Days", "Academic Year 2026", "All Sprints"].map(
                    (o) => (
                      <option key={o}>{o}</option>
                    ),
                  )}
                </select>
                <span
                  style={{
                    position: "absolute",

                    right: 10,

                    top: "50%",

                    transform: "translateY(-50%)",

                    color: "#94A3B8",

                    pointerEvents: "none",

                    lineHeight: 0,
                  }}
                >
                  <IconChevron size={13} />
                </span>
              </div>
              {/* Export button */}
              <button
                style={{
                  display: "flex",

                  alignItems: "center",

                  gap: 6,

                  padding: "8px 16px",

                  borderRadius: 8,

                  border: "none",

                  background: "#2563EB",

                  color: "#fff",

                  fontSize: 13,

                  fontWeight: 700,

                  cursor: "pointer",

                  fontFamily: "Inter, sans-serif",

                  whiteSpace: "nowrap",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M7 2v7M4 6l3 3 3-3M2 11h10"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {isMobile ? "Export (PDF/Excel)" : "Export Report (PDF/Excel)"}
              </button>
            </div>
          </div>

          {/* ── KPI row ────────────────────────────────────────────── */}
          <div
            style={{
              display: "grid",

              gridTemplateColumns: isMobile
                ? "1fr"
                : isTablet
                  ? "1fr 1fr"
                  : "repeat(4, 1fr)",

              gap: 14,
            }}
          >
            {kpis.map((kpi, i) => (
              <div
                key={i}
                style={{
                  background: "#fff",

                  border: "1px solid #E2E8F0",

                  borderRadius: 12,

                  padding: "20px 22px",

                  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",

                  position: "relative",

                  overflow: "hidden",
                }}
              >
                {/* Background accent stripe */}
                <div
                  style={{
                    position: "absolute",

                    top: 0,

                    left: 0,

                    right: 0,

                    height: 3,

                    background: CAT5[i],

                    borderRadius: "12px 12px 0 0",
                  }}
                />
                <div
                  style={{
                    display: "flex",

                    alignItems: "flex-start",

                    justifyContent: "space-between",

                    marginBottom: 10,
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,

                      fontWeight: 700,

                      color: "#94A3B8",

                      textTransform: "uppercase",

                      letterSpacing: "0.07em",

                      lineHeight: 1.4,

                      maxWidth: 140,
                    }}
                  >
                    {kpi.label}
                  </span>
                  <span style={{ fontSize: 20 }}>{kpi.icon}</span>
                </div>
                <div
                  style={{
                    fontSize: isMobile ? 28 : 32,

                    fontWeight: 900,

                    color: "#0F172A",

                    letterSpacing: "-0.04em",

                    lineHeight: 1,

                    marginBottom: 6,
                  }}
                >
                  {kpi.value}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  {kpi.trend === "up" && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M2 9L6 3l4 6"
                        stroke={kpi.subColor}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {kpi.trend === "warning" && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M6 2v4M6 8.5v.5"
                        stroke={kpi.subColor}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  <span
                    style={{
                      fontSize: 12,

                      fontWeight: 600,

                      color: kpi.subColor,
                    }}
                  >
                    {kpi.sub}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* ── Charts row ─────────────────────────────────────────── */}
          <div
            style={{
              display: "grid",

              gridTemplateColumns: isNarrow ? "1fr" : "1fr 1fr",

              gap: 20,
            }}
          >
            {/* Tech Stack Distribution — horizontal bar */}
            <ChartCard
              title="Tech Stack Distribution"
              subtitle="Technology demand among local MSME projects"
            >
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={techStackData}
                  layout="vertical"
                  margin={{ top: 4, right: 36, left: 0, bottom: 0 }}
                  barSize={14}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F1F5F9"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{
                      fontSize: 11,

                      fill: "#94A3B8",

                      fontFamily: "Inter, sans-serif",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={104}
                    tick={{
                      fontSize: 12,

                      fill: "#475569",

                      fontFamily: "Inter, sans-serif",

                      fontWeight: 600,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#F8FAFC" }}
                    contentStyle={tooltipStyle}
                    formatter={(value: unknown) => {
                      const v = typeof value === "number" ? value : 0;

                      return [`${v}%`, "Share"] as const;
                    }}
                  />
                  <Bar dataKey="pct" radius={[0, 4, 4, 0]}>
                    {techStackData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              {/* Legend */}
              <div
                style={{
                  display: "flex",

                  flexWrap: "wrap",

                  gap: "6px 14px",

                  marginTop: 10,
                }}
              >
                {techStackData.map((d) => (
                  <span
                    key={d.name}
                    style={{
                      display: "inline-flex",

                      alignItems: "center",

                      gap: 5,

                      fontSize: 11.5,

                      color: "#475569",

                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        width: 8,

                        height: 8,

                        borderRadius: 2,

                        background: d.fill,

                        flexShrink: 0,
                      }}
                    />
                    {d.name} <span style={{ color: "#94A3B8" }}>{d.pct}%</span>
                  </span>
                ))}
              </div>
            </ChartCard>

            {/* Barangay Distribution — vertical bar */}
            <ChartCard
              title="Business Distribution by Barangay"
              subtitle="Project requests across Tagum City commercial zones"
            >
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={barangayData}
                  margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
                  barSize={28}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F1F5F9"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{
                      fontSize: 11,

                      fill: "#94A3B8",

                      fontFamily: "Inter, sans-serif",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{
                      fontSize: 11,

                      fill: "#94A3B8",

                      fontFamily: "Inter, sans-serif",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#F8FAFC" }}
                    contentStyle={tooltipStyle}
                    formatter={(value: unknown) => {
                      const v = typeof value === "number" ? value : 0;

                      return [v, "Projects"] as const;
                    }}
                  />
                  <Bar dataKey="projects" radius={[4, 4, 0, 0]}>
                    {barangayData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div
                style={{
                  display: "flex",

                  flexWrap: "wrap",

                  gap: "6px 14px",

                  marginTop: 10,
                }}
              >
                {barangayData.map((d) => (
                  <span
                    key={d.name}
                    style={{
                      display: "inline-flex",

                      alignItems: "center",

                      gap: 5,

                      fontSize: 11.5,

                      color: "#475569",

                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        width: 8,

                        height: 8,

                        borderRadius: 2,

                        background: d.fill,

                        flexShrink: 0,
                      }}
                    />
                    {d.name}{" "}
                    <span style={{ color: "#94A3B8" }}>{d.projects}</span>
                  </span>
                ))}
              </div>
            </ChartCard>
          </div>

          {/* ── Trajectory chart (full width) ──────────────────────── */}
          <ChartCard
            title="Monthly Project Onboarding & Completion Trajectory"
            subtitle="New project bids initiated vs. verified milestones completed · 6-month capstone window"
            action={
              <div style={{ display: "flex", gap: 14 }}>
                {[
                  { label: "Bids Initiated", color: CAT5[0] },

                  { label: "Milestones Completed", color: CAT5[1] },
                ].map((l) => (
                  <span
                    key={l.label}
                    style={{
                      display: "inline-flex",

                      alignItems: "center",

                      gap: 5,

                      fontSize: 12,

                      color: "#475569",

                      fontWeight: 600,
                    }}
                  >
                    <span
                      style={{
                        width: 24,

                        height: 3,

                        borderRadius: 2,

                        background: l.color,

                        display: "inline-block",
                      }}
                    />
                    {!isMobile && l.label}
                  </span>
                ))}
              </div>
            }
          >
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={trajectoryData}
                margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradBids" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CAT5[0]} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={CAT5[0]} stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient
                    id="gradCompleted"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={CAT5[1]} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={CAT5[1]} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#F1F5F9"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  tick={{
                    fontSize: 12,

                    fill: "#94A3B8",

                    fontFamily: "Inter, sans-serif",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{
                    fontSize: 11,

                    fill: "#94A3B8",

                    fontFamily: "Inter, sans-serif",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: unknown, name: unknown) => {
                    const v = typeof value === "number" ? value : 0;

                    const n = typeof name === "string" ? name : String(name);

                    return [
                      v,

                      n === "bids" ? "Bids Initiated" : "Milestones Completed",
                    ] as const;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bids"
                  stroke={CAT5[0]}
                  strokeWidth={2}
                  fill="url(#gradBids)"
                  dot={{ r: 4, fill: CAT5[0], strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{
                    r: 6,

                    fill: CAT5[0],

                    stroke: "#fff",

                    strokeWidth: 2,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="completions"
                  stroke={CAT5[1]}
                  strokeWidth={2}
                  fill="url(#gradCompleted)"
                  dot={{ r: 4, fill: CAT5[1], strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{
                    r: 6,

                    fill: CAT5[1],

                    stroke: "#fff",

                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* ── Audit log table ────────────────────────────────────── */}
          <div
            style={{
              background: "#fff",

              border: "1px solid #E2E8F0",

              borderRadius: 12,

              overflow: "hidden",

              boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
            }}
          >
            <div
              style={{
                padding: "18px 22px 14px",

                borderBottom: "1px solid #F1F5F9",

                display: "flex",

                alignItems: "center",

                justifyContent: "space-between",

                flexWrap: "wrap",

                gap: 10,
              }}
            >
              <div>
                <div
                  style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}
                >
                  Recent System Activity & Dispute Alerts
                </div>
                <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>
                  Real verification, contract, and milestone events
                </div>
              </div>
              <button
                onClick={() => onAdminNav?.("auditlogs")}
                style={{
                  fontSize: 12.5,

                  fontWeight: 700,

                  color: "#2563EB",

                  background: "none",

                  border: "none",

                  cursor: "pointer",

                  fontFamily: "Inter, sans-serif",

                  display: "flex",

                  alignItems: "center",

                  gap: 4,
                }}
              >
                View Full Audit Log <IconExternal size={11} />
              </button>
            </div>
            {auditLoading ? (
              <EmptyState variant="loading" message="Loading audit log…" />
            ) : auditError ? (
              <EmptyState variant="error" message={`Failed to load: ${auditError}`} />
            ) : auditLog.length === 0 ? (
              <EmptyState icon={<IconLogs size={20} />} message="No audit events yet. They'll show up here as verifications, awards, and milestone reviews happen." />
            ) : (
              <AuditTable rows={auditLog.slice(0, 5)} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

// ─── PendingVerification placeholder (for unverified roles) ──────────────────

// Shown when a non-admin user is authenticated but not 'Verified'.

// Per clarification #2: displays a centered status card instead of feature UI.

function PendingVerification({
  role,

  verification,

  onLogout,
}: {
  role: AppRole;

  verification: string;

  onLogout: () => void;
}) {
  // Determine human-readable role label

  const roleLabel =
    role === "student"
      ? "Student Developer"
      : role === "enterprise"
        ? "Enterprise Client"
        : role;

  const isRejected = verification === "Rejected";

  return (
    <div
      style={{
        minHeight: "60vh",

        display: "flex",

        alignItems: "center",

        justifyContent: "center",

        padding: "40px 20px",
      }}
    >
      <Card
        style={{
          maxWidth: 560,

          width: "100%",

          padding: 32,

          textAlign: "center" as const,
        }}
      >
        <div
          style={{
            width: 56,

            height: 56,

            borderRadius: "50%",

            margin: "0 auto 16px",

            background: isRejected ? "#FEF2F2" : "#FFFBEB",

            border: `1.5px solid ${isRejected ? "#FECACA" : "#FDE68A"}`,

            display: "flex",

            alignItems: "center",

            justifyContent: "center",

            fontSize: 24,
          }}
        >
          {isRejected ? "✕" : "⏳"}
        </div>
        <h2
          style={{
            margin: "0 0 8px",

            fontSize: 20,

            fontWeight: 800,

            color: "#0F172A",

            letterSpacing: "-0.02em",
          }}
        >
          {isRejected ? "Verification Rejected" : "Verification Pending"}
        </h2>
        <p
          style={{
            margin: "0 0 12px",

            fontSize: 13.5,

            color: "#64748B",

            lineHeight: 1.6,
          }}
        >
          Your <strong style={{ color: "#334155" }}>{roleLabel}</strong> account
          status is <StatusPill status={verification} />.
          {isRejected
            ? " Please review your submitted documents and re-apply or contact your PSITS chapter."
            : " A PSITS Moderator will review your documents shortly. You will gain access to your dashboard once verified."}
        </p>
        <div
          style={{
            display: "flex",

            gap: 10,

            justifyContent: "center",

            marginTop: 20,

            flexWrap: "wrap",
          }}
        >
          <button
            onClick={onLogout}
            style={{
              padding: "10px 18px",

              borderRadius: 8,

              border: "1.5px solid #E2E8F0",

              background: "#fff",

              color: "#475569",

              fontSize: 13,

              fontWeight: 600,

              cursor: "pointer",

              fontFamily: "Inter, sans-serif",
            }}
          >
            Back to Login
          </button>
          {!isRejected && (
            <span
              style={{
                display: "inline-flex",

                alignItems: "center",

                gap: 6,

                padding: "10px 14px",

                borderRadius: 8,

                background: "#EFF6FF",

                border: "1px solid #BFDBFE",

                color: "#2563EB",

                fontSize: 12.5,

                fontWeight: 600,
              }}
            >
              <IconShield size={14} /> In partnership with PSITS Tagum
            </span>
          )}
        </div>
      </Card>
    </div>
  );
}

// ─── Shared top bar (student pages) ──────────────────────────────────────────
// Same bar on every student page: the page's name, then help, notifications,
// the signed-in user (a shortcut to their profile) and logout.
function AppTopBar({
  title,
  isMobile,
  onMenu,
  onProfile,
  onLogout,
  extra,
}: {
  title: string;
  isMobile: boolean;
  onMenu: () => void;
  onProfile: () => void;
  onLogout: () => void;
  extra?: React.ReactNode;
}) {
  const profile = useDevProfile();
  const name = getCachedAuthProfile()?.name || profile.name;

  return (
    <header
      style={{
        background: "#fff",
        borderBottom: "1px solid #E2E8F0",
        padding: isMobile ? "10px 16px" : "12px 32px",
        minHeight: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        position: "sticky",
        top: 0,
        zIndex: 30,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        {isMobile && (
          <button
            onClick={onMenu}
            aria-label="Open menu"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", lineHeight: 0, padding: 6, borderRadius: 8 }}
          >
            <IconMenu size={20} />
          </button>
        )}
        <div
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 700,
            color: "#0F172A",
            letterSpacing: "-0.01em",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {extra}
        <HelpButton />
        <NotificationBell />
        {!isMobile && (
          <button
            onClick={onProfile}
            title="View your profile"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 12px 4px 4px",
              border: "1px solid #E2E8F0",
              borderRadius: 99,
              background: "#fff",
              cursor: "pointer",
              fontFamily: "Inter, sans-serif",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#F8FAFC")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${profile.avatarColors[0]}, ${profile.avatarColors[1]})`,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              <MyAvatar kind="person" size={16} />
            </span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#334155", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {name}
            </span>
          </button>
        )}
        <button
          onClick={onLogout}
          style={{
            padding: "7px 12px",
            borderRadius: 8,
            border: "1px solid #E2E8F0",
            background: "#fff",
            color: "#475569",
            fontSize: 12.5,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "Inter, sans-serif",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "#F8FAFC")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
        >
          Log out
        </button>
      </div>
    </header>
  );
}

// Overdue only when the date has actually passed; otherwise a neutral reminder.
function DeadlineChip({ label, date }: { label: string; date: string }) {
  const due = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdue = !Number.isNaN(due.getTime()) && due < today;
  const c = overdue
    ? { bg: "#FEF2F2", border: "#FECACA", fg: "#DC2626" }
    : { bg: "#F8FAFC", border: "#E2E8F0", fg: "#475569" };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "5px 12px",
        borderRadius: 99,
        background: c.bg,
        border: `1px solid ${c.border}`,
        color: c.fg,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.fg }} />
      {overdue ? `${label} overdue · ${date.split(",")[0]}` : `${label} due ${date.split(",")[0]}`}
    </span>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState<AppPage>("auth");

  const project = useProjectStore();

  const profile = useDevProfile();

  const clientProfile = useClientProfile();

  const [devNav, setDevNav] = useState("dashboard");

  // Set by "Message Owner" on a listing so Messages opens on that conversation.
  const [openConversationId, setOpenConversationId] = useState<string | null>(null);

  const [adminNav, setAdminNav] = useState("verification");

  const [sprintNav, setSprintNav] = useState("sprint");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Edge: SSR/test has no window — guard initial width
  const [windowWidth, setWindowWidth] = useState(() => {
    try {
      return typeof window !== "undefined" ? window.innerWidth : 1024;
    } catch {
      return 1024;
    }
  });

  // ─── Role-based access (Option B: Strict Separation) ────────────────────

  // Resolved on sign-in from AuthPage email+role; drives switcher visibility & guards.

  // Best practice: single source of truth (roleAccess.ts) + memoization to avoid re-renders.

  const [appRole, setAppRole] = useState<AppRole>("guest");

  useEffect(() => {
    // Performance: passive listener avoids blocking scroll
    const handler = () => {
      try {
        setWindowWidth(window.innerWidth);
      } catch {
        // ignore — window may be mocked
      }
    };

    window.addEventListener("resize", handler, { passive: true } as AddEventListenerOptions);

    return () => window.removeEventListener("resize", handler);
  }, []);

  const isMobile = windowWidth < 768;

  const isTablet = windowWidth >= 768 && windowWidth < 1024;

  const collapsed = isTablet;

  // ─── Derived auth & gating ─────────────────────────────────────────────

  // isAuthenticated: only true after successful sign-in (page !== 'auth' + role !== guest)

  const isAuthenticated = page !== "auth" && appRole !== "guest";

  // isPending: non-admin unverified users see placeholder instead of feature pages

  const activeVerification =
    appRole === "enterprise"
      ? clientProfile.verificationStatus
      : profile.verificationStatus;

  const showPending =
    isAuthenticated && isPendingVerification(appRole, activeVerification);

  // Memoized visible pages for switcher — filters out 'auth' always (per spec: Hide Login & Registration)

  // Performance: O(7) small array — useMemo avoids new identity per render and prevents effect loops

  // D1: enterprise uses sidebar-only Post a Project, floating nav hidden per Clarification 4
  const visiblePages = useMemo<AppPage[]>(() => {
    try {
      if (!isAuthenticated) return [] as AppPage[];
      // Best practice: every role is sidebar-only now — hide the floating
      // pill entirely (each role's sidebar carries every page it can reach,
      // including the cross-page jump the switcher used to be the only way
      // to make — AdminSidebar for admin, as of the admin nav rework).
      if (appRole === "enterprise" || appRole === "student" || appRole === "admin") return [] as AppPage[];

      const allowed = getAllowedPages(appRole);

      // Filter out 'auth' (hidden per spec) and keep order from ALL_SWITCHER_PAGES

      return (ALL_SWITCHER_PAGES as readonly AppPage[]).filter(
        (p) => p !== "auth" && allowed.includes(p),
      );
    } catch {
      return [] as AppPage[];
    }
  }, [isAuthenticated, appRole]);

  // ─── Real contract self-heal ─────────────────────────────────────────────
  // A slow/racy first fetch right after sign-in shouldn't permanently read as
  // "no contract" — retry a few times (capped, so a genuinely contract-less
  // real account doesn't poll forever) until it lands or we give up.
  const contractRetriesRef = useRef(0);

  useEffect(() => {
    if (!isAuthenticated || !getCachedAuthProfile()) {
      contractRetriesRef.current = 0;
      return;
    }
    if (isUsingRealContract() || !hasAttemptedContractLoad()) return;
    if (contractRetriesRef.current >= 3) return;

    contractRetriesRef.current += 1;
    const timer = setTimeout(() => loadRealContractForCurrentUser(), 1200);
    return () => clearTimeout(timer);
  }, [isAuthenticated, project]);

  // ─── Route guard: prevent deep navigation to unauthorized page ──────────

  // Edge case: user manually calls setPage('analytics') as student → redirect to first allowed.

  // Also handles corrupted page state on hot-reload. Uses timeout with cleanup to avoid setState after unmount.

  useEffect(() => {
    let cancelled = false;

    let timer: ReturnType<typeof setTimeout> | null = null;

    try {
      if (!isAuthenticated) return;

      if (showPending) return; // pending users stay on current page but see placeholder

      if (!isPageAllowed(page, appRole)) {
        const fallback =
          ROLE_PAGE_MAP[appRole as Exclude<AppRole, "guest">]?.[0];

        if (fallback && fallback !== page) {
          timer = setTimeout(() => {
            if (!cancelled) setPage(fallback);
          }, 0);
        }
      }
    } catch {
      // Error handling: fail closed — reset to auth on unexpected exception

      timer = setTimeout(() => {
        if (!cancelled) {
          setAppRole("guest");

          setPage("auth");
        }
      }, 0);
    }

    return () => {
      cancelled = true;

      if (timer) clearTimeout(timer);
    };
  }, [page, appRole, isAuthenticated, showPending]);

  // ─── Logout handler ─────────────────────────────────────────────────────

  // Resets role & verification and returns to auth; switcher automatically hides via isAuthenticated.

  const handleLogout = () => {
    try {
      // Reset to default profiles (clears verification override if any)

      signInAs(undefined);

      signInAsClient(undefined);
    } catch {
      /* ignore store reset errors */
    }

    void signOutUser(); // best-effort Supabase session teardown; UI state resets regardless

    clearRealContract();
    clearRealDevProfile();

    setAppRole("guest");

    setPage("auth");

    // Reset nav state to avoid stale tab on next login (best practice)

    setDevNav("dashboard");

    setSprintNav("sprint");

    setAdminNav("verification");

    setSidebarOpen(false);
  };

  // Single admin-only nav handler — AdminSidebar renders the same way on
  // every page admin can reach (developer/admin/sprint/milestone/analytics),
  // all routed through here, so admin never needs the floating bottom page
  // switcher the way student/enterprise don't (see visiblePages below).
  const onAdminNav = (id: string) => {
    if (id === "profile") setPage("developer");
    else if (id === "sprint") setPage("sprint");
    else if (id === "milestone") setPage("milestone");
    else if (id === "analytics") setPage("analytics");
    else {
      setPage("admin");
      setAdminNav(id); // verification / auditlogs / settings
    }
    setSidebarOpen(false);
  };

  const adminActiveNavId =
    page === "developer"
      ? "profile"
      : page === "sprint"
        ? "sprint"
        : page === "milestone"
          ? "milestone"
          : page === "analytics"
            ? "analytics"
            : adminNav;

  // ─── Sign-in application ────────────────────────────────────────────────
  // Shared by AuthPage's onSignedIn callback and the session-restore effect
  // below, so a returning user with a live Supabase session lands on the
  // same page a fresh sign-in would.
  const applySignIn = (email: string, role: "student" | "enterprise" | "admin") => {
    let resolved: AppRole;

    try {
      resolved = resolveRole(email, role);
    } catch {
      resolved = "student"; // fail closed to least privilege
    }

    setAppRole(resolved);

    try {
      if (resolved === "enterprise") {
        signInAsClient(email);

        setPage("milestone");
      } else if (resolved === "admin") {
        signInAs(email);

        setPage("admin");
      } else {
        signInAs(email);

        setPage("developer");

        setDevNav("dashboard");
      }

      loadRealContractForCurrentUser();
      loadRealDevProfileForCurrentUser();
    } catch {
      setPage("auth");
    }
  };

  // Restore a live Supabase session on page load/refresh so the user isn't
  // bounced back to the login screen while their auth token is still valid.
  useEffect(() => {
    let cancelled = false;

    restoreSession()
      .then((profile) => {
        if (cancelled || !profile) return;
        applySignIn(profile.email, profile.role);
      })
      .catch(() => {
        // no session / lookup failed — stay on the auth page
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLiveActivityHeartbeat();

  // Password-recovery flow: Supabase fires this event once it parses the
  // recovery token out of the URL from a password-reset email link.
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (passwordRecovery) {
    return <SetNewPasswordScreen onDone={() => setPasswordRecovery(false)} />;
  }

  return (
    <div
      style={{
        fontFamily: "Inter, sans-serif",

        background: "#F8FAFC",

        minHeight: "100vh",
      }}
    >
      {isAuthenticated && !showPending && <FloatingHelpButton />}
      {/* Page switcher strip — only after login, hides Login & Registration (auth) */}
      {/* Spec: "Only show after login" + "Hide Login & Registration screen in page switcher" */}
      {isAuthenticated && visiblePages.length > 0 && (
        <div
          style={{
            position: "fixed",

            bottom: 20,

            left: "50%",

            transform: "translateX(-50%)",

            background: "#0F172A",

            borderRadius: 99,

            padding: "5px 6px",

            display: "flex",

            gap: 4,

            zIndex: 200,

            boxShadow: "0 4px 16px rgba(0,0,0,0.25)",

            maxWidth: "90vw",

            overflowX: "auto",
          }}
        >
          {visiblePages.map((pid) => {
            const meta = PAGE_META[pid];

            const isActive = page === pid;

            return (
              <button
                key={pid}
                onClick={() => setPage(pid)}
                aria-selected={isActive}
                style={{
                  padding: "7px 16px",

                  borderRadius: 99,

                  border: "none",

                  background: isActive ? "#2563EB" : "transparent",

                  color: isActive ? "#fff" : "#94A3B8",

                  fontSize: 12,

                  fontWeight: 600,

                  cursor: "pointer",

                  fontFamily: "Inter, sans-serif",

                  transition: "all 0.15s",

                  whiteSpace: "nowrap",

                  flexShrink: 0,
                }}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      )}

      {page === "auth" ? (
        <AuthPage onSignedIn={applySignIn} />
      ) : page === "developer" ? (
        showPending ? (
          <PendingVerification
            role={appRole}
            verification={activeVerification}
            onLogout={handleLogout}
          />
        ) : (
          <div style={{ display: "flex" }}>
            {/* Mobile overlay */}
            {isMobile && sidebarOpen && (
              <div
                onClick={() => setSidebarOpen(false)}
                style={{
                  position: "fixed",

                  inset: 0,

                  background: "rgba(0,0,0,0.35)",

                  zIndex: 40,
                }}
              />
            )}
            {(isMobile ? sidebarOpen : true) && (
              <div
                style={
                  isMobile
                    ? {
                        position: "fixed",

                        left: 0,

                        top: 0,

                        bottom: 0,

                        zIndex: 50,
                      }
                    : {}
                }
              >
                {appRole === "admin" ? (
                  <AdminSidebar
                    active={adminActiveNavId}
                    onNav={onAdminNav}
                    collapsed={collapsed}
                  />
                ) : (
                  <StudentSidebar
                    active={devNav === "dashboard" ? "profile" : devNav}
                    onNav={(id) => {
                      if (id === "sprintoverview" || id === "sprint") {
                        setSprintNav(id === "sprint" ? "sprint" : "dashboard");
                        setPage("sprint");
                      } else {
                        setDevNav(id === "profile" ? "dashboard" : id);
                      }

                      setSidebarOpen(false);
                    }}
                    collapsed={collapsed}
                  />
                )}
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <AppTopBar
                title={
                  ({
                    dashboard: "Developer Profile",
                    marketplace: "Marketplace",
                    bids: "Bids",
                    resumecheck: "Resume Check",
                    messages: "Messages",
                    settings: "Settings",
                  } as Record<string, string>)[devNav] ?? "Developer Profile"
                }
                isMobile={isMobile}
                onMenu={() => setSidebarOpen(true)}
                onProfile={() => setDevNav("dashboard")}
                onLogout={handleLogout}
              />
              <main
                style={{
                  padding: isMobile ? "20px 16px 80px" : "32px 32px 80px",
                }}
              >
                <div key={devNav} className="sm-page" style={{ maxWidth: 960, margin: "0 auto" }}>
                  {devNav === "dashboard" ? (
                    <DeveloperProfile isMobile={isMobile} isOwnProfile={true} />
                  ) : devNav === "marketplace" && appRole !== "admin" ? (
                    <MarketplaceFeed
                      isMobile={isMobile}
                      onMessageOwner={async (enterpriseId) => {
                        setOpenConversationId(await startConversationWith(enterpriseId));
                        setDevNav("messages");
                      }}
                    />
                  ) : devNav === "bids" && appRole !== "admin" ? (
                    <BidsView isMobile={isMobile} />
                  ) : devNav === "resumecheck" && appRole !== "admin" ? (
                    <Suspense fallback={<div style={{ padding: 40, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>Loading Resume Check…</div>}>
                      <ResumeCheckPage />
                    </Suspense>
                  ) : devNav === "messages" ? (
                    <MessagesView isMobile={isMobile} initialConversationId={openConversationId} />
                  ) : devNav === "settings" ? (
                    <SettingsView />
                  ) : (
                    <DeveloperProfile isMobile={isMobile} isOwnProfile={true} />
                  )}
                </div>
              </main>
            </div>
          </div>
        )
      ) : page === "admin" ? (
        <div style={{ display: "flex" }}>
          {isMobile && sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              style={{
                position: "fixed",

                inset: 0,

                background: "rgba(0,0,0,0.5)",

                zIndex: 40,
              }}
            />
          )}
          {(isMobile ? sidebarOpen : true) && (
            <div
              style={
                isMobile
                  ? {
                      position: "fixed",

                      left: 0,

                      top: 0,

                      bottom: 0,

                      zIndex: 50,
                    }
                  : {}
              }
            >
              <AdminSidebar
                active={adminActiveNavId}
                onNav={onAdminNav}
                collapsed={collapsed}
              />
            </div>
          )}
          <div
            style={{
              flex: 1,

              minWidth: 0,

              display: "flex",

              flexDirection: "column",
            }}
          >
            {/* Admin top bar */}
            <div
              style={{
                background: "#fff",

                borderBottom: "1px solid #E2E8F0",

                padding: isMobile ? "12px 16px" : "14px 32px",

                display: "flex",

                alignItems: "center",

                justifyContent: "space-between",

                position: "sticky",

                top: 0,

                zIndex: 30,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {isMobile && (
                  <button
                    onClick={() => setSidebarOpen(true)}
                    style={{
                      background: "none",

                      border: "none",

                      cursor: "pointer",

                      color: "#94A3B8",

                      lineHeight: 0,

                      padding: 4,
                    }}
                  >
                    <IconMenu size={20} />
                  </button>
                )}
                <div>
                  {!isMobile && (
                    <div
                      style={{
                        fontSize: 11,

                        color: "#94A3B8",

                        fontWeight: 600,

                        textTransform: "uppercase",

                        letterSpacing: "0.05em",
                      }}
                    >
                      Regional Admin Dashboard
                    </div>
                  )}
                  <div
                    style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}
                  >
                    StartupMatch · Tagum City
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <HelpButton /><NotificationBell />
                {!isMobile && (
                  <div
                    style={{
                      display: "flex",

                      alignItems: "center",

                      gap: 8,

                      padding: "5px 12px 5px 5px",

                      border: "1px solid #E2E8F0",

                      borderRadius: 8,
                    }}
                  >
                    <div
                      style={{
                        width: 28,

                        height: 28,

                        borderRadius: "50%",

                        background: "linear-gradient(135deg, #1E3A5F, #2563EB)",

                        display: "flex",

                        alignItems: "center",

                        justifyContent: "center",

                        fontSize: 11,

                        fontWeight: 700,

                        color: "#fff",
                      }}
                    >
                      <MyAvatar kind="person" size={16} />
                    </div>
                    <span
                      style={{
                        fontSize: 13,

                        fontWeight: 600,

                        color: "#334155",
                      }}
                    >
                      {profile.name}
                    </span>
                  </div>
                )}
                {/* Logout — always accessible post-login */}
                <button
                  onClick={handleLogout}
                  style={{
                    padding: "6px 12px",

                    borderRadius: 6,

                    border: "1px solid #E2E8F0",

                    background: "#fff",

                    color: "#64748B",

                    fontSize: 12,

                    fontWeight: 600,

                    cursor: "pointer",

                    fontFamily: "Inter, sans-serif",
                  }}
                >
                  Logout
                </button>
              </div>
            </div>

            <main
              style={{
                flex: 1,

                padding: isMobile ? "20px 16px 80px" : "28px 32px 80px",

                overflowY: "auto",
              }}
            >
              {adminNav === "auditlogs" ? (
                <AuditLogsPage />
              ) : adminNav === "support" ? (
                <SupportTicketsPage isMobile={isMobile} />
              ) : adminNav === "settings" ? (
                <SettingsView />
              ) : (
                <VerificationQueue isMobile={isMobile} />
              )}
            </main>
          </div>
        </div>
      ) : page === "sprint" ? (
        showPending ? (
          <PendingVerification
            role={appRole}
            verification={activeVerification}
            onLogout={handleLogout}
          />
        ) : (
          /* ── Sprint Dashboard ────────────────────────────────────────── */

          <div style={{ display: "flex" }}>
            {isMobile && sidebarOpen && (
              <div
                onClick={() => setSidebarOpen(false)}
                style={{
                  position: "fixed",

                  inset: 0,

                  background: "rgba(0,0,0,0.35)",

                  zIndex: 40,
                }}
              />
            )}
            {(isMobile ? sidebarOpen : true) && (
              <div
                style={
                  isMobile
                    ? {
                        position: "fixed",

                        left: 0,

                        top: 0,

                        bottom: 0,

                        zIndex: 50,
                      }
                    : {}
                }
              >
                {appRole === "admin" ? (
                  <AdminSidebar
                    active={adminActiveNavId}
                    onNav={onAdminNav}
                    collapsed={collapsed}
                  />
                ) : (
                  <StudentSidebar
                    active={sprintNav === "dashboard" ? "sprintoverview" : sprintNav}
                    onNav={(id) => {
                      if (id === "sprintoverview") {
                        setSprintNav("dashboard");
                      } else if (id === "sprint") {
                        setSprintNav("sprint");
                      } else {
                        setPage("developer");
                        setDevNav(id === "profile" ? "dashboard" : id);
                      }

                      setSidebarOpen(false);
                    }}
                    collapsed={collapsed}
                  />
                )}
              </div>
            )}
            <div
              style={{
                flex: 1,

                minWidth: 0,

                display: "flex",

                flexDirection: "column",
              }}
            >
              <AppTopBar
                title={sprintNav === "dashboard" ? "Sprint Overview" : sprintNav === "sprint" ? "Sprint Board" : "Sprint Dashboard"}
                isMobile={isMobile}
                onMenu={() => setSidebarOpen(true)}
                onProfile={() => {
                  setPage("developer");
                  setDevNav("dashboard");
                }}
                onLogout={handleLogout}
                extra={
                  !isMobile && (!getCachedAuthProfile() || isUsingRealContract())
                    ? (() => {
                        const due = project.phases.find((p) => p.status === "active" || p.status === "in_review");
                        return due && due.dev.deadline && due.dev.deadline !== "TBD" ? (
                          <DeadlineChip label={`Sprint ${due.number}`} date={due.dev.deadline} />
                        ) : project.deadline ? (
                          <DeadlineChip label="Project" date={project.deadline} />
                        ) : null;
                      })()
                    : null
                }
              />

              <main
                style={{
                  flex: 1,

                  padding: isMobile ? "20px 16px 80px" : "28px 32px 80px",

                  overflowY: "auto",
                }}
              >
                <div key={sprintNav} className="sm-page">
                {sprintNav === "dashboard" ? (
                  <SprintOverview
                    isMobile={isMobile}
                    isTablet={isTablet}
                    onNavigate={() => setSprintNav("sprint")}
                  />
                ) : sprintNav === "sprint" ? (
                  <SprintDashboard isMobile={isMobile} isTablet={isTablet} appRole={appRole} />
                ) : sprintNav === "bids" ? (
                  <BidsView isMobile={isMobile} />
                ) : sprintNav === "messages" ? (
                  <MessagesView isMobile={isMobile} />
                ) : (
                  <SettingsView />
                )}
                </div>
              </main>
            </div>
          </div>
        )
      ) : page === "milestone" ? (
        showPending ? (
          <PendingVerification
            role={appRole}
            verification={activeVerification}
            onLogout={handleLogout}
          />
        ) : (
          /* ── Client Milestone Tracking ──────────────────────────────── */

          <MilestoneTrackingPage
            isMobile={isMobile}
            isTablet={isTablet}
            collapsed={collapsed}
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            onLogout={handleLogout}
            appRole={appRole}
            onAdminNav={onAdminNav}
          />
        )
      ) : (
        /* ── Enterprise Analytics ────────────────────────────────────── */

        <EnterpriseAnalyticsPage
          isMobile={isMobile}
          isTablet={isTablet}
          collapsed={collapsed}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          onLogout={handleLogout}
          onAdminNav={onAdminNav}
        />
      )}
    </div>
  );
}
