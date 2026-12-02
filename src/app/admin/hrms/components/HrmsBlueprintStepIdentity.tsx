// src/app/admin/hrms/components/HrmsBlueprintStepIdentity.tsx
"use client";

import React from "react";
import { Globe, Info, RefreshCw } from "lucide-react";
import BannerImageEditor from "@/components/admin/BannerImageEditor";
import { CARD_RATIOS } from "@/lib/image-ratios";
import { resolveHrmsIcon } from "@/lib/hrms-icons";
import type { HrmsModuleInput } from "../actions";
import HrmsIconPicker from "./HrmsIconPicker";

const INPUT_CLS =
  "w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500";

function slugifyName(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function HrmsBlueprintStepIdentity({
  moduleData,
  setField,
  slugLocked,
  onToggleSlugSync,
}: {
  moduleData: HrmsModuleInput;
  setField: <K extends keyof HrmsModuleInput>(
    key: K,
    value: HrmsModuleInput[K]
  ) => void;
  slugLocked: boolean;
  onToggleSlugSync: () => void;
}) {
  const MenuIcon = resolveHrmsIcon(moduleData.icon_name);
  const summaryLen = (moduleData.tagline || "").length;
  const summaryColor =
    summaryLen === 0
      ? "text-slate-400"
      : summaryLen < 80
        ? "text-amber-600"
        : summaryLen <= 160
          ? "text-emerald-600"
          : "text-red-600";

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Step 1: Page Details, Navigation Menu &amp; SEO
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Set the module name, web address, mega-menu appearance, and search summary.
        </p>
      </div>

      {/* Identity & URL */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
          Page Title &amp; Web Address
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Module Display Name *
            </span>
            <input
              type="text"
              value={moduleData.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setField("name", nextName);
                if (!slugLocked) {
                  setField("slug", slugifyName(nextName));
                }
              }}
              placeholder="e.g. Personnel Hub"
              className={INPUT_CLS}
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Page URL Slug *
            </span>
            <div className="flex gap-2">
              <div className="flex-1 flex rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden">
                <span className="inline-flex items-center px-3 bg-slate-50 dark:bg-slate-800 text-slate-500 text-xs font-mono border-r border-slate-300 dark:border-slate-600">
                  /hrms/
                </span>
                <input
                  type="text"
                  value={moduleData.slug}
                  onChange={(e) => setField("slug", slugifyName(e.target.value))}
                  placeholder="personnel-hub"
                  className="flex-1 px-3 py-2 text-sm font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setField("slug", slugifyName(moduleData.name));
                  onToggleSlugSync();
                }}
                title="Match URL slug to display name"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RefreshCw size={15} />
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Renaming the slug keeps all existing sections linked automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Menu Appearance */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Navbar Mega Menu Appearance
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shown when visitors open the &ldquo;HRMS&rdquo; dropdown in the site header.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/60">
            <Globe size={11} /> Public Header Menu
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Menu Icon
            </span>
            <HrmsIconPicker
              value={moduleData.icon_name}
              onChange={(iconName) => setField("icon_name", iconName)}
              ariaLabel="Choose navbar menu icon"
            />
          </div>

          <label className="lg:col-span-8 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mega Menu Short Blurb (1–2 lines)
            </span>
            <textarea
              rows={2}
              value={moduleData.nav_description}
              onChange={(e) => setField("nav_description", e.target.value)}
              placeholder="e.g. Keeping every employee record accessible and organized"
              className={INPUT_CLS}
            />
          </label>
        </div>

        {/* Live Mini Mega Menu Item Preview */}
        <div className="rounded-lg border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-3 flex items-start gap-3 max-w-md">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <MenuIcon size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {moduleData.name || "Module Name"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
              {moduleData.nav_description.trim() ||
                moduleData.tagline.trim() ||
                "Explore this HRMS module"}
            </p>
          </div>
        </div>
      </div>

      {/* Related Modules Card & SEO */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Related Modules Card &amp; Search Engine (SEO) Summary
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Used on &ldquo;One System. Infinite HR Possibilities&rdquo; cards and Google search snippets.
            </p>
          </div>
          <span className={`text-xs font-semibold tabular-nums ${summaryColor}`}>
            {summaryLen} / 160 chars
          </span>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Short Card &amp; SEO Description *
          </span>
          <textarea
            rows={2}
            value={moduleData.tagline}
            onChange={(e) => setField("tagline", e.target.value)}
            maxLength={220}
            placeholder="One concise sentence summarizing the module's value (aim for 110–160 characters)..."
            className={INPUT_CLS}
          />
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Info size={12} /> Ideal SEO length: 110–160 characters.
          </span>
        </label>

        {/* Google Search Snippet Preview */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-0.5">
          <p className="text-[11px] text-slate-500 font-mono truncate">
            https://kaizenhrms.com/hrms/{moduleData.slug || "module-slug"}
          </p>
          <p className="text-sm font-semibold text-blue-700 dark:text-blue-400 truncate">
            {moduleData.name || "HRMS Module"} | KaizenHR
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
            {moduleData.tagline.trim() ||
              "Add a short card & SEO description above so search engines display a compelling summary."}
          </p>
        </div>

        <BannerImageEditor
          label="Related Modules Card Thumbnail (4:3)"
          value={moduleData.card_image_src}
          onChange={(url) => setField("card_image_src", url)}
          ratios={CARD_RATIOS}
          resolutionHint="Shown on related module cards at the bottom of other HRMS pages (recommended 800×600)."
        />
      </div>
    </div>
  );
}
