// src/app/admin/hrms/components/HrmsSectionBuilder.tsx
"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  GripVertical,
  HelpCircle,
  LayoutGrid,
  Network,
  Plus,
  Sparkles,
  SquareSplitHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  CARD_ACCENT_STYLES,
  DEFAULT_HUB_SPOKE_DIAGRAM,
  type CapabilityCardItem,
  type FaqItem,
  type HrmsCardAccent,
  type HrmsSectionConfig,
  type HrmsSectionType,
  type HrmsStructuredSection,
  type StatCardItem,
} from "@/lib/hrms-template-schema";
import { HRMS_ICON_NAMES, resolveHrmsIcon } from "@/lib/hrms-icons";
import BannerImageEditor from "@/components/admin/BannerImageEditor";
import { SECTION_RATIOS } from "@/lib/image-ratios";
import { DiagramEditor } from "./HrmsThemeAndDiagramControls";

const UnifiedRichTextEditor = dynamic(
  () => import("@/components/admin/UnifiedRichTextEditor"),
  { ssr: false }
);

const INPUT_CLS =
  "w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500";

const BG_PRESETS = [
  { value: "", label: "Default Theme Surface" },
  { value: "#FFFFFF", label: "White (#FFFFFF)" },
  { value: "#F8FAFC", label: "Slate 50 (#F8FAFC)" },
  { value: "#EFF6FF", label: "Blue 50 (#EFF6FF)" },
  { value: "#F0FDFA", label: "Teal 50 (#F0FDFA)" },
  { value: "#FFFBEB", label: "Amber 50 (#FFFBEB)" },
];

const SECTION_TYPE_META: Record<
  HrmsSectionType,
  {
    label: string;
    description: string;
    badge: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  capability_grid: {
    label: "Capability Pillars Grid",
    description: "2x2 / 3-col cards with icons, accents & bullet points",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
    icon: LayoutGrid,
  },
  feature: {
    label: "Feature Media & Copy",
    description: "Split image/video + rich text, subtitle & optional CTA",
    badge: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
    icon: SquareSplitHorizontal,
  },
  closing_banner: {
    label: "Enterprise Closing / CTA Banner",
    description: "Dark navy or brand banner with trust pills & CTA buttons",
    badge: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    icon: Sparkles,
  },
  architecture_diagram: {
    label: "Architecture Blueprint Diagram",
    description: "Standalone responsive Hub-and-Spoke system diagram",
    badge: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    icon: Network,
  },
  stats_strip: {
    label: "Stats / Metrics Strip",
    description: "Highlight 2–4 measurable HR impact numbers",
    badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    icon: BarChart3,
  },
  rich_text: {
    label: "Rich Text & Comparison Table",
    description: "Full formatted copy + Excel-style comparison tables",
    badge: "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
    icon: FileText,
  },
  faq: {
    label: "FAQ Accordion",
    description: "Collapsible compliance & module questions",
    badge: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    icon: HelpCircle,
  },
};

function makeLocalId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptySection(
  type: HrmsSectionType,
  moduleName?: string
): HrmsStructuredSection {
  const id = makeLocalId("sec");
  switch (type) {
    case "capability_grid":
      return {
        id,
        section_type: "capability_grid",
        title: "", subtitle: "", description: "",
        layout: "center", media_type: "none", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: {
          columns: 2,
          cards: [
            {
              id: makeLocalId("card"), icon: "Users", accent: "blue",
              title: "Centralized Capability",
              description: "Describe how this capability simplifies work for HR teams.",
              bullets: ["First measurable outcome or workflow benefit", "Second compliance or cross-module sync advantage"],
            },
            {
              id: makeLocalId("card"), icon: "Shield", accent: "amber",
              title: "Smarter Compliance",
              description: "Highlight built-in policy enforcement and audit readiness.",
              bullets: ["Malaysian statutory rules built in", "Eliminates duplicate manual data entry"],
            },
          ],
        },
      };
    case "closing_banner":
      return {
        id,
        section_type: "closing_banner",
        title: "Built for Enterprise Confidence", subtitle: "",
        description: "With Kaizen HRMS, your HR team gains a trusted, centralized, and future-ready foundation.",
        layout: "center", media_type: "none", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: {
          eyebrow: "Built for Enterprise Confidence",
          pills: ["Single Source of Truth", "Real-Time Cross-Module Sync", "Audit-Ready Governance"],
        },
      };
    case "architecture_diagram":
      return {
        id,
        section_type: "architecture_diagram",
        title: "System Architecture Blueprint",
        subtitle: "How data flows cleanly across your connected HR modules.",
        description: "",
        layout: "center", media_type: "none", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: { diagram: { ...DEFAULT_HUB_SPOKE_DIAGRAM, hubTitle: (moduleName || "HRMS MODULE").toUpperCase() } },
      };
    case "stats_strip":
      return {
        id,
        section_type: "stats_strip",
        title: "Key Impact Metrics", subtitle: "", description: "",
        layout: "center", media_type: "none", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: {
          stats: [
            { id: makeLocalId("stat"), value: "100%", label: "Malaysian statutory compliance" },
            { id: makeLocalId("stat"), value: "20+", label: "Integrated HRMS modules" },
            { id: makeLocalId("stat"), value: "Real-Time", label: "Cross-module data synchronization" },
          ],
        },
      };
    case "faq":
      return {
        id,
        section_type: "faq",
        title: "Frequently Asked Questions",
        subtitle: "Common questions from Malaysian HR teams.",
        description: "",
        layout: "center", media_type: "none", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: {
          faqs: [{
            id: makeLocalId("faq"),
            question: "Does this module integrate with Payroll and Leave?",
            answerHtml: "<p>Yes. Every update syncs automatically across Personnel Hub, Payroll, Leave, Claims, and Analytics.</p>",
          }],
        },
      };
    case "rich_text":
      return {
        id,
        section_type: "rich_text",
        title: "Detailed Specifications", subtitle: "", description: "",
        layout: "center", media_type: "none", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: {
          richHtml: "<p>Use the toolbar above to add headings, bullet lists, links, or insert a comparison table.</p>",
        },
      };
    case "feature":
    default:
      return {
        id,
        section_type: "feature",
        title: "Feature Highlight", subtitle: "", description: "",
        layout: "left-media", media_type: "image", media_src: "", media_alt: "",
        bg_color: "bg-white",
        config: {
          richHtml: "<p>Explain how this capability streamlines HR operations.</p>",
          forceSplitLayout: true,
        },
      };
  }
}

function SortableSectionCard({
  section,
  index,
  total,
  moduleName,
  isExpanded,
  onToggleExpand,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
}: {
  section: HrmsStructuredSection;
  index: number;
  total: number;
  moduleName?: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onChange: (next: HrmsStructuredSection) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const dragId = section.id || `sec-${index}`;
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: dragId });

  const meta = SECTION_TYPE_META[section.section_type] || SECTION_TYPE_META.feature;
  const TypeIcon = meta.icon;
  const patch = (p: Partial<HrmsStructuredSection>) => onChange({ ...section, ...p });
  const patchConfig = (c: Partial<HrmsSectionConfig>) => onChange({ ...section, config: { ...section.config, ...c } });
  const [pillDraft, setPillDraft] = useState("");

  const headerTitle =
    section.title.trim() ||
    (section.section_type === "capability_grid"
      ? `${section.config.cards?.length || 0} Capability Pillar Card(s)`
      : meta.label);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 40 : undefined }}
      className={`rounded-2xl border bg-white dark:bg-slate-800 shadow-xs transition-shadow ${
        isDragging ? "border-blue-500 ring-2 ring-blue-500/25 shadow-xl opacity-95" : "border-slate-200 dark:border-slate-700"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40 rounded-t-2xl">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button type="button" {...attributes} {...listeners} aria-label="Drag to reorder section" className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing rounded">
            <GripVertical size={17} />
          </button>
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
            {index + 1}
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${meta.badge}`}>
            <TypeIcon size={12} />
            {meta.label}
          </span>
          <button type="button" onClick={onToggleExpand} className="min-w-0 flex-1 text-left text-sm font-semibold text-slate-800 dark:text-white truncate hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer">
            {headerTitle}
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button type="button" disabled={index === 0} onClick={() => onMove(-1)} title="Move section up" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"><ArrowUp size={15} /></button>
          <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} title="Move section down" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"><ArrowDown size={15} /></button>
          <button type="button" onClick={onDuplicate} title="Duplicate section" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"><Copy size={15} /></button>
          <button type="button" onClick={onDelete} title="Delete section" className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"><Trash2 size={15} /></button>
          <button type="button" onClick={onToggleExpand} title={isExpanded ? "Collapse" : "Expand"} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer">
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 space-y-5">
          {section.section_type === "capability_grid" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Optional Section Eyebrow</span>
                  <input type="text" value={section.config.eyebrow || ""} onChange={(e) => patchConfig({ eyebrow: e.target.value })} placeholder="Optional" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Optional Section Heading</span>
                  <input type="text" value={section.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Leave empty for clean Personnel Hub grid" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Columns on Desktop</span>
                  <select value={section.config.columns || 2} onChange={(e) => patchConfig({ columns: Number(e.target.value) as 2 | 3 | 4 })} className={INPUT_CLS}>
                    <option value={2}>2 Columns (Personnel Hub 2x2)</option>
                    <option value={3}>3 Columns</option>
                    <option value={4}>4 Columns</option>
                  </select>
                </label>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Capability Cards ({section.config.cards?.length || 0})</span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCard: CapabilityCardItem = {
                        id: makeLocalId("card"), icon: "Sparkles", accent: "blue",
                        title: "New Capability", description: "Describe the key benefit here.",
                        bullets: ["Key highlight point"],
                      };
                      patchConfig({ cards: [...(section.config.cards || []), nextCard] });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                  >
                    <Plus size={14} /> Add Card
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(section.config.cards || []).map((card, cIdx) => {
                    const CardIcon = resolveHrmsIcon(card.icon);
                    const updateCard = (p: Partial<CapabilityCardItem>) => {
                      const next = (section.config.cards || []).map((item, i) => (i === cIdx ? { ...item, ...p } : item));
                      patchConfig({ cards: next });
                    };
                    return (
                      <div key={card.id || cIdx} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600"><CardIcon size={16} /></span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Card {cIdx + 1}</span>
                          </div>
                          <button type="button" onClick={() => patchConfig({ cards: (section.config.cards || []).filter((_, i) => i !== cIdx) })} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded cursor-pointer" title="Delete card"><Trash2 size={14} /></button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-slate-500">Icon (Lucide name)</span>
                            <input type="text" list="hrms-section-icons" value={card.icon} onChange={(e) => updateCard({ icon: e.target.value })} placeholder="Users" className={INPUT_CLS} />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-slate-500">Accent Color</span>
                            <select value={card.accent} onChange={(e) => updateCard({ accent: e.target.value as HrmsCardAccent })} className={INPUT_CLS}>
                              {Object.entries(CARD_ACCENT_STYLES).map(([key, st]) => (
                                <option key={key} value={key}>{st.label}</option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <input
                          type="text"
                          value={card.kicker || ""}
                          onChange={(e) => updateCard({ kicker: e.target.value })}
                          placeholder="Top-right tag e.g. UNIFIED PROFILE"
                          className={INPUT_CLS}
                        />
                        <input type="text" value={card.title} onChange={(e) => updateCard({ title: e.target.value })} placeholder="Card heading" className={INPUT_CLS} />
                        <textarea rows={3} value={card.description} onChange={(e) => updateCard({ description: e.target.value })} placeholder="Card description..." className={INPUT_CLS} />

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-slate-500">Bullet Points</span>
                            <button type="button" onClick={() => updateCard({ bullets: [...(card.bullets || []), ""] })} className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer">+ Add Bullet</button>
                          </div>
                          {(card.bullets || []).map((b, bIdx) => (
                            <div key={bIdx} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={b}
                                onChange={(e) => {
                                  const nextBullets = [...(card.bullets || [])];
                                  nextBullets[bIdx] = e.target.value;
                                  updateCard({ bullets: nextBullets });
                                }}
                                placeholder="Highlight bullet..."
                                className={INPUT_CLS}
                              />
                              <button type="button" onClick={() => updateCard({ bullets: (card.bullets || []).filter((_, i) => i !== bIdx) })} className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"><X size={14} /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {section.section_type === "feature" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Eyebrow Label (Optional)</span>
                  <input type="text" value={section.config.eyebrow || ""} onChange={(e) => patchConfig({ eyebrow: e.target.value })} placeholder="e.g. AUTOMATION" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Heading</span>
                  <input type="text" value={section.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Section heading" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Subtitle (Optional)</span>
                  <input type="text" value={section.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} placeholder="Colored sub-heading" className={INPUT_CLS} />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block">Body Content (Rich Text + Tables)</span>
                <UnifiedRichTextEditor
                  value={section.config.richHtml || section.description || ""}
                  onChange={(html) => {
                    const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
                    onChange({ ...section, description: plain, config: { ...section.config, richHtml: html } });
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Layout</span>
                  <select value={section.layout} onChange={(e) => patch({ layout: e.target.value as HrmsStructuredSection["layout"] })} className={INPUT_CLS}>
                    <option value="center">Center</option>
                    <option value="left-media">Media Left / Text Right</option>
                    <option value="right-media">Media Right / Text Left</option>
                    <option value="full-width">Full-Width Visual + Text</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Section Background Color</span>
                  <div className="flex gap-1.5">
                    <select
                      value={BG_PRESETS.some((b) => b.value === (section.config.customBg || "")) ? section.config.customBg || "" : "__custom__"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val !== "__custom__") patchConfig({ customBg: val || undefined });
                      }}
                      className={INPUT_CLS}
                    >
                      {BG_PRESETS.map((b) => (<option key={b.label} value={b.value}>{b.label}</option>))}
                      <option value="__custom__">Custom Hex</option>
                    </select>
                    <input type="color" value={/^#[0-9a-f]{6}$/i.test(section.config.customBg || "") ? section.config.customBg! : "#FFFFFF"} onChange={(e) => patchConfig({ customBg: e.target.value })} title="Pick custom background color" className="h-9 w-9 shrink-0 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5" />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Media Type</span>
                  <select value={section.media_type} onChange={(e) => patch({ media_type: e.target.value as HrmsStructuredSection["media_type"] })} className={INPUT_CLS}>
                    <option value="none">None (Text Only)</option>
                    <option value="image">Image</option>
                    <option value="video">Video (YouTube / Vimeo / MP4)</option>
                  </select>
                </label>
              </div>

              {section.media_type === "image" && (
                <BannerImageEditor label="Section Image" value={section.media_src} onChange={(media_src) => patch({ media_src })} ratios={SECTION_RATIOS} defaultRatio="4:3" />
              )}

              {section.media_type !== "none" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{section.media_type === "video" ? "Video URL" : "Direct Image URL (optional override)"}</span>
                    <input type="text" value={section.media_src} onChange={(e) => patch({ media_src: e.target.value })} placeholder={section.media_type === "video" ? "https://www.youtube.com/watch?v=... or /videos/demo.mp4" : "https://... or /images/..."} className={INPUT_CLS} />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{section.media_type === "video" ? "Poster Image URL" : "Alt Text"}</span>
                    <input type="text" value={section.media_alt} onChange={(e) => patch({ media_alt: e.target.value })} className={INPUT_CLS} />
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/80">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Optional CTA Button Label</span>
                  <input type="text" value={section.config.ctaLabel || ""} onChange={(e) => patchConfig({ ctaLabel: e.target.value })} placeholder="e.g. Learn More" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">CTA Link URL</span>
                  <input type="text" value={section.config.ctaHref || ""} onChange={(e) => patchConfig({ ctaHref: e.target.value })} placeholder="/company/contact-us" className={INPUT_CLS} />
                </label>
              </div>
            </div>
          )}

          {section.section_type === "closing_banner" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Eyebrow Label</span>
                  <input type="text" value={section.config.eyebrow || section.title} onChange={(e) => onChange({ ...section, title: e.target.value, config: { ...section.config, eyebrow: e.target.value } })} placeholder="Built for Enterprise Confidence" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Optional Bold Headline</span>
                  <input type="text" value={section.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} placeholder="Optional" className={INPUT_CLS} />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Closing Statement</span>
                <textarea rows={3} value={section.description} onChange={(e) => patch({ description: e.target.value })} className={INPUT_CLS} />
              </label>

              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block">Right-Side Trust Pills</span>
                <div className="flex flex-wrap gap-1.5">
                  {(section.config.pills || []).map((pill, pIdx) => (
                    <span key={pIdx} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <span>{pill}</span>
                      <button type="button" onClick={() => patchConfig({ pills: (section.config.pills || []).filter((_, i) => i !== pIdx) })} className="text-slate-400 hover:text-red-500 cursor-pointer"><X size={12} /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pillDraft}
                    onChange={(e) => setPillDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && pillDraft.trim()) {
                        e.preventDefault();
                        patchConfig({ pills: [...(section.config.pills || []), pillDraft.trim()] });
                        setPillDraft("");
                      }
                    }}
                    placeholder="Add pill e.g. Single Source of Truth"
                    className={INPUT_CLS}
                  />
                  <button type="button" onClick={() => { if (!pillDraft.trim()) return; patchConfig({ pills: [...(section.config.pills || []), pillDraft.trim()] }); setPillDraft(""); }} className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer">Add</button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/80">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">CTA Button Label (Optional)</span>
                  <input type="text" value={section.config.ctaLabel || ""} onChange={(e) => patchConfig({ ctaLabel: e.target.value })} placeholder="Request Demo" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">CTA Link URL</span>
                  <input type="text" value={section.config.ctaHref || ""} onChange={(e) => patchConfig({ ctaHref: e.target.value })} placeholder="/company/contact-us" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Banner Bg Override</span>
                  <input type="text" value={section.config.bannerBg || ""} onChange={(e) => patchConfig({ bannerBg: e.target.value })} placeholder="Default (#0F2544)" className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Eyebrow Color Override</span>
                  <input type="text" value={section.config.bannerEyebrowColor || ""} onChange={(e) => patchConfig({ bannerEyebrowColor: e.target.value })} placeholder="Default (#FCD34D)" className={INPUT_CLS} />
                </label>
              </div>
            </div>
          )}

          {section.section_type === "architecture_diagram" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Section Heading</span>
                  <input type="text" value={section.title} onChange={(e) => patch({ title: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Subtitle</span>
                  <input type="text" value={section.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} className={INPUT_CLS} />
                </label>
              </div>
              <DiagramEditor value={section.config.diagram} fallbackTitle={moduleName} onChange={(diagram) => patchConfig({ diagram })} />
            </div>
          )}

          {section.section_type === "stats_strip" && (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Section Heading (Optional)</span>
                <input type="text" value={section.title} onChange={(e) => patch({ title: e.target.value })} className={INPUT_CLS} />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(section.config.stats || []).map((st, sIdx) => (
                  <div key={st.id || sIdx} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-3 space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-400">
                      <span>Stat {sIdx + 1}</span>
                      <button type="button" onClick={() => patchConfig({ stats: (section.config.stats || []).filter((_, i) => i !== sIdx) })} className="text-red-500 cursor-pointer"><Trash2 size={13} /></button>
                    </div>
                    <input type="text" value={st.value} onChange={(e) => { const next: StatCardItem[] = (section.config.stats || []).map((x, i) => (i === sIdx ? { ...x, value: e.target.value } : x)); patchConfig({ stats: next }); }} placeholder="e.g. 99.9%" className={INPUT_CLS} />
                    <input type="text" value={st.label} onChange={(e) => { const next: StatCardItem[] = (section.config.stats || []).map((x, i) => (i === sIdx ? { ...x, label: e.target.value } : x)); patchConfig({ stats: next }); }} placeholder="Label" className={INPUT_CLS} />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => patchConfig({ stats: [...(section.config.stats || []), { id: makeLocalId("stat"), value: "100%", label: "Metric" }] })} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"><Plus size={14} /> Add Metric</button>
            </div>
          )}

          {section.section_type === "faq" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">FAQ Heading</span>
                  <input type="text" value={section.title} onChange={(e) => patch({ title: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Subtitle</span>
                  <input type="text" value={section.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} className={INPUT_CLS} />
                </label>
              </div>
              <div className="space-y-3">
                {(section.config.faqs || []).map((faq, fIdx) => (
                  <div key={faq.id || fIdx} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">Q{fIdx + 1}</span>
                      <button type="button" onClick={() => patchConfig({ faqs: (section.config.faqs || []).filter((_, i) => i !== fIdx) })} className="text-red-500 hover:bg-red-50 p-1 rounded cursor-pointer"><Trash2 size={14} /></button>
                    </div>
                    <input type="text" value={faq.question} onChange={(e) => { const next: FaqItem[] = (section.config.faqs || []).map((x, i) => (i === fIdx ? { ...x, question: e.target.value } : x)); patchConfig({ faqs: next }); }} placeholder="Question" className={INPUT_CLS} />
                    <UnifiedRichTextEditor value={faq.answerHtml} onChange={(answerHtml) => { const next: FaqItem[] = (section.config.faqs || []).map((x, i) => (i === fIdx ? { ...x, answerHtml } : x)); patchConfig({ faqs: next }); }} minHeight="80px" />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => patchConfig({ faqs: [...(section.config.faqs || []), { id: makeLocalId("faq"), question: "New Question?", answerHtml: "<p>Answer details here.</p>" }] })} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"><Plus size={14} /> Add Question</button>
            </div>
          )}

          {section.section_type === "rich_text" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Eyebrow (Optional)</span>
                  <input type="text" value={section.config.eyebrow || ""} onChange={(e) => patchConfig({ eyebrow: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Heading</span>
                  <input type="text" value={section.title} onChange={(e) => patch({ title: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Subtitle</span>
                  <input type="text" value={section.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} className={INPUT_CLS} />
                </label>
              </div>
              <UnifiedRichTextEditor value={section.config.richHtml || section.description || ""} onChange={(richHtml) => patchConfig({ richHtml })} minHeight="160px" enableTables />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function HrmsSectionBuilder({
  sections,
  moduleName,
  onChange,
}: {
  sections: HrmsStructuredSection[];
  moduleName?: string;
  onChange: (next: HrmsStructuredSection[]) => void;
}) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const first = sections[0]?.id;
    return first ? new Set([first]) : new Set();
  });
  const [showAddMenu, setShowAddMenu] = useState(false);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const safeSections = sections.map((s, idx) => (s.id ? s : { ...s, id: `sec-stable-${idx}` }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = safeSections.findIndex((s) => s.id === active.id);
    const newIndex = safeSections.findIndex((s) => s.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onChange(arrayMove(safeSections, oldIndex, newIndex));
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAdd = (type: HrmsSectionType) => {
    const created = createEmptySection(type, moduleName);
    onChange([...safeSections, created]);
    if (created.id) setExpandedIds((prev) => new Set([...prev, created.id!]));
    setShowAddMenu(false);
  };

  return (
    <div className="space-y-4">
      <datalist id="hrms-section-icons">
        {HRMS_ICON_NAMES.map((name) => (<option key={name} value={name} />))}
      </datalist>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Content Sections ({safeSections.length})</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag handles to reorder. Add Personnel Hub capability grids, split media features, tables, FAQs, or closing banners.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {safeSections.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (expandedIds.size === safeSections.length) setExpandedIds(new Set());
                else setExpandedIds(new Set(safeSections.map((s) => s.id!).filter(Boolean)));
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {expandedIds.size === safeSections.length ? "Collapse All" : "Expand All"}
            </button>
          )}
          <button type="button" onClick={() => setShowAddMenu((v) => !v)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer">
            <Plus size={15} /> Add Section
          </button>
        </div>
      </div>

      {showAddMenu && (
        <div className="rounded-2xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/50 dark:bg-blue-950/25 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">Choose a Section Type to Add</span>
            <button type="button" onClick={() => setShowAddMenu(false)} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><X size={15} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(Object.keys(SECTION_TYPE_META) as HrmsSectionType[]).map((type) => {
              const m = SECTION_TYPE_META[type];
              const Icon = m.icon;
              return (
                <button key={type} type="button" onClick={() => handleAdd(type)} className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-400 hover:shadow-xs text-left transition-all cursor-pointer">
                  <div className={`p-2 rounded-lg shrink-0 ${m.badge}`}><Icon size={17} /></div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{m.label}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{m.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {safeSections.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No content sections yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Click &quot;Add Section&quot; above to add Capability Pillar cards, Feature Media blocks, Diagrams, Tables, or a Closing Enterprise Banner.</p>
        </div>
      ) : (
        <DndContext id="hrms-sections-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={safeSections.map((s) => s.id!)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {safeSections.map((sec, idx) => (
                <SortableSectionCard
                  key={sec.id}
                  section={sec}
                  index={idx}
                  total={safeSections.length}
                  moduleName={moduleName}
                  isExpanded={expandedIds.has(sec.id!)}
                  onToggleExpand={() => toggleExpand(sec.id!)}
                  onChange={(updated) => onChange(safeSections.map((item, i) => (i === idx ? updated : item)))}
                  onMove={(dir) => { const target = idx + dir; if (target < 0 || target >= safeSections.length) return; onChange(arrayMove(safeSections, idx, target)); }}
                  onDuplicate={() => {
                    const copy: HrmsStructuredSection = { ...structuredClone(sec), id: makeLocalId("sec") };
                    const next = [...safeSections];
                    next.splice(idx + 1, 0, copy);
                    onChange(next);
                    setExpandedIds((prev) => new Set([...prev, copy.id!]));
                  }}
                  onDelete={() => onChange(safeSections.filter((_, i) => i !== idx))}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
