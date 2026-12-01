// src/components/layout/ArchitectureBlueprintDiagram.tsx
"use client";

import React, { useId } from "react";
import {
  normalizeHubSpokeDiagram,
  type HubSpokeDiagramConfig,
} from "@/lib/hrms-template-schema";

/**
 * Responsive System Architecture Blueprint visual matching the Personnel Hub
 * redesign: compact 2x2 flow on < 640px screens and vector Hub-and-Spoke SVG
 * diagram on >= 640px screens. 100% data-driven for any HRMS module.
 */
export default function ArchitectureBlueprintDiagram({
  config,
  fallbackTitle,
}: {
  config?: Partial<HubSpokeDiagramConfig>;
  fallbackTitle?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const d = normalizeHubSpokeDiagram(config, fallbackTitle);

  const navyGradId = `hubNavyGrad-${uid}`;
  const goldGradId = `goldAccentGrad-${uid}`;
  const shadowId = `cardShadow-${uid}`;

  const modules = d.downstreamModules.slice(0, 6);
  const count = Math.max(1, modules.length);
  const margin = 18;
  const gap = 12;
  const usableW = 540 - margin * 2 - gap * (count - 1);
  const boxW = Math.min(116, Math.floor(usableW / count));
  const totalRowW = boxW * count + gap * (count - 1);
  const startX = Math.round((540 - totalRowW) / 2);

  const chipCenters = modules.map(
    (_, idx) => startX + idx * (boxW + gap) + boxW / 2
  );
  const firstCenter = chipCenters[0] ?? 270;
  const lastCenter = chipCenters[chipCenters.length - 1] ?? 270;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {d.headerLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {d.statusBadge}
        </span>
      </div>

      {/* Mobile High-Legibility Flow (< 640px) */}
      <div className="block space-y-3 sm:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {d.pillars.map((pillar, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold" style={{ color: d.primaryColor }}>
                {pillar.title}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-slate-600">
                {pillar.subtitle}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center py-0.5 text-[11px] font-semibold text-amber-700">
          <span>&darr; {d.mobileConnectorLabel} &darr;</span>
        </div>

        <div
          className="rounded-xl p-4 text-center text-white shadow-md"
          style={{ backgroundColor: d.primaryColor }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
            {d.hubEyebrow}
          </p>
          <p className="mt-0.5 text-base font-extrabold">{d.hubTitle}</p>
          <p className="mt-1 text-xs text-slate-200">{d.hubSubtitle}</p>
        </div>

        <div className="pt-1">
          <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            {d.downstreamLabel}
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {modules.map((mod, i) => (
              <span
                key={i}
                className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900"
              >
                {mod}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Tablet & Desktop Vector Hub-and-Spoke Diagram (>= 640px) */}
      <div className="hidden sm:block">
        <svg
          viewBox="0 0 540 430"
          className="h-auto w-full"
          role="img"
          aria-label={`${d.hubTitle} centralized data architecture diagram`}
        >
          <defs>
            <linearGradient id={navyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={d.primaryColor} />
              <stop offset="100%" stopColor={d.secondaryColor} />
            </linearGradient>
            <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="100%" stopColor={d.accentGoldColor} />
            </linearGradient>
            <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.08" />
            </filter>
          </defs>

          <path d="M 135 88 L 205 162" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" fill="none" />
          <path d="M 405 88 L 335 162" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" fill="none" />
          <path d="M 135 282 L 205 222" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" fill="none" />
          <path d="M 405 282 L 335 222" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" fill="none" />

          <line x1="270" y1="248" x2="270" y2="332" stroke="#2563EB" strokeWidth="2.2" />
          {count > 1 && (
            <line x1={firstCenter} y1="332" x2={lastCenter} y2="332" stroke="#2563EB" strokeWidth="2" />
          )}
          {chipCenters.map((cx, i) => (
            <line key={i} x1={cx} y1="332" x2={cx} y2="352" stroke="#2563EB" strokeWidth="2" />
          ))}

          {/* Four input pillars */}
          {[
            { x: 20, y: 20, cx: 44, cy: 54, tx: 66, ty: 49, sy: 65, idx: 0, icon: "user" },
            { x: 340, y: 20, cx: 364, cy: 54, tx: 386, ty: 49, sy: 65, idx: 1, icon: "file" },
            { x: 20, y: 242, cx: 44, cy: 276, tx: 66, ty: 271, sy: 287, idx: 2, icon: "clock" },
            { x: 340, y: 242, cx: 364, cy: 276, tx: 386, ty: 271, sy: 287, idx: 3, icon: "plus" },
          ].map((p) => {
            const pillar = d.pillars[p.idx] ?? { title: "", subtitle: "", accent: "blue" as const };
            const stroke = pillar.accent === "amber" ? "#B45309" : "#1D4ED8";
            return (
              <g key={p.idx} filter={`url(#${shadowId})`}>
                <rect x={p.x} y={p.y} width="180" height="68" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
                <circle cx={p.cx} cy={p.cy} r="14" fill={pillar.accent === "amber" ? "#FEF3C7" : "#EFF6FF"} />
                {p.icon === "user" && (
                  <>
                    <circle cx={p.cx} cy={p.cy - 6} r="3" stroke={stroke} strokeWidth="1.6" fill="none" />
                    <path d={`M${p.cx - 5} ${p.cy + 5}c0-2.2 2.2-3.5 5-3.5s5 1.3 5 3.5`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                  </>
                )}
                {p.icon === "file" && (
                  <>
                    <rect x={p.cx - 7} y={p.cy - 5} width="14" height="10" rx="2" stroke={stroke} strokeWidth="1.6" fill="none" />
                    <path d={`M${p.cx - 3} ${p.cy - 5}v-2a1 1 0 011-1h4a1 1 0 011 1v2`} stroke={stroke} strokeWidth="1.6" fill="none" />
                  </>
                )}
                {p.icon === "clock" && (
                  <>
                    <circle cx={p.cx} cy={p.cy} r="6.5" stroke={stroke} strokeWidth="1.6" fill="none" />
                    <path d={`M${p.cx} ${p.cy - 3.5}v3.5l2.5 1.5`} stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                  </>
                )}
                {p.icon === "plus" && (
                  <path d={`M${p.cx - 6} ${p.cy}h12M${p.cx} ${p.cy - 6}v12`} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
                )}
                <text x={p.tx} y={p.ty} fontSize="11.5" fontWeight="700" fill={d.primaryColor}>
                  {(pillar.title || "").slice(0, 22)}
                </text>
                <text x={p.tx} y={p.sy} fontSize="9.5" fill="#64748B">
                  {(pillar.subtitle || "").slice(0, 26)}
                </text>
              </g>
            );
          })}

          {/* Central Hub Node */}
          <g filter={`url(#${shadowId})`}>
            <rect x="172" y="132" width="196" height="116" rx="16" fill={`url(#${navyGradId})`} stroke={`url(#${goldGradId})`} strokeWidth="2.5" />
            <text x="270" y="162" textAnchor="middle" fontSize="9.5" fontWeight="700" letterSpacing="1.4" fill="#FCD34D">
              {d.hubEyebrow.slice(0, 24)}
            </text>
            <text x="270" y="188" textAnchor="middle" fontSize={d.hubTitle.length > 16 ? "13.5" : "16.5"} fontWeight="800" fill="#FFFFFF">
              {d.hubTitle.slice(0, 22)}
            </text>
            <text x="270" y="208" textAnchor="middle" fontSize="10" fill="#DBEAFE">
              {d.hubSubtitle.slice(0, 34)}
            </text>
            <rect x="212" y="219" width="116" height="18" rx="9" fill="#1E40AF" />
            <text x="270" y="231" textAnchor="middle" fontSize="9" fontWeight="600" fill="#FEF08A">
              {d.hubBadge.slice(0, 20)}
            </text>
          </g>

          {/* Downstream Connected Modules */}
          <g fontSize="10" fontWeight="700" fill={d.primaryColor} textAnchor="middle">
            {modules.map((mod, idx) => {
              const x = startX + idx * (boxW + gap);
              const cx = x + boxW / 2;
              return (
                <g key={idx}>
                  <rect x={x} y="352" width={boxW} height="34" rx="8" fill="#EFF6FF" stroke="#BFDBFE" />
                  <text x={cx} y="373">{mod.slice(0, 14)}</text>
                </g>
              );
            })}
          </g>

          {d.footerNote && (
            <text x="270" y="412" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#475569">
              {d.footerNote}
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}
