// src/app/admin/hrms/components/HrmsThemeAndDiagramControls.tsx
"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import {
  FONT_FAMILY_OPTIONS,
  resolveFontFamilyCss,
  type FontFamilyKey,
} from "@/data/about-us-defaults";
import {
  THEME_PALETTE_PRESETS,
  normalizeHubSpokeDiagram,
  type HrmsBackdropPattern,
  type HrmsHeroConfig,
  type HrmsHeroStyle,
  type HrmsTemplateTheme,
  type HubSpokeDiagramConfig,
} from "@/lib/hrms-template-schema";
import ArchitectureBlueprintDiagram from "@/components/layout/ArchitectureBlueprintDiagram";
import BannerImageEditor from "@/components/admin/BannerImageEditor";
import { SECTION_RATIOS } from "@/lib/image-ratios";
import HrmsIconPicker from "./HrmsIconPicker";

const UnifiedRichTextEditor = dynamic(
  () => import("@/components/admin/UnifiedRichTextEditor"),
  { ssr: false }
);

const INPUT_CLS =
  "w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500";

function ColorPickerRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const swatchHex = /^#[0-9a-f]{6}$/i.test((value || "").trim()) ? value.trim() : "#0F2544";

  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={swatchHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-9 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer shrink-0 p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
        />
      </div>
    </label>
  );
}

// ===========================================================================
// 1. THEME CONTROLS
// ===========================================================================

export function ThemeControls({
  theme,
  onChange,
}: {
  theme: HrmsTemplateTheme;
  onChange: (next: HrmsTemplateTheme) => void;
}) {
  const [newPill, setNewPill] = useState("");
  const patch = (p: Partial<HrmsTemplateTheme>) => onChange({ ...theme, ...p });

  const addTrustPill = () => {
    const clean = newPill.trim();
    if (!clean) return;
    patch({ defaultTrustPills: [...theme.defaultTrustPills, clean] });
    setNewPill("");
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
          Color Palette Preset
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {THEME_PALETTE_PRESETS.map((preset) => {
            const active = theme.paletteId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => patch(preset.patch)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "border-blue-600 ring-2 ring-blue-500/25 bg-blue-50/40 dark:bg-blue-950/30"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  {preset.previewSwatches.map((hex, i) => (
                    <span key={i} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: hex }} />
                  ))}
                </div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  {preset.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Hero Layout Style</span>
          <select value={theme.heroStyle} onChange={(e) => patch({ heroStyle: e.target.value as HrmsHeroStyle })} className={INPUT_CLS}>
            <option value="blueprint-split">Enterprise Blueprint Split (Personnel Hub)</option>
            <option value="brand-gradient">Kaizen Brand Gradient Hero</option>
            <option value="classic-centered">Classic Centered Banner</option>
            <option value="minimal">Minimal Clean Header</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Backdrop Pattern</span>
          <select value={theme.backdropPattern} onChange={(e) => patch({ backdropPattern: e.target.value as HrmsBackdropPattern })} className={INPUT_CLS}>
            <option value="dots">Architectural Dot Grid (Default)</option>
            <option value="grid">Subtle Line Grid</option>
            <option value="none">Clean Solid / Gradient Only</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Font Family</span>
          <select value={theme.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value as FontFamilyKey })} className={INPUT_CLS}>
            {FONT_FAMILY_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label} ({f.category})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Section Spacing</span>
          <select value={theme.spacing} onChange={(e) => patch({ spacing: e.target.value as "compact" | "normal" | "spacious" })} className={INPUT_CLS}>
            <option value="compact">Compact</option>
            <option value="normal">Normal (Default)</option>
            <option value="spacious">Spacious</option>
          </select>
        </label>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2" style={{ fontFamily: resolveFontFamilyCss(theme.fontFamily) }}>
        <span className="text-lg font-extrabold" style={{ color: theme.headingColor }}>
          Personnel Hub — The Core of Your HR System
        </span>
        <span className="text-xs font-semibold" style={{ color: theme.accentColor }}>
          Card Radius: {theme.cardRadius}px
        </span>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Custom Colors (Override Any Swatch)</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <ColorPickerRow label="Heading Color" value={theme.headingColor} onChange={(headingColor) => patch({ paletteId: "custom", headingColor })} />
          <ColorPickerRow label="Accent / Subtitle Color" value={theme.accentColor} onChange={(accentColor) => patch({ paletteId: "custom", accentColor })} />
          <ColorPickerRow label="Body Text Color" value={theme.bodyTextColor} onChange={(bodyTextColor) => patch({ paletteId: "custom", bodyTextColor })} />
          <ColorPickerRow label="Section Gradient Top" value={theme.bgFrom} onChange={(bgFrom) => patch({ paletteId: "custom", bgFrom })} />
          <ColorPickerRow label="Section Gradient Middle" value={theme.bgVia} onChange={(bgVia) => patch({ paletteId: "custom", bgVia })} />
          <ColorPickerRow label="Section Gradient Bottom" value={theme.bgTo} onChange={(bgTo) => patch({ paletteId: "custom", bgTo })} />
          <ColorPickerRow label="Closing Banner Background" value={theme.closingBannerBg} onChange={(closingBannerBg) => patch({ paletteId: "custom", closingBannerBg })} />
          <ColorPickerRow label="Closing Banner Eyebrow" value={theme.closingBannerEyebrow} onChange={(closingBannerEyebrow) => patch({ paletteId: "custom", closingBannerEyebrow })} />
          <ColorPickerRow label="Eyebrow Pill Dot / Border" value={theme.eyebrowDot} onChange={(eyebrowDot) => patch({ paletteId: "custom", eyebrowDot, eyebrowBorder: eyebrowDot })} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-700">
        <div className="space-y-3">
          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Card Corner Radius</span>
              <span>{theme.cardRadius}px</span>
            </div>
            <input type="range" min={0} max={28} value={theme.cardRadius} onChange={(e) => patch({ cardRadius: Number(e.target.value) })} className="w-full accent-blue-600" />
          </label>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-white">
                Show &quot;One System. Infinite HR Possibilities&quot;
              </p>
              <p className="text-[11px] text-slate-500">Displays Related Modules cards at the bottom of the page.</p>
            </div>
            <input type="checkbox" checked={theme.showRelatedModules !== false} onChange={(e) => patch({ showRelatedModules: e.target.checked })} className="h-4 w-4 rounded text-blue-600" />
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">Default Closing Banner Trust Pills</span>
          <div className="flex flex-wrap gap-1.5">
            {theme.defaultTrustPills.map((pill, i) => (
              <span key={i} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                <span>{pill}</span>
                <button
                  type="button"
                  onClick={() => patch({ defaultTrustPills: theme.defaultTrustPills.filter((_, idx) => idx !== i) })}
                  className="text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newPill}
              onChange={(e) => setNewPill(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTrustPill(); } }}
              placeholder="Add trust badge e.g. Audit-Ready Governance"
              className={INPUT_CLS}
            />
            <button type="button" onClick={addTrustPill} className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:opacity-90 shrink-0 cursor-pointer">
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 2. ARCHITECTURE / WORKFLOW DIAGRAM EDITOR
// ===========================================================================

export function DiagramEditor({
  value,
  fallbackTitle,
  onChange,
}: {
  value?: Partial<HubSpokeDiagramConfig>;
  fallbackTitle?: string;
  onChange: (next: HubSpokeDiagramConfig) => void;
}) {
  const diagram = normalizeHubSpokeDiagram(value, fallbackTitle);
  const [showLiveCard, setShowLiveCard] = useState(true);
  const [downstreamInput, setDownstreamInput] = useState(
    diagram.downstreamModules.join(", ")
  );
  const update = (patch: Partial<HubSpokeDiagramConfig>) =>
    onChange({ ...diagram, ...patch });

  const diagramType = diagram.diagramType === "workflow" ? "workflow" : "hub-spoke";
  const workflowSteps = diagram.workflowSteps ?? [];

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            Interactive Diagram Card
          </p>
          <p className="text-[11px] text-slate-500">
            Choose Hub-and-Spoke (central database) or Step-by-Step Workflow (process flow).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-white dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => update({ diagramType: "hub-spoke" })}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                diagramType === "hub-spoke"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Hub &amp; Spoke (2×2)
            </button>
            <button
              type="button"
              onClick={() => update({ diagramType: "workflow" })}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                diagramType === "workflow"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Workflow Steps
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowLiveCard((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {showLiveCard ? <EyeOff size={13} /> : <Eye size={13} />}
            {showLiveCard ? "Hide Card Preview" : "Preview Card"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Diagram Card Title (Top Left)
          </span>
          <input
            type="text"
            value={diagram.headerLabel}
            onChange={(e) => update({ headerLabel: e.target.value })}
            placeholder="System Architecture Blueprint"
            className={INPUT_CLS}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Top-Right Highlight Badge
          </span>
          <input
            type="text"
            value={diagram.statusBadge}
            onChange={(e) => update({ statusBadge: e.target.value })}
            placeholder="1 Master Record → All Modules"
            className={INPUT_CLS}
          />
        </label>
      </div>

      {diagramType === "hub-spoke" ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Center Box Top Label
              </span>
              <input
                type="text"
                value={diagram.hubEyebrow}
                onChange={(e) => update({ hubEyebrow: e.target.value })}
                placeholder="SINGLE SOURCE OF TRUTH"
                className={INPUT_CLS}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Center Box Title
              </span>
              <input
                type="text"
                value={diagram.hubTitle}
                onChange={(e) => update({ hubTitle: e.target.value })}
                placeholder="Personnel Hub"
                className={INPUT_CLS}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Center Box Subtitle (Optional)
              </span>
              <input
                type="text"
                value={diagram.hubSubtitle}
                onChange={(e) => update({ hubSubtitle: e.target.value })}
                placeholder="Unified Employee Record & Audit Trail"
                className={INPUT_CLS}
              />
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              4 Surrounding Sub-Cards
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {diagram.pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-400">
                    <span>Sub-Card {idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <HrmsIconPicker
                        compact
                        value={pillar.icon}
                        onChange={(icon) =>
                          update({
                            pillars: diagram.pillars.map((p, i) =>
                              i === idx ? { ...p, icon } : p
                            ),
                          })
                        }
                        ariaLabel={`Pick icon for sub-card ${idx + 1}`}
                      />
                      <select
                        value={pillar.accent || "blue"}
                        onChange={(e) =>
                          update({
                            pillars: diagram.pillars.map((p, i) =>
                              i === idx
                                ? {
                                    ...p,
                                    accent: e.target.value as "blue" | "amber",
                                  }
                                : p
                            ),
                          })
                        }
                        className="px-1.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                      >
                        <option value="blue">Blue Icon</option>
                        <option value="amber">Amber Icon</option>
                      </select>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      update({
                        pillars: diagram.pillars.map((p, i) =>
                          i === idx ? { ...p, title: e.target.value } : p
                        ),
                      })
                    }
                    placeholder="Sub-card title"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={pillar.subtitle}
                    onChange={(e) =>
                      update({
                        pillars: diagram.pillars.map((p, i) =>
                          i === idx ? { ...p, subtitle: e.target.value } : p
                        ),
                      })
                    }
                    placeholder="Short tags e.g. MyKad, EPF, SOCSO, EIS"
                    className={INPUT_CLS}
                  />
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Workflow Steps ({workflowSteps.length})
            </span>
            {workflowSteps.length < 5 && (
              <button
                type="button"
                onClick={() =>
                  update({
                    workflowSteps: [
                      ...workflowSteps,
                      {
                        title: `${workflowSteps.length + 1}. Next Step`,
                        subtitle: "Describe what happens in this stage.",
                        badge: "Automated",
                        icon: "CheckSquare",
                        accent: "blue",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                <Plus size={13} /> Add Step
              </button>
            )}
          </div>
          <div className="space-y-2.5">
            {workflowSteps.map((step, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-400">
                    Step {idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <HrmsIconPicker
                      compact
                      value={step.icon}
                      onChange={(icon) =>
                        update({
                          workflowSteps: workflowSteps.map((s, i) =>
                            i === idx ? { ...s, icon } : s
                          ),
                        })
                      }
                      ariaLabel={`Pick icon for step ${idx + 1}`}
                    />
                    <input
                      type="text"
                      value={step.badge || ""}
                      onChange={(e) =>
                        update({
                          workflowSteps: workflowSteps.map((s, i) =>
                            i === idx ? { ...s, badge: e.target.value } : s
                          ),
                        })
                      }
                      placeholder="Badge (e.g. Automated)"
                      className="w-28 px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"
                    />
                    {workflowSteps.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            workflowSteps: workflowSteps.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                        aria-label={`Remove step ${idx + 1}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) =>
                      update({
                        workflowSteps: workflowSteps.map((s, i) =>
                          i === idx ? { ...s, title: e.target.value } : s
                        ),
                      })
                    }
                    placeholder="Step title"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={step.subtitle}
                    onChange={(e) =>
                      update({
                        workflowSteps: workflowSteps.map((s, i) =>
                          i === idx ? { ...s, subtitle: e.target.value } : s
                        ),
                      })
                    }
                    placeholder="Short step description"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Bottom Sync Heading
          </span>
          <input
            type="text"
            value={diagram.downstreamLabel}
            onChange={(e) => update({ downstreamLabel: e.target.value })}
            placeholder="Real-Time Downstream Sync"
            className={INPUT_CLS}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Bottom-Right Callout
          </span>
          <input
            type="text"
            value={diagram.syncHighlight || ""}
            onChange={(e) => update({ syncHighlight: e.target.value })}
            placeholder="Zero Re-Keying"
            className={INPUT_CLS}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Connected Modules (comma-separated)
          </span>
          <input
            type="text"
            value={downstreamInput}
            onChange={(e) => {
              setDownstreamInput(e.target.value);
              const parsed = e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 6);
              if (parsed.length > 0) update({ downstreamModules: parsed });
            }}
            placeholder="Payroll, Leave, Time, Claims, Performance"
            className={INPUT_CLS}
          />
        </label>
      </div>

      {showLiveCard && (
        <div className="pt-2 max-w-lg mx-auto">
          <ArchitectureBlueprintDiagram
            config={diagram}
            fallbackTitle={fallbackTitle}
          />
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// 3. HERO CONFIG EDITOR
// ===========================================================================

export function HeroConfigEditor({
  hero,
  moduleName,
  fallbackImageSrc,
  onChange,
}: {
  hero: HrmsHeroConfig;
  moduleName?: string;
  fallbackImageSrc?: string;
  onChange: (next: HrmsHeroConfig) => void;
}) {
  const patch = (p: Partial<HrmsHeroConfig>) => onChange({ ...hero, ...p });
  const [showCtas, setShowCtas] = useState(
    Boolean(hero.primaryCtaLabel || hero.secondaryCtaLabel)
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Category Tag / Badge (Above Page Title)
          </span>
          <input
            type="text"
            value={hero.eyebrow || ""}
            onChange={(e) => patch({ eyebrow: e.target.value })}
            placeholder="e.g. Core HR Foundation"
            className={INPUT_CLS}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Hero Headline Tagline (Colored Line Below Title)
          </span>
          <input
            type="text"
            value={hero.subtitle || ""}
            onChange={(e) => patch({ subtitle: e.target.value })}
            placeholder="e.g. The Core of Your HR System"
            className={INPUT_CLS}
          />
        </label>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
          Introduction Copy (Main Hero Paragraph)
        </span>
        <UnifiedRichTextEditor
          value={hero.introHtml || ""}
          onChange={(introHtml) => patch({ introHtml })}
          placeholder="Introduce what this HRMS module does and why HR teams rely on it..."
          minHeight="110px"
          enableTables={false}
        />
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Supporting Paragraph (Optional — Second Paragraph Under Introduction)
        </span>
        <textarea
          rows={2}
          value={hero.secondaryText || ""}
          onChange={(e) => patch({ secondaryText: e.target.value })}
          placeholder="Optional second paragraph for Malaysian multi-branch or compliance context..."
          className={INPUT_CLS}
        />
      </label>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
        {!showCtas ? (
          <button
            type="button"
            onClick={() => setShowCtas(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <Plus size={13} /> Add Optional Hero CTA Buttons
          </button>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Hero Action Buttons (Optional)
              </span>
              <button
                type="button"
                onClick={() => {
                  patch({
                    primaryCtaLabel: "",
                    primaryCtaHref: "",
                    secondaryCtaLabel: "",
                    secondaryCtaHref: "",
                  });
                  setShowCtas(false);
                }}
                className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
              >
                Remove Buttons
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Primary Button Label
                </span>
                <input
                  type="text"
                  value={hero.primaryCtaLabel || ""}
                  onChange={(e) => patch({ primaryCtaLabel: e.target.value })}
                  placeholder="e.g. Request a Demo"
                  className={INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Primary Button Link
                </span>
                <input
                  type="text"
                  value={hero.primaryCtaHref || ""}
                  onChange={(e) => patch({ primaryCtaHref: e.target.value })}
                  placeholder="/company/contact-us"
                  className={INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Secondary Button Label
                </span>
                <input
                  type="text"
                  value={hero.secondaryCtaLabel || ""}
                  onChange={(e) => patch({ secondaryCtaLabel: e.target.value })}
                  placeholder="e.g. Download Brochure"
                  className={INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Secondary Button Link
                </span>
                <input
                  type="text"
                  value={hero.secondaryCtaHref || ""}
                  onChange={(e) => patch({ secondaryCtaHref: e.target.value })}
                  placeholder="/kaizen-hrms-modules-brochure.pdf"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Hero Right-Side Visual
            </span>
            <span className="text-[11px] text-slate-400">
              Shown beside the introduction copy on desktop and below it on mobile.
            </span>
          </div>
          <div className="inline-flex flex-wrap rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
            {(
              [
                { value: "diagram", label: "Interactive Diagram" },
                { value: "image", label: "Product Image" },
                { value: "video", label: "Demo Video" },
                { value: "none", label: "No Visual (Full-Width Text)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => patch({ visualType: opt.value })}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  (hero.visualType || "diagram") === opt.value
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {(hero.visualType || "diagram") === "diagram" && (
          <DiagramEditor
            value={hero.diagram}
            fallbackTitle={moduleName}
            onChange={(diagram) => patch({ diagram })}
          />
        )}

        {hero.visualType === "image" && (
          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/50 dark:bg-slate-900/30">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Visual Card Header Label
                </span>
                <input
                  type="text"
                  value={hero.visualCardTitle || ""}
                  onChange={(e) => patch({ visualCardTitle: e.target.value })}
                  placeholder="Module Overview"
                  className={INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Visual Card Highlight Badge
                </span>
                <input
                  type="text"
                  value={hero.visualCardStatus || ""}
                  onChange={(e) => patch({ visualCardStatus: e.target.value })}
                  placeholder="Live Interface"
                  className={INPUT_CLS}
                />
              </label>
            </div>
            <BannerImageEditor
              label="Hero Showcase Image"
              value={hero.mediaSrc || fallbackImageSrc || ""}
              onChange={(mediaSrc) => patch({ mediaSrc })}
              ratios={SECTION_RATIOS}
              defaultRatio="3:2"
            />
          </div>
        )}

        {hero.visualType === "video" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/50 dark:bg-slate-900/30">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Video URL (YouTube, Vimeo, or MP4)
              </span>
              <input
                type="url"
                value={hero.mediaSrc || ""}
                onChange={(e) => patch({ mediaSrc: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className={INPUT_CLS}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Visual Card Header Label
              </span>
              <input
                type="text"
                value={hero.visualCardTitle || ""}
                onChange={(e) => patch({ visualCardTitle: e.target.value })}
                placeholder="Product Walkthrough"
                className={INPUT_CLS}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Visual Card Highlight Badge
              </span>
              <input
                type="text"
                value={hero.visualCardStatus || ""}
                onChange={(e) => patch({ visualCardStatus: e.target.value })}
                placeholder="Video Demo"
                className={INPUT_CLS}
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
