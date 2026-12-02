// src/app/admin/hrms/components/HrmsBlueprintStepCapabilities.tsx
"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, LayoutGrid, Plus } from "lucide-react";
import type { HrmsStructuredSection } from "@/lib/hrms-template-schema";
import HrmsCapabilityGridEditor from "./HrmsCapabilityGridEditor";
import HrmsSectionBuilder, { createEmptySection } from "./HrmsSectionBuilder";

/**
 * Step 3 of the Blueprint Wizard:
 *  1) Direct 2x2 Capability Cards editor (matching Personnel Hub layout)
 *  2) Optional extra sections below the cards (Feature Media, Tables, Stats, FAQ)
 */
export default function HrmsBlueprintStepCapabilities({
  sections,
  moduleName,
  onChange,
  onConvertTextRowsToCards,
}: {
  sections: HrmsStructuredSection[];
  moduleName: string;
  onChange: (next: HrmsStructuredSection[]) => void;
  onConvertTextRowsToCards?: () => void;
}) {
  const capIndex = sections.findIndex(
    (s) => s.section_type === "capability_grid"
  );
  const capSection = capIndex !== -1 ? sections[capIndex] : null;

  const extraSections = sections.filter(
    (s, idx) => idx !== capIndex && s.section_type !== "closing_banner"
  );
  const closingSection = sections.find(
    (s) => s.section_type === "closing_banner"
  );

  const [showExtras, setShowExtras] = useState(extraSections.length > 0);

  const rebuildSections = (
    nextCap: HrmsStructuredSection | null,
    nextExtras: HrmsStructuredSection[]
  ) => {
    const merged: HrmsStructuredSection[] = [];
    if (nextCap) merged.push(nextCap);
    merged.push(...nextExtras);
    if (closingSection) merged.push(closingSection);
    onChange(merged);
  };

  const handleCreateDefaultCapabilityGrid = () => {
    const fresh = createEmptySection("capability_grid", moduleName);
    rebuildSections(fresh, extraSections);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Step 3: Core Capability Cards (2×2 Grid)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Edit the white capability cards displayed below the hero. Aim for 4 balanced cards with 2 bullet highlights each.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5">
        {capSection ? (
          <HrmsCapabilityGridEditor
            eyebrow={capSection.config.eyebrow}
            sectionHeading={capSection.title}
            columns={capSection.config.columns || 2}
            cards={capSection.config.cards || []}
            onChange={(patchObj) => {
              const updated: HrmsStructuredSection = {
                ...capSection,
                ...(patchObj.sectionHeading !== undefined
                  ? { title: patchObj.sectionHeading }
                  : {}),
                config: {
                  ...capSection.config,
                  ...(patchObj.eyebrow !== undefined
                    ? { eyebrow: patchObj.eyebrow }
                    : {}),
                  ...(patchObj.columns !== undefined
                    ? { columns: patchObj.columns }
                    : {}),
                  ...(patchObj.cards !== undefined
                    ? { cards: patchObj.cards }
                    : {}),
                },
              };
              rebuildSections(updated, extraSections);
            }}
          />
        ) : (
          <div className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
              <LayoutGrid size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                No 2×2 Capability Grid added yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Add a 4-card Enterprise Blueprint grid below the hero introduction.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleCreateDefaultCapabilityGrid}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
              >
                <Plus size={14} /> Add 2×2 Capability Cards
              </button>
              {onConvertTextRowsToCards && (
                <button
                  type="button"
                  onClick={onConvertTextRowsToCards}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Import Existing Text Rows into Cards
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Optional Extra Content Sections */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExtras((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="text-left">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              Additional Content Sections Below Cards ({extraSections.length})
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Optional: add split screenshots, videos, comparison tables, stats, or FAQ accordions.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
            {showExtras ? (
              <>
                Hide <ChevronUp size={15} />
              </>
            ) : (
              <>
                Manage ({extraSections.length}) <ChevronDown size={15} />
              </>
            )}
          </span>
        </button>

        {showExtras && (
          <div className="p-5 border-t border-slate-100 dark:border-slate-700">
            <HrmsSectionBuilder
              sections={extraSections}
              moduleName={moduleName}
              excludeTypes={["capability_grid", "closing_banner"]}
              heading="Extra Sections"
              subtitle="Drag to reorder extra media, rich text tables, impact metrics, or FAQ bands rendered below the 2×2 cards."
              addButtonLabel="Add Extra Section"
              emptyMessage="No extra sections added — your page will keep the clean Personnel Hub 4-part layout."
              onChange={(nextExtras) => rebuildSections(capSection, nextExtras)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
