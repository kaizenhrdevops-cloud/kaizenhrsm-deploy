// src/components/page-builder/FreeformCanvasWorkspace.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { Editor } from "@tiptap/react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Award,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Grid,
  Heading,
  Image as ImageIcon,
  Layers,
  Lock,
  Magnet,
  Minus,
  Monitor,
  MousePointerClick,
  Plus,
  Redo2,
  Smartphone,
  Sparkles,
  Square,
  Star,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Wand2,
  X,
  Youtube,
} from "lucide-react";
import {
  autoLayoutSectionMobile,
  type Breakpoint,
  type CanvasElement,
  type DynamicTokenContext,
  type ElementFrame,
  type FontFamilyKey,
  type FreeformDocument,
  type FreeformSection,
} from "@/data/about-us-defaults";
import {
  createFreeformSectionPreset,
  type FreeformSectionPresetKind,
} from "@/lib/hrms-template-schema";
import type { PublicSettings } from "@/lib/public-settings";
import type { PublicNavItem } from "@/data/navbar-defaults";
import { SettingsProvider } from "@/components/layout/SettingsProvider";
import { NavProvider, useNavItems } from "@/components/layout/NavProvider";
import Footer from "@/components/layout/Footer";
import RelatedModulesSection from "@/components/sections/RelatedModulesSection";
import FreeformPageRenderer from "@/components/page-builder/FreeformPageRenderer";
import CanvasStage from "@/app/admin/about-us/components/CanvasStage";
import InspectorPanel from "@/app/admin/about-us/components/InspectorPanel";
import WordTextRibbon from "@/app/admin/about-us/components/WordTextRibbon";
import type { RelatedModuleCard } from "@/lib/hrms-public";

const MAX_HISTORY = 40;

type NewElementKind =
  | "heading" | "paragraph" | "image" | "stat" | "callout"
  | "button" | "shape" | "divider" | "icon" | "video";

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createCanvasElement(kind: NewElementKind, nextZ: number): CanvasElement {
  const id = makeId("el");
  switch (kind) {
    case "heading":
      return {
        id, name: "Heading", type: "text", zIndex: nextZ,
        desktop: { x: 100, y: 60, w: 540, h: 64 },
        mobile: { x: 20, y: 40, w: 350, h: 52 },
        props: {
          tag: "h2", fontFamily: "inter", textStyle: "plain",
          content: "New Section Heading", fontSize: 34, mobileFontSize: 26,
          fontWeight: "800", lineHeight: 1.2, textAlign: "left", color: "#0F2544",
        },
      };
    case "paragraph":
      return {
        id, name: "Paragraph", type: "text", zIndex: nextZ,
        desktop: { x: 100, y: 140, w: 560, h: 110 },
        mobile: { x: 20, y: 100, w: 350, h: 130 },
        props: {
          tag: "p", fontFamily: "inter", textStyle: "plain",
          content: "Double-click to edit with rich formatting, lists, links, and tables.",
          fontSize: 16, mobileFontSize: 15, fontWeight: "400",
          lineHeight: 1.7, textAlign: "left", color: "#334155",
        },
      };
    case "image":
      return {
        id, name: "Image", type: "image", zIndex: nextZ,
        desktop: { x: 140, y: 80, w: 460, h: 300 },
        mobile: { x: 20, y: 60, w: 350, h: 220 },
        props: {
          src: "", alt: "HRMS visual", shape: "rounded", objectFit: "cover",
          objectPosition: "center", borderRadius: 16, borderWidth: 0,
          borderColor: "#FFFFFF", backgroundColor: "transparent", shadow: "md",
        },
      };
    case "stat":
      return {
        id, name: "Stat Card", type: "stat", zIndex: nextZ,
        desktop: { x: 120, y: 90, w: 300, h: 120 },
        mobile: { x: 20, y: 80, w: 350, h: 116 },
        props: {
          value: "100%", label: "Malaysian statutory compliance",
          valueColor: "#1D4ED8", labelColor: "#475569",
          backgroundColor: "#FFFFFF", borderColor: "#E2E8F0",
          borderRadius: 16, textAlign: "left", shadow: "sm",
        },
      };
    case "callout":
      return {
        id, name: "Capability Card", type: "callout", zIndex: nextZ,
        desktop: { x: 120, y: 90, w: 540, h: 144 },
        mobile: { x: 20, y: 80, w: 350, h: 168 },
        props: {
          icon: "Users", title: "Capability Highlight",
          text: "Describe a key HRMS capability or compliance benefit here.",
          accentColor: "#1D4ED8", backgroundColor: "#FFFFFF",
          borderColor: "#E2E8F0", textColor: "#0F2544", borderRadius: 16,
        },
      };
    case "button":
      return {
        id, name: "CTA Button", type: "button", zIndex: nextZ,
        desktop: { x: 140, y: 120, w: 204, h: 48 },
        mobile: { x: 93, y: 100, w: 204, h: 48 },
        props: {
          label: "Request a Demo", href: "/company/contact-us",
          openInNewTab: false, variant: "solid", hoverEffect: "lift",
          showArrow: true, shadow: "md", backgroundColor: "#0F2544",
          textColor: "#FFFFFF", borderColor: "#0F2544", borderRadius: 999,
          fontSize: 15,
        },
      };
    case "shape":
      return {
        id, name: "Box / Shape", type: "shape", zIndex: Math.max(1, nextZ - 1),
        desktop: { x: 120, y: 80, w: 380, h: 200 },
        mobile: { x: 20, y: 80, w: 350, h: 160 },
        props: {
          shapeKind: "rectangle", backgroundColor: "#FFFFFF",
          borderColor: "#CBD5E1", borderWidth: 1, borderRadius: 20,
          backdropBlur: false, shadow: "sm",
        },
      };
    case "divider":
      return {
        id, name: "Divider Line", type: "shape", zIndex: nextZ,
        desktop: { x: 70, y: 120, w: 1060, h: 24 },
        mobile: { x: 20, y: 100, w: 350, h: 24 },
        props: {
          shapeKind: "divider", backgroundColor: "#CBD5E1",
          borderColor: "#CBD5E1", borderWidth: 2, borderRadius: 4, shadow: "none",
        },
      };
    case "icon":
      return {
        id, name: "Icon Badge", type: "icon", zIndex: nextZ,
        desktop: { x: 160, y: 100, w: 56, h: 56 },
        mobile: { x: 20, y: 80, w: 52, h: 52 },
        props: {
          icon: "Sparkles", iconSize: 26, strokeWidth: 2, color: "#1D4ED8",
          containerShape: "rounded", backgroundColor: "#EFF6FF",
          borderColor: "#BFDBFE", borderWidth: 1, shadow: "none",
        },
      };
    case "video":
      return {
        id, name: "YouTube Video", type: "video", zIndex: nextZ,
        desktop: { x: 220, y: 80, w: 640, h: 360 },
        mobile: { x: 20, y: 60, w: 350, h: 200 },
        props: { url: "", borderRadius: 16, shadow: "lg" },
      };
  }
}

function FreeformPreviewDialog({
  isOpen,
  onClose,
  title,
  doc,
  tokenCtx,
  relatedModules,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  doc: FreeformDocument;
  tokenCtx: DynamicTokenContext;
  relatedModules?: RelatedModuleCard[];
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const navItems = useNavItems();
  if (!isOpen) return null;

  const widthCls =
    device === "desktop"
      ? "w-full max-w-[1440px]"
      : device === "tablet"
        ? "w-[820px] max-w-full"
        : "w-[390px] max-w-full";

  return (
    <div className="fixed inset-0 z-[9990] bg-slate-950/85 backdrop-blur-sm flex flex-col">
      <div className="h-14 px-5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white shrink-0">
        <span className="text-sm font-semibold">{title}</span>
        <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
          {([
            { id: "desktop", icon: Monitor, label: "Desktop" },
            { id: "tablet", icon: Tablet, label: "Tablet" },
            { id: "mobile", icon: Smartphone, label: "Mobile" },
          ] as const).map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setDevice(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                device === id ? "bg-blue-600 text-white" : "text-slate-300 hover:text-white"
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer">
          <X size={15} /> Close
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center">
        <div className={`${widthCls} bg-white rounded-xl shadow-2xl overflow-y-auto overflow-x-hidden border border-slate-700`}>
          <div className="h-20 px-6 bg-white border-b border-slate-100 flex items-center justify-between">
            <span className="text-3xl font-bold text-[#008080] tracking-tight">kaizen</span>
            {device !== "mobile" && (
              <div className="flex items-center gap-5 text-xs font-semibold text-slate-600">
                {navItems.map((item) => (<span key={item.key}>{item.label}</span>))}
              </div>
            )}
            <span className="px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-yellow-400 to-yellow-500 text-slate-900">Contact Us</span>
          </div>

          <FreeformPageRenderer doc={doc} tokenCtx={tokenCtx} forcedBreakpoint={device === "mobile" ? "mobile" : "desktop"} />

          {relatedModules && relatedModules.length > 0 && (
            <div className="pointer-events-none select-none">
              <RelatedModulesSection modules={relatedModules} />
            </div>
          )}
          <div className="pointer-events-none select-none">
            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable WYSIWYG Freeform Canvas workspace powered by the same core
 * components as About Us Studio (CanvasStage, InspectorPanel, WordTextRibbon).
 */
export default function FreeformCanvasWorkspace({
  doc,
  onChange,
  tokenCtx,
  publicSettings,
  publicNavItems,
  uploadDir = "public/hrms-canvas",
  previewTitle = "Live Freeform Preview",
  relatedModules,
  heightClass = "h-[78vh] min-h-[640px]",
  resetKey,
}: {
  doc: FreeformDocument;
  onChange: (nextDoc: FreeformDocument) => void;
  tokenCtx: DynamicTokenContext;
  publicSettings: PublicSettings;
  publicNavItems: PublicNavItem[];
  uploadDir?: string;
  previewTitle?: string;
  relatedModules?: RelatedModuleCard[];
  heightClass?: string;
  resetKey?: string | number;
}) {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>("desktop");
  const [zoomMode, setZoomMode] = useState<"fit" | number>("fit");
  const [stageWrapWidth, setStageWrapWidth] = useState(820);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [leftTab, setLeftTab] = useState<"elements" | "layers">("elements");
  const [showPreview, setShowPreview] = useState(false);

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(doc.sections[0]?.id ?? null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [activeTextEditor, setActiveTextEditor] = useState<Editor | null>(null);

  const historyRef = useRef<FreeformDocument[]>([structuredClone(doc)]);
  const historyIndexRef = useRef(0);
  const [, setHistoryTick] = useState(0);

  const docRef = useRef(doc);
  docRef.current = doc;

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 120) setStageWrapWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (resetKey === undefined) return;
    historyRef.current = [structuredClone(docRef.current)];
    historyIndexRef.current = 0;
    setSelectedSectionId(docRef.current.sections[0]?.id ?? null);
    setSelectedElementId(null);
    setEditingElementId(null);
    setActiveTextEditor(null);
    setHistoryTick((t) => t + 1);
  }, [resetKey]);

  const stageTargetWidth = breakpoint === "desktop" ? 1200 : 390;
  const zoom =
    zoomMode === "fit"
      ? Number(
          Math.min(1, Math.max(0.4, (stageWrapWidth - 64) / stageTargetWidth)).toFixed(2)
        )
      : zoomMode;

  const pushHistory = useCallback((snapshot: FreeformDocument) => {
    const sliced = historyRef.current.slice(0, historyIndexRef.current + 1);
    sliced.push(structuredClone(snapshot));
    if (sliced.length > MAX_HISTORY) sliced.shift();
    historyRef.current = sliced;
    historyIndexRef.current = sliced.length - 1;
    setHistoryTick((t) => t + 1);
  }, []);

  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    onChange(structuredClone(historyRef.current[historyIndexRef.current]));
    setEditingElementId(null);
    setHistoryTick((t) => t + 1);
  }, [onChange]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    onChange(structuredClone(historyRef.current[historyIndexRef.current]));
    setEditingElementId(null);
    setHistoryTick((t) => t + 1);
  }, [onChange]);

  const mutateDoc = useCallback(
    (updater: (prev: FreeformDocument) => FreeformDocument, recordHistory = true) => {
      const next = updater(docRef.current);
      if (recordHistory) pushHistory(next);
      onChange(next);
    },
    [onChange, pushHistory]
  );

  const selectedSection = useMemo(
    () => doc.sections.find((s) => s.id === selectedSectionId) ?? doc.sections[0] ?? null,
    [doc.sections, selectedSectionId]
  );

  const selectedElement = useMemo(() => {
    if (!selectedElementId || !selectedSection) return null;
    return selectedSection.elements.find((el) => el.id === selectedElementId) ?? null;
  }, [selectedSection, selectedElementId]);

  const handleUpdateElementFrame = useCallback(
    (sectionId: string, elementId: string, frame: ElementFrame, recordHistory = false) => {
      mutateDoc(
        (prev) => ({
          ...prev,
          sections: prev.sections.map((sec) =>
            sec.id !== sectionId
              ? sec
              : { ...sec, elements: sec.elements.map((el) => (el.id !== elementId ? el : { ...el, [breakpoint]: frame })) }
          ),
        }),
        recordHistory
      );
    },
    [breakpoint, mutateDoc]
  );

  const handleUpdateElement = useCallback(
    (sectionId: string, elementId: string, updater: (el: CanvasElement) => CanvasElement) => {
      mutateDoc(
        (prev) => ({
          ...prev,
          sections: prev.sections.map((sec) =>
            sec.id !== sectionId
              ? sec
              : { ...sec, elements: sec.elements.map((el) => (el.id === elementId ? updater(el) : el)) }
          ),
        }),
        true
      );
    },
    [mutateDoc]
  );

  const handleAddElement = (kind: NewElementKind) => {
    const targetSec = selectedSection ?? doc.sections[0];
    if (!targetSec) {
      toast.error("Add a section first.");
      return;
    }
    const maxZ = targetSec.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const stagger = (targetSec.elements.length % 5) * 24;
    const baseEl = createCanvasElement(kind, maxZ + 1);
    const el: CanvasElement = {
      ...baseEl,
      desktop: {
        ...baseEl.desktop,
        x: Math.min(1100 - baseEl.desktop.w, baseEl.desktop.x + stagger),
        y: Math.min(Math.max(40, targetSec.desktopHeight - baseEl.desktop.h - 16), baseEl.desktop.y + stagger),
      },
      mobile: {
        ...baseEl.mobile,
        y: Math.min(Math.max(24, targetSec.mobileHeight - baseEl.mobile.h - 16), baseEl.mobile.y + stagger),
      },
    };
    mutateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === targetSec.id ? { ...sec, elements: [...sec.elements, el] } : sec
      ),
    }));
    setSelectedSectionId(targetSec.id);
    setSelectedElementId(el.id);
  };

  const handleDuplicateElement = useCallback(
    (sectionId: string, elementId: string) => {
      let clonedId: string | null = null;
      mutateDoc((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const src = sec.elements.find((e) => e.id === elementId);
          if (!src) return sec;
          const maxZ = sec.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
          const copy: CanvasElement = {
            ...structuredClone(src),
            id: makeId("el"),
            name: `${src.name} Copy`,
            zIndex: maxZ + 1,
            locked: false,
            desktop: { ...src.desktop, x: src.desktop.x + 24, y: src.desktop.y + 24 },
            mobile: { ...src.mobile, x: Math.min(20, src.mobile.x), y: src.mobile.y + 24 },
          };
          clonedId = copy.id;
          return { ...sec, elements: [...sec.elements, copy] };
        }),
      }));
      if (clonedId) setSelectedElementId(clonedId);
    },
    [mutateDoc]
  );

  const handleDeleteElement = useCallback(
    (sectionId: string, elementId: string) => {
      mutateDoc((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) =>
          sec.id === sectionId ? { ...sec, elements: sec.elements.filter((el) => el.id !== elementId) } : sec
        ),
      }));
      if (selectedElementId === elementId) setSelectedElementId(null);
      if (editingElementId === elementId) setEditingElementId(null);
    },
    [mutateDoc, selectedElementId, editingElementId]
  );

  const handleMoveElementLayer = useCallback(
    (sectionId: string, elementId: string, dir: "forward" | "backward" | "front" | "back") => {
      mutateDoc((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const sorted = [...sec.elements].sort((a, b) => a.zIndex - b.zIndex);
          const idx = sorted.findIndex((e) => e.id === elementId);
          if (idx === -1) return sec;
          const [item] = sorted.splice(idx, 1);
          if (dir === "front") sorted.push(item);
          else if (dir === "back") sorted.unshift(item);
          else if (dir === "forward") sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
          else sorted.splice(Math.max(0, idx - 1), 0, item);
          const zMap = new Map(sorted.map((e, i) => [e.id, i + 1]));
          return { ...sec, elements: sec.elements.map((e) => ({ ...e, zIndex: zMap.get(e.id) ?? e.zIndex })) };
        }),
      }));
    },
    [mutateDoc]
  );

  const handleAddSection = (preset: FreeformSectionPresetKind) => {
    const newSec: FreeformSection = createFreeformSectionPreset(preset, {
      index: doc.sections.length,
    });
    mutateDoc((prev) => ({ ...prev, sections: [...prev.sections, newSec] }));
    setSelectedSectionId(newSec.id);
    setSelectedElementId(null);
  };

  const handleReorderSection = (sectionId: string, dir: -1 | 1) => {
    mutateDoc((prev) => {
      const idx = prev.sections.findIndex((s) => s.id === sectionId);
      const target = idx + dir;
      if (idx === -1 || target < 0 || target >= prev.sections.length) return prev;
      const next = [...prev.sections];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, sections: next };
    });
  };

  const handleDuplicateSection = (sectionId: string) => {
    const src = doc.sections.find((s) => s.id === sectionId);
    if (!src) return;
    const copy: FreeformSection = {
      ...structuredClone(src),
      id: makeId("sec"),
      name: `${src.name} Copy`,
      elements: src.elements.map((el) => ({ ...el, id: makeId("el") })),
    };
    mutateDoc((prev) => {
      const idx = prev.sections.findIndex((s) => s.id === sectionId);
      const next = [...prev.sections];
      next.splice(idx + 1, 0, copy);
      return { ...prev, sections: next };
    });
    setSelectedSectionId(copy.id);
    setSelectedElementId(null);
  };

  const handleDeleteSection = useCallback(
    (sectionId: string) => {
      const current = docRef.current.sections;
      if (current.length <= 1) {
        toast.error("At least one section is required.");
        return;
      }
      const idx = current.findIndex((s) => s.id === sectionId);
      if (idx === -1) return;
      const fallback = current[idx - 1] ?? current[idx + 1];
      mutateDoc((prev) => ({ ...prev, sections: prev.sections.filter((s) => s.id !== sectionId) }));
      if (selectedSectionId === sectionId) {
        setSelectedSectionId(fallback?.id ?? null);
        setSelectedElementId(null);
        setEditingElementId(null);
      }
    },
    [mutateDoc, selectedSectionId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        editingElementId !== null ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (isTyping || !selectedSection || !selectedElement) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        handleDuplicateElement(selectedSection.id, selectedElement.id);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (!selectedElement.locked) {
          e.preventDefault();
          handleDeleteElement(selectedSection.id, selectedElement.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingElementId, selectedSection, selectedElement, handleUndo, handleRedo, handleDuplicateElement, handleDeleteElement]);

  return (
    <SettingsProvider value={publicSettings}>
      <NavProvider value={publicNavItems}>
        <div className={`${heightClass} flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden shadow-sm`}>
          {/* Canvas Toolbar */}
          <div className="h-12 px-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <button type="button" onClick={() => { setBreakpoint("desktop"); setEditingElementId(null); }} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${breakpoint === "desktop" ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs" : "text-slate-500 hover:text-slate-800 dark:hover:text-white"}`}>
                  <Monitor size={13} /> Desktop
                </button>
                <button type="button" onClick={() => { setBreakpoint("mobile"); setEditingElementId(null); }} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${breakpoint === "mobile" ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs" : "text-slate-500 hover:text-slate-800 dark:hover:text-white"}`}>
                  <Smartphone size={13} /> Mobile
                </button>
              </div>

              {breakpoint === "mobile" && (
                <button
                  type="button"
                  onClick={() => {
                    mutateDoc((prev) => ({ ...prev, sections: prev.sections.map((s) => autoLayoutSectionMobile(s)) }));
                    toast.success("Mobile layout auto-arranged from Desktop.");
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-300 cursor-pointer"
                >
                  <Wand2 size={13} /> Auto-fit Mobile
                </button>
              )}

              <div className="flex items-center gap-0.5">
                <button type="button" disabled={!canUndo} onClick={handleUndo} title="Undo (Ctrl+Z)" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"><Undo2 size={15} /></button>
                <button type="button" disabled={!canRedo} onClick={handleRedo} title="Redo (Ctrl+Shift+Z)" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"><Redo2 size={15} /></button>
              </div>

              <select
                value={String(zoomMode)}
                onChange={(e) => {
                  const val = e.target.value;
                  setZoomMode(val === "fit" ? "fit" : Number(val));
                }}
                aria-label="Canvas zoom"
                className="px-2 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <option value="fit">Fit ({Math.round(zoom * 100)}%)</option>
                <option value="0.5">50%</option>
                <option value="0.65">65%</option>
                <option value="0.75">75%</option>
                <option value="0.9">90%</option>
                <option value="1">100%</option>
              </select>

              <button type="button" onClick={() => setShowGrid((v) => !v)} title="Toggle 20px grid" className={`p-1.5 rounded-lg border cursor-pointer ${showGrid ? "bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-900/30 dark:border-blue-800" : "border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`}><Grid size={15} /></button>
              <button type="button" onClick={() => setSnapEnabled((v) => !v)} title="Toggle magnetic snap guides" className={`p-1.5 rounded-lg border cursor-pointer ${snapEnabled ? "bg-pink-50 border-pink-200 text-pink-600 dark:bg-pink-900/30 dark:border-pink-800" : "border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`}><Magnet size={15} /></button>
            </div>

            <button type="button" onClick={() => setShowPreview(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-white cursor-pointer shrink-0">
              <Eye size={14} /> Preview Canvas
            </button>
          </div>

          {/* 3-Pane Freeform Editor */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
              <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 p-1.5 gap-1">
                <button type="button" onClick={() => setLeftTab("elements")} className={`py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer ${leftTab === "elements" ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}><Plus size={14} /> Add</button>
                <button type="button" onClick={() => setLeftTab("layers")} className={`py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer ${leftTab === "layers" ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}><Layers size={14} /> Layers</button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-4">
                {leftTab === "elements" ? (
                  <>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Insert Element
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { kind: "heading", label: "Heading", icon: Heading },
                          { kind: "paragraph", label: "Paragraph", icon: Type },
                          { kind: "callout", label: "Feature Card", icon: Award },
                          { kind: "stat", label: "Stat Card", icon: BarChart3 },
                          { kind: "image", label: "Image", icon: ImageIcon },
                          { kind: "button", label: "Button CTA", icon: MousePointerClick },
                          { kind: "icon", label: "Icon Badge", icon: Star },
                          { kind: "shape", label: "Shape", icon: Square },
                          { kind: "divider", label: "Divider", icon: Minus },
                          { kind: "video", label: "YouTube", icon: Youtube },
                        ] as const).map(({ kind, label, icon: Icon }) => (
                          <button key={kind} type="button" onClick={() => handleAddElement(kind)} className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-blue-400 hover:bg-blue-50/60 dark:hover:bg-blue-950/30 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer">
                            <Icon size={17} className="text-[#008080]" />
                            <span className="text-[11px] font-semibold">{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Add Section Block
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={() => handleAddSection("hero-split")} className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer text-center">
                          Split Hero
                        </button>
                        <button type="button" onClick={() => handleAddSection("capability-2x2")} className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer text-center">
                          2×2 Cards
                        </button>
                        <button type="button" onClick={() => handleAddSection("stats-row")} className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer text-center">
                          Stats Strip
                        </button>
                        <button type="button" onClick={() => handleAddSection("closing-banner")} className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer text-center">
                          Navy CTA
                        </button>
                      </div>
                      <button type="button" onClick={() => handleAddSection("blank")} className="w-full py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 hover:border-blue-500 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"><Plus size={14} /> Blank White Section</button>
                      <button type="button" onClick={() => handleAddSection("teal-hero")} className="w-full py-2 px-3 rounded-lg border border-dashed border-teal-300 dark:border-teal-700 hover:border-teal-500 text-xs font-semibold text-teal-700 dark:text-teal-300 flex items-center justify-center gap-1.5 cursor-pointer"><Sparkles size={14} /> Brand Gradient Band</button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    {doc.sections.map((sec, sIdx) => {
                      const isSecActive = selectedSectionId === sec.id;
                      const sortedEls = [...sec.elements].sort((a, b) => b.zIndex - a.zIndex);
                      return (
                        <div key={sec.id} className={`rounded-xl border overflow-hidden ${isSecActive ? "border-blue-400 dark:border-blue-600" : "border-slate-200 dark:border-slate-700"}`}>
                          <div onClick={() => { setSelectedSectionId(sec.id); setSelectedElementId(null); }} className={`px-2.5 py-2 flex items-center justify-between gap-1 cursor-pointer ${isSecActive ? "bg-blue-50/90 dark:bg-blue-950/50" : "bg-slate-50 dark:bg-slate-800/70"}`}>
                            <span className="text-xs font-bold text-slate-800 dark:text-white truncate">{sec.name}</span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button type="button" disabled={sIdx === 0} onClick={(e) => { e.stopPropagation(); handleReorderSection(sec.id, -1); }} className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"><ChevronUp size={12} /></button>
                              <button type="button" disabled={sIdx === doc.sections.length - 1} onClick={(e) => { e.stopPropagation(); handleReorderSection(sec.id, 1); }} className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"><ChevronDown size={12} /></button>
                              <button type="button" disabled={doc.sections.length <= 1} onClick={(e) => { e.stopPropagation(); handleDeleteSection(sec.id); }} className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"><Trash2 size={12} /></button>
                            </div>
                          </div>
                          <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {sortedEls.map((el, eIdx) => {
                              const frame = el[breakpoint];
                              const isElActive = selectedElementId === el.id;
                              return (
                                <div key={el.id} onClick={() => { setSelectedSectionId(sec.id); setSelectedElementId(el.id); }} className={`px-2.5 py-2 space-y-1 text-xs cursor-pointer ${isElActive ? "bg-blue-600 text-white" : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"}`}>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`truncate font-medium ${frame.hidden ? "opacity-50 line-through" : ""}`}>{el.name}</span>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      <button type="button" onClick={(e) => { e.stopPropagation(); handleUpdateElement(sec.id, el.id, (it) => ({ ...it, locked: !it.locked })); }} className="p-1 rounded hover:bg-black/10 cursor-pointer">{el.locked ? <Lock size={11} /> : <Unlock size={11} className="opacity-55" />}</button>
                                      <button type="button" onClick={(e) => { e.stopPropagation(); handleUpdateElementFrame(sec.id, el.id, { ...frame, hidden: !frame.hidden }, true); }} className="p-1 rounded hover:bg-black/10 cursor-pointer">{frame.hidden ? <EyeOff size={11} /> : <Eye size={11} />}</button>
                                      <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteElement(sec.id, el.id); }} className="p-1 rounded hover:bg-red-500 cursor-pointer"><Trash2 size={11} /></button>
                                    </div>
                                  </div>
                                  {isElActive && (
                                    <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-between pt-1 border-t border-white/15">
                                      <div className="flex items-center gap-0.5">
                                        <button type="button" disabled={eIdx === 0} onClick={() => handleMoveElementLayer(sec.id, el.id, "front")} className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer"><ArrowUpToLine size={11} /></button>
                                        <button type="button" disabled={eIdx === 0} onClick={() => handleMoveElementLayer(sec.id, el.id, "forward")} className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer"><ArrowUp size={11} /></button>
                                        <button type="button" disabled={eIdx === sortedEls.length - 1} onClick={() => handleMoveElementLayer(sec.id, el.id, "backward")} className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer"><ArrowDown size={11} /></button>
                                        <button type="button" disabled={eIdx === sortedEls.length - 1} onClick={() => handleMoveElementLayer(sec.id, el.id, "back")} className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer"><ArrowDownToLine size={11} /></button>
                                      </div>
                                      <button type="button" onClick={() => handleDuplicateElement(sec.id, el.id)} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[10px] cursor-pointer"><Copy size={10} /> Copy</button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>

            {/* Center Word Ribbon + Canvas Stage */}
            <div ref={stageWrapRef} className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
              {editingElementId && activeTextEditor && selectedSection && selectedElement && selectedElement.type === "text" && (
                <WordTextRibbon
                  editor={activeTextEditor}
                  element={selectedElement}
                  breakpoint={breakpoint}
                  onChangeFontFamily={(fontFamily: FontFamilyKey) => handleUpdateElement(selectedSection.id, selectedElement.id, (el) => (el.type === "text" ? { ...el, props: { ...el.props, fontFamily } } : el))}
                  onChangeFontSize={(size: number) => handleUpdateElement(selectedSection.id, selectedElement.id, (el) => (el.type === "text" ? { ...el, props: breakpoint === "mobile" ? { ...el.props, mobileFontSize: size } : { ...el.props, fontSize: size } } : el))}
                  onDone={() => { setEditingElementId(null); setActiveTextEditor(null); pushHistory(docRef.current); }}
                />
              )}

              <CanvasStage
                doc={doc}
                breakpoint={breakpoint}
                zoom={zoom}
                showGrid={showGrid}
                snapEnabled={snapEnabled}
                tokenCtx={tokenCtx}
                selectedSectionId={selectedSection?.id ?? null}
                selectedElementId={selectedElementId}
                editingElementId={editingElementId}
                onSelectSection={(secId) => { setSelectedSectionId(secId); setSelectedElementId(null); }}
                onSelectElement={(secId, elId) => { setSelectedSectionId(secId); setSelectedElementId(elId); }}
                onStartEditingText={(elId) => setEditingElementId(elId)}
                onStopEditingText={() => setEditingElementId(null)}
                onUpdateElementFrame={(secId, elId, frame) => handleUpdateElementFrame(secId, elId, frame, false)}
                onCommitInteraction={() => pushHistory(docRef.current)}
                onUpdateElementText={(secId, elId, nextContent) => mutateDoc((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id !== secId ? s : { ...s, elements: s.elements.map((e) => (e.id === elId && e.type === "text" ? { ...e, props: { ...e.props, content: nextContent } } : e)) })) }), false)}
                onActiveEditorChange={setActiveTextEditor}
                onUpdateElementRichText={(secId, elId, richHtml, plainText) => mutateDoc((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id !== secId ? s : { ...s, elements: s.elements.map((e) => (e.id === elId && e.type === "text" ? { ...e, props: { ...e.props, richHtml, content: plainText } } : e)) })) }), false)}
                onResizeSectionHeight={(secId, nextH) => mutateDoc((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id !== secId ? s : breakpoint === "desktop" ? { ...s, desktopHeight: nextH } : { ...s, mobileHeight: nextH })) }), false)}
                onReorderSection={handleReorderSection}
                onDuplicateSection={handleDuplicateSection}
                onDeleteSection={handleDeleteSection}
                onDuplicateElement={handleDuplicateElement}
                onDeleteElement={handleDeleteElement}
                onMoveElementLayer={handleMoveElementLayer}
                onToggleLockElement={(secId, elId) => handleUpdateElement(secId, elId, (el) => ({ ...el, locked: !el.locked }))}
              />
            </div>

            {/* Right Inspector */}
            <InspectorPanel
              breakpoint={breakpoint}
              sectionsCount={doc.sections.length}
              selectedSection={selectedSection}
              selectedElement={selectedElement}
              pageBgColor={doc.pageBgColor}
              uploadDir={uploadDir}
              onUpdatePageBgColor={(pageBgColor) => mutateDoc((prev) => ({ ...prev, pageBgColor }))}
              onUpdateSection={(sectionId, patch) => mutateDoc((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)) }))}
              onDeleteSection={handleDeleteSection}
              onDuplicateSection={handleDuplicateSection}
              onUpdateElement={handleUpdateElement}
              onUpdateElementFrame={(secId, elId, frame) => handleUpdateElementFrame(secId, elId, frame, true)}
              onMoveElementLayer={handleMoveElementLayer}
              onDuplicateElement={handleDuplicateElement}
              onDeleteElement={handleDeleteElement}
            />
          </div>

          <FreeformPreviewDialog
            isOpen={showPreview}
            onClose={() => setShowPreview(false)}
            title={previewTitle}
            doc={doc}
            tokenCtx={tokenCtx}
            relatedModules={relatedModules}
          />
        </div>
      </NavProvider>
    </SettingsProvider>
  );
}
