// src/components/layout/ArchitectureBlueprintDiagram.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { resolveHrmsIcon } from "@/lib/hrms-icons";
import {
  DIAGRAM_CANVAS_WIDTH,
  normalizeHubSpokeDiagram,
  resolveDiagramConnectorGeometry,
  type DiagramNode,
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

function CanvasDiagramBody({
  d,
}: {
  d: ReturnType<typeof normalizeHubSpokeDiagram>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const nodes = useMemo(() => d.canvasNodes || [], [d.canvasNodes]);
  const connectors = useMemo(() => d.canvasConnectors || [], [d.canvasConnectors]);
  const canvasH = d.canvasHeight || 350;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 120) {
        setScale(Math.min(1, w / DIAGRAM_CANVAS_WIDTH));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const uniqueColors = useMemo(() => {
    const s = new Set<string>(["#2563EB", "#CBD5E1"]);
    for (const c of connectors) if (c.color) s.add(c.color);
    return Array.from(s);
  }, [connectors]);

  const sortedMobileNodes = useMemo(
    () =>
      [...nodes].sort((a, b) =>
        Math.abs(a.y - b.y) > 24 ? a.y - b.y : a.x - b.x
      ),
    [nodes]
  );

  const renderNodeInner = (node: DiagramNode) => {
    const NodeIcon = node.icon ? resolveHrmsIcon(node.icon) : null;
    if (node.kind === "hub") {
      return (
        <>
          {node.badge && (
            <p className="inline-flex items-center justify-center gap-1 text-[9px] font-bold uppercase tracking-[0.15em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>{node.badge}</span>
            </p>
          )}
          <p className="mt-0.5 text-base font-extrabold leading-tight">
            {node.title}
          </p>
          {node.subtitle && (
            <p
              className="mt-0.5 text-[11px] font-medium leading-snug"
              style={{ color: node.subtitleColor || "#DBEAFE" }}
            >
              {node.subtitle}
            </p>
          )}
        </>
      );
    }

    if (node.kind === "pill") {
      return (
        <>
          {NodeIcon && (
            <NodeIcon
              size={13}
              style={{ color: node.iconColor || "#2563EB" }}
              className="shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="text-xs font-bold truncate">{node.title}</span>
        </>
      );
    }

    return (
      <div className="flex items-start gap-2.5">
        {NodeIcon && (
          <div
            style={{
              backgroundColor: node.iconBgColor || "#EFF6FF",
              color: node.iconColor || "#2563EB",
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-100/70"
          >
            <NodeIcon size={15} aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          {node.badge && (
            <span className="mb-0.5 inline-block rounded-full bg-amber-100/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-800">
              {node.badge}
            </span>
          )}
          <p className="text-[13px] font-bold leading-snug">{node.title}</p>
          {node.subtitle && (
            <p
              className="mt-0.5 text-[11px] leading-snug"
              style={{ color: node.subtitleColor || "#64748B" }}
            >
              {node.subtitle}
            </p>
          )}
          {node.points && node.points.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {node.points.map((pt, pIdx) => (
                <li
                  key={pIdx}
                  className="flex items-start gap-1.5 text-[10.5px] leading-snug"
                  style={{ color: node.subtitleColor || "#475569" }}
                >
                  <span
                    className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: node.iconColor || "#2563EB" }}
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Tablet Proportional Pixel-Exact WYSIWYG View */}
      <div ref={wrapRef} className="hidden sm:block w-full overflow-hidden">
        <div
          className="relative mx-auto"
          style={{
            width: Math.round(DIAGRAM_CANVAS_WIDTH * scale),
            height: Math.round(canvasH * scale),
          }}
        >
          <div
            style={{
              width: DIAGRAM_CANVAS_WIDTH,
              height: canvasH,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              backgroundImage: d.showDotGrid
                ? "radial-gradient(#cbd5e1 1px, transparent 1px)"
                : undefined,
              backgroundSize: d.showDotGrid ? "16px 16px" : undefined,
            }}
            className="relative rounded-xl"
          >
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${DIAGRAM_CANVAS_WIDTH} ${canvasH}`}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            >
              <defs>
                {uniqueColors.map((col) => {
                  const safeId = col.replace(/[^a-zA-Z0-9]/g, "");
                  return (
                    <marker
                      key={col}
                      id={`pub-diag-${safeId}`}
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={col} />
                    </marker>
                  );
                })}
              </defs>

              {connectors.map((conn) => {
                const g = resolveDiagramConnectorGeometry(conn, nodes);
                const safeId = conn.color.replace(/[^a-zA-Z0-9]/g, "");
                const dash =
                  conn.lineStyle === "dashed"
                    ? "5 5"
                    : conn.lineStyle === "dotted"
                      ? "2 4"
                      : undefined;
                return (
                  <g key={conn.id}>
                    <path
                      d={g.pathD}
                      fill="none"
                      stroke={conn.color}
                      strokeWidth={conn.strokeWidth}
                      strokeDasharray={dash}
                      strokeLinecap="round"
                      markerEnd={
                        conn.arrowHead === "end" || conn.arrowHead === "both"
                          ? `url(#pub-diag-${safeId})`
                          : undefined
                      }
                      markerStart={
                        conn.arrowHead === "start" || conn.arrowHead === "both"
                          ? `url(#pub-diag-${safeId})`
                          : undefined
                      }
                    />
                    {conn.label && (
                      <foreignObject
                        x={g.mx - 48}
                        y={g.my - 11}
                        width={96}
                        height={22}
                        className="overflow-visible"
                      >
                        <div className="flex justify-center">
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs whitespace-nowrap">
                            {conn.label}
                          </span>
                        </div>
                      </foreignObject>
                    )}
                  </g>
                );
              })}
            </svg>

            {nodes.map((node) => {
              const isHub = node.kind === "hub";
              const isPill = node.kind === "pill";
              return (
                <div
                  key={node.id}
                  style={{
                    position: "absolute",
                    left: node.x,
                    top: node.y,
                    width: node.w,
                    minHeight: node.h,
                    backgroundColor: node.bgColor,
                    border:
                      node.borderColor === "transparent"
                        ? "none"
                        : `1.5px solid ${node.borderColor}`,
                    borderRadius: node.borderRadius ?? 12,
                    color: node.textColor,
                    boxShadow: isHub
                      ? "0 12px 26px rgba(15,37,68,0.22)"
                      : node.bgColor !== "transparent"
                        ? "0 2px 10px rgba(15,37,68,0.04)"
                        : undefined,
                  }}
                  className={
                    isPill
                      ? "px-3 py-1.5 flex items-center justify-center gap-1.5"
                      : isHub
                        ? "px-4 py-3 text-center flex flex-col justify-center"
                        : "p-3 flex flex-col justify-center"
                  }
                >
                  {renderNodeInner(node)}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* High-Legibility Mobile Stack (< 640px) */}
      <div className="sm:hidden space-y-2.5">
        {sortedMobileNodes.map((node, idx) => {
          const isHub = node.kind === "hub";
          const isPill = node.kind === "pill";
          return (
            <React.Fragment key={node.id}>
              <div
                style={{
                  backgroundColor:
                    node.bgColor === "transparent" ? "#F8FAFC" : node.bgColor,
                  border:
                    node.borderColor === "transparent"
                      ? "1px solid #E2E8F0"
                      : `1.5px solid ${node.borderColor}`,
                  borderRadius: node.borderRadius ?? 12,
                  color: node.textColor,
                }}
                className={
                  isPill
                    ? "px-3 py-2 flex items-center justify-center gap-1.5"
                    : isHub
                      ? "px-4 py-3.5 text-center"
                      : "p-3.5"
                }
              >
                {renderNodeInner(node)}
              </div>
              {idx < sortedMobileNodes.length - 1 && (
                <div className="flex justify-center text-blue-500/70">
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
}

/**
 * Responsive System Architecture Blueprint visual card.
 * Supports three modes inside the same card frame:
 *  - "hub-spoke": 2x2 pillar cards feeding a central module hub & downstream sync strip
 *  - "workflow":  Sequential step-by-step workflow pipeline feeding downstream modules
 *  - "canvas":    Custom WYSIWYG diagram nodes, bullet points, icons & SVG arrows
 */
export default function ArchitectureBlueprintDiagram({
  config,
  fallbackTitle,
}: {
  config?: Partial<HubSpokeDiagramConfig>;
  fallbackTitle?: string;
}) {
  const d = normalizeHubSpokeDiagram(config, fallbackTitle);
  const isCanvas = d.diagramType === "canvas" && Array.isArray(d.canvasNodes);
  const isWorkflow = d.diagramType === "workflow";
  const modules = d.downstreamModules.filter((m) => m.trim() !== "");
  const steps = d.workflowSteps ?? [];

  return (
    <div
      style={{
        backgroundColor: isCanvas ? d.canvasBgColor || "#FFFFFF" : "#FFFFFF",
      }}
      className="rounded-2xl border border-slate-200/90 p-5 shadow-[0_18px_45px_rgba(15,37,68,0.07)] sm:p-6"
    >
      {/* Top Header Bar */}
      {(!isCanvas || d.showHeader !== false) && (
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
      )}

      {isCanvas ? (
        <CanvasDiagramBody d={d} />
      ) : isWorkflow ? (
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
      {(!isCanvas || d.showFooter !== false) && modules.length > 0 && (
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
