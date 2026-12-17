import type { CSSProperties, ReactNode } from "react";

import { IconInbox } from "./icons";

// ─── Shared primitives ──────────────────────────────────────────────────────────

export function Card({
  children,

  style = {},
}: {
  children: ReactNode;

  style?: CSSProperties;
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
export function daysLeftText(days: number): string {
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

export function StatusPill({ status }: { status: string }) {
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
export function ConfirmModal({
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

export function SkillTag({ label }: { label: string }) {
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

// One component for the three "nothing to show yet" situations: still
// loading (skeleton lines), failed (red, announced), or genuinely empty.
export function EmptyState({
  message,
  variant = "empty",
  icon,
}: {
  message: string;
  variant?: "empty" | "loading" | "error";
  icon?: ReactNode;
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
