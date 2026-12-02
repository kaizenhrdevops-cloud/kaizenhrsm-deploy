// src/app/admin/hrms/components/HrmsThemeAndDiagramControls.tsx
"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, ArrowUp, Palette, Plus, RotateCcw, Trash2, X } from "lucide-react";
import {
  FONT_FAMILY_OPTIONS,
  resolveFontFamilyCss,
  type FontFamilyKey,
} from "@/data/about-us-defaults";
import {
  THEME_PALETTE_PRESETS,
  createNeutralDiagramConfig,
  normalizeHubSpokeDiagram,
  type HrmsBackdropPattern,
  type HrmsHeroConfig,
  type HrmsHeroStyle,
  type HrmsTemplateTheme,
  type HubSpokeDiagramConfig,
} from "@/lib/hrms-template-schema";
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
  const [showHubColors, setShowHubColors] = useState(false);
  const [addingChip, setAddingChip] = useState(false);
  const [newChipValue, setNewChipValue] = useState("");

  const update = (patch: Partial<HubSpokeDiagramConfig>) =>
    onChange({ ...diagram, ...patch });

  const diagramType = diagram.diagramType === "workflow" ? "workflow" : "hub-spoke";
  const workflowSteps = diagram.workflowSteps ?? [];

  const updatePillar = (
    idx: number,
    patch: Partial<HubSpokeDiagramConfig["pillars"][number]>
  ) => {
    update({
      pillars: diagram.pillars.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    });
  };

  const commitNewChip = () => {
    const clean = newChipValue.trim();
    if (clean && diagram.downstreamModules.length < 6) {
      update({ downstreamModules: [...diagram.downstreamModules, clean] });
    }
    setNewChipValue("");
    setAddingChip(false);
  };

  const renderPillarCard = (
    pillar: HubSpokeDiagramConfig["pillars"][number],
    idx: number
  ) => (
    <div
      key={idx}
      className="group relative rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 shadow-xs hover:border-blue-300 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 transition-all"
    >
      <button
        type="button"
        onClick={() =>
          updatePillar(idx, {
            accent: pillar.accent === "amber" ? "blue" : "amber",
          })
        }
        title="Click to switch Blue / Amber icon accent"
        className="absolute top-2 right-2 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-xs hover:border-slate-300 transition-opacity cursor-pointer"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            pillar.accent === "amber" ? "bg-amber-500" : "bg-blue-600"
          }`}
        />
        {pillar.accent === "amber" ? "Amber" : "Blue"}
      </button>

      <div className="flex items-start gap-2.5">
        <HrmsIconPicker
          iconOnly
          compact
          accent={pillar.accent === "amber" ? "amber" : "blue"}
          value={pillar.icon}
          onChange={(icon) => updatePillar(idx, { icon })}
          ariaLabel={`Change icon for card ${idx + 1}`}
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <input
            type="text"
            value={pillar.title}
            onChange={(e) => updatePillar(idx, { title: e.target.value })}
            placeholder={`Sub-card ${idx + 1} title`}
            className="w-full pr-12 text-xs font-bold text-[#0F2544] bg-transparent border border-transparent hover:border-slate-300/80 focus:border-blue-500 focus:bg-white rounded px-1 py-0.5 focus:outline-none"
          />
          <textarea
            rows={2}
            value={pillar.subtitle}
            onChange={(e) => updatePillar(idx, { subtitle: e.target.value })}
            placeholder="Short key points..."
            className="w-full resize-none text-[11px] leading-snug text-slate-600 bg-transparent border border-transparent hover:border-slate-300/80 focus:border-blue-500 focus:bg-white rounded px-1 py-0.5 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/40 p-4">
      {/* Compact WYSIWYG Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            Interactive Diagram Card (Direct WYSIWYG Edit)
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Click any title, subtitle, icon, badge, or sync chip right inside the white card below to edit it live.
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

          {diagramType === "hub-spoke" && (
            <button
              type="button"
              onClick={() => setShowHubColors((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                showHubColors
                  ? "border-blue-400 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                  : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              <Palette size={13} /> Hub Colors
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onChange(createNeutralDiagramConfig(fallbackTitle || "HRMS Module"))
            }
            title="Reset diagram text to clean module defaults"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      </div>

      {/* Optional Compact Hub Color Bar */}
      {diagramType === "hub-spoke" && showHubColors && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5">
          <div className="w-40">
            <ColorPickerRow
              label="Hub Gradient Start"
              value={diagram.primaryColor || "#0F2544"}
              onChange={(primaryColor) => update({ primaryColor })}
            />
          </div>
          <div className="w-40">
            <ColorPickerRow
              label="Hub Gradient End"
              value={diagram.secondaryColor || "#163561"}
              onChange={(secondaryColor) => update({ secondaryColor })}
            />
          </div>
          <div className="w-40">
            <ColorPickerRow
              label="Hub Border Gold"
              value={diagram.accentGoldColor || "#B4975A"}
              onChange={(accentGoldColor) => update({ accentGoldColor })}
            />
          </div>
        </div>
      )}

      {/* WYSIWYG Public Card Surface */}
      <div className="mx-auto max-w-[580px] rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xl shadow-slate-900/5 text-slate-900">
        {/* Card Header Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
            <input
              type="text"
              value={diagram.headerLabel}
              onChange={(e) => update({ headerLabel: e.target.value })}
              placeholder="SYSTEM ARCHITECTURE BLUEPRINT"
              aria-label="Diagram top-left title"
              className="w-full min-w-[140px] text-[11px] font-bold uppercase tracking-[0.13em] text-slate-600 bg-transparent border border-transparent hover:border-slate-300/80 focus:border-blue-500 focus:bg-blue-50/40 rounded px-1.5 py-0.5 focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center rounded-md border border-amber-200/90 bg-amber-50 px-2 py-0.5 focus-within:ring-2 focus-within:ring-amber-400/40">
            <input
              type="text"
              value={diagram.statusBadge}
              onChange={(e) => update({ statusBadge: e.target.value })}
              placeholder="1 Master Record -> All Modules"
              aria-label="Diagram top-right badge"
              style={{
                width: `${Math.min(30, Math.max(14, (diagram.statusBadge || "").length + 2))}ch`,
              }}
              className="text-[11px] font-semibold text-amber-800 bg-transparent text-center focus:outline-none"
            />
          </div>
        </div>

        {/* Diagram Body */}
        {diagramType === "hub-spoke" ? (
          <div className="relative py-1">
            {/* Subtle Dashed Spokes Behind Cards */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 260"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
            >
              <line
                x1="100"
                y1="52"
                x2="200"
                y2="130"
                stroke="#CBD5E1"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <line
                x1="300"
                y1="52"
                x2="200"
                y2="130"
                stroke="#CBD5E1"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <line
                x1="100"
                y1="208"
                x2="200"
                y2="130"
                stroke="#CBD5E1"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <line
                x1="300"
                y1="208"
                x2="200"
                y2="130"
                stroke="#CBD5E1"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <line
                x1="200"
                y1="154"
                x2="200"
                y2="252"
                stroke="#2563EB"
                strokeWidth="2"
              />
              <circle cx="200" cy="242" r="3.5" fill="#2563EB" />
            </svg>

            {/* Top 2 Sub-Cards */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderPillarCard(diagram.pillars[0], 0)}
              {renderPillarCard(diagram.pillars[1], 1)}
            </div>

            {/* Central Navy Hub */}
            <div
              style={{
                backgroundImage: `linear-gradient(135deg, ${
                  diagram.primaryColor || "#0F2544"
                } 0%, ${diagram.secondaryColor || "#163561"} 100%)`,
                border: `1.5px solid ${diagram.accentGoldColor || "#B4975A"}`,
              }}
              className="relative z-20 mx-auto my-3.5 max-w-[336px] rounded-2xl px-6 py-4 text-center shadow-[0_14px_30px_rgba(15,37,68,0.24)] transition-all"
            >
              <div className="flex items-center justify-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <input
                  type="text"
                  value={diagram.hubEyebrow}
                  onChange={(e) => update({ hubEyebrow: e.target.value })}
                  placeholder="SINGLE SOURCE OF TRUTH"
                  aria-label="Center hub eyebrow"
                  style={{
                    width: `${Math.min(32, Math.max(14, (diagram.hubEyebrow || "").length + 2))}ch`,
                  }}
                  className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300 bg-transparent text-center border border-transparent hover:border-white/25 focus:border-amber-300 rounded px-1 py-0.5 focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={diagram.hubTitle}
                onChange={(e) => update({ hubTitle: e.target.value })}
                placeholder="Module Hub"
                aria-label="Center hub title"
                className="mt-0.5 w-full text-center text-base sm:text-lg font-extrabold text-white bg-transparent border border-transparent hover:border-white/25 focus:border-amber-300 rounded px-1.5 py-0.5 focus:outline-none"
              />

              <input
                type="text"
                value={diagram.hubSubtitle || ""}
                onChange={(e) => update({ hubSubtitle: e.target.value })}
                placeholder="+ Add optional subtitle"
                aria-label="Center hub subtitle"
                className="mt-0.5 w-full text-center text-[11px] text-slate-300 placeholder:text-slate-400/60 bg-transparent border border-transparent hover:border-white/25 focus:border-amber-300 rounded px-1.5 py-0.5 focus:outline-none"
              />
            </div>

            {/* Bottom 2 Sub-Cards */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderPillarCard(diagram.pillars[2], 2)}
              {renderPillarCard(diagram.pillars[3], 3)}
            </div>
          </div>
        ) : (
          /* Workflow Steps WYSIWYG Mode */
          <div className="space-y-2.5 py-1">
            {workflowSteps.map((step, idx) => (
              <div key={idx} className="space-y-2">
                <div className="group rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 shadow-xs hover:border-blue-300 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 transition-all">
                  <div className="flex flex-wrap items-start gap-2.5">
                    <HrmsIconPicker
                      iconOnly
                      compact
                      accent={step.accent === "amber" ? "amber" : "blue"}
                      value={step.icon}
                      onChange={(icon) =>
                        update({
                          workflowSteps: workflowSteps.map((s, i) =>
                            i === idx ? { ...s, icon } : s
                          ),
                        })
                      }
                      ariaLabel={`Change icon for step ${idx + 1}`}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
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
                        placeholder={`Step ${idx + 1} title`}
                        className="w-full text-xs font-bold text-[#0F2544] bg-transparent border border-transparent hover:border-slate-300/80 focus:border-blue-500 focus:bg-white rounded px-1 py-0.5 focus:outline-none"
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
                        placeholder="Short step description..."
                        className="w-full text-[11px] text-slate-600 bg-transparent border border-transparent hover:border-slate-300/80 focus:border-blue-500 focus:bg-white rounded px-1 py-0.5 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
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
                        placeholder="Badge"
                        className="w-24 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-center text-[10px] font-semibold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            workflowSteps: workflowSteps.map((s, i) =>
                              i === idx
                                ? {
                                    ...s,
                                    accent: s.accent === "amber" ? "blue" : "amber",
                                  }
                                : s
                            ),
                          })
                        }
                        title="Switch Blue / Amber icon accent"
                        className="p-1 rounded border border-slate-200 bg-white text-slate-500 hover:border-slate-300 cursor-pointer"
                      >
                        <span
                          className={`block h-2 w-2 rounded-full ${
                            step.accent === "amber" ? "bg-amber-500" : "bg-blue-600"
                          }`}
                        />
                      </button>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...workflowSteps];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            update({ workflowSteps: next });
                          }}
                          title="Move step up"
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <ArrowUp size={12} />
                        </button>
                      )}
                      {idx < workflowSteps.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...workflowSteps];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            update({ workflowSteps: next });
                          }}
                          title="Move step down"
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <ArrowDown size={12} />
                        </button>
                      )}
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
                          title="Remove step"
                          className="p-1 text-red-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {idx < workflowSteps.length - 1 && (
                  <div className="flex justify-center">
                    <span className="h-3 w-0.5 rounded-full bg-blue-300" />
                  </div>
                )}
              </div>
            ))}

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
                className="w-full py-2 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 text-xs font-semibold text-blue-600 inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Plus size={13} /> Add Workflow Step
              </button>
            )}
          </div>
        )}

        {/* Bottom Downstream Sync Bar */}
        <div className="mt-4 border-t border-slate-100 pt-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={diagram.downstreamLabel}
              onChange={(e) => update({ downstreamLabel: e.target.value })}
              placeholder="REAL-TIME DOWNSTREAM SYNC"
              aria-label="Bottom sync heading"
              className="flex-1 min-w-[160px] text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 bg-transparent border border-transparent hover:border-slate-300/80 focus:border-blue-500 rounded px-1 py-0.5 focus:outline-none"
            />
            <input
              type="text"
              value={diagram.syncHighlight || ""}
              onChange={(e) => update({ syncHighlight: e.target.value })}
              placeholder="Zero Re-Keying"
              aria-label="Bottom-right sync callout"
              style={{
                width: `${Math.min(24, Math.max(11, (diagram.syncHighlight || "").length + 2))}ch`,
              }}
              className="text-[11px] font-semibold text-blue-600 text-right bg-transparent border border-transparent hover:border-blue-300 focus:border-blue-500 rounded px-1 py-0.5 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {diagram.downstreamModules.map((mod, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded-md border border-blue-100 bg-blue-50/80 pl-2 pr-1 py-1 text-[11px] font-semibold text-[#0F2544] focus-within:ring-2 focus-within:ring-blue-400/40"
              >
                <input
                  type="text"
                  value={mod}
                  aria-label={`Connected module ${idx + 1}`}
                  onChange={(e) =>
                    update({
                      downstreamModules: diagram.downstreamModules.map((m, i) =>
                        i === idx ? e.target.value : m
                      ),
                    })
                  }
                  style={{ width: `${Math.max(4, mod.length + 1)}ch` }}
                  className="bg-transparent focus:outline-none"
                />
                {diagram.downstreamModules.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        downstreamModules: diagram.downstreamModules.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    title={`Remove ${mod}`}
                    className="p-0.5 text-slate-400 hover:text-red-500 rounded cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                )}
              </span>
            ))}

            {diagram.downstreamModules.length < 6 &&
              (addingChip ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-blue-300 bg-white px-2 py-0.5">
                  <input
                    type="text"
                    autoFocus
                    value={newChipValue}
                    onChange={(e) => setNewChipValue(e.target.value)}
                    onBlur={commitNewChip}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitNewChip();
                      } else if (e.key === "Escape") {
                        setAddingChip(false);
                        setNewChipValue("");
                      }
                    }}
                    placeholder="Module..."
                    className="w-20 text-[11px] font-medium text-slate-800 focus:outline-none"
                  />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingChip(true)}
                  className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-500 hover:border-blue-400 hover:text-blue-600 cursor-pointer transition-colors"
                >
                  <Plus size={11} /> Add module
                </button>
              ))}
          </div>
        </div>
      </div>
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
