// src/lib/hrms-template-schema.ts
import {
  BRAND_HERO_GRADIENT,
  normalizeFreeformDocument,
  type CanvasElement,
  type FontFamilyKey,
  type FreeformDocument,
  type FreeformSection,
} from "@/data/about-us-defaults";

export type HrmsEditorMode = "structured" | "freeform";

export type HrmsSectionType =
  | "feature"
  | "capability_grid"
  | "architecture_diagram"
  | "stats_strip"
  | "closing_banner"
  | "faq"
  | "rich_text";

export type HrmsHeroStyle =
  | "blueprint-split"
  | "classic-centered"
  | "brand-gradient"
  | "minimal";

export type HrmsBackdropPattern = "dots" | "grid" | "none";

export type HrmsCardAccent =
  | "blue"
  | "amber"
  | "indigo"
  | "sky"
  | "teal"
  | "emerald"
  | "purple"
  | "rose";

export type HrmsTemplateTheme = {
  paletteId: string;
  heroStyle: HrmsHeroStyle;
  fontFamily: FontFamilyKey;
  backdropPattern: HrmsBackdropPattern;
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  headingColor: string;
  accentColor: string;
  bodyTextColor: string;
  eyebrowBg: string;
  eyebrowText: string;
  eyebrowBorder: string;
  eyebrowDot: string;
  closingBannerBg: string;
  closingBannerEyebrow: string;
  closingBannerText: string;
  cardRadius: number;
  spacing: "compact" | "normal" | "spacious";
  showRelatedModules: boolean;
  defaultTrustPills: string[];
};

export type HubSpokePillar = {
  title: string;
  subtitle: string;
  icon?: string;
  accent?: "blue" | "amber";
};

export type WorkflowStepItem = {
  title: string;
  subtitle: string;
  badge?: string;
  icon?: string;
  accent?: "blue" | "amber";
};

export type HrmsDiagramType = "hub-spoke" | "workflow" | "canvas";

export type DiagramNodeKind = "card" | "hub" | "pill" | "text";
export type DiagramConnectorStyle = "solid" | "dashed" | "dotted";
export type DiagramArrowHead = "end" | "both" | "start" | "none";
export type DiagramConnectorRoute = "straight" | "curved" | "orthogonal";
export type DiagramAnchorSide = "top" | "right" | "bottom" | "left" | "auto";

export type DiagramNode = {
  id: string;
  kind: DiagramNodeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: string;
  points?: string[];
  bgColor: string;
  borderColor: string;
  textColor: string;
  subtitleColor?: string;
  iconBgColor?: string;
  iconColor?: string;
  borderRadius?: number;
};

export type DiagramConnector = {
  id: string;
  fromNodeId?: string;
  toNodeId?: string;
  fromSide?: DiagramAnchorSide;
  toSide?: DiagramAnchorSide;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  label?: string;
  color: string;
  strokeWidth: number;
  lineStyle: DiagramConnectorStyle;
  routeStyle: DiagramConnectorRoute;
  arrowHead: DiagramArrowHead;
};

export type HubSpokeDiagramConfig = {
  diagramType?: HrmsDiagramType;
  headerLabel: string;
  statusBadge: string;
  pillars: HubSpokePillar[];
  workflowSteps?: WorkflowStepItem[];
  mobileConnectorLabel: string;
  hubEyebrow: string;
  hubTitle: string;
  hubSubtitle: string;
  hubBadge: string;
  downstreamLabel: string;
  syncHighlight?: string;
  downstreamModules: string[];
  footerNote: string;
  primaryColor: string;
  secondaryColor: string;
  accentGoldColor: string;
  /** Real interactive WYSIWYG diagram canvas state */
  canvasHeight?: number;
  canvasBgColor?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  showDotGrid?: boolean;
  canvasNodes?: DiagramNode[];
  canvasConnectors?: DiagramConnector[];
};

export type HrmsHeroConfig = {
  eyebrow?: string;
  subtitle?: string;
  introHtml?: string;
  secondaryText?: string;
  visualType?: "diagram" | "image" | "video" | "none";
  visualCardTitle?: string;
  visualCardStatus?: string;
  mediaSrc?: string;
  mediaAlt?: string;
  diagram?: HubSpokeDiagramConfig;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
};

export type CapabilityCardItem = {
  id: string;
  kicker?: string;
  icon: string;
  accent: HrmsCardAccent;
  title: string;
  description: string;
  richHtml?: string;
  bullets: string[];
};

export type StatCardItem = {
  id: string;
  value: string;
  label: string;
  accent?: HrmsCardAccent;
};

export type FaqItem = {
  id: string;
  question: string;
  answerHtml: string;
};

export type HrmsSectionConfig = {
  eyebrow?: string;
  richHtml?: string;
  customBg?: string;
  customGradient?: string;
  columns?: 2 | 3 | 4;
  cards?: CapabilityCardItem[];
  diagram?: HubSpokeDiagramConfig;
  stats?: StatCardItem[];
  faqs?: FaqItem[];
  pills?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  bannerBg?: string;
  bannerEyebrowColor?: string;
  forceSplitLayout?: boolean;
};

export type HrmsStructuredSection = {
  id?: string;
  section_type: HrmsSectionType;
  title: string;
  subtitle: string;
  description: string;
  layout: "center" | "left-media" | "right-media" | "full-width";
  media_type: "none" | "image" | "video";
  media_src: string;
  media_alt: string;
  bg_color: string;
  config: HrmsSectionConfig;
  order_index?: number;
};

export type HrmsTemplateRecord = {
  id: string;
  slug: string;
  name: string;
  description: string;
  mode: HrmsEditorMode;
  is_system: boolean;
  is_default: boolean;
  theme: HrmsTemplateTheme;
  hero_defaults: HrmsHeroConfig;
  starter_sections: HrmsStructuredSection[];
  freeform_doc: FreeformDocument | null;
  created_at?: string | null;
  updated_at?: string | null;
  usage_count?: number;
};

// ---------------------------------------------------------------------------
// Canonical Default Themes & Presets (Personnel Hub Redesign = First/Default)
// ---------------------------------------------------------------------------

export const ENTERPRISE_BLUEPRINT_THEME: HrmsTemplateTheme = {
  paletteId: "enterprise-navy",
  heroStyle: "blueprint-split",
  fontFamily: "inter",
  backdropPattern: "dots",
  bgFrom: "#FFFFFF",
  bgVia: "#F8FAFC",
  bgTo: "#F1F5F9",
  headingColor: "#0F2544",
  accentColor: "#1D4ED8",
  bodyTextColor: "#475569",
  eyebrowBg: "#FFFBEB",
  eyebrowText: "#92400E",
  eyebrowBorder: "#FCD34D",
  eyebrowDot: "#F59E0B",
  closingBannerBg: "#0F2544",
  closingBannerEyebrow: "#FCD34D",
  closingBannerText: "#F1F5F9",
  cardRadius: 16,
  spacing: "normal",
  showRelatedModules: true,
  defaultTrustPills: [
    "Single Source of Truth",
    "Real-Time Cross-Module Sync",
    "Audit-Ready Governance",
  ],
};

export const CLASSIC_HRMS_THEME: HrmsTemplateTheme = {
  paletteId: "classic",
  heroStyle: "classic-centered",
  fontFamily: "geist",
  backdropPattern: "none",
  bgFrom: "#FFFFFF",
  bgVia: "#FFFFFF",
  bgTo: "#F8FAFC",
  headingColor: "#111827",
  accentColor: "#2563EB",
  bodyTextColor: "#4B5563",
  eyebrowBg: "#EFF6FF",
  eyebrowText: "#1D4ED8",
  eyebrowBorder: "#BFDBFE",
  eyebrowDot: "#2563EB",
  closingBannerBg: "#0F172A",
  closingBannerEyebrow: "#93C5FD",
  closingBannerText: "#F8FAFC",
  cardRadius: 12,
  spacing: "normal",
  showRelatedModules: true,
  defaultTrustPills: [],
};

export const KAIZEN_TEAL_THEME: HrmsTemplateTheme = {
  paletteId: "kaizen-teal",
  heroStyle: "brand-gradient",
  fontFamily: "plus-jakarta",
  backdropPattern: "grid",
  bgFrom: "#FFFFFF",
  bgVia: "#F8FAFB",
  bgTo: "#F0FDFA",
  headingColor: "#0F292E",
  accentColor: "#008080",
  bodyTextColor: "#334155",
  eyebrowBg: "rgba(255,255,255,0.14)",
  eyebrowText: "#CCFBF1",
  eyebrowBorder: "rgba(255,255,255,0.28)",
  eyebrowDot: "#5EEAD4",
  closingBannerBg: "#0F292E",
  closingBannerEyebrow: "#5EEAD4",
  closingBannerText: "#F8FAFC",
  cardRadius: 18,
  spacing: "normal",
  showRelatedModules: true,
  defaultTrustPills: [
    "Malaysian Statutory Ready",
    "Modular Pick-and-Choose",
    "28+ Years Proven",
  ],
};

export const THEME_PALETTE_PRESETS: {
  id: string;
  label: string;
  previewSwatches: [string, string, string];
  patch: Partial<HrmsTemplateTheme>;
}[] = [
  {
    id: "enterprise-navy",
    label: "Enterprise Navy & Gold (Personnel Hub)",
    previewSwatches: ["#0F2544", "#1D4ED8", "#F59E0B"],
    patch: {
      paletteId: "enterprise-navy",
      bgFrom: "#FFFFFF",
      bgVia: "#F8FAFC",
      bgTo: "#F1F5F9",
      headingColor: "#0F2544",
      accentColor: "#1D4ED8",
      bodyTextColor: "#475569",
      eyebrowBg: "#FFFBEB",
      eyebrowText: "#92400E",
      eyebrowBorder: "#FCD34D",
      eyebrowDot: "#F59E0B",
      closingBannerBg: "#0F2544",
      closingBannerEyebrow: "#FCD34D",
      closingBannerText: "#F1F5F9",
    },
  },
  {
    id: "kaizen-teal",
    label: "Kaizen Brand Teal",
    previewSwatches: ["#008080", "#0F292E", "#5EEAD4"],
    patch: {
      paletteId: "kaizen-teal",
      bgFrom: "#FFFFFF",
      bgVia: "#F8FAFB",
      bgTo: "#F0FDFA",
      headingColor: "#0F292E",
      accentColor: "#008080",
      bodyTextColor: "#334155",
      eyebrowBg: "#F0FDFA",
      eyebrowText: "#0F766E",
      eyebrowBorder: "#99F6E4",
      eyebrowDot: "#008080",
      closingBannerBg: "#0F292E",
      closingBannerEyebrow: "#5EEAD4",
      closingBannerText: "#F8FAFC",
    },
  },
  {
    id: "slate-indigo",
    label: "Modern Indigo & Slate",
    previewSwatches: ["#1E1B4B", "#4F46E5", "#38BDF8"],
    patch: {
      paletteId: "slate-indigo",
      bgFrom: "#FFFFFF",
      bgVia: "#F8FAFC",
      bgTo: "#EEF2FF",
      headingColor: "#1E1B4B",
      accentColor: "#4F46E5",
      bodyTextColor: "#475569",
      eyebrowBg: "#EEF2FF",
      eyebrowText: "#3730A3",
      eyebrowBorder: "#C7D2FE",
      eyebrowDot: "#4F46E5",
      closingBannerBg: "#1E1B4B",
      closingBannerEyebrow: "#A5B4FC",
      closingBannerText: "#F8FAFC",
    },
  },
  {
    id: "emerald-compliance",
    label: "Emerald & Forest",
    previewSwatches: ["#064E3B", "#059669", "#F59E0B"],
    patch: {
      paletteId: "emerald-compliance",
      bgFrom: "#FFFFFF",
      bgVia: "#F8FAFC",
      bgTo: "#ECFDF5",
      headingColor: "#064E3B",
      accentColor: "#059669",
      bodyTextColor: "#475569",
      eyebrowBg: "#ECFDF5",
      eyebrowText: "#065F46",
      eyebrowBorder: "#A7F3D0",
      eyebrowDot: "#10B981",
      closingBannerBg: "#064E3B",
      closingBannerEyebrow: "#6EE7B7",
      closingBannerText: "#F0FDF4",
    },
  },
];

export const DEFAULT_HUB_SPOKE_DIAGRAM: HubSpokeDiagramConfig = {
  diagramType: "hub-spoke",
  headerLabel: "System Architecture Blueprint",
  statusBadge: "1 Master Record → All Modules",
  pillars: [
    {
      title: "Personal & Statutory",
      subtitle: "MyKad, EPF, SOCSO, EIS, LHDN/PCB",
      icon: "Contact",
      accent: "blue",
    },
    {
      title: "Job Assignments & Dept",
      subtitle: "Titles • Departments • Cost Centers",
      icon: "Briefcase",
      accent: "blue",
    },
    {
      title: "Employment History",
      subtitle: "Confirmations, Transfers & Promotions",
      icon: "Clock",
      accent: "blue",
    },
    {
      title: "Benefits & Equity",
      subtitle: "Medical, Loans, ESOS/ESPP & Dependents",
      icon: "Gift",
      accent: "blue",
    },
  ],
  workflowSteps: [
    {
      title: "1. Submission & Request",
      subtitle: "Employees submit via web or mobile ESS in seconds.",
      badge: "Self-Service",
      icon: "Smartphone",
      accent: "blue",
    },
    {
      title: "2. Policy & Eligibility Check",
      subtitle: "System automatically validates rules, balances & limits.",
      badge: "Automated",
      icon: "Shield",
      accent: "amber",
    },
    {
      title: "3. Multi-Level Approval",
      subtitle: "Routed to supervisors with instant alerts & audit trail.",
      badge: "Workflow",
      icon: "CheckSquare",
      accent: "blue",
    },
  ],
  mobileConnectorLabel: "Consolidated into One Secure Record",
  hubEyebrow: "SINGLE SOURCE OF TRUTH",
  hubTitle: "Personnel Hub",
  hubSubtitle: "Unified Employee Record & Audit Trail",
  hubBadge: "Real-Time Data Sync",
  downstreamLabel: "Real-Time Downstream Sync",
  syncHighlight: "Zero Re-Keying",
  downstreamModules: ["Payroll", "Leave", "Time", "Claims", "Performance"],
  footerNote: "",
  primaryColor: "#0F2544",
  secondaryColor: "#1E3A8A",
  accentGoldColor: "#F59E0B",
};

/**
 * Neutral diagram template for newly created or non-Personnel-Hub modules so
 * Personnel Hub NRIC/EPF defaults never leak onto unrelated module pages.
 */
export function createNeutralDiagramConfig(moduleName?: string): HubSpokeDiagramConfig {
  const title = (moduleName || "HRMS Module").trim();
  return {
    ...DEFAULT_HUB_SPOKE_DIAGRAM,
    headerLabel: `${title} Blueprint`,
    statusBadge: "Connected HRMS Module",
    pillars: [
      {
        title: "Core Records & Setup",
        subtitle: "Structured policies, rules & employee profiles",
        icon: "Database",
        accent: "blue",
      },
      {
        title: "Automated Workflows",
        subtitle: "Approvals, notifications & validations",
        icon: "Zap",
        accent: "blue",
      },
      {
        title: "Compliance & Audit",
        subtitle: "Built-in statutory checks & history logs",
        icon: "Shield",
        accent: "blue",
      },
      {
        title: "Reporting & Analytics",
        subtitle: "Real-time insights for HR & leadership",
        icon: "BarChart3",
        accent: "amber",
      },
    ],
    workflowSteps: DEFAULT_HUB_SPOKE_DIAGRAM.workflowSteps?.map((s) => ({ ...s })),
    hubEyebrow: "INTEGRATED MODULE",
    hubTitle: title,
    hubSubtitle: `Centralized ${title} Engine`,
    downstreamModules: ["Personnel Hub", "Payroll", "ESS", "Analytics"],
  };
}

export const CARD_ACCENT_STYLES: Record<
  HrmsCardAccent,
  { iconBox: string; bulletDot: string; badgeBg: string; label: string }
> = {
  blue: {
    iconBox:
      "bg-blue-50 text-blue-700 ring-1 ring-blue-100 group-hover:bg-blue-600 group-hover:text-white",
    bulletDot: "bg-blue-600",
    badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
    label: "Royal Blue",
  },
  amber: {
    iconBox:
      "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70 group-hover:bg-amber-600 group-hover:text-white",
    bulletDot: "bg-amber-600",
    badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
    label: "Warm Amber",
  },
  indigo: {
    iconBox:
      "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100 group-hover:bg-indigo-600 group-hover:text-white",
    bulletDot: "bg-indigo-600",
    badgeBg: "bg-indigo-50 text-indigo-700 border-indigo-200",
    label: "Indigo",
  },
  sky: {
    iconBox:
      "bg-sky-50 text-sky-700 ring-1 ring-sky-100 group-hover:bg-sky-600 group-hover:text-white",
    bulletDot: "bg-sky-600",
    badgeBg: "bg-sky-50 text-sky-700 border-sky-200",
    label: "Sky Blue",
  },
  teal: {
    iconBox:
      "bg-teal-50 text-teal-700 ring-1 ring-teal-200/70 group-hover:bg-[#008080] group-hover:text-white",
    bulletDot: "bg-[#008080]",
    badgeBg: "bg-teal-50 text-teal-800 border-teal-200",
    label: "Kaizen Teal",
  },
  emerald: {
    iconBox:
      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 group-hover:bg-emerald-600 group-hover:text-white",
    bulletDot: "bg-emerald-600",
    badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    label: "Emerald",
  },
  purple: {
    iconBox:
      "bg-purple-50 text-purple-700 ring-1 ring-purple-200/70 group-hover:bg-purple-600 group-hover:text-white",
    bulletDot: "bg-purple-600",
    badgeBg: "bg-purple-50 text-purple-700 border-purple-200",
    label: "Purple",
  },
  rose: {
    iconBox:
      "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70 group-hover:bg-rose-600 group-hover:text-white",
    bulletDot: "bg-rose-600",
    badgeBg: "bg-rose-50 text-rose-700 border-rose-200",
    label: "Rose",
  },
};

export const ROTATING_BLUEPRINT_ACCENTS: HrmsCardAccent[] = [
  "blue",
  "amber",
  "indigo",
  "sky",
];

export const ROTATING_BLUEPRINT_ICONS: string[] = [
  "Users",
  "FileCheck",
  "TrendingUp",
  "LayoutGrid",
  "Shield",
  "BarChart3",
];

// ---------------------------------------------------------------------------
// Sanitizers & Runtime Normalizers
// ---------------------------------------------------------------------------

export function sanitizeCssColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const v = value.trim();
  if (!v || /["';<>`]/.test(v)) return fallback;
  if (!/^[a-zA-Z0-9#(),.\s%/-]+$/.test(v)) return fallback;
  return v;
}

export function sanitizeHref(value: unknown): string {
  if (typeof value !== "string") return "#";
  const v = value.trim();
  if (!v) return "#";
  if (/^(javascript|vbscript|data):/i.test(v)) return "#";
  return v;
}

/** Defensive sanitizer for TipTap HTML stored in HRMS section configs. */
export function sanitizeHrmsRichHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(
      /<\s*(script|style|iframe|object|embed|form|input|textarea|button)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ""
    )
    .replace(/<\s*(script|style|iframe|object|embed|meta|link|base)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[\s\S]*?\2/gi,
      '$1="#"'
    );
}

export function normalizeTemplateTheme(
  raw: unknown,
  fallback: HrmsTemplateTheme = ENTERPRISE_BLUEPRINT_THEME
): HrmsTemplateTheme {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const obj = raw as Partial<HrmsTemplateTheme>;
  return {
    paletteId:
      typeof obj.paletteId === "string" && obj.paletteId
        ? obj.paletteId
        : fallback.paletteId,
    heroStyle:
      obj.heroStyle === "blueprint-split" ||
      obj.heroStyle === "classic-centered" ||
      obj.heroStyle === "brand-gradient" ||
      obj.heroStyle === "minimal"
        ? obj.heroStyle
        : fallback.heroStyle,
    fontFamily: obj.fontFamily || fallback.fontFamily,
    backdropPattern:
      obj.backdropPattern === "dots" ||
      obj.backdropPattern === "grid" ||
      obj.backdropPattern === "none"
        ? obj.backdropPattern
        : fallback.backdropPattern,
    bgFrom: sanitizeCssColor(obj.bgFrom, fallback.bgFrom),
    bgVia: sanitizeCssColor(obj.bgVia, fallback.bgVia),
    bgTo: sanitizeCssColor(obj.bgTo, fallback.bgTo),
    headingColor: sanitizeCssColor(obj.headingColor, fallback.headingColor),
    accentColor: sanitizeCssColor(obj.accentColor, fallback.accentColor),
    bodyTextColor: sanitizeCssColor(obj.bodyTextColor, fallback.bodyTextColor),
    eyebrowBg: sanitizeCssColor(obj.eyebrowBg, fallback.eyebrowBg),
    eyebrowText: sanitizeCssColor(obj.eyebrowText, fallback.eyebrowText),
    eyebrowBorder: sanitizeCssColor(obj.eyebrowBorder, fallback.eyebrowBorder),
    eyebrowDot: sanitizeCssColor(obj.eyebrowDot, fallback.eyebrowDot),
    closingBannerBg: sanitizeCssColor(obj.closingBannerBg, fallback.closingBannerBg),
    closingBannerEyebrow: sanitizeCssColor(
      obj.closingBannerEyebrow,
      fallback.closingBannerEyebrow
    ),
    closingBannerText: sanitizeCssColor(
      obj.closingBannerText,
      fallback.closingBannerText
    ),
    cardRadius:
      typeof obj.cardRadius === "number" && obj.cardRadius >= 0
        ? Math.min(32, obj.cardRadius)
        : fallback.cardRadius,
    spacing:
      obj.spacing === "compact" ||
      obj.spacing === "normal" ||
      obj.spacing === "spacious"
        ? obj.spacing
        : fallback.spacing,
    showRelatedModules:
      typeof obj.showRelatedModules === "boolean"
        ? obj.showRelatedModules
        : fallback.showRelatedModules,
    defaultTrustPills: Array.isArray(obj.defaultTrustPills)
      ? obj.defaultTrustPills.filter((p): p is string => typeof p === "string")
      : [...fallback.defaultTrustPills],
  };
}

export const DIAGRAM_CANVAS_WIDTH = 560;
export const DIAGRAM_DEFAULT_HEIGHT = 350;

function normalizeDiagramNode(raw: unknown, idx: number): DiagramNode | null {
  if (!raw || typeof raw !== "object") return null;
  const n = raw as Partial<DiagramNode>;
  const kind: DiagramNodeKind =
    n.kind === "hub" || n.kind === "pill" || n.kind === "text" ? n.kind : "card";
  const w = Math.max(70, Math.min(DIAGRAM_CANVAS_WIDTH, Number(n.w) || 220));
  const h = Math.max(28, Math.min(480, Number(n.h) || 84));
  const x = Math.max(0, Math.min(DIAGRAM_CANVAS_WIDTH - 40, Number(n.x) || 0));
  const y = Math.max(0, Math.min(720, Number(n.y) || 0));
  const points = Array.isArray(n.points)
    ? n.points.filter((p): p is string => typeof p === "string")
    : undefined;

  return {
    id: typeof n.id === "string" && n.id.trim() ? n.id.trim() : `dnode-${idx + 1}`,
    kind,
    x,
    y,
    w,
    h,
    title: typeof n.title === "string" ? n.title : `Block ${idx + 1}`,
    subtitle: typeof n.subtitle === "string" ? n.subtitle : undefined,
    badge: typeof n.badge === "string" ? n.badge : undefined,
    icon: typeof n.icon === "string" ? n.icon : undefined,
    points,
    bgColor: sanitizeCssColor(n.bgColor, kind === "hub" ? "#0F2544" : "#F8FAFC"),
    borderColor: sanitizeCssColor(n.borderColor, kind === "hub" ? "#B4975A" : "#E2E8F0"),
    textColor: sanitizeCssColor(n.textColor, kind === "hub" ? "#FFFFFF" : "#0F2544"),
    subtitleColor:
      typeof n.subtitleColor === "string"
        ? sanitizeCssColor(n.subtitleColor, kind === "hub" ? "#CBD5E1" : "#64748B")
        : undefined,
    iconBgColor:
      typeof n.iconBgColor === "string"
        ? sanitizeCssColor(n.iconBgColor, "#EFF6FF")
        : undefined,
    iconColor:
      typeof n.iconColor === "string"
        ? sanitizeCssColor(n.iconColor, "#2563EB")
        : undefined,
    borderRadius:
      typeof n.borderRadius === "number"
        ? Math.max(0, Math.min(999, n.borderRadius))
        : kind === "pill"
          ? 999
          : 12,
  };
}

function normalizeDiagramConnector(raw: unknown, idx: number): DiagramConnector | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Partial<DiagramConnector>;
  const validSides: DiagramAnchorSide[] = ["top", "right", "bottom", "left", "auto"];
  const lineStyle: DiagramConnectorStyle =
    c.lineStyle === "dashed" || c.lineStyle === "dotted" ? c.lineStyle : "solid";
  const routeStyle: DiagramConnectorRoute =
    c.routeStyle === "curved" || c.routeStyle === "orthogonal" ? c.routeStyle : "straight";
  const arrowHead: DiagramArrowHead =
    c.arrowHead === "both" || c.arrowHead === "start" || c.arrowHead === "none"
      ? c.arrowHead
      : "end";

  return {
    id: typeof c.id === "string" && c.id.trim() ? c.id.trim() : `dconn-${idx + 1}`,
    fromNodeId: typeof c.fromNodeId === "string" ? c.fromNodeId : undefined,
    toNodeId: typeof c.toNodeId === "string" ? c.toNodeId : undefined,
    fromSide: validSides.includes(c.fromSide as DiagramAnchorSide) ? c.fromSide : "auto",
    toSide: validSides.includes(c.toSide as DiagramAnchorSide) ? c.toSide : "auto",
    x1: typeof c.x1 === "number" ? c.x1 : undefined,
    y1: typeof c.y1 === "number" ? c.y1 : undefined,
    x2: typeof c.x2 === "number" ? c.x2 : undefined,
    y2: typeof c.y2 === "number" ? c.y2 : undefined,
    label: typeof c.label === "string" ? c.label : undefined,
    color: sanitizeCssColor(c.color, "#2563EB"),
    strokeWidth:
      typeof c.strokeWidth === "number" ? Math.max(1, Math.min(6, c.strokeWidth)) : 2,
    lineStyle,
    routeStyle,
    arrowHead,
  };
}

/**
 * Converts Hub-and-Spoke or Workflow config into a real editable WYSIWYG
 * diagram canvas state (nodes + points + connectors), or creates a Blank Canvas.
 */
export function convertPresetToDiagramCanvas(
  config: HubSpokeDiagramConfig,
  presetOverride?: "hub-spoke" | "workflow" | "blank"
): {
  canvasHeight: number;
  canvasBgColor: string;
  showHeader: boolean;
  showFooter: boolean;
  showDotGrid: boolean;
  canvasNodes: DiagramNode[];
  canvasConnectors: DiagramConnector[];
} {
  const mode =
    presetOverride || (config.diagramType === "workflow" ? "workflow" : "hub-spoke");

  if (mode === "blank") {
    return {
      canvasHeight: 360,
      canvasBgColor: "#FFFFFF",
      showHeader: true,
      showFooter: false,
      showDotGrid: true,
      canvasNodes: [],
      canvasConnectors: [],
    };
  }

  if (mode === "workflow") {
    const steps = (config.workflowSteps || DEFAULT_HUB_SPOKE_DIAGRAM.workflowSteps || []).slice(0, 5);
    const nodes: DiagramNode[] = steps.map((st, idx) => {
      const isAmber = st.accent === "amber";
      return {
        id: `wf-node-${idx + 1}`,
        kind: "card",
        x: 42,
        y: 16 + idx * 114,
        w: 476,
        h: 82,
        title: st.title,
        subtitle: st.subtitle,
        badge: st.badge || undefined,
        icon: st.icon || "CheckSquare",
        points: [],
        bgColor: "#F8FAFC",
        borderColor: "#E2E8F0",
        textColor: config.primaryColor || "#0F2544",
        subtitleColor: "#64748B",
        iconBgColor: isAmber ? "#FFFBEB" : "#EFF6FF",
        iconColor: isAmber ? "#D97706" : "#2563EB",
        borderRadius: 12,
      };
    });

    const connectors: DiagramConnector[] = nodes.slice(0, -1).map((node, idx) => ({
      id: `wf-conn-${idx + 1}`,
      fromNodeId: node.id,
      toNodeId: nodes[idx + 1].id,
      fromSide: "bottom",
      toSide: "top",
      color: "#2563EB",
      strokeWidth: 2,
      lineStyle: "solid",
      routeStyle: "straight",
      arrowHead: "end",
    }));

    return {
      canvasHeight: Math.max(350, steps.length * 114 + 14),
      canvasBgColor: "#FFFFFF",
      showHeader: true,
      showFooter: true,
      showDotGrid: false,
      canvasNodes: nodes,
      canvasConnectors: connectors,
    };
  }

  const pillars = (config.pillars || DEFAULT_HUB_SPOKE_DIAGRAM.pillars).slice(0, 4);
  const topCoords = [
    { x: 10, y: 12 },
    { x: 292, y: 12 },
    { x: 10, y: 228 },
    { x: 292, y: 228 },
  ];

  const pillarNodes: DiagramNode[] = pillars.map((p, idx) => {
    const isAmber = p.accent === "amber";
    return {
      id: `hs-pillar-${idx + 1}`,
      kind: "card",
      x: topCoords[idx].x,
      y: topCoords[idx].y,
      w: 258,
      h: 90,
      title: p.title,
      subtitle: p.subtitle,
      icon: p.icon || ["Contact", "Briefcase", "Clock", "Gift"][idx % 4],
      points: [],
      bgColor: "#F8FAFC",
      borderColor: "#E2E8F0",
      textColor: config.primaryColor || "#0F2544",
      subtitleColor: "#64748B",
      iconBgColor: isAmber ? "#FFFBEB" : "#EFF6FF",
      iconColor: isAmber ? "#D97706" : "#2563EB",
      borderRadius: 12,
    };
  });

  const hubNode: DiagramNode = {
    id: "hs-hub",
    kind: "hub",
    x: 112,
    y: 122,
    w: 336,
    h: 84,
    badge: config.hubEyebrow || "SINGLE SOURCE OF TRUTH",
    title: config.hubTitle || "Personnel Hub",
    subtitle: config.hubSubtitle || "",
    points: [],
    bgColor: config.primaryColor || "#0F2544",
    borderColor: config.accentGoldColor || "#B4975A",
    textColor: "#FFFFFF",
    subtitleColor: "#DBEAFE",
    iconColor: "#FCD34D",
    borderRadius: 16,
  };

  const connectors: DiagramConnector[] = [
    {
      id: "hs-conn-1",
      fromNodeId: "hs-pillar-1",
      toNodeId: "hs-hub",
      fromSide: "bottom",
      toSide: "top",
      color: "#CBD5E1",
      strokeWidth: 1.75,
      lineStyle: "dashed",
      routeStyle: "straight",
      arrowHead: "none",
    },
    {
      id: "hs-conn-2",
      fromNodeId: "hs-pillar-2",
      toNodeId: "hs-hub",
      fromSide: "bottom",
      toSide: "top",
      color: "#CBD5E1",
      strokeWidth: 1.75,
      lineStyle: "dashed",
      routeStyle: "straight",
      arrowHead: "none",
    },
    {
      id: "hs-conn-3",
      fromNodeId: "hs-pillar-3",
      toNodeId: "hs-hub",
      fromSide: "top",
      toSide: "bottom",
      color: "#CBD5E1",
      strokeWidth: 1.75,
      lineStyle: "dashed",
      routeStyle: "straight",
      arrowHead: "none",
    },
    {
      id: "hs-conn-4",
      fromNodeId: "hs-pillar-4",
      toNodeId: "hs-hub",
      fromSide: "top",
      toSide: "bottom",
      color: "#CBD5E1",
      strokeWidth: 1.75,
      lineStyle: "dashed",
      routeStyle: "straight",
      arrowHead: "none",
    },
    {
      id: "hs-conn-sync",
      fromNodeId: "hs-hub",
      fromSide: "bottom",
      x2: 280,
      y2: 330,
      color: "#2563EB",
      strokeWidth: 2,
      lineStyle: "solid",
      routeStyle: "straight",
      arrowHead: "end",
    },
  ];

  return {
    canvasHeight: 336,
    canvasBgColor: "#FFFFFF",
    showHeader: true,
    showFooter: true,
    showDotGrid: false,
    canvasNodes: [...pillarNodes, hubNode],
    canvasConnectors: connectors,
  };
}

function getAnchorForNode(
  node: DiagramNode,
  side: DiagramAnchorSide,
  otherCenter: { x: number; y: number }
): { x: number; y: number; dx: number; dy: number } {
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  let resolvedSide = side;
  if (resolvedSide === "auto") {
    const vx = otherCenter.x - cx;
    const vy = otherCenter.y - cy;
    if (Math.abs(vx) > Math.abs(vy)) {
      resolvedSide = vx >= 0 ? "right" : "left";
    } else {
      resolvedSide = vy >= 0 ? "bottom" : "top";
    }
  }
  switch (resolvedSide) {
    case "top":
      return { x: cx, y: node.y, dx: 0, dy: -1 };
    case "right":
      return { x: node.x + node.w, y: cy, dx: 1, dy: 0 };
    case "left":
      return { x: node.x, y: cy, dx: -1, dy: 0 };
    case "bottom":
    default:
      return { x: cx, y: node.y + node.h, dx: 0, dy: 1 };
  }
}

/**
 * Shared SVG endpoint & curve resolver used identically by the admin WYSIWYG
 * Diagram Canvas Editor and the public ArchitectureBlueprintDiagram component.
 */
export function resolveDiagramConnectorGeometry(
  conn: DiagramConnector,
  nodes: DiagramNode[]
): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
  pathD: string;
} {
  const fromNode = conn.fromNodeId
    ? nodes.find((n) => n.id === conn.fromNodeId)
    : undefined;
  const toNode = conn.toNodeId
    ? nodes.find((n) => n.id === conn.toNodeId)
    : undefined;

  const fallbackFrom = { x: conn.x1 ?? 120, y: conn.y1 ?? 160 };
  const fallbackTo = { x: conn.x2 ?? 280, y: conn.y2 ?? 160 };

  const toCenter = toNode
    ? { x: toNode.x + toNode.w / 2, y: toNode.y + toNode.h / 2 }
    : fallbackTo;
  const fromCenter = fromNode
    ? { x: fromNode.x + fromNode.w / 2, y: fromNode.y + fromNode.h / 2 }
    : fallbackFrom;

  const start = fromNode
    ? getAnchorForNode(fromNode, conn.fromSide || "auto", toCenter)
    : { x: fallbackFrom.x, y: fallbackFrom.y, dx: 0, dy: 1 };
  const end = toNode
    ? getAnchorForNode(toNode, conn.toSide || "auto", fromCenter)
    : { x: fallbackTo.x, y: fallbackTo.y, dx: 0, dy: -1 };

  const x1 = start.x;
  const y1 = start.y;
  const x2 = end.x;
  const y2 = end.y;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  let pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
  if (conn.routeStyle === "curved") {
    const dist = Math.max(36, Math.hypot(x2 - x1, y2 - y1) * 0.42);
    const c1x = x1 + start.dx * dist;
    const c1y = y1 + start.dy * dist;
    const c2x = x2 + end.dx * dist;
    const c2y = y2 + end.dy * dist;
    pathD = `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
  } else if (conn.routeStyle === "orthogonal") {
    if (Math.abs(start.dx) >= Math.abs(start.dy)) {
      pathD = `M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}`;
    } else {
      pathD = `M ${x1} ${y1} L ${x1} ${my} L ${x2} ${my} L ${x2} ${y2}`;
    }
  }

  return { x1, y1, x2, y2, mx, my, pathD };
}

export function normalizeHubSpokeDiagram(
  raw: unknown,
  fallbackTitle?: string
): HubSpokeDiagramConfig {
  const isPersonnelHub =
    !fallbackTitle || fallbackTitle.trim().toLowerCase().includes("personnel");
  const sourceDefault = isPersonnelHub
    ? DEFAULT_HUB_SPOKE_DIAGRAM
    : createNeutralDiagramConfig(fallbackTitle);

  const base: HubSpokeDiagramConfig = {
    ...sourceDefault,
    pillars: sourceDefault.pillars.map((p) => ({ ...p })),
    workflowSteps: sourceDefault.workflowSteps?.map((s) => ({ ...s })),
    downstreamModules: [...sourceDefault.downstreamModules],
  };

  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<HubSpokeDiagramConfig>;

  const pillars: HubSpokePillar[] =
    Array.isArray(obj.pillars) && obj.pillars.length > 0
      ? obj.pillars.slice(0, 4).map((p, idx) => ({
          title:
            typeof p?.title === "string"
              ? p.title
              : base.pillars[idx]?.title || `Pillar ${idx + 1}`,
          subtitle:
            typeof p?.subtitle === "string"
              ? p.subtitle
              : base.pillars[idx]?.subtitle || "",
          icon:
            typeof p?.icon === "string" && p.icon.trim()
              ? p.icon.trim()
              : base.pillars[idx]?.icon,
          accent: p?.accent === "amber" ? "amber" : "blue",
        }))
      : base.pillars;

  while (pillars.length < 4) {
    pillars.push({ ...base.pillars[pillars.length] });
  }

  const defaultSteps = base.workflowSteps ?? [];
  const workflowSteps: WorkflowStepItem[] =
    Array.isArray(obj.workflowSteps) && obj.workflowSteps.length > 0
      ? obj.workflowSteps.slice(0, 5).map((s, idx) => ({
          title:
            typeof s?.title === "string"
              ? s.title
              : defaultSteps[idx]?.title || `Step ${idx + 1}`,
          subtitle:
            typeof s?.subtitle === "string"
              ? s.subtitle
              : defaultSteps[idx]?.subtitle || "",
          badge: typeof s?.badge === "string" ? s.badge : defaultSteps[idx]?.badge,
          icon:
            typeof s?.icon === "string" && s.icon.trim()
              ? s.icon.trim()
              : defaultSteps[idx]?.icon,
          accent: s?.accent === "amber" ? "amber" : "blue",
        }))
      : defaultSteps;

  const downstream =
    Array.isArray(obj.downstreamModules) && obj.downstreamModules.length > 0
      ? obj.downstreamModules
          .filter((m): m is string => typeof m === "string" && m.trim() !== "")
          .slice(0, 6)
      : base.downstreamModules;

  const normalizedNodes = Array.isArray(obj.canvasNodes)
    ? obj.canvasNodes
        .map((n, i) => normalizeDiagramNode(n, i))
        .filter((n): n is DiagramNode => n !== null)
    : undefined;
  const normalizedConnectors = Array.isArray(obj.canvasConnectors)
    ? obj.canvasConnectors
        .map((c, i) => normalizeDiagramConnector(c, i))
        .filter((c): c is DiagramConnector => c !== null)
    : undefined;

  return {
    diagramType:
      obj.diagramType === "workflow"
        ? "workflow"
        : obj.diagramType === "canvas"
          ? "canvas"
          : "hub-spoke",
    headerLabel:
      typeof obj.headerLabel === "string" && obj.headerLabel.trim()
        ? obj.headerLabel
        : base.headerLabel,
    statusBadge:
      typeof obj.statusBadge === "string" && obj.statusBadge.trim()
        ? obj.statusBadge
        : base.statusBadge,
    pillars,
    workflowSteps,
    mobileConnectorLabel:
      typeof obj.mobileConnectorLabel === "string" && obj.mobileConnectorLabel.trim()
        ? obj.mobileConnectorLabel
        : base.mobileConnectorLabel,
    hubEyebrow:
      typeof obj.hubEyebrow === "string" && obj.hubEyebrow.trim()
        ? obj.hubEyebrow
        : base.hubEyebrow,
    hubTitle:
      typeof obj.hubTitle === "string" && obj.hubTitle.trim()
        ? obj.hubTitle
        : base.hubTitle,
    hubSubtitle:
      typeof obj.hubSubtitle === "string" && obj.hubSubtitle.trim()
        ? obj.hubSubtitle
        : base.hubSubtitle,
    hubBadge:
      typeof obj.hubBadge === "string" && obj.hubBadge.trim()
        ? obj.hubBadge
        : base.hubBadge,
    downstreamLabel:
      typeof obj.downstreamLabel === "string" && obj.downstreamLabel.trim()
        ? obj.downstreamLabel
        : base.downstreamLabel,
    syncHighlight:
      typeof obj.syncHighlight === "string"
        ? obj.syncHighlight
        : base.syncHighlight,
    downstreamModules: downstream,
    footerNote:
      typeof obj.footerNote === "string" ? obj.footerNote : base.footerNote,
    primaryColor: sanitizeCssColor(obj.primaryColor, base.primaryColor),
    secondaryColor: sanitizeCssColor(obj.secondaryColor, base.secondaryColor),
    accentGoldColor: sanitizeCssColor(obj.accentGoldColor, base.accentGoldColor),
    canvasHeight:
      typeof obj.canvasHeight === "number"
        ? Math.max(220, Math.min(780, obj.canvasHeight))
        : undefined,
    canvasBgColor:
      typeof obj.canvasBgColor === "string"
        ? sanitizeCssColor(obj.canvasBgColor, "#FFFFFF")
        : undefined,
    showHeader: typeof obj.showHeader === "boolean" ? obj.showHeader : undefined,
    showFooter: typeof obj.showFooter === "boolean" ? obj.showFooter : undefined,
    showDotGrid: typeof obj.showDotGrid === "boolean" ? obj.showDotGrid : undefined,
    canvasNodes: normalizedNodes,
    canvasConnectors: normalizedConnectors,
  };
}

export function normalizeHeroConfig(
  raw: unknown,
  fallbackTitle?: string
): HrmsHeroConfig {
  if (!raw || typeof raw !== "object") return {};
  const obj = raw as HrmsHeroConfig;
  return {
    eyebrow: typeof obj.eyebrow === "string" ? obj.eyebrow : undefined,
    subtitle: typeof obj.subtitle === "string" ? obj.subtitle : undefined,
    introHtml: typeof obj.introHtml === "string" ? obj.introHtml : undefined,
    secondaryText: typeof obj.secondaryText === "string" ? obj.secondaryText : undefined,
    visualType:
      obj.visualType === "diagram" ||
      obj.visualType === "image" ||
      obj.visualType === "video" ||
      obj.visualType === "none"
        ? obj.visualType
        : undefined,
    visualCardTitle: typeof obj.visualCardTitle === "string" ? obj.visualCardTitle : undefined,
    visualCardStatus: typeof obj.visualCardStatus === "string" ? obj.visualCardStatus : undefined,
    mediaSrc: typeof obj.mediaSrc === "string" ? obj.mediaSrc : undefined,
    mediaAlt: typeof obj.mediaAlt === "string" ? obj.mediaAlt : undefined,
    diagram: obj.diagram
      ? normalizeHubSpokeDiagram(obj.diagram, fallbackTitle)
      : undefined,
    primaryCtaLabel: typeof obj.primaryCtaLabel === "string" ? obj.primaryCtaLabel : undefined,
    primaryCtaHref: typeof obj.primaryCtaHref === "string" ? obj.primaryCtaHref : undefined,
    secondaryCtaLabel: typeof obj.secondaryCtaLabel === "string" ? obj.secondaryCtaLabel : undefined,
    secondaryCtaHref: typeof obj.secondaryCtaHref === "string" ? obj.secondaryCtaHref : undefined,
  };
}

export function normalizeSectionConfig(raw: unknown): HrmsSectionConfig {
  if (!raw || typeof raw !== "object") return {};
  return raw as HrmsSectionConfig;
}

export function normalizeStarterSections(raw: unknown): HrmsStructuredSection[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const row = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const rawType = String(row.section_type || "feature");
    const section_type: HrmsSectionType = (
      ["feature", "capability_grid", "architecture_diagram", "stats_strip", "closing_banner", "faq", "rich_text"] as const
    ).includes(rawType as HrmsSectionType)
      ? (rawType as HrmsSectionType)
      : "feature";

    const rawLayout = String(row.layout || "center");
    const layout: HrmsStructuredSection["layout"] = (
      ["center", "left-media", "right-media", "full-width"] as const
    ).includes(rawLayout as HrmsStructuredSection["layout"])
      ? (rawLayout as HrmsStructuredSection["layout"])
      : "center";

    const rawMedia = String(row.media_type || "none");
    const media_type: HrmsStructuredSection["media_type"] = (
      ["none", "image", "video"] as const
    ).includes(rawMedia as HrmsStructuredSection["media_type"])
      ? (rawMedia as HrmsStructuredSection["media_type"])
      : "none";

    return {
      id: typeof row.id === "string" ? row.id : undefined,
      section_type,
      title: typeof row.title === "string" ? row.title : "",
      subtitle: typeof row.subtitle === "string" ? row.subtitle : "",
      description: typeof row.description === "string" ? row.description : "",
      layout,
      media_type,
      media_src: typeof row.media_src === "string" ? row.media_src : "",
      media_alt: typeof row.media_alt === "string" ? row.media_alt : "",
      bg_color: typeof row.bg_color === "string" ? row.bg_color : "bg-white",
      config: normalizeSectionConfig(row.config),
      order_index: typeof row.order_index === "number" ? row.order_index : idx,
    };
  });
}

export function normalizeTemplateRow(
  raw: Record<string, unknown>,
  usageCount?: number
): HrmsTemplateRecord {
  const mode: HrmsEditorMode = raw.mode === "freeform" ? "freeform" : "structured";
  const slug = typeof raw.slug === "string" ? raw.slug : "custom-template";
  const fallbackTheme =
    slug === "classic-hrms"
      ? CLASSIC_HRMS_THEME
      : slug === "kaizen-teal-showcase"
        ? KAIZEN_TEAL_THEME
        : ENTERPRISE_BLUEPRINT_THEME;

  return {
    id: String(raw.id || ""),
    slug,
    name: typeof raw.name === "string" ? raw.name : "Untitled Template",
    description: typeof raw.description === "string" ? raw.description : "",
    mode,
    is_system: Boolean(raw.is_system),
    is_default: Boolean(raw.is_default),
    theme: normalizeTemplateTheme(raw.theme, fallbackTheme),
    hero_defaults: normalizeHeroConfig(raw.hero_defaults),
    starter_sections: normalizeStarterSections(raw.starter_sections),
    freeform_doc: raw.freeform_doc
      ? normalizeFreeformDocument(raw.freeform_doc)
      : null,
    created_at: typeof raw.created_at === "string" ? raw.created_at : null,
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : null,
    usage_count: usageCount,
  };
}

export type FreeformSectionPresetKind =
  | "blank"
  | "teal-hero"
  | "hero-split"
  | "capability-2x2"
  | "stats-row"
  | "closing-banner";

function uidSuffix(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Generates a ready-to-edit FreeformSection preset for HRMS Freeform templates
 * and modules, eliminating repetitive manual alignment from zero.
 */
export function createFreeformSectionPreset(
  preset: FreeformSectionPresetKind,
  options?: {
    index?: number;
    name?: string;
    eyebrow?: string;
    subtitle?: string;
    description?: string;
    imageSrc?: string;
    outroText?: string;
  }
): FreeformSection {
  const s = uidSuffix();
  const num = (options?.index ?? 0) + 1;
  const titleText = options?.name?.trim() || "HRMS Module Title";
  const subtitleText = options?.subtitle?.trim() || "Streamlined Enterprise HR Workflow";
  const descText =
    options?.description?.trim() ||
    "Centralize core HR data, eliminate manual spreadsheets, and keep downstream processes synced in real time.";
  const outroCopy =
    options?.outroText?.trim() ||
    "Gain a unified, reliable, and compliant HR foundation tailored for growing teams.";

  if (preset === "blank") {
    return {
      id: `sec-${s}`,
      name: `Blank Section ${num}`,
      backgroundType: "solid",
      backgroundColor: "#FFFFFF",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: false,
      desktopHeight: 420,
      mobileHeight: 380,
      elements: [],
    };
  }

  if (preset === "teal-hero") {
    return {
      id: `sec-${s}`,
      name: `Brand Band ${num}`,
      backgroundType: "gradient",
      backgroundColor: "#008080",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: true,
      desktopHeight: 380,
      mobileHeight: 360,
      elements: [],
    };
  }

  if (preset === "hero-split") {
    const rightVisualElements: CanvasElement[] = options?.imageSrc?.trim()
      ? [
          {
            id: `el-${s}-img`,
            name: "Hero Showcase Image",
            type: "image",
            zIndex: 5,
            desktop: { x: 664, y: 84, w: 466, h: 288 },
            mobile: { x: 20, y: 368, w: 350, h: 204 },
            props: {
              src: options.imageSrc.trim(),
              alt: titleText,
              shape: "rounded",
              objectFit: "cover",
              objectPosition: "center",
              borderRadius: 18,
              borderWidth: 2,
              borderColor: "rgba(255,255,255,0.25)",
              backgroundColor: "#FFFFFF",
              shadow: "2xl",
            },
          },
        ]
      : [
          {
            id: `el-${s}-panel`,
            name: "Architecture Highlight Frame",
            type: "shape",
            zIndex: 2,
            desktop: { x: 664, y: 74, w: 466, h: 308 },
            mobile: { x: 20, y: 362, w: 350, h: 220 },
            props: {
              shapeKind: "rectangle",
              backgroundColor: "rgba(255,255,255,0.96)",
              borderColor: "rgba(255,255,255,0.45)",
              borderWidth: 1,
              borderRadius: 20,
              shadow: "2xl",
            },
          },
          {
            id: `el-${s}-callout-1`,
            name: "Highlight Card 1",
            type: "callout",
            zIndex: 4,
            desktop: { x: 688, y: 100, w: 418, h: 122 },
            mobile: { x: 34, y: 378, w: 322, h: 92 },
            props: {
              icon: "ShieldCheck",
              title: "Unified Single Source of Truth",
              text: "Validated records synced automatically across every connected module.",
              accentColor: "#1D4ED8",
              backgroundColor: "#F8FAFC",
              borderColor: "#E2E8F0",
              textColor: "#0F2544",
              borderRadius: 14,
            },
          },
          {
            id: `el-${s}-callout-2`,
            name: "Highlight Card 2",
            type: "callout",
            zIndex: 4,
            desktop: { x: 688, y: 236, w: 418, h: 122 },
            mobile: { x: 34, y: 478, w: 322, h: 92 },
            props: {
              icon: "TrendingUp",
              title: "Real-Time Workflow Sync",
              text: "Replace manual spreadsheets with audit-ready policy enforcement.",
              accentColor: "#D97706",
              backgroundColor: "#F8FAFC",
              borderColor: "#E2E8F0",
              textColor: "#0F2544",
              borderRadius: 14,
            },
          },
        ];

    return {
      id: `sec-${s}`,
      name: "Split Hero Section",
      backgroundType: "gradient",
      backgroundColor: "#0F2544",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: true,
      desktopHeight: 460,
      mobileHeight: 610,
      elements: [
        {
          id: `el-${s}-badge`,
          name: "Category Eyebrow",
          type: "text",
          zIndex: 3,
          desktop: { x: 70, y: 84, w: 280, h: 32 },
          mobile: { x: 20, y: 40, w: 250, h: 30 },
          props: {
            tag: "p",
            fontFamily: "inter",
            textStyle: "pill-badge",
            content: options?.eyebrow || "KAIZEN HRMS MODULE",
            fontSize: 12,
            mobileFontSize: 11,
            fontWeight: "700",
            textTransform: "uppercase",
            lineHeight: 1.2,
            textAlign: "center",
            color: "#FEF3C7",
            backgroundColor: "rgba(255,255,255,0.12)",
            borderColor: "rgba(255,255,255,0.28)",
            borderRadius: 999,
            padding: 6,
          },
        },
        {
          id: `el-${s}-title`,
          name: "Hero Title",
          type: "text",
          zIndex: 4,
          desktop: { x: 70, y: 130, w: 560, h: 72 },
          mobile: { x: 20, y: 84, w: 350, h: 54 },
          props: {
            tag: "h1",
            fontFamily: "inter",
            textStyle: "plain",
            content: titleText,
            fontSize: 44,
            mobileFontSize: 30,
            fontWeight: "800",
            lineHeight: 1.15,
            textAlign: "left",
            color: "#FFFFFF",
          },
        },
        {
          id: `el-${s}-sub`,
          name: "Hero Subtitle",
          type: "text",
          zIndex: 4,
          desktop: { x: 70, y: 208, w: 560, h: 38 },
          mobile: { x: 20, y: 148, w: 350, h: 34 },
          props: {
            tag: "p",
            fontFamily: "inter",
            textStyle: "plain",
            content: subtitleText,
            fontSize: 20,
            mobileFontSize: 17,
            fontWeight: "600",
            lineHeight: 1.35,
            textAlign: "left",
            color: "#CCFBF1",
          },
        },
        {
          id: `el-${s}-desc`,
          name: "Hero Narrative",
          type: "text",
          zIndex: 4,
          desktop: { x: 70, y: 256, w: 550, h: 112 },
          mobile: { x: 20, y: 192, w: 350, h: 140 },
          props: {
            tag: "p",
            fontFamily: "inter",
            textStyle: "plain",
            content: descText,
            fontSize: 16,
            mobileFontSize: 14,
            fontWeight: "400",
            lineHeight: 1.65,
            textAlign: "left",
            color: "rgba(255,255,255,0.9)",
          },
        },
        ...rightVisualElements,
      ],
    };
  }

  if (preset === "capability-2x2") {
    const defaults = [
      { icon: "Users" as const, title: "Core Record Control", text: "Organize employee attributes, assignments, and custom fields in one structured workspace.", accent: "#1D4ED8" },
      { icon: "ShieldCheck" as const, title: "Statutory Compliance", text: "Built-in rules aligned with local Malaysian payroll, tax, and statutory requirements.", accent: "#D97706" },
      { icon: "TrendingUp" as const, title: "Automated Approvals", text: "Multi-tier routing ensures requests move quickly with full audit traceability.", accent: "#1D4ED8" },
      { icon: "Layers" as const, title: "Cross-Module Sync", text: "Every approved update reflects across payroll, leave, attendance, and reporting.", accent: "#D97706" },
    ];
    return {
      id: `sec-${s}`,
      name: "Core Capabilities (2x2)",
      backgroundType: "solid",
      backgroundColor: "#F8FAFC",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: false,
      desktopHeight: 430,
      mobileHeight: 740,
      elements: defaults.map((card, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        return {
          id: `el-${s}-cap-${i + 1}`,
          name: card.title,
          type: "callout" as const,
          zIndex: 3 + i,
          desktop: { x: col === 0 ? 70 : 612, y: 44 + row * 176, w: 518, h: 152 },
          mobile: { x: 20, y: 28 + i * 176, w: 350, h: 158 },
          props: {
            icon: card.icon,
            title: card.title,
            text: card.text,
            accentColor: card.accent,
            backgroundColor: "#FFFFFF",
            borderColor: "#E2E8F0",
            textColor: "#0F2544",
            borderRadius: 16,
          },
        };
      }),
    };
  }

  if (preset === "stats-row") {
    const stats = [
      { value: "100%", label: "Audit Trail Coverage", valueColor: "#1D4ED8" },
      { value: "< 5 min", label: "Onboarding Record Setup", valueColor: "#0F2544" },
      { value: "Zero", label: "Manual Duplicate Re-Keying", valueColor: "#D97706" },
    ];
    return {
      id: `sec-${s}`,
      name: "KPI Metrics Strip",
      backgroundType: "solid",
      backgroundColor: "#FFFFFF",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: false,
      desktopHeight: 230,
      mobileHeight: 430,
      elements: stats.map((st, i) => ({
        id: `el-${s}-stat-${i + 1}`,
        name: st.label,
        type: "stat" as const,
        zIndex: 3 + i,
        desktop: { x: 70 + i * 364, y: 40, w: 332, h: 148 },
        mobile: { x: 20, y: 24 + i * 134, w: 350, h: 118 },
        props: {
          value: st.value,
          label: st.label,
          valueColor: st.valueColor,
          labelColor: "#475569",
          backgroundColor: "#F8FAFC",
          borderColor: "#E2E8F0",
          borderRadius: 16,
          textAlign: "center",
          shadow: "sm",
        },
      })),
    };
  }

  return {
    id: `sec-${s}`,
    name: "Closing Confidence Banner",
    backgroundType: "solid",
    backgroundColor: "#FFFFFF",
    backgroundGradient: BRAND_HERO_GRADIENT,
    showGridPattern: false,
    desktopHeight: 260,
    mobileHeight: 320,
    elements: [
      {
        id: `el-${s}-box`,
        name: "Navy Banner Card",
        type: "shape",
        zIndex: 1,
        desktop: { x: 70, y: 36, w: 1060, h: 184 },
        mobile: { x: 20, y: 24, w: 350, h: 268 },
        props: {
          shapeKind: "rectangle",
          backgroundColor: "#0F2544",
          borderColor: "#1E3A8A",
          borderWidth: 1,
          borderRadius: 20,
          shadow: "lg",
        },
      },
      {
        id: `el-${s}-eyebrow`,
        name: "Banner Eyebrow",
        type: "text",
        zIndex: 3,
        desktop: { x: 108, y: 66, w: 420, h: 22 },
        mobile: { x: 40, y: 48, w: 310, h: 22 },
        props: {
          tag: "p",
          fontFamily: "inter",
          textStyle: "plain",
          content: "BUILT FOR ENTERPRISE CONFIDENCE",
          fontSize: 12,
          mobileFontSize: 11,
          fontWeight: "700",
          textTransform: "uppercase",
          lineHeight: 1.2,
          letterSpacing: 0.08,
          textAlign: "left",
          color: "#FCD34D",
        },
      },
      {
        id: `el-${s}-text`,
        name: "Banner Statement",
        type: "text",
        zIndex: 3,
        desktop: { x: 108, y: 98, w: 690, h: 92 },
        mobile: { x: 40, y: 80, w: 310, h: 120 },
        props: {
          tag: "p",
          fontFamily: "inter",
          textStyle: "plain",
          content: outroCopy,
          fontSize: 19,
          mobileFontSize: 16,
          fontWeight: "500",
          lineHeight: 1.55,
          textAlign: "left",
          color: "#F1F5F9",
        },
      },
      {
        id: `el-${s}-cta`,
        name: "Request Demo CTA",
        type: "button",
        zIndex: 4,
        desktop: { x: 860, y: 104, w: 224, h: 48 },
        mobile: { x: 55, y: 218, w: 280, h: 46 },
        props: {
          label: "Request a Demo",
          href: "/company/contact-us",
          openInNewTab: false,
          variant: "solid",
          hoverEffect: "lift",
          showArrow: true,
          shadow: "md",
          backgroundColor: "#FACC15",
          textColor: "#0F172A",
          borderColor: "#FACC15",
          borderRadius: 999,
          fontSize: 14,
        },
      },
    ],
  };
}

/**
 * Generates a truly blank FreeformDocument (1 clean editable section) or
 * a clean 3-section Blueprint Starter document without hardcoded module assets.
 */
export function createBlankFreeformDoc(options?: {
  name?: string;
  description?: string;
  starter?: "blank" | "blueprint";
}): FreeformDocument {
  if (options?.starter === "blueprint") {
    return {
      version: 1,
      pageBgColor: "#F8FAFC",
      sections: [
        createFreeformSectionPreset("hero-split", {
          name: options?.name || "New HRMS Module",
          description: options?.description,
        }),
        createFreeformSectionPreset("capability-2x2"),
        createFreeformSectionPreset("closing-banner", {
          outroText: options?.description,
        }),
      ],
    };
  }

  return {
    version: 1,
    pageBgColor: "#FFFFFF",
    sections: [
      {
        id: `sec-${uidSuffix()}`,
        name: "Main Canvas",
        backgroundType: "solid",
        backgroundColor: "#FFFFFF",
        backgroundGradient: BRAND_HERO_GRADIENT,
        showGridPattern: false,
        desktopHeight: 520,
        mobileHeight: 460,
        elements: [],
      },
    ],
  };
}

/**
 * Generates a clean FreeformDocument pre-filled from an existing structured
 * HRMS module so switching to Freeform Canvas mode never starts blank.
 */
export function convertStructuredToFreeformDoc(input: {
  name: string;
  tagline: string;
  image_src?: string;
  outro_text?: string | null;
  hero_config?: HrmsHeroConfig;
  sections: HrmsStructuredSection[];
}): FreeformDocument {
  const heroSubtitle =
    input.hero_config?.subtitle ||
    input.sections[0]?.title ||
    "Enterprise HRMS Module";
  const heroDesc =
    input.tagline ||
    input.sections[0]?.description ||
    "Streamline your HR processes with Kaizen HRMS.";

  const featureCards: { title: string; body: string }[] = [];
  for (const s of input.sections) {
    if (s.section_type === "capability_grid" && s.config.cards?.length) {
      for (const c of s.config.cards) {
        featureCards.push({ title: c.title, body: c.description });
      }
    } else if (s.section_type === "feature" && (s.title || s.description)) {
      featureCards.push({ title: s.title, body: s.description });
    }
  }

  const cardElements: CanvasElement[] = featureCards.slice(0, 4).map((card, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    return {
      id: `hrms-ff-card-${i + 1}`,
      name: card.title || `Capability ${i + 1}`,
      type: "callout" as const,
      zIndex: 3 + i,
      desktop: { x: col === 0 ? 70 : 612, y: 60 + row * 170, w: 518, h: 148 },
      mobile: { x: 20, y: 36 + i * 176, w: 350, h: 160 },
      props: {
        icon: (["Users", "ShieldCheck", "TrendingUp", "Layers"] as const)[i % 4],
        title: card.title,
        text: card.body,
        accentColor: "#1D4ED8",
        backgroundColor: "#FFFFFF",
        borderColor: "#E2E8F0",
        textColor: "#0F2544",
        borderRadius: 16,
      },
    };
  });

  const gridRows = Math.max(1, Math.ceil(Math.min(4, featureCards.length) / 2));

  const heroRightElements: CanvasElement[] = input.image_src?.trim()
    ? [
        {
          id: "hrms-ff-img",
          name: "Module Showcase Visual",
          type: "image",
          zIndex: 5,
          desktop: { x: 664, y: 118, w: 466, h: 288 },
          mobile: { x: 20, y: 388, w: 350, h: 204 },
          props: {
            src: input.image_src.trim(),
            alt: input.name,
            shape: "rounded",
            objectFit: "cover",
            objectPosition: "center",
            borderRadius: 18,
            borderWidth: 2,
            borderColor: "rgba(255,255,255,0.25)",
            backgroundColor: "#FFFFFF",
            shadow: "2xl",
          },
        },
      ]
    : [
        {
          id: "hrms-ff-highlight",
          name: "Module Highlight Card",
          type: "callout",
          zIndex: 5,
          desktop: { x: 664, y: 126, w: 466, h: 196 },
          mobile: { x: 20, y: 388, w: 350, h: 160 },
          props: {
            icon: "ShieldCheck",
            title: heroSubtitle,
            text: "Replace or customize this visual card with a screenshot, KPI block, or workflow diagram in Freeform Canvas.",
            accentColor: "#1D4ED8",
            backgroundColor: "#FFFFFF",
            borderColor: "rgba(255,255,255,0.45)",
            textColor: "#0F2544",
            borderRadius: 18,
          },
        },
      ];

  const convertedSections: FreeformSection[] = [
    {
      id: "hrms-ff-hero",
      name: "Module Hero",
      backgroundType: "gradient",
      backgroundColor: "#0F2544",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: true,
      desktopHeight: 460,
      mobileHeight: 620,
      elements: [
        {
          id: "hrms-ff-badge",
          name: "Module Eyebrow",
          type: "text",
          zIndex: 3,
          desktop: { x: 70, y: 112, w: 280, h: 32 },
          mobile: { x: 20, y: 98, w: 260, h: 30 },
          props: {
            tag: "p",
            fontFamily: "inter",
            textStyle: "pill-badge",
            content: input.hero_config?.eyebrow || "KAIZEN HRMS MODULE",
            fontSize: 12,
            mobileFontSize: 11,
            fontWeight: "700",
            textTransform: "uppercase",
            lineHeight: 1.2,
            textAlign: "center",
            color: "#FEF3C7",
            backgroundColor: "rgba(255,255,255,0.12)",
            borderColor: "rgba(255,255,255,0.28)",
            borderRadius: 999,
            padding: 6,
          },
        },
        {
          id: "hrms-ff-title",
          name: "Module Title",
          type: "text",
          zIndex: 4,
          desktop: { x: 70, y: 158, w: 560, h: 72 },
          mobile: { x: 20, y: 140, w: 350, h: 56 },
          props: {
            tag: "h1",
            fontFamily: "inter",
            textStyle: "plain",
            content: input.name,
            fontSize: 44,
            mobileFontSize: 30,
            fontWeight: "800",
            lineHeight: 1.15,
            textAlign: "left",
            color: "#FFFFFF",
          },
        },
        {
          id: "hrms-ff-sub",
          name: "Module Subtitle",
          type: "text",
          zIndex: 4,
          desktop: { x: 70, y: 236, w: 560, h: 38 },
          mobile: { x: 20, y: 204, w: 350, h: 34 },
          props: {
            tag: "p",
            fontFamily: "inter",
            textStyle: "plain",
            content: heroSubtitle,
            fontSize: 20,
            mobileFontSize: 17,
            fontWeight: "600",
            lineHeight: 1.35,
            textAlign: "left",
            color: "#CCFBF1",
          },
        },
        {
          id: "hrms-ff-desc",
          name: "Module Narrative",
          type: "text",
          zIndex: 4,
          desktop: { x: 70, y: 284, w: 550, h: 112 },
          mobile: { x: 20, y: 248, w: 350, h: 120 },
          props: {
            tag: "p",
            fontFamily: "inter",
            textStyle: "plain",
            content: heroDesc,
            fontSize: 16,
            mobileFontSize: 14,
            fontWeight: "400",
            lineHeight: 1.65,
            textAlign: "left",
            color: "rgba(255,255,255,0.9)",
          },
        },
        ...heroRightElements,
      ],
    },
  ];

  if (cardElements.length > 0) {
    convertedSections.push({
      id: "hrms-ff-capabilities",
      name: "Core Capabilities",
      backgroundType: "solid",
      backgroundColor: "#F8FAFC",
      backgroundGradient: BRAND_HERO_GRADIENT,
      showGridPattern: false,
      desktopHeight: Math.max(260, gridRows * 176 + 96),
      mobileHeight: Math.max(260, Math.min(4, featureCards.length) * 182 + 64),
      elements: cardElements,
    });
  }

  convertedSections.push({
    id: "hrms-ff-closing",
    name: "Closing Confidence Banner",
    backgroundType: "solid",
    backgroundColor: "#FFFFFF",
    backgroundGradient: BRAND_HERO_GRADIENT,
    showGridPattern: false,
    desktopHeight: 260,
    mobileHeight: 320,
    elements: [
      {
        id: "hrms-ff-closing-box",
        name: "Navy Banner Card",
        type: "shape",
        zIndex: 1,
        desktop: { x: 70, y: 36, w: 1060, h: 184 },
        mobile: { x: 20, y: 24, w: 350, h: 268 },
        props: {
          shapeKind: "rectangle",
          backgroundColor: "#0F2544",
          borderColor: "#1E3A8A",
          borderWidth: 1,
          borderRadius: 20,
          shadow: "lg",
        },
      },
      {
        id: "hrms-ff-closing-eyebrow",
        name: "Banner Eyebrow",
        type: "text",
        zIndex: 3,
        desktop: { x: 108, y: 66, w: 420, h: 22 },
        mobile: { x: 40, y: 48, w: 310, h: 22 },
        props: {
          tag: "p",
          fontFamily: "inter",
          textStyle: "plain",
          content: "BUILT FOR ENTERPRISE CONFIDENCE",
          fontSize: 12,
          mobileFontSize: 11,
          fontWeight: "700",
          textTransform: "uppercase",
          lineHeight: 1.2,
          letterSpacing: 0.08,
          textAlign: "left",
          color: "#FCD34D",
        },
      },
      {
        id: `hrms-ff-closing-text`,
        name: "Banner Statement",
        type: "text",
        zIndex: 3,
        desktop: { x: 108, y: 98, w: 690, h: 92 },
        mobile: { x: 40, y: 80, w: 310, h: 120 },
        props: {
          tag: "p",
          fontFamily: "inter",
          textStyle: "plain",
          content:
            input.outro_text ||
            `With ${input.name}, your HR team gains a trusted, centralized, and future-ready foundation to manage your people.`,
          fontSize: 19,
          mobileFontSize: 16,
          fontWeight: "500",
          lineHeight: 1.55,
          textAlign: "left",
          color: "#F1F5F9",
        },
      },
      {
        id: "hrms-ff-closing-cta",
        name: "Request Demo CTA",
        type: "button",
        zIndex: 4,
        desktop: { x: 860, y: 104, w: 224, h: 48 },
        mobile: { x: 55, y: 218, w: 280, h: 46 },
        props: {
          label: "Request a Demo",
          href: "/company/contact-us",
          openInNewTab: false,
          variant: "solid",
          hoverEffect: "lift",
          showArrow: true,
          shadow: "md",
          backgroundColor: "#FACC15",
          textColor: "#0F172A",
          borderColor: "#FACC15",
          borderRadius: 999,
          fontSize: 14,
        },
      },
    ],
  });

  return {
    version: 1,
    pageBgColor: "#F8FAFC",
    sections: convertedSections,
  };
}

/**
 * Returns true when an existing module uses the legacy seeded feature-row list
 * rather than an explicit Hero + Capability Grid Blueprint structure.
 */
export function isLegacyModuleLayout(
  heroConfig: HrmsHeroConfig,
  sections: HrmsStructuredSection[]
): boolean {
  const hasCapabilityGrid = sections.some(
    (s) => s.section_type === "capability_grid"
  );
  const hasExplicitHeroCopy = Boolean(
    heroConfig?.introHtml?.trim() || heroConfig?.subtitle?.trim()
  );
  if (hasCapabilityGrid && hasExplicitHeroCopy) return false;
  return sections.some(
    (s) => s.section_type === "feature" && s.media_type === "none"
  );
}

/**
 * Converts legacy seeded HRMS feature rows (1 intro + N capability items + outro)
 * into explicit Blueprint hero_config, a 2x2 capability_grid section, remaining
 * media/rich sections, and a closing_banner section.
 */
export function convertLegacyFeaturesToBlueprint(input: {
  name: string;
  tagline: string;
  outro_text?: string | null;
  hero_config: HrmsHeroConfig;
  sections: HrmsStructuredSection[];
}): {
  hero_config: HrmsHeroConfig;
  sections: HrmsStructuredSection[];
} {
  const { name, tagline, outro_text, hero_config, sections } = input;
  const remaining: HrmsStructuredSection[] = [...sections];

  let nextSubtitle = hero_config.subtitle?.trim() || "";
  let nextIntroHtml = hero_config.introHtml?.trim() || "";

  // Promote first plain-text feature into Hero if Hero copy is not yet explicit
  if (
    !nextIntroHtml &&
    remaining.length > 0 &&
    remaining[0].section_type === "feature" &&
    remaining[0].media_type === "none"
  ) {
    const first = remaining.shift()!;
    if (!nextSubtitle && first.title.trim()) {
      nextSubtitle = first.title.trim();
    }
    if (first.config?.richHtml?.trim()) {
      nextIntroHtml = first.config.richHtml;
    } else if (first.description.trim()) {
      nextIntroHtml = `<p>${first.description.trim()}</p>`;
    }
  }

  if (!nextIntroHtml && tagline.trim()) {
    nextIntroHtml = `<p>${tagline.trim()}</p>`;
  }

  const textFeatures: HrmsStructuredSection[] = [];
  const otherSections: HrmsStructuredSection[] = [];
  for (const s of remaining) {
    if (
      s.section_type === "feature" &&
      s.media_type === "none" &&
      !s.config?.forceSplitLayout
    ) {
      textFeatures.push(s);
    } else {
      otherSections.push(s);
    }
  }

  const hasCapabilityGrid = otherSections.some(
    (s) => s.section_type === "capability_grid"
  );

  const builtSections: HrmsStructuredSection[] = [];

  if (!hasCapabilityGrid && textFeatures.length > 0) {
    const cards: CapabilityCardItem[] = textFeatures.map((item, i) => ({
      id: item.id || `bp-card-${Date.now().toString(36)}-${i}`,
      kicker: "",
      icon: ROTATING_BLUEPRINT_ICONS[i % ROTATING_BLUEPRINT_ICONS.length],
      accent: ROTATING_BLUEPRINT_ACCENTS[i % ROTATING_BLUEPRINT_ACCENTS.length],
      title: item.title,
      description: item.description,
      richHtml: item.config?.richHtml,
      bullets: [],
    }));

    builtSections.push({
      id: `bp-grid-${Date.now().toString(36)}`,
      section_type: "capability_grid",
      title: "",
      subtitle: "",
      description: "",
      layout: "center",
      media_type: "none",
      media_src: "",
      media_alt: "",
      bg_color: "bg-white",
      config: {
        columns: 2,
        cards,
      },
    });
  } else {
    builtSections.push(...textFeatures);
  }

  builtSections.push(...otherSections);

  const hasClosingBanner = builtSections.some(
    (s) => s.section_type === "closing_banner"
  );
  if (!hasClosingBanner) {
    builtSections.push({
      id: `bp-closing-${Date.now().toString(36)}`,
      section_type: "closing_banner",
      title: "Built for Enterprise Confidence",
      subtitle: "",
      description:
        (outro_text || "").trim() ||
        `With ${name}, your HR team gains a trusted, centralized, and future-ready foundation to manage your people.`,
      layout: "center",
      media_type: "none",
      media_src: "",
      media_alt: "",
      bg_color: "bg-white",
      config: {
        eyebrow: "Built for Enterprise Confidence",
        pills: [
          "Single Source of Truth",
          "Real-Time Cross-Module Sync",
          "Audit-Ready Governance",
        ],
      },
    });
  }

  const isPersonnel = name.trim().toLowerCase().includes("personnel");
  const nextDiagram = hero_config.diagram
    ? normalizeHubSpokeDiagram(hero_config.diagram, name)
    : isPersonnel
      ? { ...DEFAULT_HUB_SPOKE_DIAGRAM }
      : createNeutralDiagramConfig(name);

  return {
    hero_config: {
      ...hero_config,
      eyebrow: hero_config.eyebrow?.trim() || "Kaizen HRMS Module",
      subtitle: nextSubtitle || `Streamlined ${name}`,
      introHtml: nextIntroHtml,
      visualType: hero_config.visualType || "diagram",
      diagram: nextDiagram,
    },
    sections: builtSections,
  };
}
