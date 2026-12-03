// src/components/layout/HrmsTemplateRenderer.tsx
import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import RelatedModulesSection from "@/components/sections/RelatedModulesSection";
import FreeformPageRenderer from "@/components/page-builder/FreeformPageRenderer";
import ArchitectureBlueprintDiagram from "@/components/layout/ArchitectureBlueprintDiagram";
import { resolveHrmsIcon } from "@/lib/hrms-icons";
import {
  BRAND_HERO_GRADIENT,
  resolveFontFamilyCss,
  type Breakpoint,
  type DynamicTokenContext,
  type FreeformDocument,
} from "@/data/about-us-defaults";
import {
  CARD_ACCENT_STYLES,
  DEFAULT_HUB_SPOKE_DIAGRAM,
  ROTATING_BLUEPRINT_ACCENTS,
  ROTATING_BLUEPRINT_ICONS,
  createNeutralDiagramConfig,
  sanitizeCssColor,
  sanitizeHref,
  sanitizeHrmsRichHtml,
  type CapabilityCardItem,
  type HrmsCardAccent,
  type HrmsEditorMode,
  type HrmsHeroConfig,
  type HrmsStructuredSection,
  type HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import type { RelatedModuleCard } from "@/lib/hrms-public";

const RICH_HTML_CLASSES =
  "leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 [&_strong]:font-semibold [&_strong]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_ol]:space-y-1 [&_li_p]:mb-0 [&_a]:underline [&_a]:font-semibold [&_a]:text-blue-700 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:my-4 [&_table]:rounded-lg [&_table]:overflow-hidden [&_table]:border [&_table]:border-slate-200 [&_th]:bg-slate-100 [&_th]:text-slate-800 [&_th]:font-semibold [&_th]:text-left [&_th]:px-3.5 [&_th]:py-2.5 [&_th]:border [&_th]:border-slate-200 [&_td]:px-3.5 [&_td]:py-2.5 [&_td]:border [&_td]:border-slate-200 [&_td_p]:mb-0 [&_th_p]:mb-0";

const HERO_ASPECT_CLASS: Record<string, string> = {
  "21:9": "aspect-[21/9]",
  "4:1": "aspect-[4/1]",
  "16:9": "aspect-[16/9]",
  "3:2": "aspect-[3/2]",
  "4:3": "aspect-[4/3]",
  "1:1": "aspect-[1/1]",
};

const CLASSIC_HERO_BG: Record<string, string> = {
  "bg-white": "bg-white",
  "bg-slate-50": "bg-slate-50",
  "bg-slate-100": "bg-slate-100",
  "bg-blue-50": "bg-blue-50",
  "bg-gray-50": "bg-gray-50",
  "gradient-blue": "bg-gradient-to-br from-blue-50 to-indigo-100",
};

function parseVideoTime(value: string): number {
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  const m = value.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?/);
  if (!m || (!m[1] && !m[2] && !m[3])) return 0;
  return (
    parseInt(m[1] || "0", 10) * 3600 +
    parseInt(m[2] || "0", 10) * 60 +
    parseInt(m[3] || "0", 10)
  );
}

function getVideoEmbed(raw: string): { embedUrl: string; title: string } | null {
  const url = (raw || "").trim();
  if (!url) return null;
  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{6,})/
  );
  if (yt) {
    const t = url.match(/[?&#](?:t|start)=([^&#]+)/);
    const start = t ? parseVideoTime(decodeURIComponent(t[1])) : 0;
    return {
      embedUrl: `https://www.youtube.com/embed/${yt[1]}${start > 0 ? `?start=${start}` : ""}`,
      title: "YouTube video player",
    };
  }
  const vimeo = url.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/);
  if (vimeo) {
    return { embedUrl: `https://player.vimeo.com/video/${vimeo[1]}`, title: "Vimeo video player" };
  }
  return null;
}

function MediaFrame({
  type,
  src,
  alt,
  aspectClass = "aspect-[4/3]",
}: {
  type: "image" | "video";
  src: string;
  alt: string;
  aspectClass?: string;
}) {
  if (!src) return null;

  if (type === "video") {
    const embed = getVideoEmbed(src);
    if (embed) {
      return (
        <div className="w-full aspect-video overflow-hidden rounded-xl bg-slate-950 shadow-md">
          <iframe
            src={embed.embedUrl}
            title={alt || embed.title}
            className="h-full w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }
    return (
      <video src={src} controls poster={alt || undefined} className="w-full h-auto rounded-xl shadow-md bg-slate-950" />
    );
  }

  return (
    <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-slate-100 shadow-md`}>
      {/* Plain img avoids Vercel Hobby Image Optimization quota; CMS uploads are compressed already. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt || "Module visual"} loading="lazy" className="h-full w-full object-cover" />
    </div>
  );
}

function ActionButton({
  label,
  href,
  primary,
  accentColor,
}: {
  label: string;
  href: string;
  primary?: boolean;
  accentColor: string;
}) {
  const safeHref = sanitizeHref(href);
  const isExternal = /^https?:\/\//i.test(safeHref) || /\.pdf$/i.test(safeHref);
  const cls = primary
    ? "inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
    : "inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-all duration-200 hover:bg-slate-50";
  const style = primary ? { backgroundColor: accentColor } : undefined;

  if (isExternal) {
    return (
      <a href={safeHref} target="_blank" rel="noopener noreferrer" style={style} className={cls}>
        <span>{label}</span>
        {primary && <ArrowRight className="h-4 w-4" />}
      </a>
    );
  }

  return (
    <Link href={safeHref} style={style} className={cls}>
      <span>{label}</span>
      {primary && <ArrowRight className="h-4 w-4" />}
    </Link>
  );
}

function CapabilityCardsGrid({
  cards,
  columns = 2,
  headingColor,
  cardRadius,
}: {
  cards: CapabilityCardItem[];
  columns?: 2 | 3 | 4;
  headingColor: string;
  cardRadius: number;
}) {
  const gridCols =
    columns === 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : columns === 3
        ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 md:grid-cols-2";

  return (
    <div className={`grid ${gridCols} gap-6 lg:gap-8`}>
      {cards.map((card, idx) => {
        const accent: HrmsCardAccent =
          card.accent && card.accent in CARD_ACCENT_STYLES
            ? card.accent
            : ROTATING_BLUEPRINT_ACCENTS[idx % ROTATING_BLUEPRINT_ACCENTS.length];
        const styles = CARD_ACCENT_STYLES[accent];
        const Icon = resolveHrmsIcon(
          card.icon || ROTATING_BLUEPRINT_ICONS[idx % ROTATING_BLUEPRINT_ICONS.length]
        );
        const bullets = Array.isArray(card.bullets)
          ? card.bullets.filter((b) => b.trim() !== "")
          : [];

        const numLabel = String(idx + 1).padStart(2, "0");
        const kickerText = (card.kicker || "").trim().toUpperCase();

        return (
          <article
            key={card.id || idx}
            style={{ borderRadius: `${cardRadius}px` }}
            className="group flex flex-col justify-between border border-slate-200/80 bg-white p-7 sm:p-8 shadow-[0_8px_30px_rgba(15,37,68,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300/80 hover:shadow-[0_14px_38px_rgba(15,37,68,0.09)]"
          >
            <div>
              {/* Top Row: Tinted Icon Box (Left) + Optional Numbered Label (Right) */}
              <div className="mb-5 flex items-center justify-between gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${styles.iconBox}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  {kickerText ? `${numLabel} • ${kickerText}` : numLabel}
                </span>
              </div>

              {/* Full-Width Heading */}
              <h2
                className="text-xl sm:text-[22px] font-bold tracking-tight leading-snug"
                style={{ color: headingColor }}
              >
                {card.title}
              </h2>

              {/* Full-Width Body Copy */}
              {card.richHtml && card.richHtml.trim() ? (
                <div
                  className={`mt-3 text-sm sm:text-[15px] leading-[1.7] text-slate-600 ${RICH_HTML_CLASSES}`}
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHrmsRichHtml(card.richHtml),
                  }}
                />
              ) : card.description ? (
                <p className="mt-3 text-sm sm:text-[15px] leading-[1.7] text-slate-600">
                  {card.description}
                </p>
              ) : null}
            </div>

            {/* Bottom Hairline Divider + Colored-Dot Bullet List */}
            {bullets.length > 0 && (
              <ul className="mt-6 pt-5 border-t border-slate-100 space-y-2.5 text-[13.5px] font-medium text-[#0F2544]/90">
                {bullets.map((bullet, bIdx) => (
                  <li key={bIdx} className="flex items-start gap-2.5">
                    <span
                      className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${styles.bulletDot}`}
                    />
                    <span className="leading-snug">{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

function ClosingBannerBlock({
  eyebrow,
  title,
  description,
  richHtml,
  pills,
  ctaLabel,
  ctaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  bgColor,
  eyebrowColor,
  textColor,
  cardRadius,
}: {
  eyebrow: string;
  title?: string;
  description: string;
  richHtml?: string;
  pills: string[];
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  bgColor: string;
  eyebrowColor: string;
  textColor: string;
  cardRadius: number;
}) {
  const cleanPills = pills.filter((p) => p.trim() !== "");
  const safeBg = sanitizeCssColor(bgColor, "#0F2544");
  const safeEyebrow = sanitizeCssColor(eyebrowColor, "#F59E0B");
  const safeText = sanitizeCssColor(textColor, "#FFFFFF");
  const isDefaultNavy = safeBg.toUpperCase() === "#0F2544";
  const singleRowDesktop = cleanPills.length <= 3;

  return (
    <div
      style={{
        backgroundColor: safeBg,
        backgroundImage: isDefaultNavy
          ? "linear-gradient(135deg, #0B1F3F 0%, #102B57 58%, #153872 100%)"
          : undefined,
        borderRadius: `${Math.max(cardRadius, 20)}px`,
      }}
      className="relative overflow-hidden px-6 py-8 sm:px-10 sm:py-11 text-white shadow-[0_20px_50px_rgba(15,37,68,0.22)]"
    >
      {/* Top 3px Blue -> Gold -> Blue Accent Stripe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
        style={{
          backgroundImage: `linear-gradient(90deg, #2563EB 0%, ${safeEyebrow} 50%, #2563EB 100%)`,
        }}
      />

      <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center lg:gap-8">
        {/* Left: Amber-Dot Eyebrow + Bold Statement */}
        <div className="w-full min-w-0 lg:w-[36%] lg:shrink-0">
          {eyebrow && (
            <p
              className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{ color: safeEyebrow }}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: safeEyebrow }}
              />
              <span>{eyebrow}</span>
            </p>
          )}

          {title && title !== eyebrow && (
            <h2 className="mt-2.5 text-xl font-bold text-white sm:text-2xl">
              {title}
            </h2>
          )}

          {richHtml && richHtml.trim() ? (
            <div
              className={`mt-4 text-xl sm:text-[24px] font-bold leading-[1.35] tracking-tight [&_strong]:text-white [&_a]:text-amber-300 ${RICH_HTML_CLASSES}`}
              style={{ color: safeText }}
              dangerouslySetInnerHTML={{
                __html: sanitizeHrmsRichHtml(richHtml),
              }}
            />
          ) : (
            <p
              className="mt-4 text-xl sm:text-[24px] font-bold leading-[1.35] tracking-tight"
              style={{ color: safeText }}
            >
              {description}
            </p>
          )}
        </div>

        {/* Right: 1 Horizontal Row on Desktop, 1 Vertical Column on Mobile */}
        <div className="w-full min-w-0 flex flex-col items-stretch gap-4 lg:flex-1 lg:items-end">
          {cleanPills.length > 0 && (
            <div
              className={`w-full flex flex-col gap-2.5 lg:w-auto lg:flex-row lg:items-center lg:justify-end ${
                singleRowDesktop ? "lg:flex-nowrap" : "lg:flex-wrap"
              }`}
            >
              {cleanPills.map((pill, i) => (
                <span
                  key={i}
                  className="w-full lg:w-auto inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2.5 text-center text-xs xl:text-[13px] font-medium leading-snug text-white/95 backdrop-blur-xs lg:whitespace-nowrap"
                >
                  {pill}
                </span>
              ))}
            </div>
          )}

          {(ctaLabel || secondaryCtaLabel) && (
            <div className="flex flex-col sm:flex-row gap-2.5 lg:justify-end">
              {ctaLabel && (
                <Link
                  href={sanitizeHref(ctaHref || "/company/contact-us")}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-amber-300"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              {secondaryCtaLabel && (
                <Link
                  href={sanitizeHref(secondaryCtaHref || "/company/contact-us")}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  {secondaryCtaLabel}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export type HrmsPageContentProps = {
  module: {
    slug: string;
    name: string;
    tagline: string;
    image_src: string;
    image_ratio: string;
    hero_bg: string;
    outro_text: string | null;
    editor_mode: HrmsEditorMode;
    hero_config: HrmsHeroConfig;
    freeform_doc: FreeformDocument | null;
  };
  theme: HrmsTemplateTheme;
  sections: HrmsStructuredSection[];
  relatedModules: RelatedModuleCard[];
  tokenCtx: DynamicTokenContext;
  forcedBreakpoint?: Breakpoint;
  isPreview?: boolean;
};

/** Pure inner page content (used by the public route AND the Admin Live Preview). */
export function HrmsTemplateContent({
  module,
  theme,
  sections,
  relatedModules,
  tokenCtx,
  forcedBreakpoint,
  isPreview = false,
}: HrmsPageContentProps) {
  const fontFamilyCss = resolveFontFamilyCss(theme.fontFamily);
  const spacingGap =
    theme.spacing === "compact"
      ? "space-y-10"
      : theme.spacing === "spacious"
        ? "space-y-20"
        : "space-y-14";

  // 1. FREEFORM CANVAS MODE
  if (module.editor_mode === "freeform" && module.freeform_doc) {
    return (
      <div
        className={isPreview ? undefined : "pt-20"}
        style={{ fontFamily: fontFamilyCss }}
      >
        <FreeformPageRenderer
          doc={module.freeform_doc}
          tokenCtx={tokenCtx}
          forcedBreakpoint={forcedBreakpoint}
          whiteDottedBackdrop={!isPreview}
        />
        {theme.showRelatedModules !== false && relatedModules.length > 0 && (
          <RelatedModulesSection modules={relatedModules} />
        )}
      </div>
    );
  }

  // 2. CLASSIC HRMS TEMPLATE MODE
  if (theme.heroStyle === "classic-centered") {
    const heroBgClass = isPreview
      ? CLASSIC_HERO_BG[module.hero_bg] || "bg-white"
      : "";
    const hasHeroImg = Boolean(module.image_src);

    return (
      <div className={isPreview ? "bg-white" : ""} style={{ fontFamily: fontFamilyCss }}>
        <div className={`${isPreview ? "pt-6" : "pt-16"} ${heroBgClass}`}>
          <Container className={hasHeroImg ? "py-10 md:py-14 text-center" : "pt-10 pb-6 md:pt-14 md:pb-8 text-center"}>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-balance" style={{ color: theme.headingColor }}>
              {module.name}
            </h1>
            {module.hero_config.subtitle && (
              <p className="mt-3 text-lg md:text-xl font-semibold" style={{ color: theme.accentColor }}>
                {module.hero_config.subtitle}
              </p>
            )}
            {hasHeroImg && (
              <div className={`max-w-6xl mx-auto mt-8 overflow-hidden rounded-2xl shadow-lg relative bg-slate-100 ${HERO_ASPECT_CLASS[module.image_ratio] || HERO_ASPECT_CLASS["4:1"]}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={module.image_src} alt={module.name} className="absolute inset-0 h-full w-full object-cover object-center" />
              </div>
            )}
          </Container>
        </div>

        <div>
          {sections.map((sec, idx) => (
            <ClassicOrRichBand
              key={sec.id || idx}
              section={sec}
              index={idx}
              theme={theme}
              isPreview={isPreview}
            />
          ))}
        </div>

        {module.outro_text && !sections.some((s) => s.section_type === "closing_banner") && (
          <div className={isPreview ? "bg-slate-100 border-t border-slate-200/60" : "border-t border-slate-200/60"}>
            <Container className="py-12 md:py-16 text-center">
              <p className="max-w-3xl mx-auto text-base md:text-lg text-gray-600 leading-7 text-balance">
                {module.outro_text}
              </p>
            </Container>
          </div>
        )}

        {theme.showRelatedModules !== false && relatedModules.length > 0 && (
          <RelatedModulesSection modules={relatedModules} />
        )}
      </div>
    );
  }

  // 3. ENTERPRISE BLUEPRINT (DEFAULT) & TEAL/MINIMAL
  const hero = module.hero_config || {};
  const hasExplicitHeroCopy = Boolean(
    hero.subtitle?.trim() || hero.introHtml?.trim() || hero.secondaryText?.trim()
  );

  const promoteFirstSection =
    !hasExplicitHeroCopy &&
    sections.length > 0 &&
    sections[0].section_type === "feature" &&
    sections[0].media_type === "none" &&
    !sections[0].config?.richHtml;

  const effectiveHeroSubtitle =
    hero.subtitle ||
    (promoteFirstSection ? sections[0].title : "") ||
    "Enterprise HRMS Module";

  const effectiveHeroIntroHtml = hero.introHtml?.trim()
    ? sanitizeHrmsRichHtml(hero.introHtml)
    : "";

  const effectiveHeroIntroText = !effectiveHeroIntroHtml
    ? (promoteFirstSection ? sections[0].description : module.tagline) || ""
    : "";

  const bodySections = promoteFirstSection ? sections.slice(1) : sections;

  const resolvedVisualType: "diagram" | "image" | "video" | "none" = hero.visualType
    ? hero.visualType
    : module.slug === "personnel-hub"
      ? "diagram"
      : module.image_src
        ? "image"
        : "diagram";

  const isBrandGradientHero = isPreview && theme.heroStyle === "brand-gradient";
  const sectionPadding = isPreview ? "py-12 lg:py-16" : "pt-28 pb-16 lg:pt-32 lg:pb-24";
  // Public pages sit inside PublicDotBackdrop (pure white dotted from top to
  // bottom). Only paint theme gradient or internal pattern inside Admin Preview.
  const shouldPaintSectionGradient = isPreview;
  const shouldPaintDots = isPreview && theme.backdropPattern === "dots";
  const needsReadableLightEyebrow =
    !isPreview &&
    (theme.heroStyle === "brand-gradient" ||
      theme.eyebrowBg.trim().toLowerCase().startsWith("rgba(255"));
  const heroEyebrowStyle = needsReadableLightEyebrow
    ? {
        bg: "#F0FDFA",
        text: "#0F766E",
        border: "#99F6E4",
        dot: "#008080",
      }
    : {
        bg: theme.eyebrowBg,
        text: theme.eyebrowText,
        border: theme.eyebrowBorder,
        dot: theme.eyebrowDot,
      };

  type RenderChunk =
    | { kind: "legacy_grid"; items: HrmsStructuredSection[] }
    | { kind: "section"; item: HrmsStructuredSection };

  const chunks: RenderChunk[] = [];
  for (const sec of bodySections) {
    const isLegacyTextFeature =
      sec.section_type === "feature" &&
      sec.media_type === "none" &&
      !sec.config?.forceSplitLayout &&
      !sec.config?.customBg &&
      !sec.config?.customGradient;

    const prev = chunks[chunks.length - 1];
    if (isLegacyTextFeature) {
      if (prev && prev.kind === "legacy_grid") prev.items.push(sec);
      else chunks.push({ kind: "legacy_grid", items: [sec] });
    } else {
      chunks.push({ kind: "section", item: sec });
    }
  }

  const hasExplicitClosingBanner = bodySections.some((s) => s.section_type === "closing_banner");

  return (
    <div style={{ fontFamily: fontFamilyCss }}>
      {/* Brand Gradient Hero Band (Admin Preview only — public site keeps white dotted backdrop) */}
      {isBrandGradientHero && (
        <section className={`relative overflow-hidden text-white ${isPreview ? "py-14" : "pt-28 pb-16 lg:pt-32 lg:pb-20"}`} style={{ backgroundImage: BRAND_HERO_GRADIENT }}>
          {theme.backdropPattern === "grid" && (
            <div
              className="pointer-events-none absolute inset-0 opacity-15 bg-line-grid"
              aria-hidden="true"
            />
          )}
          <div className="relative mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className={resolvedVisualType === "none" ? "lg:col-span-12 max-w-3xl" : "lg:col-span-6"}>
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider"
                  style={{ backgroundColor: theme.eyebrowBg, color: theme.eyebrowText, borderColor: theme.eyebrowBorder }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.eyebrowDot }} />
                  {hero.eyebrow || "Kaizen HRMS Module"}
                </div>

                <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">{module.name}</h1>

                {effectiveHeroSubtitle && (
                  <p className="mt-2 text-xl font-semibold text-teal-200 sm:text-2xl">{effectiveHeroSubtitle}</p>
                )}

                {effectiveHeroIntroHtml ? (
                  <div className={`mt-5 text-base text-white/90 sm:text-[17px] [&_strong]:text-white [&_a]:text-yellow-300 ${RICH_HTML_CLASSES}`} dangerouslySetInnerHTML={{ __html: effectiveHeroIntroHtml }} />
                ) : effectiveHeroIntroText ? (
                  <p className="mt-5 text-base leading-relaxed text-white/90 sm:text-[17px]">{effectiveHeroIntroText}</p>
                ) : null}

                {hero.secondaryText && (
                  <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">{hero.secondaryText}</p>
                )}

                {(hero.primaryCtaLabel || hero.secondaryCtaLabel) && (
                  <div className="mt-7 flex flex-wrap gap-3">
                    {hero.primaryCtaLabel && (
                      <Link href={sanitizeHref(hero.primaryCtaHref || "/company/contact-us")} className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-6 py-3 text-sm font-bold text-slate-900 shadow-md transition hover:-translate-y-0.5 hover:bg-yellow-300">
                        <span>{hero.primaryCtaLabel}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                    {hero.secondaryCtaLabel && (
                      <Link href={sanitizeHref(hero.secondaryCtaHref || "/hrms/personnel-hub")} className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20">
                        {hero.secondaryCtaLabel}
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {resolvedVisualType !== "none" && (
                <div className="lg:col-span-6">
                  <HeroVisualCard visualType={resolvedVisualType} hero={hero} moduleSlug={module.slug} moduleName={module.name} moduleImageSrc={module.image_src} theme={theme} />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Main Enterprise Blueprint Section */}
      <section
        id={`${module.slug}-overview`}
        className={`relative overflow-hidden ${isBrandGradientHero ? "py-14 lg:py-20" : sectionPadding}`}
        style={
          shouldPaintSectionGradient
            ? { backgroundImage: `linear-gradient(to bottom, ${theme.bgFrom}, ${theme.bgVia}, ${theme.bgTo})` }
            : undefined
        }
      >
        {shouldPaintDots && (
          <div className="pointer-events-none absolute inset-0 opacity-45 bg-dot-grid" aria-hidden="true" />
        )}
        {isPreview && theme.backdropPattern === "grid" && (
          <div className="pointer-events-none absolute inset-0 opacity-35 bg-line-grid" aria-hidden="true" />
        )}

        <div className={`relative mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 ${spacingGap}`}>
          {!isBrandGradientHero && (
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className={theme.heroStyle === "minimal" || resolvedVisualType === "none" ? "lg:col-span-12 max-w-3xl" : "lg:col-span-6"}>
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider"
                  style={{
                    backgroundColor: heroEyebrowStyle.bg,
                    color: heroEyebrowStyle.text,
                    borderColor: heroEyebrowStyle.border,
                  }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: heroEyebrowStyle.dot }} />
                  {hero.eyebrow || "Kaizen HRMS Module"}
                </div>

                <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl" style={{ color: theme.headingColor }}>
                  {module.name}
                </h1>

                {effectiveHeroSubtitle && (
                  <p className="mt-2 text-xl font-semibold sm:text-2xl" style={{ color: theme.accentColor }}>
                    {effectiveHeroSubtitle}
                  </p>
                )}

                {effectiveHeroIntroHtml ? (
                  <div className={`mt-5 text-base sm:text-[17px] ${RICH_HTML_CLASSES}`} style={{ color: theme.bodyTextColor }} dangerouslySetInnerHTML={{ __html: effectiveHeroIntroHtml }} />
                ) : effectiveHeroIntroText ? (
                  <p className="mt-5 text-base leading-relaxed sm:text-[17px]" style={{ color: theme.bodyTextColor }}>
                    {effectiveHeroIntroText}
                  </p>
                ) : null}

                {hero.secondaryText && (
                  <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: theme.bodyTextColor }}>
                    {hero.secondaryText}
                  </p>
                )}

                {(hero.primaryCtaLabel || hero.secondaryCtaLabel) && (
                  <div className="mt-7 flex flex-wrap gap-3">
                    {hero.primaryCtaLabel && (
                      <ActionButton label={hero.primaryCtaLabel} href={hero.primaryCtaHref || "/company/contact-us"} primary accentColor={theme.accentColor} />
                    )}
                    {hero.secondaryCtaLabel && (
                      <ActionButton label={hero.secondaryCtaLabel} href={hero.secondaryCtaHref || "/hrms/personnel-hub"} accentColor={theme.accentColor} />
                    )}
                  </div>
                )}
              </div>

              {theme.heroStyle !== "minimal" && resolvedVisualType !== "none" && (
                <div className="lg:col-span-6">
                  <HeroVisualCard visualType={resolvedVisualType} hero={hero} moduleSlug={module.slug} moduleName={module.name} moduleImageSrc={module.image_src} theme={theme} />
                </div>
              )}
            </div>
          )}

          {chunks.map((chunk, cIdx) => {
            if (chunk.kind === "legacy_grid") {
              const autoCards: CapabilityCardItem[] = chunk.items.map((item, i) => ({
                id: item.id || `auto-card-${cIdx}-${i}`,
                icon: ROTATING_BLUEPRINT_ICONS[i % ROTATING_BLUEPRINT_ICONS.length],
                accent: ROTATING_BLUEPRINT_ACCENTS[i % ROTATING_BLUEPRINT_ACCENTS.length],
                title: item.title,
                description: item.description,
                richHtml: item.config?.richHtml,
                bullets: [],
              }));

              return (
                <div key={`legacy-grid-${cIdx}`}>
                  <CapabilityCardsGrid cards={autoCards} columns={2} headingColor={theme.headingColor} cardRadius={theme.cardRadius} />
                </div>
              );
            }

            return (
              <StructuredSectionBlock key={chunk.item.id || `sec-${cIdx}`} section={chunk.item} theme={theme} moduleName={module.name} />
            );
          })}

          {!hasExplicitClosingBanner && module.outro_text && (
            <ClosingBannerBlock
              eyebrow="Built for Enterprise Confidence"
              description={module.outro_text}
              pills={theme.defaultTrustPills}
              bgColor={theme.closingBannerBg}
              eyebrowColor={theme.closingBannerEyebrow}
              textColor={theme.closingBannerText}
              cardRadius={theme.cardRadius}
            />
          )}
        </div>
      </section>

      {/* ALWAYS KEEP: "One System. Infinite HR Possibilities" at the bottom */}
      {theme.showRelatedModules !== false && relatedModules.length > 0 && (
        <RelatedModulesSection modules={relatedModules} />
      )}
    </div>
  );
}

function HeroVisualCard({
  visualType,
  hero,
  moduleSlug,
  moduleName,
  moduleImageSrc,
  theme,
}: {
  visualType: "diagram" | "image" | "video";
  hero: HrmsHeroConfig;
  moduleSlug: string;
  moduleName: string;
  moduleImageSrc: string;
  theme: HrmsTemplateTheme;
}) {
  const fallbackDiagram =
    moduleSlug === "personnel-hub"
      ? { ...DEFAULT_HUB_SPOKE_DIAGRAM, primaryColor: theme.headingColor }
      : { ...createNeutralDiagramConfig(moduleName), primaryColor: theme.headingColor };

  if (visualType === "diagram") {
    const diagramConfig = hero.diagram
      ? { ...hero.diagram, primaryColor: hero.diagram.primaryColor || theme.headingColor }
      : fallbackDiagram;
    return <ArchitectureBlueprintDiagram config={diagramConfig} fallbackTitle={moduleName} />;
  }

  const mediaUrl = (hero.mediaSrc || moduleImageSrc || "").trim();
  if (!mediaUrl) {
    return <ArchitectureBlueprintDiagram config={fallbackDiagram} fallbackTitle={moduleName} />;
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {hero.visualCardTitle || "Module Overview"}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {hero.visualCardStatus || "Single Source of Truth"}
        </span>
      </div>
      <MediaFrame type={visualType === "video" ? "video" : "image"} src={mediaUrl} alt={hero.mediaAlt || moduleName} aspectClass="aspect-[16/10]" />
    </div>
  );
}

function StructuredSectionBlock({
  section,
  theme,
  moduleName,
}: {
  section: HrmsStructuredSection;
  theme: HrmsTemplateTheme;
  moduleName: string;
}) {
  const cfg = section.config || {};
  const cardBgStyle: React.CSSProperties | undefined = cfg.customGradient
    ? { backgroundImage: cfg.customGradient }
    : cfg.customBg
      ? { backgroundColor: sanitizeCssColor(cfg.customBg, "#FFFFFF") }
      : undefined;

  switch (section.section_type) {
    case "capability_grid": {
      const cards = Array.isArray(cfg.cards) ? cfg.cards : [];
      return (
        <div style={cardBgStyle} className={cardBgStyle ? "rounded-2xl p-6 sm:p-8" : ""}>
          {(section.title || section.subtitle || cfg.eyebrow) && (
            <div className="mb-8 max-w-3xl">
              {cfg.eyebrow && (
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accentColor }}>
                  {cfg.eyebrow}
                </p>
              )}
              {section.title && (
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: theme.headingColor }}>
                  {section.title}
                </h2>
              )}
              {section.subtitle && (
                <p className="mt-2 text-base leading-relaxed" style={{ color: theme.bodyTextColor }}>
                  {section.subtitle}
                </p>
              )}
            </div>
          )}
          <CapabilityCardsGrid cards={cards} columns={cfg.columns || 2} headingColor={theme.headingColor} cardRadius={theme.cardRadius} />
        </div>
      );
    }

    case "architecture_diagram":
      return (
        <div className="space-y-4">
          {(section.title || section.subtitle) && (
            <div className="max-w-3xl">
              {section.title && (
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: theme.headingColor }}>
                  {section.title}
                </h2>
              )}
              {section.subtitle && (
                <p className="mt-2 text-base" style={{ color: theme.bodyTextColor }}>
                  {section.subtitle}
                </p>
              )}
            </div>
          )}
          <ArchitectureBlueprintDiagram config={cfg.diagram} fallbackTitle={moduleName} />
        </div>
      );

    case "stats_strip": {
      const stats = Array.isArray(cfg.stats) ? cfg.stats : [];
      if (stats.length === 0) return null;
      return (
        <div className="space-y-5">
          {section.title && (
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: theme.headingColor }}>
              {section.title}
            </h2>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((st, idx) => (
              <div key={st.id || idx} style={{ borderRadius: `${theme.cardRadius}px` }} className="border border-slate-200/90 bg-white p-6 shadow-sm">
                <p className="text-3xl font-extrabold tracking-tight" style={{ color: theme.accentColor }}>
                  {st.value}
                </p>
                <p className="mt-1.5 text-sm leading-snug text-slate-600">{st.label}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "closing_banner":
      return (
        <ClosingBannerBlock
          eyebrow={cfg.eyebrow || section.title || "Built for Enterprise Confidence"}
          title={section.subtitle || undefined}
          description={section.description}
          richHtml={cfg.richHtml}
          pills={Array.isArray(cfg.pills) ? cfg.pills : theme.defaultTrustPills}
          ctaLabel={cfg.ctaLabel}
          ctaHref={cfg.ctaHref}
          secondaryCtaLabel={cfg.secondaryCtaLabel}
          secondaryCtaHref={cfg.secondaryCtaHref}
          bgColor={cfg.bannerBg || theme.closingBannerBg}
          eyebrowColor={cfg.bannerEyebrowColor || theme.closingBannerEyebrow}
          textColor={theme.closingBannerText}
          cardRadius={theme.cardRadius}
        />
      );

    case "faq": {
      const faqs = Array.isArray(cfg.faqs) ? cfg.faqs : [];
      if (faqs.length === 0) return null;
      return (
        <div style={{ borderRadius: `${theme.cardRadius}px` }} className="border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          {section.title && (
            <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: theme.headingColor }}>
              {section.title}
            </h2>
          )}
          {section.subtitle && <p className="mt-1.5 text-sm text-slate-600">{section.subtitle}</p>}
          <div className="mt-6 divide-y divide-slate-200">
            {faqs.map((faq, idx) => (
              <details key={faq.id || idx} className="group py-4 first:pt-0 last:pb-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                  <span>{faq.question}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <div className={`mt-3 text-sm text-slate-600 ${RICH_HTML_CLASSES}`} dangerouslySetInnerHTML={{ __html: sanitizeHrmsRichHtml(faq.answerHtml) }} />
              </details>
            ))}
          </div>
        </div>
      );
    }

    case "rich_text":
      return (
        <div style={{ borderRadius: `${theme.cardRadius}px`, ...cardBgStyle }} className="border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          {cfg.eyebrow && (
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accentColor }}>
              {cfg.eyebrow}
            </p>
          )}
          {section.title && (
            <h2 className="mt-1 text-2xl font-bold tracking-tight" style={{ color: theme.headingColor }}>
              {section.title}
            </h2>
          )}
          {section.subtitle && <p className="mt-1.5 text-base font-medium text-slate-600">{section.subtitle}</p>}
          {cfg.richHtml ? (
            <div className={`mt-4 text-sm text-slate-700 sm:text-base overflow-x-auto ${RICH_HTML_CLASSES}`} dangerouslySetInnerHTML={{ __html: sanitizeHrmsRichHtml(cfg.richHtml) }} />
          ) : section.description ? (
            <p className="mt-4 text-sm leading-relaxed text-slate-700 sm:text-base whitespace-pre-line">{section.description}</p>
          ) : null}
        </div>
      );

    case "feature":
    default: {
      const hasMedia = section.media_type !== "none" && Boolean(section.media_src);
      const isSide = hasMedia && (section.layout === "left-media" || section.layout === "right-media");
      const isCentered = section.layout === "center" || section.layout === "full-width";

      const textCol = (
        <div className={isCentered && !isSide ? "mx-auto max-w-3xl text-center" : ""}>
          {cfg.eyebrow && (
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accentColor }}>
              {cfg.eyebrow}
            </p>
          )}
          {section.title && (
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: theme.headingColor }}>
              {section.title}
            </h2>
          )}
          {section.subtitle && (
            <p className="mt-1.5 text-base font-semibold" style={{ color: theme.accentColor }}>
              {section.subtitle}
            </p>
          )}
          {cfg.richHtml ? (
            <div className={`mt-3 text-sm sm:text-base overflow-x-auto ${RICH_HTML_CLASSES}`} style={{ color: theme.bodyTextColor }} dangerouslySetInnerHTML={{ __html: sanitizeHrmsRichHtml(cfg.richHtml) }} />
          ) : section.description ? (
            <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: theme.bodyTextColor }}>
              {section.description}
            </p>
          ) : null}
          {cfg.ctaLabel && (
            <div className={`mt-5 ${isCentered && !isSide ? "flex justify-center" : ""}`}>
              <ActionButton label={cfg.ctaLabel} href={cfg.ctaHref || "/company/contact-us"} primary accentColor={theme.accentColor} />
            </div>
          )}
        </div>
      );

      return (
        <div style={{ borderRadius: `${theme.cardRadius}px`, ...cardBgStyle }} className="border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          {isSide ? (
            <div className={`flex flex-col items-center gap-8 lg:gap-10 ${section.layout === "right-media" ? "lg:flex-row-reverse" : "lg:flex-row"}`}>
              <div className="w-full lg:w-1/2">
                <MediaFrame type={section.media_type === "video" ? "video" : "image"} src={section.media_src} alt={section.media_alt || section.title} aspectClass="aspect-[4/3]" />
              </div>
              <div className="w-full lg:w-1/2">{textCol}</div>
            </div>
          ) : (
            <div className="space-y-6">
              {hasMedia && (
                <div className={section.layout === "full-width" ? "w-full" : "mx-auto max-w-4xl"}>
                  <MediaFrame type={section.media_type === "video" ? "video" : "image"} src={section.media_src} alt={section.media_alt || section.title} aspectClass={section.layout === "full-width" ? "aspect-[21/9]" : "aspect-video"} />
                </div>
              )}
              {textCol}
            </div>
          )}
        </div>
      );
    }
  }
}

function ClassicOrRichBand({
  section,
  index,
  theme,
  isPreview = false,
}: {
  section: HrmsStructuredSection;
  index: number;
  theme: HrmsTemplateTheme;
  isPreview?: boolean;
}) {
  if (section.section_type !== "feature") {
    return (
      <div className={isPreview ? "bg-slate-50/70 py-12" : "py-12"}>
        <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8">
          <StructuredSectionBlock section={section} theme={theme} moduleName="" />
        </div>
      </div>
    );
  }

  const cfg = section.config || {};
  const hasMedia = section.media_type !== "none" && Boolean(section.media_src);
  const bgStyle: React.CSSProperties | undefined = !isPreview
    ? undefined
    : cfg.customGradient
      ? { backgroundImage: cfg.customGradient }
      : cfg.customBg
        ? { backgroundColor: sanitizeCssColor(cfg.customBg, "#FFFFFF") }
        : undefined;

  const isCentered = section.layout === "center" || section.layout === "full-width";
  const padClass =
    index === 0
      ? hasMedia
        ? "pt-8 pb-12 md:pt-10 md:pb-16"
        : "pt-6 pb-10 md:pt-8 md:pb-14"
      : hasMedia
        ? "py-12 md:py-16"
        : "py-10 md:py-14";

  const copy = (
    <div className={isCentered ? "mx-auto max-w-3xl text-center" : ""}>
      {section.title && (
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-balance mb-3" style={{ color: theme.headingColor }}>
          {section.title}
        </h2>
      )}
      {section.subtitle && (
        <p className="mb-3 text-base font-semibold" style={{ color: theme.accentColor }}>
          {section.subtitle}
        </p>
      )}
      {cfg.richHtml ? (
        <div className={`text-base md:text-lg text-gray-600 ${RICH_HTML_CLASSES}`} dangerouslySetInnerHTML={{ __html: sanitizeHrmsRichHtml(cfg.richHtml) }} />
      ) : section.description ? (
        <p className="text-base md:text-lg text-gray-600 leading-7 text-balance">{section.description}</p>
      ) : null}
    </div>
  );

  return (
    <div
      style={bgStyle}
      className={`${!isPreview ? "" : bgStyle ? "" : section.bg_color || "bg-white"} ${index === 0 ? "" : "border-t border-slate-100/80"}`}
    >
      <Container className={padClass}>
        {hasMedia && (section.layout === "left-media" || section.layout === "right-media") ? (
          <div className={`flex flex-col items-center gap-8 lg:gap-12 ${section.layout === "right-media" ? "lg:flex-row-reverse" : "lg:flex-row"}`}>
            <div className="w-full flex-1">
              <MediaFrame type={section.media_type === "video" ? "video" : "image"} src={section.media_src} alt={section.media_alt || section.title} aspectClass="aspect-[4/3]" />
            </div>
            <div className="w-full flex-1">{copy}</div>
          </div>
        ) : (
          <div className="space-y-6">
            {hasMedia && (
              <div className={section.layout === "full-width" ? "w-full" : "mx-auto max-w-4xl"}>
                <MediaFrame type={section.media_type === "video" ? "video" : "image"} src={section.media_src} alt={section.media_alt || section.title} aspectClass={section.layout === "full-width" ? "aspect-[21/9]" : "aspect-video"} />
              </div>
            )}
            {copy}
          </div>
        )}
      </Container>
    </div>
  );
}

/** Full public page shell wrapping Navbar + HrmsTemplateContent + Footer. */
export default function HrmsTemplateRenderer(props: HrmsPageContentProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow">
        <HrmsTemplateContent {...props} />
      </main>
      <Footer />
    </div>
  );
}
