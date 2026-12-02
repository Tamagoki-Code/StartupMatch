import { useState, useEffect, useRef, useLayoutEffect } from "react"

import { signInUser, signUpUser, requestPasswordReset } from "./supabaseAuth"
import { uploadVerificationDocument } from "./cloudinary"

// ─── Icons ─────────────────────────────────────────────────────────────────────

function IconMail({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect
        x="2"
        y="4"
        width="16"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M2.5 6l7.5 5 7.5-5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconLock({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect
        x="3.5"
        y="9"
        width="13"
        height="8"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M6.5 9V6.5a3.5 3.5 0 017 0V9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconEye({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M1.5 10S5 5.5 10 5.5 18.5 10 18.5 10 15 14.5 10 14.5 1.5 10 1.5 10z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="10" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function IconEyeOff({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M1.5 10S5 5.5 10 5.5c1.6 0 3 .5 4.2 1.4M6.1 7.2C4 8.5 2.5 10 2.5 10S6 14.5 10 14.5c1.3 0 2.6-.4 3.7-1.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M3 3l14 14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7.7 7.9a2.5 2.5 0 003.4 3.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconUser({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3.5 17c0-3.5 2.9-5.5 6.5-5.5s6.5 2 6.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconGraduation({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M10 3L1 8l9 5 9-5-9-5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M5 10v4c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M14 7.5V4l2-1.5v3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconBuilding({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <rect
        x="3"
        y="3"
        width="9"
        height="14"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12 8h3v9h-3M6 6.5h3M6 9.5h3M6 12.5h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M6.5 17v2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconShieldKey({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M10 2L3 4.5v5c0 3.7 3 7 7 8 4-1 7-4.3 7-8v-5L10 2z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="9" r="2" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M10 11v3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconArrowRight({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path
        d="M2 8h11M9 3.5L13.5 8 9 12.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconCheck({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 13 13" fill="none">
      <path
        d="M2 6.5l3 3 6-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconShieldSmall({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <path
        d="M7 1.5l5 1.8v3.9c0 2.8-2 5.2-5 5.9-3-.7-5-3.1-5-5.9V3.3L7 1.5z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconUserCheck({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <circle cx="8.5" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M2.5 17c0-3 2.5-5 6-5 1.2 0 2.3.3 3.2.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M12.5 15l2 2 3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconUpload({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M10 13V3.5M6.5 7L10 3.5 13.5 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 13.5V15a2 2 0 002 2h10a2 2 0 002-2v-1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      style={{ animation: "authSpin 0.8s linear infinite" }}
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
      <path d="M14 8a6 6 0 00-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function IconAlertTriangle({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path
        d="M8.68 3.36L1.98 15a1.5 1.5 0 001.3 2.25h13.44a1.5 1.5 0 001.3-2.25L11.32 3.36a1.5 1.5 0 00-2.64 0z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M10 8v3.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="10" cy="14.1" r="0.9" fill="currentColor" />
    </svg>
  )
}

// ─── Brand ─────────────────────────────────────────────────────────────────────

function BrandLogo({ compact = false, subtitle = true }: { compact?: boolean; subtitle?: boolean }) {
  const markSize = subtitle ? 36 : 26
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: markSize,
          height: markSize,
          borderRadius: subtitle ? 9 : 7,
          flexShrink: 0,

          background: "rgba(255,255,255,0.16)",
          border: "1px solid rgba(255,255,255,0.25)",

          display: "flex",
          alignItems: "center",
          justifyContent: "center",

          backdropFilter: "blur(4px)",
        }}
      >
        {/* Same mark as public/favicon.svg: two overlapping circles, the match. */}
        <svg width={subtitle ? 22 : 16} height={subtitle ? 22 : 16} viewBox="0 0 26 26" fill="none" aria-hidden="true">
          <path d="M13 6.66a7.5 7.5 0 010 12.68 7.5 7.5 0 010-12.68z" fill="#93C5FD" />
          <circle cx="9" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
          <circle cx="17" cy="13" r="7.5" stroke="#fff" strokeWidth="2.6" />
        </svg>
      </div>
      {!compact && (
        <div style={{ lineHeight: 1 }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: subtitle ? 16 : 13,
              color: "#fff",
              letterSpacing: "-0.02em",
            }}
          >
            Startup-Match
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: 10.5,
                color: "rgba(255,255,255,0.7)",
                fontWeight: 500,
                marginTop: 2,
              }}
            >
              Tagum City Developer Platform
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Left panel illustration ──────────────────────────────────────────────────

function BrandIllustration() {
  return (
    <svg
      width="460"
      height="340"
      viewBox="0 0 460 340"
      fill="none"
      style={{ display: "block", maxWidth: "100%" }}
    >
      {/* soft background blobs */}
      <circle cx="80" cy="60" r="90" fill="#FFFFFF" opacity="0.06" />
      <circle cx="410" cy="300" r="110" fill="#FFFFFF" opacity="0.06" />

      {/* connection nodes */}
      <path
        d="M46 210c30-30 70-34 96-20M340 120c22-26 56-28 84-16"
        stroke="#FFFFFF"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <circle cx="40" cy="212" r="7" fill="#FFFFFF" fillOpacity="0.9" />
      <circle cx="430" cy="102" r="7" fill="#FFFFFF" fillOpacity="0.9" />

      {/* main mockup card */}
      <g filter="url(#sm_shadow)">
        <rect x="40" y="60" width="380" height="210" rx="18" fill="#FFFFFF" />
      </g>
      {/* header row */}
      <circle cx="66" cy="86" r="4" fill="#F87171" />
      <circle cx="80" cy="86" r="4" fill="#FBBF24" />
      <circle cx="94" cy="86" r="4" fill="#34D399" />
      <text
        x="114"
        y="90"
        fontFamily="Inter, sans-serif"
        fontSize="12"
        fontWeight="700"
        fill="#1D4ED8"
      >
        Startup-Match · Tagum
      </text>
      <rect x="330" y="76" width="70" height="20" rx="10" fill="#EFF6FF" />
      <text
        x="340"
        y="90"
        fontFamily="Inter, sans-serif"
        fontSize="10"
        fontWeight="700"
        fill="#2563EB"
      >
        LIVE · 4 bids
      </text>

      {/* collaboration: student -> msme */}
      <circle
        cx="92"
        cy="160"
        r="24"
        fill="url(#sm_av1)"
        stroke="#93C5FD"
        strokeWidth="2"
      />
      <text
        x="92"
        y="165"
        fontFamily="Inter, sans-serif"
        fontSize="12"
        fontWeight="700"
        fill="#1D4ED8"
        textAnchor="middle"
      >
        LC
      </text>
      <circle
        cx="132"
        cy="196"
        r="18"
        fill="url(#sm_av2)"
        stroke="#6EE7B7"
        strokeWidth="2"
      />
      <text
        x="132"
        y="201"
        fontFamily="Inter, sans-serif"
        fontSize="11"
        fontWeight="700"
        fill="#065F46"
        textAnchor="middle"
      >
        TA
      </text>
      <text
        x="92"
        y="198"
        fontFamily="Inter, sans-serif"
        fontSize="11"
        fontWeight="600"
        fill="#334155"
        textAnchor="middle"
      >
        React Dev
      </text>

      {/* connecting dashed line with arrow */}
      <path
        d="M158 175h74"
        stroke="#CBD5E1"
        strokeWidth="2"
        strokeDasharray="5 5"
      />
      <path d="M226 170l10 5-10 5z" fill="#93C5FD" />
      <text
        x="180"
        y="166"
        fontFamily="Inter, sans-serif"
        fontSize="10"
        fontWeight="600"
        fill="#64748B"
      >
        matching
      </text>

      {/* msme card */}
      <rect
        x="240"
        y="138"
        width="150"
        height="74"
        rx="12"
        fill="#F8FAFC"
        stroke="#E2E8F0"
        strokeWidth="1.5"
      />
      <rect x="254" y="152" width="26" height="26" rx="7" fill="#EFF6FF" />
      <path
        d="M262 166h10M262 161h10M262 171h10"
        stroke="#2563EB"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <text
        x="290"
        y="160"
        fontFamily="Inter, sans-serif"
        fontSize="12"
        fontWeight="700"
        fill="#0F172A"
      >
        Davao Fruits Corp.
      </text>
      <text
        x="290"
        y="176"
        fontFamily="Inter, sans-serif"
        fontSize="10"
        fontWeight="500"
        fill="#64748B"
      >
        Agri-business · Magugpo West
      </text>
      <rect x="254" y="184" width="52" height="16" rx="8" fill="#16A34A" />
      <text
        x="280"
        y="196"
        fontFamily="Inter, sans-serif"
        fontSize="9"
        fontWeight="700"
        fill="#FFFFFF"
        textAnchor="middle"
      >
        VERIFIED
      </text>
      <rect
        x="312"
        y="184"
        width="64"
        height="16"
        rx="8"
        fill="#FFFBEB"
        stroke="#FDE68A"
        strokeWidth="1"
      />
      <text
        x="344"
        y="196"
        fontFamily="Inter, sans-serif"
        fontSize="9"
        fontWeight="700"
        fill="#D97706"
        textAnchor="middle"
      >
        ₱ 12,500 escrow
      </text>

      {/* milestone progress */}
      <rect x="64" y="228" width="160" height="6" rx="3" fill="#E2E8F0" />
      <rect x="64" y="228" width="104" height="6" rx="3" fill="url(#sm_bar)" />
      <text
        x="64"
        y="250"
        fontFamily="Inter, sans-serif"
        fontSize="10"
        fontWeight="600"
        fill="#64748B"
      >
        Milestone 2 of 4 approved
      </text>
      <text
        x="220"
        y="250"
        fontFamily="Inter, sans-serif"
        fontSize="10"
        fontWeight="700"
        fill="#2563EB"
        textAnchor="end"
      >
        65%
      </text>

      {/* floating: verified */}
      <g filter="url(#sm_shadow)">
        <rect x="318" y="28" width="108" height="34" rx="17" fill="#16A34A" />
      </g>
      <path
        d="M334 45l5 5 10-10"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="354"
        y="49"
        fontFamily="Inter, sans-serif"
        fontSize="11"
        fontWeight="700"
        fill="#FFFFFF"
      >
        PSITS Verified
      </text>

      {/* floating: portfolio */}
      <g filter="url(#sm_shadow)">
        <rect x="20" y="272" width="118" height="34" rx="17" fill="#FFFFFF" />
      </g>
      <path
        d="M38 288h22M42 281h14M42 295h14"
        stroke="#1D4ED8"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <text
        x="70"
        y="293"
        fontFamily="Inter, sans-serif"
        fontSize="11"
        fontWeight="700"
        fill="#1D4ED8"
      >
        PSITS Portfolio
      </text>

      <defs>
        <linearGradient id="sm_shadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B1E4B" stopOpacity="0" />
          <stop offset="100%" stopColor="#0B1E4B" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="sm_av1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DBEAFE" />
          <stop offset="100%" stopColor="#BFDBFE" />
        </linearGradient>
        <linearGradient id="sm_av2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D1FAE5" />
          <stop offset="100%" stopColor="#A7F3D0" />
        </linearGradient>
        <linearGradient id="sm_bar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
    </svg>
  )
}

// ─── Form field wrapper ────────────────────────────────────────────────────────

function Field({
  icon,
  right,
  children,
}: {
  icon?: React.ReactNode

  right?: React.ReactNode

  children: React.ReactNode
}) {
  const [focused, setFocused] = useState(false)

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        height: 46,

        padding: "0 14px",
        borderRadius: 10,
        background: "#fff",

        border: `1.5px solid ${focused ? "#2563EB" : "#E2E8F0"}`,

        boxShadow: focused ? "0 0 0 3px rgba(37,99,235,0.12)" : "none",

        transition: "border-color 0.15s, box-shadow 0.15s",
      }}
    >
      {icon && (
        <span
          style={{
            color: focused ? "#2563EB" : "#94A3B8",
            lineHeight: 0,
            flexShrink: 0,
            transition: "color 0.15s",
          }}
        >
          {icon}
        </span>
      )}
      <div
        style={{ flex: 1, display: "flex", alignItems: "center" }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {children}
      </div>
      {right}
    </div>
  )
}

// ─── Roles ─────────────────────────────────────────────────────────────────────

type Role = "student" | "enterprise" | "admin"

const roleConfig: Record<Role, {
  title: string

  desc: string

  icon: React.ReactNode

  idLabel: string

  idPlaceholder: string

  emailPlaceholder: string

  emailLabel: string
}> = {
  student: {
    title: "Student Developer",

    desc: "I am an IT student seeking projects",

    icon: <IconGraduation size={20} />,

    idLabel: "Academic ID Number",

    idPlaceholder: "e.g. 2024-0123",

    emailPlaceholder: "you@school.edu.ph",

    emailLabel: "Institutional Email Address",
  },

  enterprise: {
    title: "Enterprise Client",

    desc: "I represent a local business / MSME",

    icon: <IconBuilding size={20} />,

    idLabel: "Business Permit / DTI Registration No.",

    idPlaceholder: "e.g. DTI-REG-2025-XXXXX",

    emailPlaceholder: "you@business.com.ph",

    emailLabel: "Business Email Address",
  },

  admin: {
    title: "Regional Administrator",

    desc: "PSITS Officer / Academic Faculty",

    icon: <IconShieldKey size={20} />,

    idLabel: "Faculty / Officer ID",

    idPlaceholder: "e.g. FAC-2025-0188",

    emailPlaceholder: "you@psits.org.ph",

    emailLabel: "Official Email Address",
  },
}

// ─── Shared: image upload field for registration ────────────────────────────

function DocumentUploadField({
  label,
  hint,
  file,
  onChange,
}: {
  label: string
  hint?: string
  file: File | null
  onChange: (file: File | null) => void
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 22 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{label}</label>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          height: 46,
          padding: "0 14px",
          borderRadius: 10,
          background: file ? "#F0FDF4" : "#fff",
          border: `1.5px dashed ${file ? "#86EFAC" : "#CBD5E1"}`,
          cursor: "pointer",
          transition: "background 0.15s, border-color 0.15s",
        }}
      >
        <span style={{ color: file ? "#16A34A" : "#94A3B8", lineHeight: 0, flexShrink: 0 }}>
          {file ? <IconCheck size={16} /> : <IconUpload size={18} />}
        </span>
        <span
          style={{
            flex: 1,
            fontSize: 13,
            fontWeight: file ? 600 : 400,
            color: file ? "#166534" : "#94A3B8",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {file ? file.name : "Choose an image (JPG, PNG)…"}
        </span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#2563EB", flexShrink: 0 }}>
          {file ? "Change" : "Browse"}
        </span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
        />
      </label>
      {hint && <span style={{ fontSize: 11, color: "#94A3B8" }}>{hint}</span>}
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function AuthPage({ onSignedIn }: {
  onSignedIn?: (email: string, role: Role) => void
} = {}) {
  const [mode, setMode] = useState<"signin" | "register">("signin")

  const [role, setRole] = useState<Role>("student")

  const [showPassword, setShowPassword] = useState(false)

  const [remember, setRemember] = useState(true)

  const [error, setError] = useState<string | null>(null)

  // Distinguishes a real auth/server failure (worth the "logged" notice) from
  // a plain client-side validation message — both render in the same banner.
  const [authFailureError, setAuthFailureError] = useState(false)

  const [notice, setNotice] = useState<string | null>(null)

  const [signIn, setSignIn] = useState({ email: "", password: "" })

  const [register, setRegister] = useState({
    fullName: "",
    businessName: "",
    email: "",
    password: "",
    idNumber: "",
  })
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [establishmentPhotoFile, setEstablishmentPhotoFile] = useState<File | null>(null)
  const [uploadingDocument, setUploadingDocument] = useState(false)

  // Persistence: remember ToS checkbox per Clarification 3 — versioned, fail silently on private mode/SSR
  // Best practice: lazy initializer reads localStorage once, guards window existence
  const [agreed, setAgreed] = useState(() => {
    try {
      if (typeof window === "undefined" || !window.localStorage) return false
      return window.localStorage.getItem("tosAgreed_v1") === "1"
    } catch {
      return false
    }
  })
  const [tosOpen, setTosOpen] = useState(false)
  const [eulaOpen, setEulaOpen] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState("")
  const [forgotStatus, setForgotStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [forgotError, setForgotError] = useState<string | null>(null)

  // The site-wide terms footer is `position: fixed`, so the page needs
  // bottom padding to match — a static guess breaks on narrow screens where
  // the footer's copy wraps to 3 lines and gets much taller than desktop.
  const footerRef = useRef<HTMLDivElement>(null)
  const [footerHeight, setFooterHeight] = useState(60)
  useLayoutEffect(() => {
    const measure = () => {
      if (footerRef.current) setFooterHeight(footerRef.current.offsetHeight)
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [])

  // Persistence: write agreed to localStorage — fail silently on quota/security
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem("tosAgreed_v1", agreed ? "1" : "0")
      }
    } catch {
      // ignore
    }
  }, [agreed])

  // Edge: Esc closes legal modals — mirrors CredentialsModal pattern, preserves comments
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTosOpen(false)
        setEulaOpen(false)
      }
    }
    // Only listen when a modal is open — performance: avoid global listener otherwise
    if (tosOpen || eulaOpen) {
      document.addEventListener("keydown", handler)
      return () => document.removeEventListener("keydown", handler)
    }
  }, [tosOpen, eulaOpen])

  function switchMode(next: "signin" | "register") {
    setMode(next)

    setError(null)

    setNotice(null)
  }

  const [submitting, setSubmitting] = useState(false)

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()

    const validationError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signIn.email)
      ? "Please enter a valid email address"
      : signIn.password.length < 8
        ? "Password must be at least 8 characters"
        : null

    if (validationError) {
      setNotice(null)
      setAuthFailureError(false)
      setError(validationError)
      return
    }

    setError(null)
    setSubmitting(true)

    try {
      const profile = await signInUser({ email: signIn.email, password: signIn.password })

      setNotice("Sign in successful — redirecting to your dashboard…")

      try {
        onSignedIn?.(profile.email, profile.role)
      } catch {
        setNotice(null)
        setAuthFailureError(true)
        setError("Authentication Failed")
      }
    } catch (err) {
      setNotice(null)
      setAuthFailureError(true)
      setError(err instanceof Error ? err.message : "Authentication Failed")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()

    if (!agreed) {
      setNotice(null)
      setAuthFailureError(false)
      setError("Please agree to the Terms of Service & EULA")
      return
    }

    // Edge: trim fullName, guard non-string idNumber from corrupted state
    const validationError =
      typeof register.fullName !== "string" || register.fullName.trim().length === 0
        ? "Please enter your full name"
        : role === "enterprise" &&
            (typeof register.businessName !== "string" || register.businessName.trim().length === 0)
          ? "Please enter your business / organization name"
          : typeof register.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(register.email)
            ? "Please enter a valid email address"
            : typeof register.password !== "string" || register.password.length < 8
              ? "Password must be at least 8 characters"
              : typeof register.idNumber !== "string" || register.idNumber.trim().length === 0
                ? `Please enter your ${roleConfig[role].idLabel.toLowerCase()}`
                : role !== "admin" && !documentFile
                  ? `Please upload a photo of your ${roleConfig[role].idLabel.toLowerCase()}`
                  : role === "enterprise" && !establishmentPhotoFile
                    ? "Please upload a photo of your establishment"
                    : null

    if (validationError) {
      setNotice(null)
      setAuthFailureError(false)
      setError(validationError)
      return
    }

    setError(null)
    setSubmitting(true)

    try {
      let documentUrl: string | undefined
      let establishmentPhotoUrl: string | undefined
      if (documentFile || establishmentPhotoFile) {
        setUploadingDocument(true)
        try {
          if (documentFile) documentUrl = await uploadVerificationDocument(documentFile)
          if (establishmentPhotoFile) {
            establishmentPhotoUrl = await uploadVerificationDocument(establishmentPhotoFile)
          }
        } finally {
          setUploadingDocument(false)
        }
      }

      const { needsEmailConfirmation } = await signUpUser({
        fullName: register.fullName,
        businessName: role === "enterprise" ? register.businessName : undefined,
        email: register.email,
        password: register.password,
        role,
        idNumber: register.idNumber,
        documentUrl,
        establishmentPhotoUrl,
      })

      if (needsEmailConfirmation) {
        setNotice(
          "Verification request submitted — check your inbox to confirm your account.",
        )
      } else {
        setNotice("Account created — redirecting to your dashboard…")
        try {
          onSignedIn?.(register.email, role)
        } catch {
          setNotice(null)
          setAuthFailureError(true)
          setError("Registration Failed")
        }
      }
    } catch (err) {
      setNotice(null)
      setAuthFailureError(true)
      setError(err instanceof Error ? err.message : "Registration Failed")
    } finally {
      setSubmitting(false)
    }
  }

  const roleField = roleConfig[role]

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8FAFC",
        display: "flex",

        fontFamily: "Inter, sans-serif",
        overflowX: "hidden",
      }}
    >
      <style>{`@keyframes authSpin{to{transform:rotate(360deg)}}`}</style>
      {/* ── LEFT: Branding panel (desktop, ≥1024px) ───────────────────── */}
      <div
        className="hidden lg:flex"
        style={{
          flex: "0 0 50%",
          position: "relative",
          overflow: "hidden",

          background:
            "linear-gradient(165deg, #2563EB 0%, #1D4ED8 55%, #1E3A8A 100%)",

          flexDirection: "column",
          padding: "36px 48px",
        }}
      >
        {/* decorative glows */}
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -120,
            width: 420,
            height: 420,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(255,255,255,0.14), transparent 65%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -140,
            left: -100,
            width: 460,
            height: 460,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(96,165,250,0.28), transparent 65%)",
          }}
        />

        <div style={{ position: "relative", zIndex: 2 }}>
          <BrandLogo />
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 2,
            flex: 1,

            display: "flex",
            flexDirection: "column",
            alignItems: "center",

            justifyContent: "center",
            textAlign: "center",
            padding: "32px 8px 0",
          }}
        >
          <BrandIllustration />
          <h1
            style={{
              margin: "34px 0 0",
              fontSize: 36,
              fontWeight: 600,
              color: "#fff",

              letterSpacing: "-0.03em",
              lineHeight: 1.18,
              maxWidth: 560,
            }}
          >
            Bridging Tagum City's IT Talent with Local Enterprise Innovation.
          </h1>
          <p
            style={{
              margin: "16px 0 0",
              fontSize: 16,
              lineHeight: 1.6,
              color: "#BFDBFE",
              maxWidth: 500,
              fontWeight: 400,
            }}
          >
            A centralized platform for secure project bidding, milestone
            tracking, and verified PSITS portfolios.
          </p>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: "rgba(255,255,255,0.82)",
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          <IconShieldSmall size={15} />
          <span>
            In partnership with St. Mary's College of Tagum, Inc. &amp; Regional
            PSITS Chapters.
          </span>
        </div>
      </div>

      {/* ── RIGHT: Form panel ─────────────────────────────────────────── */}
      <div
        style={{
          flex: 1,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",

          background: "#F8FAFC",
          paddingBottom: footerHeight + 16,
        }}
      >
        {/* Mobile / tablet top strip (<1024px) — just enough brand to say
            whose form this is once the left panel's full lockup is gone;
            the `display: flex` used to live inline here too, which beat
            `lg:hidden`'s `display: none` at every width (inline style always
            wins over a class) and was why this never actually hid on desktop. */}
        <div
          className="flex lg:hidden"
          style={{
            height: 56,
            flexShrink: 0,
            padding: "0 20px",

            background:
              "linear-gradient(165deg, #2563EB 0%, #1D4ED8 60%, #1E3A8A 100%)",

            alignItems: "center",
          }}
        >
          <BrandLogo subtitle={false} />
        </div>

        {/* Form container */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",

            padding: "24px 20px 48px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 440,
              background: "#fff",

              border: "1px solid #E2E8F0",
              borderRadius: 16,

              boxShadow: "0px 1px 3px rgba(0,0,0,0.08)",
              padding: 40,
            }}
          >
            {/* Toggle tabs */}
            <div
              style={{
                display: "flex",
                background: "#F1F5F9",
                borderRadius: 12,
                padding: 4,
                gap: 4,

                marginBottom: 28,
              }}
            >
              {([
                { id: "signin", label: "Sign In" },

                { id: "register", label: "Create Account" },
              ] as const).map((tab) => {
                const active = mode === tab.id

                return (
                  <button
                    key={tab.id}
                    onClick={() => switchMode(tab.id)}
                    style={{
                      flex: 1,
                      padding: "9px 0",
                      borderRadius: 9,
                      border: "none",

                      background: active ? "#fff" : "transparent",

                      color: active ? "#2563EB" : "#64748B",

                      fontSize: 13.5,
                      fontWeight: active ? 700 : 500,

                      fontFamily: "Inter, sans-serif",
                      cursor: "pointer",

                      boxShadow: active
                        ? "0px 1px 3px rgba(0,0,0,0.1)"
                        : "none",

                      transition: "all 0.15s",
                    }}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {mode === "signin" ? (
              /* ── SIGN IN ─────────────────────────────────────────── */

              <form onSubmit={handleSignIn} noValidate>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#0F172A",
                    letterSpacing: "-0.02em",
                  }}
                >
                  Welcome Back to Startup-Match
                </h2>
                <p
                  style={{
                    margin: "6px 0 22px",
                    fontSize: 13.5,
                    color: "#64748B",
                  }}
                >
                  Enter your credentials to access your dashboard.
                </p>

                {/* Security feedback banner */}
                {error && (
                  <div
                    role="alert"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,

                      background: "#FEF2F2",
                      border: "1px solid #FECACA",
                      borderRadius: 10,

                      padding: "11px 14px",
                      marginBottom: 18,
                    }}
                  >
                    <span
                      style={{ color: "#DC2626", lineHeight: 0, marginTop: 1, flexShrink: 0 }}
                    >
                      <IconAlertTriangle size={16} />
                    </span>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: "#B91C1C",
                        lineHeight: 1.45,
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>{error}</div>
                      {authFailureError && (
                        <div style={{ color: "#DC2626", fontWeight: 500 }}>
                          Security event logged.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Email */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginBottom: 16,
                  }}
                >
                  <label
                    style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                  >
                    Email Address
                  </label>
                  <Field icon={<IconMail size={18} />}>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@email.com"
                      value={signIn.email}
                      onChange={(e) => {
                        setSignIn((s) => ({ ...s, email: e.target.value }))
                        setError(null)
                      }}
                      style={{
                        width: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",

                        fontFamily: "Inter, sans-serif",
                        fontSize: 13.5,
                        color: "#0F172A",
                      }}
                    />
                  </Field>
                </div>

                {/* Password */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginBottom: 14,
                  }}
                >
                  <label
                    style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                  >
                    Password
                  </label>
                  <Field
                    icon={<IconLock size={18} />}
                    right={
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#94A3B8",
                          lineHeight: 0,
                          padding: 4,
                          flexShrink: 0,
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.color = "#2563EB")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.color = "#94A3B8")
                        }
                      >
                        {showPassword ? (
                          <IconEyeOff size={18} />
                        ) : (
                          <IconEye size={18} />
                        )}
                      </button>
                    }
                  >
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={signIn.password}
                      onChange={(e) => {
                        setSignIn((s) => ({ ...s, password: e.target.value }))
                        setError(null)
                      }}
                      style={{
                        width: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",

                        fontFamily: "Inter, sans-serif",
                        fontSize: 13.5,
                        color: "#0F172A",
                      }}
                    />
                  </Field>
                </div>

                {/* Remember + forgot */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    marginBottom: 22,
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      fontSize: 12.5,
                      color: "#475569",
                      fontWeight: 500,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      style={{
                        accentColor: "#2563EB",
                        width: 15,
                        height: 15,
                        cursor: "pointer",
                      }}
                    />
                    Remember this device
                  </label>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      setForgotEmail(signIn.email)
                      setForgotStatus("idle")
                      setForgotError(null)
                      setForgotOpen(true)
                    }}
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: "#2563EB",
                      textDecoration: "none",
                    }}
                  >
                    Forgot Password?
                  </a>
                </div>

                {/* CTA */}
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    width: "100%",
                    height: 48,
                    borderRadius: 8,
                    border: "none",

                    background: submitting ? "#94A3B8" : "#2563EB",
                    color: "#fff",

                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: "Inter, sans-serif",

                    cursor: submitting ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",

                    justifyContent: "center",
                    gap: 8,

                    transition: "background 0.15s, box-shadow 0.15s",

                    boxShadow: "0px 2px 6px rgba(37,99,235,0.3)",
                  }}
                  onMouseEnter={(e) => {
                    if (submitting) return
                    e.currentTarget.style.background = "#1D4ED8"
                    e.currentTarget.style.boxShadow =
                      "0px 3px 8px rgba(37,99,235,0.35)"
                  }}
                  onMouseLeave={(e) => {
                    if (submitting) return
                    e.currentTarget.style.background = "#2563EB"
                    e.currentTarget.style.boxShadow =
                      "0px 2px 6px rgba(37,99,235,0.3)"
                  }}
                >
                  {submitting ? "Signing In…" : "Sign In to Dashboard"}{" "}
                  {submitting ? <Spinner size={16} /> : <IconArrowRight size={16} />}
                </button>

                {notice && (
                  <div
                    role="status"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,

                      background: "#F0FDF4",
                      border: "1px solid #BBF7D0",
                      borderRadius: 10,

                      padding: "11px 14px",
                      marginTop: 16,
                    }}
                  >
                    <span
                      style={{ color: "#16A34A", lineHeight: 0, marginTop: 2 }}
                    >
                      <IconCheck size={14} />
                    </span>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: "#166534",
                        fontWeight: 500,
                        lineHeight: 1.45,
                      }}
                    >
                      {notice}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    textAlign: "center",
                    marginTop: 20,
                    fontSize: 12.5,
                    color: "#64748B",
                  }}
                >
                  New to Startup-Match?{" "}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      switchMode("register")
                    }}
                    style={{
                      color: "#2563EB",
                      fontWeight: 600,
                      textDecoration: "none",
                    }}
                  >
                    Create an account
                  </a>
                </div>
              </form>
            ) : (
              /* ── CREATE ACCOUNT ───────────────────────────────────── */

              <form onSubmit={handleRegister} noValidate>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#0F172A",
                    letterSpacing: "-0.02em",
                  }}
                >
                  Create Your Account
                </h2>
                <p
                  style={{
                    margin: "6px 0 22px",
                    fontSize: 13.5,
                    color: "#64748B",
                  }}
                >
                  Select your role to register for verification.
                </p>

                {/* Security feedback banner */}
                {error && (
                  <div
                    role="alert"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,

                      background: "#FEF2F2",
                      border: "1px solid #FECACA",
                      borderRadius: 10,

                      padding: "11px 14px",
                      marginBottom: 18,
                    }}
                  >
                    <span
                      style={{ color: "#DC2626", lineHeight: 0, marginTop: 1, flexShrink: 0 }}
                    >
                      <IconAlertTriangle size={16} />
                    </span>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: "#B91C1C",
                        lineHeight: 1.45,
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>{error}</div>
                      {authFailureError && (
                        <div style={{ color: "#DC2626", fontWeight: 500 }}>
                          Security event logged.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Role selection */}
                <div
                  style={{ fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 8 }}
                >
                  I am registering as
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  {(Object.keys(roleConfig) as Role[]).map((r) => {
                    const cfg = roleConfig[r]

                    const selected = role === r

                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setRole(r)
                          setError(null)
                        }}
                        aria-pressed={selected}
                        onMouseEnter={(e) => {
                          if (!selected) e.currentTarget.style.borderColor = "#93C5FD"
                        }}
                        onMouseLeave={(e) => {
                          if (!selected) e.currentTarget.style.borderColor = "#E2E8F0"
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          width: "100%",

                          padding: "13px 14px",
                          textAlign: "left",
                          cursor: "pointer",

                          borderRadius: 12,
                          fontFamily: "Inter, sans-serif",

                          background: selected ? "#EFF6FF" : "#fff",

                          border: `1.5px solid ${
                            selected ? "#2563EB" : "#E2E8F0"
                          }`,

                          transition: "border-color 0.15s, background 0.15s",
                        }}
                      >
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 10,
                            flexShrink: 0,

                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",

                            background: selected ? "#DBEAFE" : "#F1F5F9",

                            color: selected ? "#1D4ED8" : "#64748B",

                            transition: "all 0.15s",
                          }}
                        >
                          {cfg.icon}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 14,
                              fontWeight: 700,
                              color: selected ? "#1D4ED8" : "#0F172A",
                            }}
                          >
                            {cfg.title}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "#64748B",
                              marginTop: 1,
                            }}
                          >
                            {cfg.desc}
                          </div>
                        </div>
                        <div
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: "50%",
                            flexShrink: 0,

                            border: `2px solid ${
                              selected ? "#2563EB" : "#CBD5E1"
                            }`,

                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",

                            transition: "border-color 0.15s",
                          }}
                        >
                          {selected && (
                            <div
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                background: "#2563EB",
                              }}
                            />
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Full Name */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginBottom: 16,
                  }}
                >
                  <label
                    style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                  >
                    Full Name
                  </label>
                  <Field icon={<IconUser size={18} />}>
                    <input
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Juan A. Dela Cruz"
                      value={register.fullName}
                      onChange={(e) => {
                        setRegister((s) => ({ ...s, fullName: e.target.value }))
                        setError(null)
                      }}
                      style={{
                        width: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",

                        fontFamily: "Inter, sans-serif",
                        fontSize: 13.5,
                        color: "#0F172A",
                      }}
                    />
                  </Field>
                </div>

                {/* Business Name (enterprise only) */}
                {role === "enterprise" && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      marginBottom: 16,
                    }}
                  >
                    <label
                      style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                    >
                      Business / Organization Name
                    </label>
                    <Field icon={<IconBuilding size={18} />}>
                      <input
                        type="text"
                        autoComplete="organization"
                        placeholder="e.g. Apokon Hardware MSME"
                        value={register.businessName}
                        onChange={(e) => {
                          setRegister((s) => ({ ...s, businessName: e.target.value }))
                          setError(null)
                        }}
                        style={{
                          width: "100%",
                          border: "none",
                          outline: "none",
                          background: "transparent",

                          fontFamily: "Inter, sans-serif",
                          fontSize: 13.5,
                          color: "#0F172A",
                        }}
                      />
                    </Field>
                  </div>
                )}

                {/* Email */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginBottom: 16,
                  }}
                >
                  <label
                    style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                  >
                    {roleField.emailLabel}
                  </label>
                  <Field icon={<IconMail size={18} />}>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder={roleField.emailPlaceholder}
                      value={register.email}
                      onChange={(e) => {
                        setRegister((s) => ({ ...s, email: e.target.value }))
                        setError(null)
                      }}
                      style={{
                        width: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",

                        fontFamily: "Inter, sans-serif",
                        fontSize: 13.5,
                        color: "#0F172A",
                      }}
                    />
                  </Field>
                </div>

                {/* Password */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginBottom: 16,
                  }}
                >
                  <label
                    style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                  >
                    Password
                  </label>
                  <Field
                    icon={<IconLock size={18} />}
                    right={
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#94A3B8",
                          lineHeight: 0,
                          padding: 4,
                          flexShrink: 0,
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.color = "#2563EB")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.color = "#94A3B8")
                        }
                      >
                        {showPassword ? (
                          <IconEyeOff size={18} />
                        ) : (
                          <IconEye size={18} />
                        )}
                      </button>
                    }
                  >
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Min. 8 characters"
                      value={register.password}
                      onChange={(e) => {
                        setRegister((s) => ({ ...s, password: e.target.value }))
                        setError(null)
                      }}
                      style={{
                        width: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",

                        fontFamily: "Inter, sans-serif",
                        fontSize: 13.5,
                        color: "#0F172A",
                      }}
                    />
                  </Field>
                  <span
                    style={{
                      fontSize: 11,
                      color: register.password.length >= 8 ? "#16A34A" : "#94A3B8",
                      transition: "color 0.15s",
                    }}
                  >
                    {register.password.length >= 8
                      ? "Looks good"
                      : "Use at least 8 characters"}
                  </span>
                </div>

                {/* Dynamic ID field based on role */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginBottom: 22,
                  }}
                >
                  <label
                    style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}
                  >
                    {roleField.idLabel}
                  </label>
                  <Field icon={<IconUserCheck size={18} />}>
                    <input
                      type="text"
                      placeholder={roleField.idPlaceholder}
                      value={register.idNumber}
                      onChange={(e) => {
                        setRegister((s) => ({ ...s, idNumber: e.target.value }))
                        setError(null)
                      }}
                      style={{
                        width: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",

                        fontFamily: "Inter, sans-serif",
                        fontSize: 13.5,
                        color: "#0F172A",
                      }}
                    />
                  </Field>
                </div>

                {/* Verification document upload(s) — required for student/enterprise */}
                {role !== "admin" && (
                  <>
                    <DocumentUploadField
                      label={`Upload a photo of your ${roleField.idLabel.toLowerCase()}`}
                      hint="Reviewed by a PSITS moderator before your account is verified. Not shared publicly."
                      file={documentFile}
                      onChange={(f) => {
                        setDocumentFile(f)
                        setError(null)
                      }}
                    />
                    {role === "enterprise" && (
                      <DocumentUploadField
                        label="Upload a photo of your establishment (exterior)"
                        hint="A photo of the storefront/premises taken from outside — helps confirm a real business location."
                        file={establishmentPhotoFile}
                        onChange={(f) => {
                          setEstablishmentPhotoFile(f)
                          setError(null)
                        }}
                      />
                    )}
                  </>
                )}

                {/* ToS checkbox */}
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    marginBottom: 16,
                    cursor: "pointer",
                    fontSize: 12.5,
                    color: "#475569",
                    lineHeight: 1.4,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    style={{ marginTop: 2, accentColor: "#2563EB", width: 15, height: 15, cursor: "pointer", flexShrink: 0 }}
                  />
                  <span>
                    I agree to the{" "}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        setTosOpen(true)
                      }}
                      style={{ color: "#2563EB", fontWeight: 600, textDecoration: "underline" }}
                    >
                      Terms of Service
                    </a>{" "}
                    &amp;{" "}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        setEulaOpen(true)
                      }}
                      style={{ color: "#2563EB", fontWeight: 600, textDecoration: "underline" }}
                    >
                      End User License Agreement
                    </a>
                  </span>
                </label>

                {/* CTA */}
                <button
                  type="submit"
                  disabled={!agreed || submitting}
                  style={{
                    width: "100%",
                    height: 48,
                    borderRadius: 8,
                    border: "none",
                    background: agreed && !submitting ? "#2563EB" : "#94A3B8",
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: "Inter, sans-serif",
                    cursor: agreed && !submitting ? "pointer" : "not-allowed",
                    opacity: agreed ? 1 : 0.7,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    transition: "background 0.15s, box-shadow 0.15s",
                    boxShadow: agreed ? "0px 2px 6px rgba(37,99,235,0.3)" : "none",
                  }}
                  onMouseEnter={(e) => {
                    if (!agreed || submitting) return
                    e.currentTarget.style.background = "#1D4ED8"
                    e.currentTarget.style.boxShadow = "0px 3px 8px rgba(37,99,235,0.35)"
                  }}
                  onMouseLeave={(e) => {
                    if (!agreed || submitting) return
                    e.currentTarget.style.background = "#2563EB"
                    e.currentTarget.style.boxShadow = "0px 2px 6px rgba(37,99,235,0.3)"
                  }}
                >
                  {uploadingDocument
                    ? "Uploading Document…"
                    : submitting
                      ? "Creating Account…"
                      : "Register & Request Verification"}{" "}
                  {submitting ? <Spinner size={16} /> : <IconArrowRight size={16} />}
                </button>

                {notice && (
                  <div
                    role="status"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,

                      background: "#F0FDF4",
                      border: "1px solid #BBF7D0",
                      borderRadius: 10,

                      padding: "11px 14px",
                      marginTop: 16,
                    }}
                  >
                    <span
                      style={{ color: "#16A34A", lineHeight: 0, marginTop: 2 }}
                    >
                      <IconCheck size={14} />
                    </span>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: "#166534",
                        fontWeight: 500,
                        lineHeight: 1.45,
                      }}
                    >
                      {notice}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    textAlign: "center",
                    marginTop: 20,
                    fontSize: 12.5,
                    color: "#64748B",
                  }}
                >
                  Already have an account?{" "}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      switchMode("signin")
                    }}
                    style={{
                      color: "#2563EB",
                      fontWeight: 600,
                      textDecoration: "none",
                    }}
                  >
                    Sign In
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
      <div
        ref={footerRef}
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 40,
          background: "#0F172A",
          color: "#CBD5E1",
          fontSize: 12,
          padding: "10px 20px",
          textAlign: "center",
          lineHeight: 1.5,
        }}
      >
        By using Startup-Match, you agree to our{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            setTosOpen(true)
          }}
          style={{ color: "#93C5FD", fontWeight: 600, textDecoration: "underline" }}
        >
          Terms of Service
        </a>
        , our{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            setEulaOpen(true)
          }}
          style={{ color: "#93C5FD", fontWeight: 600, textDecoration: "underline" }}
        >
          End User License Agreement
        </a>
        , and — for Enterprises posting a project — the Project Posting Terms shown at that step.
      </div>
      {tosOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tos-title"
          onClick={() => setTosOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.48)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 560, maxHeight: "80vh", overflow: "auto", boxShadow: "0px 8px 24px rgba(0,0,0,0.16)", padding: 24 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div id="tos-title" style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Terms of Service</div>
              <button onClick={() => setTosOpen(false)} aria-label="Close Terms of Service" style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", fontSize: 18 }}>×</button>
            </div>
            <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
              <p><strong>1. What Startup-Match Is</strong></p>
              <p>Startup-Match is a matching and project-tracking platform connecting verified PSITS student developers with local Tagum City businesses ("Enterprises") for short-term software projects. Startup-Match is <strong>not</strong> a party to any contract formed between a Student and an Enterprise, is <strong>not</strong> the employer of either party, and does not guarantee project outcomes, payment amounts, or availability of work. Nothing on this platform creates an employment, partnership, or agency relationship between Startup-Match, PSITS, the Student, or the Enterprise.</p>
              <p><strong>2. Accounts & Verification</strong></p>
              <p>Students verify with a valid academic ID; Enterprises verify with a valid DTI business permit. Accounts remain "Pending Review" until a PSITS Moderator approves them. Providing false identity, academic, or business information is grounds for immediate suspension and removal from the platform.</p>
              <p><strong>3. Student Time & Schedule Protections</strong></p>
              <ul style={{ margin: "4px 0", paddingLeft: 18 }}>
                <li>Enterprises must review a submitted milestone within <strong>5 business days</strong>. A milestone left un-reviewed past that window may be escalated by the Student for Moderator review, and the Student is not penalized for an Enterprise's delay.</li>
                <li>A Student's own submission deadline is not considered missed until <strong>3 calendar days after</strong> the stated deadline (grace period) — automated reminders are sent before that point, and only an unresolved miss past the grace period is auto-flagged for dispute.</li>
                <li>Students may request a deadline extension for officially declared academic activities (examination periods, required school events). Enterprises are expected to accommodate a reasonable, good-faith extension request; an unreasonable refusal is itself disputable.</li>
                <li>Project scope is fixed at contract award. Material scope additions beyond the agreed milestone description require either a deadline extension, a revised payout, or both — agreed by both parties before the Student is expected to act on them.</li>
                <li>Revisions are capped at <strong>2 rounds per milestone</strong> within the original deadline. Further revisions are a new, separately scoped and separately paid request.</li>
              </ul>
              <p><strong>4. Payment & Milestone Escrow</strong></p>
              <p>Payout per phase is fixed at contract award (total budget ÷ number of phases) and is tracked, not processed, by the platform — Startup-Match does not hold or transfer funds. Once an Enterprise marks a milestone "Approved," that milestone's payout is considered earned and non-revocable; a later dispute cannot claw back payment for already-approved work.</p>
              <p><strong>5. Disputes</strong></p>
              <p>Either party may raise a dispute on a specific milestone. PSITS Moderators mediate disputes using the platform's audit log (phase history, submission timestamps, comments) as the record of what actually happened, and aim to respond within 5 business days of a dispute being raised. Mediation outcomes may include: extending a deadline, approving a milestone as submitted, requiring a specific revision, or — only for conduct that violates these Terms — suspending an account.</p>
              <p><strong>6. Conduct</strong></p>
              <p>Honest milestone submissions, accurate business/academic information, and good-faith communication are required of both sides. Startup-Match reserves the right to suspend any account for verified false information, harassment, or repeated unresolved disputes attributable to one party.</p>
              <p><strong>7. Contact</strong></p>
              <p>For questions about these Terms, contact your PSITS chapter administrator.</p>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button onClick={() => setTosOpen(false)} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Close</button>
            </div>
          </div>
        </div>
      )}
      {eulaOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="eula-title"
          onClick={() => setEulaOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.48)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 560, maxHeight: "80vh", overflow: "auto", boxShadow: "0px 8px 24px rgba(0,0,0,0.16)", padding: 24 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div id="eula-title" style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>End User License Agreement</div>
              <button onClick={() => setEulaOpen(false)} aria-label="Close EULA" style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", fontSize: 18 }}>×</button>
            </div>
            <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
              <p><strong>1. License</strong></p>
              <p>Startup-Match is licensed, not sold. You receive a limited, revocable, non-transferable right to access the platform to post projects, bid, track milestones, and manage contracts under your verified role (Student, Enterprise, or PSITS Moderator). This license ends automatically if your account is suspended or you stop being a verified PSITS student, verified local Enterprise, or appointed Moderator.</p>
              <p><strong>2. Prohibited Uses</strong></p>
              <ul style={{ margin: "4px 0", paddingLeft: 18 }}>
                <li>Reverse engineering, decompiling, or scraping the platform or its APIs (including the milestone/bidding endpoints) outside normal browser use.</li>
                <li>Reselling, sublicensing, or providing platform access to anyone outside your verified account.</li>
                <li>Using a bid, award, or milestone as a pretext to route payment or communication entirely outside the platform in a way designed to avoid the dispute-resolution process in the Terms of Service.</li>
              </ul>
              <p><strong>3. Ownership of Submitted Work</strong></p>
              <p>Code, designs, and other deliverables a Student submits remain the Student's intellectual property <strong>until the corresponding milestone is marked "Approved."</strong> Upon approval, the Enterprise receives a usage license to that specific deliverable scoped to the awarded contract's budget and purpose — not a blanket transfer of all rights, and not retroactive to unapproved or disputed work. Portfolio display of completed, approved work (with client name) is permitted for the Student unless the Enterprise explicitly requests confidentiality in writing before award.</p>
              <p><strong>4. Data & Telemetry</strong></p>
              <p>By using the platform you consent to: PSITS verification logging (your submitted ID/permit documents, reviewed by Moderators only); milestone and bid activity logging (used for dispute mediation and regional analytics); and a presence signal (last-active timestamp) visible to Moderators and your own contract counterpart while a contract is active. Verification documents are not shared publicly.</p>
              <p><strong>5. No Warranty / Limitation of Liability</strong></p>
              <p>The platform is provided "as is," as a matching and tracking tool only. Startup-Match does not guarantee the accuracy of any party's profile, the quality of delivered work, or the outcome of any dispute, and is not liable for losses arising from a Student–Enterprise contract — that relationship and its risks are between the Student and the Enterprise.</p>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button onClick={() => setEulaOpen(false)} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Close</button>
            </div>
          </div>
        </div>
      )}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
          onClick={() => setForgotOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.48)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 400, boxShadow: "0px 8px 24px rgba(0,0,0,0.16)", padding: 24 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div id="forgot-title" style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Reset your password</div>
              <button onClick={() => setForgotOpen(false)} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", fontSize: 18 }}>×</button>
            </div>
            {forgotStatus === "sent" ? (
              <p style={{ fontSize: 13, color: "#16A34A", lineHeight: 1.6 }}>
                If an account exists for {forgotEmail || "that email"}, a reset link has been sent. Check your inbox.
              </p>
            ) : (
              <>
                <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6, marginBottom: 12 }}>
                  Enter your account email and we'll send a link to set a new password.
                </p>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@email.com"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #E2E8F0",
                    fontSize: 13.5,
                    marginBottom: 8,
                  }}
                />
                {forgotError && (
                  <p style={{ fontSize: 12.5, color: "#DC2626", marginBottom: 8 }}>{forgotError}</p>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                  <button
                    onClick={() => setForgotOpen(false)}
                    style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#475569", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                  <button
                    disabled={forgotStatus === "sending" || !forgotEmail.trim()}
                    onClick={async () => {
                      setForgotStatus("sending")
                      setForgotError(null)
                      try {
                        await requestPasswordReset(forgotEmail)
                        setForgotStatus("sent")
                      } catch (err) {
                        setForgotStatus("error")
                        setForgotError(err instanceof Error ? err.message : "Failed to send reset email")
                      }
                    }}
                    style={{
                      padding: "8px 16px",
                      borderRadius: 8,
                      border: "none",
                      background: "#2563EB",
                      color: "#fff",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: forgotStatus === "sending" ? "default" : "pointer",
                      opacity: forgotStatus === "sending" ? 0.7 : 1,
                    }}
                  >
                    {forgotStatus === "sending" ? "Sending…" : "Send reset link"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
