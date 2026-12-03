// src/components/page-builder/FreeformPageRenderer.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DESKTOP_STAGE_WIDTH,
  MOBILE_STAGE_WIDTH,
  type Breakpoint,
  type CanvasElement,
  type DynamicTokenContext,
  type FreeformDocument,
  type FreeformSection,
} from "@/data/about-us-defaults";
import CanvasElementContent from "./CanvasElementContent";

const LIGHT_DEFAULT_SURFACES = new Set(["#FFFFFF", "#F8FAFB", "#F8FAFC"]);

function parseColorRgb(
  raw?: string
): { r: number; g: number; b: number; a: number } | null {
  const s = (raw || "").trim();
  if (!s || s === "transparent") return null;
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r, g, b, a: 1 };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
  }
  const match = s.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i
  );
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if ([r, g, b, a].some(Number.isNaN)) return null;
  return { r, g, b, a };
}

function getLuminance(rgb: { r: number; g: number; b: number }): number {
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
}

function isDarkColor(raw?: string): boolean {
  const rgb = parseColorRgb(raw);
  return Boolean(rgb && rgb.a > 0.35 && getLuminance(rgb) < 0.55);
}

function isPaleColor(raw?: string): boolean {
  const rgb = parseColorRgb(raw);
  return Boolean(rgb && rgb.a > 0.15 && getLuminance(rgb) > 0.72);
}

function isDarkSectionSurface(section: FreeformSection): boolean {
  if (section.backgroundType === "gradient") {
    const grad = section.backgroundGradient || "";
    const colorMatches = grad.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g) || [];
    return colorMatches.some((token) => isDarkColor(token));
  }
  return isDarkColor(section.backgroundColor);
}

function hasDarkBackdropShapeBehind(
  el: CanvasElement,
  allElements: CanvasElement[],
  breakpoint: Breakpoint
): boolean {
  const f = el[breakpoint];
  const cx = f.x + f.w / 2;
  const cy = f.y + f.h / 2;

  return allElements.some((candidate) => {
    if (candidate.id === el.id || candidate.type !== "shape") return false;
    if (candidate[breakpoint].hidden) return false;
    if (candidate.zIndex >= el.zIndex) return false;
    if (!isDarkColor(candidate.props.backgroundColor)) return false;
    const cf = candidate[breakpoint];
    return cx >= cf.x && cx <= cf.x + cf.w && cy >= cf.y && cy <= cf.y + cf.h;
  });
}

function adaptElementForWhiteBackdrop(
  el: CanvasElement,
  isDarkSection: boolean,
  allElements: CanvasElement[],
  breakpoint: Breakpoint
): CanvasElement {
  if (!isDarkSection) return el;
  if (hasDarkBackdropShapeBehind(el, allElements, breakpoint)) return el;

  if (el.type === "text") {
    const p = el.props;
    if (p.textStyle === "pill-badge" || p.textStyle === "outline-tag") {
      if (!isPaleColor(p.color)) return el;
      return {
        ...el,
        props: {
          ...p,
          color: "#0F766E",
          backgroundColor: "#F0FDFA",
          borderColor: "#99F6E4",
        },
      };
    }
    if (!isPaleColor(p.color)) return el;
    const readable =
      p.tag === "h1" || p.tag === "h2" || p.tag === "h3"
        ? "#0F2544"
        : "#475569";
    return {
      ...el,
      props: {
        ...p,
        color: readable,
      },
    };
  }

  if (el.type === "button") {
    const p = el.props;
    const isLightOutline =
      isPaleColor(p.textColor) &&
      (p.variant === "outline" ||
        !p.backgroundColor ||
        p.backgroundColor === "transparent");
    if (!isLightOutline) return el;
    return {
      ...el,
      props: {
        ...p,
        textColor: "#0F2544",
        borderColor: "#CBD5E1",
        backgroundColor: "#FFFFFF",
      },
    };
  }

  if (el.type === "shape") {
    const p = el.props;
    if (!isDarkColor(p.backgroundColor) && isPaleColor(p.borderColor)) {
      return {
        ...el,
        props: {
          ...p,
          borderColor: "#E2E8F0",
        },
      };
    }
  }

  if (el.type === "icon") {
    const p = el.props;
    if (isPaleColor(p.color) && !isDarkColor(p.backgroundColor)) {
      return {
        ...el,
        props: {
          ...p,
          color: "#0F766E",
          backgroundColor: "#F0FDFA",
        },
      };
    }
  }

  return el;
}

function resolveSectionSurfaceStyle(
  section: FreeformSection,
  allowBackdropThrough: boolean,
  whiteDottedBackdrop: boolean
): React.CSSProperties {
  if (whiteDottedBackdrop) {
    return { backgroundColor: "transparent" };
  }
  if (section.backgroundType === "gradient") {
    return { backgroundImage: section.backgroundGradient };
  }
  const color = (section.backgroundColor || "").trim().toUpperCase();
  if (allowBackdropThrough && LIGHT_DEFAULT_SURFACES.has(color)) {
    return {
      backgroundColor:
        color === "#FFFFFF" ? "rgba(255, 255, 255, 0.45)" : "transparent",
    };
  }
  return { backgroundColor: section.backgroundColor };
}

function ScaledStageSection({
  section,
  breakpoint,
  stageWidth,
  sectionIndex,
  tokenCtx,
  suppressH1,
  allowBackdropThrough,
  whiteDottedBackdrop,
}: {
  section: FreeformSection;
  breakpoint: Breakpoint;
  stageWidth: number;
  sectionIndex: number;
  tokenCtx: DynamicTokenContext;
  suppressH1: boolean;
  allowBackdropThrough: boolean;
  whiteDottedBackdrop: boolean;
}) {
  const outerRef = useRef<HTMLElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth;
      if (available <= 0) return;
      if (breakpoint === "desktop") {
        setScale(available < stageWidth ? available / stageWidth : 1);
      } else {
        // On phones, scale cleanly from 320px up to 440px max
        const capped = Math.min(available, 440);
        setScale(capped / stageWidth);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [breakpoint, stageWidth]);

  const rawHeight =
    breakpoint === "desktop" ? section.desktopHeight : section.mobileHeight;
  const scaledHeight = Math.round(rawHeight * scale);
  const scaledWidth = Math.round(stageWidth * scale);

  const visibleElements = section.elements
    .filter((el) => !el[breakpoint].hidden)
    .sort((a, b) => a.zIndex - b.zIndex);

  const isDarkSection = whiteDottedBackdrop && isDarkSectionSurface(section);
  const backgroundStyle = resolveSectionSurfaceStyle(
    section,
    allowBackdropThrough,
    whiteDottedBackdrop
  );

  return (
    <section
      ref={outerRef}
      className="relative w-full"
      style={{
        height: `${scaledHeight}px`,
        zIndex: sectionIndex + 1,
      }}
    >
      {/* Full-bleed background clipped independently so overlapping elements
          (e.g. Hero image at negative Y) can still extend cleanly above. */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={backgroundStyle}
      >
        {!whiteDottedBackdrop && section.showGridPattern && (
          <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10" />
        )}
      </div>

      {/* Centered, proportionally scaled design stage */}
      <div
        className="relative mx-auto"
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
      >
        <div
          style={{
            width: `${stageWidth}px`,
            height: `${rawHeight}px`,
            transform: scale === 1 ? undefined : `scale(${scale})`,
            transformOrigin: "top left",
            position: "relative",
          }}
        >
          {visibleElements.map((el) => {
            const frame = el[breakpoint];
            const renderedEl = whiteDottedBackdrop
              ? adaptElementForWhiteBackdrop(
                  el,
                  isDarkSection,
                  section.elements,
                  breakpoint
                )
              : el;
            return (
              <div
                key={el.id}
                style={{
                  position: "absolute",
                  left: `${frame.x}px`,
                  top: `${frame.y}px`,
                  width: `${frame.w}px`,
                  height: `${frame.h}px`,
                  zIndex: el.zIndex,
                  transform: frame.rotation
                    ? `rotate(${frame.rotation}deg)`
                    : undefined,
                }}
              >
                <CanvasElementContent
                  element={renderedEl}
                  breakpoint={breakpoint}
                  tokenCtx={tokenCtx}
                  interactive={true}
                  suppressH1={suppressH1}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Public renderer for FreeformDocument pages.
 * Renders Desktop (1200px scaled) at md+ and Mobile (390px scaled) below md
 * so SSR paints immediately for both screen classes with zero layout flash.
 */
export default function FreeformPageRenderer({
  doc,
  tokenCtx,
  forcedBreakpoint,
  whiteDottedBackdrop = !forcedBreakpoint,
}: {
  doc: FreeformDocument;
  tokenCtx: DynamicTokenContext;
  /** Used inside the Admin Preview modal to force Desktop or Mobile view. */
  forcedBreakpoint?: Breakpoint;
  /** Strips full-bleed gradients and opaque light fills so PublicDotBackdrop runs top to bottom. */
  whiteDottedBackdrop?: boolean;
}) {
  if (forcedBreakpoint) {
    const stageWidth =
      forcedBreakpoint === "desktop" ? DESKTOP_STAGE_WIDTH : MOBILE_STAGE_WIDTH;

    return (
      <div
        className="w-full overflow-x-clip"
        style={whiteDottedBackdrop ? undefined : { backgroundColor: doc.pageBgColor }}
      >
        {doc.sections.map((section, idx) => (
          <ScaledStageSection
            key={section.id}
            section={section}
            breakpoint={forcedBreakpoint}
            stageWidth={stageWidth}
            sectionIndex={idx}
            tokenCtx={tokenCtx}
            suppressH1={false}
            allowBackdropThrough={false}
            whiteDottedBackdrop={whiteDottedBackdrop}
          />
        ))}
      </div>
    );
  }

  const pageSurface = (doc.pageBgColor || "").trim().toUpperCase();
  const isDefaultLightPage =
    whiteDottedBackdrop || LIGHT_DEFAULT_SURFACES.has(pageSurface);

  return (
    <div
      className="w-full overflow-x-clip"
      style={isDefaultLightPage ? undefined : { backgroundColor: doc.pageBgColor }}
    >
      {/* Desktop & Tablet Freeform Stage (>= 768px) */}
      <div className="hidden md:block">
        {doc.sections.map((section, idx) => (
          <ScaledStageSection
            key={`d-${section.id}`}
            section={section}
            breakpoint="desktop"
            stageWidth={DESKTOP_STAGE_WIDTH}
            sectionIndex={idx}
            tokenCtx={tokenCtx}
            suppressH1={false}
            allowBackdropThrough={isDefaultLightPage}
            whiteDottedBackdrop={whiteDottedBackdrop}
          />
        ))}
      </div>

      {/* Mobile Freeform Stage (< 768px) */}
      <div className="block md:hidden">
        {doc.sections.map((section, idx) => (
          <ScaledStageSection
            key={`m-${section.id}`}
            section={section}
            breakpoint="mobile"
            stageWidth={MOBILE_STAGE_WIDTH}
            sectionIndex={idx}
            tokenCtx={tokenCtx}
            suppressH1={true}
            allowBackdropThrough={isDefaultLightPage}
            whiteDottedBackdrop={whiteDottedBackdrop}
          />
        ))}
      </div>
    </div>
  );
}
