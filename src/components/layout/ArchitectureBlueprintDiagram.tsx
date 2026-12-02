// src/components/layout/ArchitectureBlueprintDiagram.tsx
"use client";

import React from "react";
import { ArrowDown } from "lucide-react";
import { resolveHrmsIcon } from "@/lib/hrms-icons";
import {
  normalizeHubSpokeDiagram,
  type HubSpokeDiagramConfig,
  type HubSpokePillar,
} from "@/lib/hrms-template-schema";

const DEFAULT_PILLAR_ICONS = ["Contact", "Briefcase", "Clock", "Gift"] as const;

function PillarCard({
  pillar,
  index,
  primaryColor,
}: {
  pillar: HubSpokePillar;
  index: number;
  primaryColor: string;
}) {
  const Icon = resolveHrmsIcon(
    pillar.icon || DEFAULT_PILLAR_ICONS[index % DEFAULT_PILLAR_ICONS.length]
  );
  const isAmber = pillar.accent === "amber";

  return (
    <div className="relative z-10 flex items-start gap-3 rounded-xl border border-slate-200/85 bg-slate-50/90 p-3.5 shadow-[0_2px_10px_rgba(15,37,68,0.03)]">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
          isAmber
            ? "border-amber-200/80 bg-amber-50 text-amber-700"
            : "border-blue-100 bg-blue-50 text-blue-600"
        }`}
      >
        <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p
          className="text-[13px] font-bold leading-snug"
          style={{ color: primaryColor }}
        >
          {pillar.title}
        </p>
        {pillar.subtitle && (
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {pillar.subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Responsive System Architecture Blueprint visual card.
 * Supports two clean layouts inside the same card frame:
 *  - "hub-spoke": 2x2 pillar cards feeding a central module hub & downstream sync strip
 *  - "workflow":  Sequential step-by-step workflow pipeline feeding downstream modules
 */
export default function ArchitectureBlueprintDiagram({
  config,
  fallbackTitle,
}: {
  config?: Partial<HubSpokeDiagramConfig>;
  fallbackTitle?: string;
}) {
  const d = normalizeHubSpokeDiagram(config, fallbackTitle);
  const isWorkflow = d.diagramType === "workflow";
  const modules = d.downstreamModules.slice(0, 6);
  const steps = d.workflowSteps ?? [];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_18px_45px_rgba(15,37,68,0.07)] sm:p-6">
      {/* Top Header Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />
          <span
            className="text-[11px] font-bold uppercase tracking-[0.14em]"
            style={{ color: d.primaryColor }}
          >
            {d.headerLabel}
          </span>
        </div>
        {d.statusBadge && (
          <span className="inline-flex items-center rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
            {d.statusBadge}
          </span>
        )}
      </div>

      {isWorkflow ? (
        /* Linear Workflow Pipeline Preset */
        <div className="space-y-2">
          {steps.map((step, idx) => {
            const StepIcon = resolveHrmsIcon(
              step.icon || DEFAULT_PILLAR_ICONS[idx % DEFAULT_PILLAR_ICONS.length]
            );
            const isAmber = step.accent === "amber";
            return (
              <React.Fragment key={idx}>
                <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/85 bg-slate-50/85 p-3.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        isAmber
                          ? "border-amber-200/80 bg-amber-50 text-amber-700"
                          : "border-blue-100 bg-blue-50 text-blue-600"
                      }`}
                    >
                      <StepIcon className="h-4 w-4" strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[13px] font-bold leading-snug"
                        style={{ color: d.primaryColor }}
                      >
                        {step.title}
                      </p>
                      {step.subtitle && (
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                          {step.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  {step.badge && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isAmber
                          ? "bg-amber-100/80 text-amber-800"
                          : "bg-blue-100/70 text-blue-800"
                      }`}
                    >
                      {step.badge}
                    </span>
                  )}
                </div>
                {idx < steps.length - 1 && (
                  <div className="flex justify-center py-0.5 text-blue-500/70">
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        /* Hub-and-Spoke Blueprint Preset (matches Personnel Hub reference) */
        <div className="relative">
          {/* Subtle decorative dashed lines + center stem behind cards on sm+ */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
          >
            <line
              x1="95"
              y1="52"
              x2="200"
              y2="122"
              stroke="#CBD5E1"
              strokeWidth="1.7"
              strokeDasharray="4 4"
            />
            <line
              x1="305"
              y1="52"
              x2="200"
              y2="122"
              stroke="#CBD5E1"
              strokeWidth="1.7"
              strokeDasharray="4 4"
            />
            <line
              x1="95"
              y1="200"
              x2="200"
              y2="132"
              stroke="#CBD5E1"
              strokeWidth="1.7"
              strokeDasharray="4 4"
            />
            <line
              x1="305"
              y1="200"
              x2="200"
              y2="132"
              stroke="#CBD5E1"
              strokeWidth="1.7"
              strokeDasharray="4 4"
            />
            <line
              x1="200"
              y1="158"
              x2="200"
              y2="256"
              stroke="#2563EB"
              strokeWidth="2"
            />
            <circle cx="200" cy="252" r="3.5" fill="#2563EB" />
          </svg>

          {/* Top 2 Pillars */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
            {d.pillars.slice(0, 2).map((pillar, idx) => (
              <PillarCard
                key={idx}
                pillar={pillar}
                index={idx}
                primaryColor={d.primaryColor}
              />
            ))}
          </div>

          {/* Central Hub Badge */}
          <div className="relative z-20 my-3.5 flex justify-center">
            <div
              className="w-full max-w-[336px] rounded-2xl px-6 py-4 text-center shadow-[0_14px_30px_rgba(15,37,68,0.24)]"
              style={{
                backgroundImage: `linear-gradient(135deg, ${d.primaryColor} 0%, ${d.secondaryColor} 100%)`,
                border: `1.5px solid ${d.accentGoldColor}`,
              }}
            >
              {d.hubEyebrow && (
                <p className="inline-flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  <span>{d.hubEyebrow}</span>
                </p>
              )}
              <p className="mt-1 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {d.hubTitle}
              </p>
              {d.hubSubtitle && (
                <p className="mt-0.5 text-[11px] font-medium text-blue-100/85">
                  {d.hubSubtitle}
                </p>
              )}
            </div>
          </div>

          {/* Bottom 2 Pillars */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
            {d.pillars.slice(2, 4).map((pillar, idx) => (
              <PillarCard
                key={idx + 2}
                pillar={pillar}
                index={idx + 2}
                primaryColor={d.primaryColor}
              />
            ))}
          </div>
        </div>
      )}

      {/* Downstream Sync Footer */}
      {modules.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {d.downstreamLabel}
            </span>
            {d.syncHighlight && (
              <span className="text-xs font-semibold text-blue-600">
                {d.syncHighlight}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-2">
            {modules.map((mod, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-blue-100 bg-blue-50/75 px-3 py-1.5 text-xs font-semibold"
                style={{ color: d.primaryColor }}
              >
                {mod}
              </span>
            ))}
          </div>

          {d.footerNote && (
            <p className="mt-2.5 text-[11px] font-medium text-slate-500">
              {d.footerNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
