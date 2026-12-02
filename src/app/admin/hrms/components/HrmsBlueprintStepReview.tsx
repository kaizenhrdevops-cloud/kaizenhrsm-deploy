// src/app/admin/hrms/components/HrmsBlueprintStepReview.tsx
"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { HrmsTemplateContent } from "@/components/layout/HrmsTemplateRenderer";
import { SettingsProvider } from "@/components/layout/SettingsProvider";
import { NavProvider } from "@/components/layout/NavProvider";
import type { PublicSettings } from "@/lib/public-settings";
import type { PublicNavItem } from "@/data/navbar-defaults";
import type { DynamicTokenContext } from "@/data/about-us-defaults";
import type {
  HrmsStructuredSection,
  HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import type { RelatedModuleCard } from "@/lib/hrms-public";
import type { HrmsModuleInput } from "../actions";

const INPUT_CLS =
  "w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500";

export default function HrmsBlueprintStepReview({
  moduleData,
  sections,
  theme,
  tokenCtx,
  publicSettings,
  publicNavItems,
  previewRelated,
  onChangeClosingBanner,
  onEditStep,
}: {
  moduleData: HrmsModuleInput;
  sections: HrmsStructuredSection[];
  theme: HrmsTemplateTheme;
  tokenCtx: DynamicTokenContext;
  publicSettings: PublicSettings;
  publicNavItems: PublicNavItem[];
  previewRelated: RelatedModuleCard[];
  onChangeClosingBanner: (next: {
    eyebrow: string;
    description: string;
    pills: string[];
    ctaLabel: string;
    ctaHref: string;
  }) => void;
  onEditStep: (step: number) => void;
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">(
    "desktop"
  );
  const [pillDraft, setPillDraft] = useState("");
  const [showCta, setShowCta] = useState(false);

  const closingSec = sections.find((s) => s.section_type === "closing_banner");
  const bannerEyebrow =
    closingSec?.config?.eyebrow ||
    closingSec?.title ||
    "Built for Enterprise Confidence";
  const bannerDescription =
    closingSec?.description ||
    moduleData.outro_text ||
    `With ${moduleData.name || "this module"}, your HR team gains a trusted, centralized, and future-ready foundation.`;
  const bannerPills = Array.isArray(closingSec?.config?.pills)
    ? closingSec.config.pills
    : theme.defaultTrustPills;
  const bannerCtaLabel = closingSec?.config?.ctaLabel || "";
  const bannerCtaHref = closingSec?.config?.ctaHref || "";

  const updateBanner = (
    patch: Partial<{
      eyebrow: string;
      description: string;
      pills: string[];
      ctaLabel: string;
      ctaHref: string;
    }>
  ) => {
    onChangeClosingBanner({
      eyebrow: patch.eyebrow ?? bannerEyebrow,
      description: patch.description ?? bannerDescription,
      pills: patch.pills ?? bannerPills,
      ctaLabel: patch.ctaLabel ?? bannerCtaLabel,
      ctaHref: patch.ctaHref ?? bannerCtaHref,
    });
  };

  const addPill = () => {
    const clean = pillDraft.trim();
    if (!clean) return;
    updateBanner({ pills: [...bannerPills, clean] });
    setPillDraft("");
  };

  const capSection = sections.find((s) => s.section_type === "capability_grid");
  const capCount = capSection?.config?.cards?.length || 0;
  const warnings: string[] = [];
  if (!moduleData.tagline.trim())
    warnings.push("Short Card & SEO Description is empty (Step 1).");
  if (!moduleData.hero_config?.introHtml?.trim())
    warnings.push("Hero Introduction Copy is empty (Step 2).");
  if (moduleData.editor_mode === "structured" && capCount === 0)
    warnings.push("No Capability Cards added yet (Step 3).");

  const previewWidthClass =
    device === "desktop"
      ? "w-full"
      : device === "tablet"
        ? "w-[820px] max-w-full mx-auto"
        : "w-[390px] max-w-full mx-auto";

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Step 4: Closing Confidence Banner &amp; Final Review
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Customize the bottom dark-navy enterprise banner, verify your checklist, and preview before publishing.
        </p>
      </div>

      {/* Unified Closing Banner Editor (Structured Mode) */}
      {moduleData.editor_mode === "structured" && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Closing Enterprise Confidence Banner
            </h4>
            {!showCta && !bannerCtaLabel && (
              <button
                type="button"
                onClick={() => setShowCta(true)}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Add Optional CTA Button
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Banner Highlight Tag
              </span>
              <input
                type="text"
                value={bannerEyebrow}
                onChange={(e) => updateBanner({ eyebrow: e.target.value })}
                placeholder="Built for Enterprise Confidence"
                className={INPUT_CLS}
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Trust &amp; Governance Pills
              </span>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {bannerPills.map((pill, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <span>{pill}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateBanner({
                          pills: bannerPills.filter((_, idx) => idx !== i),
                        })
                      }
                      className="text-slate-400 hover:text-red-500 cursor-pointer"
                      aria-label={`Remove ${pill}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pillDraft}
                  onChange={(e) => setPillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addPill();
                    }
                  }}
                  placeholder="Add pill e.g. Audit-Ready Governance"
                  className={INPUT_CLS}
                />
                <button
                  type="button"
                  onClick={addPill}
                  className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Closing Statement
            </span>
            <textarea
              rows={2}
              value={bannerDescription}
              onChange={(e) => updateBanner({ description: e.target.value })}
              placeholder="With this module, your HR team gains a trusted, centralized, and future-ready foundation..."
              className={INPUT_CLS}
            />
          </label>

          {(showCta || bannerCtaLabel) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Button Label (Optional)
                </span>
                <input
                  type="text"
                  value={bannerCtaLabel}
                  onChange={(e) => updateBanner({ ctaLabel: e.target.value })}
                  placeholder="Request a Demo"
                  className={INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Button Link URL
                </span>
                <input
                  type="text"
                  value={bannerCtaHref}
                  onChange={(e) => updateBanner({ ctaHref: e.target.value })}
                  placeholder="/company/contact-us"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}
        </div>
      )}

      {/* Pre-Publish Summary Checklist */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            Page Summary Checklist
          </h4>
          {warnings.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={14} /> Ready to Publish
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle size={14} /> {warnings.length} Recommended Item
              {warnings.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-700 p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span>Public URL</span>
              <button
                type="button"
                onClick={() => onEditStep(1)}
                className="hover:text-blue-600 cursor-pointer"
                title="Edit in Step 1"
              >
                <Edit2 size={12} />
              </button>
            </div>
            <p className="font-mono font-semibold text-slate-800 dark:text-white truncate">
              /hrms/{moduleData.slug}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 dark:border-slate-700 p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span>Hero Visual</span>
              <button
                type="button"
                onClick={() => onEditStep(2)}
                className="hover:text-blue-600 cursor-pointer"
                title="Edit in Step 2"
              >
                <Edit2 size={12} />
              </button>
            </div>
            <p className="font-semibold text-slate-800 dark:text-white capitalize">
              {moduleData.editor_mode === "freeform"
                ? "Freeform Canvas"
                : moduleData.hero_config?.visualType === "diagram" ||
                    !moduleData.hero_config?.visualType
                  ? `${
                      moduleData.hero_config?.diagram?.diagramType ===
                      "workflow"
                        ? "Workflow Steps"
                        : "Hub & Spoke"
                    } Diagram`
                  : moduleData.hero_config.visualType}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 dark:border-slate-700 p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span>Capability Cards</span>
              <button
                type="button"
                onClick={() => onEditStep(3)}
                className="hover:text-blue-600 cursor-pointer"
                title="Edit in Step 3"
              >
                <Edit2 size={12} />
              </button>
            </div>
            <p className="font-semibold text-slate-800 dark:text-white">
              {capCount} Card{capCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 dark:border-slate-700 p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span>Publication Status</span>
            </div>
            <p className="font-semibold text-slate-800 dark:text-white capitalize">
              {moduleData.status === "published"
                ? "Live (Published)"
                : "Draft (Hidden)"}
            </p>
          </div>
        </div>

        {warnings.length > 0 && (
          <ul className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-1 text-xs text-amber-900 dark:text-amber-200">
            {warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Inline Full-Page Live Preview (like Step4Review in Blog) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/40">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            Inline Page Preview
          </span>
          <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-lg">
            {(
              [
                { id: "desktop", icon: Monitor, label: "Desktop" },
                { id: "tablet", icon: Tablet, label: "Tablet" },
                { id: "mobile", icon: Smartphone, label: "Mobile" },
              ] as const
            ).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setDevice(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  device === id
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 bg-slate-100 dark:bg-slate-950 overflow-x-auto">
          <div
            className={`${previewWidthClass} rounded-xl border border-slate-200 dark:border-slate-800 bg-white overflow-hidden shadow-lg`}
          >
            <SettingsProvider value={publicSettings}>
              <NavProvider value={publicNavItems}>
                <HrmsTemplateContent
                  module={{
                    slug: moduleData.slug,
                    name: moduleData.name,
                    tagline: moduleData.tagline,
                    image_src: moduleData.image_src,
                    image_ratio: moduleData.image_ratio,
                    hero_bg: moduleData.hero_bg,
                    outro_text: moduleData.outro_text || null,
                    editor_mode: moduleData.editor_mode,
                    hero_config: moduleData.hero_config,
                    freeform_doc: moduleData.freeform_doc,
                  }}
                  theme={theme}
                  sections={sections}
                  relatedModules={previewRelated}
                  tokenCtx={tokenCtx}
                  forcedBreakpoint={device === "mobile" ? "mobile" : "desktop"}
                  isPreview
                />
              </NavProvider>
            </SettingsProvider>
          </div>
        </div>
      </div>
    </div>
  );
}
