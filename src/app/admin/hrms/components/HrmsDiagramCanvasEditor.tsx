// src/app/admin/hrms/components/HrmsDiagramCanvasEditor.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Box,
  Copy,
  Grid,
  LayoutGrid,
  Minus,
  MousePointer2,
  MoveUpRight,
  Plus,
  Redo2,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { resolveHrmsIcon } from "@/lib/hrms-icons";
import {
  DIAGRAM_CANVAS_WIDTH,
  convertPresetToDiagramCanvas,
  normalizeHubSpokeDiagram,
  resolveDiagramConnectorGeometry,
  type DiagramAnchorSide,
  type DiagramArrowHead,
  type DiagramConnector,
  type DiagramConnectorRoute,
  type DiagramConnectorStyle,
  type DiagramNode,
  type DiagramNodeKind,
  type HubSpokeDiagramConfig,
} from "@/lib/hrms-template-schema";
import HrmsIconPicker from "./HrmsIconPicker";

const NODE_STYLE_PRESETS: {
  id: string;
  label: string;
  swatch: string;
  patch: Partial<DiagramNode>;
}[] = [
  {
    id: "slate",
    label: "Slate White",
    swatch: "#F8FAFC",
    patch: {
      bgColor: "#F8FAFC",
      borderColor: "#E2E8F0",
      textColor: "#0F2544",
      subtitleColor: "#64748B",
      iconBgColor: "#EFF6FF",
      iconColor: "#2563EB",
    },
  },
  {
    id: "navy",
    label: "Enterprise Navy",
    swatch: "#0F2544",
    patch: {
      bgColor: "#0F2544",
      borderColor: "#B4975A",
      textColor: "#FFFFFF",
      subtitleColor: "#DBEAFE",
      iconBgColor: "#1E3A8A",
      iconColor: "#FCD34D",
    },
  },
  {
    id: "blue",
    label: "Cobalt Soft",
    swatch: "#EFF6FF",
    patch: {
      bgColor: "#EFF6FF",
      borderColor: "#93C5FD",
      textColor: "#1E3A8A",
      subtitleColor: "#3B82F6",
      iconBgColor: "#FFFFFF",
      iconColor: "#1D4ED8",
    },
  },
  {
    id: "amber",
    label: "Amber Gold",
    swatch: "#FFFBEB",
    patch: {
      bgColor: "#FFFBEB",
      borderColor: "#FCD34D",
      textColor: "#78350F",
      subtitleColor: "#B45309",
      iconBgColor: "#FFFFFF",
      iconColor: "#D97706",
    },
  },
  {
    id: "emerald",
    label: "Emerald Mint",
    swatch: "#ECFDF5",
    patch: {
      bgColor: "#ECFDF5",
      borderColor: "#6EE7B7",
      textColor: "#064E3B",
      subtitleColor: "#047857",
      iconBgColor: "#FFFFFF",
      iconColor: "#059669",
    },
  },
  {
    id: "teal",
    label: "Kaizen Teal",
    swatch: "#008080",
    patch: {
      bgColor: "#008080",
      borderColor: "#0F766E",
      textColor: "#FFFFFF",
      subtitleColor: "#CCFBF1",
      iconBgColor: "rgba(255,255,255,0.16)",
      iconColor: "#FEF08A",
    },
  },
  {
    id: "rose",
    label: "Rose Coral",
    swatch: "#FFF1F2",
    patch: {
      bgColor: "#FFF1F2",
      borderColor: "#FDA4AF",
      textColor: "#881337",
      subtitleColor: "#BE123C",
      iconBgColor: "#FFFFFF",
      iconColor: "#E11D48",
    },
  },
  {
    id: "clear",
    label: "Transparent",
    swatch: "transparent",
    patch: {
      bgColor: "transparent",
      borderColor: "transparent",
      textColor: "#0F2544",
      subtitleColor: "#64748B",
      iconBgColor: "#EFF6FF",
      iconColor: "#2563EB",
    },
  },
];

const ARROW_COLOR_SWATCHES = [
  "#2563EB",
  "#0F2544",
  "#94A3B8",
  "#D97706",
  "#059669",
  "#DC2626",
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function safeHexForInput(color: string | undefined, fallback = "#0F2544"): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  return /^#[0-9a-f]{6}$/i.test(trimmed) ? trimmed : fallback;
}

function MiniColorControl({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value?: string;
  fallback: string;
  onChange: (val: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
      <span className="truncate">{label}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        {value !== "transparent" && (
          <input
            type="color"
            value={safeHexForInput(value, fallback)}
            onChange={(e) => onChange(e.target.value)}
            className="h-6 w-6 rounded border border-slate-300 dark:border-slate-600 bg-transparent p-0 cursor-pointer"
          />
        )}
        <input
          type="text"
          value={value || fallback}
          onChange={(e) => onChange(e.target.value)}
          className="w-20 px-1.5 py-0.5 text-[10px] font-mono border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
        />
      </div>
    </label>
  );
}

type DragSession =
  | {
      kind: "move-node";
      nodeId: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      moved: boolean;
    }
  | {
      kind: "resize-node";
      nodeId: string;
      edge: "se" | "e" | "s";
      startClientX: number;
      startClientY: number;
      origW: number;
      origH: number;
      moved: boolean;
    }
  | {
      kind: "draw-arrow";
      fromNodeId?: string;
      fromSide: DiagramAnchorSide;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }
  | {
      kind: "drag-conn-endpoint";
      connId: string;
      end: "start" | "finish";
      x: number;
      y: number;
    }
  | {
      kind: "resize-canvas-height";
      startClientY: number;
      origH: number;
    };

export default function HrmsDiagramCanvasEditor({
  value,
  fallbackTitle,
  onChange,
}: {
  value?: Partial<HubSpokeDiagramConfig>;
  fallbackTitle?: string;
  onChange: (next: HubSpokeDiagramConfig) => void;
}) {
  const normalized = useMemo(
    () => normalizeHubSpokeDiagram(value, fallbackTitle),
    [value, fallbackTitle]
  );

  // If existing module was saved as hub-spoke or workflow without canvasNodes yet,
  // hydrate canvas coordinates live for editing without firing false dirty writes on mount.
  const seededCanvas = useMemo(
    () =>
      normalized.diagramType === "canvas" && Array.isArray(normalized.canvasNodes)
        ? {
            canvasHeight: normalized.canvasHeight || 350,
            canvasBgColor: normalized.canvasBgColor || "#FFFFFF",
            showHeader: normalized.showHeader ?? true,
            showFooter: normalized.showFooter ?? true,
            showDotGrid: normalized.showDotGrid ?? false,
            canvasNodes: normalized.canvasNodes,
            canvasConnectors: normalized.canvasConnectors || [],
          }
        : convertPresetToDiagramCanvas(normalized),
    [normalized]
  );

  const canvasHeight = seededCanvas.canvasHeight;
  const canvasBgColor = seededCanvas.canvasBgColor;
  const showHeader = seededCanvas.showHeader;
  const showFooter = seededCanvas.showFooter;
  const showDotGrid = seededCanvas.showDotGrid;
  const nodes = seededCanvas.canvasNodes;
  const connectors = seededCanvas.canvasConnectors;

  const [tool, setTool] = useState<"select" | "arrow">("select");
  const [snapGrid, setSnapGrid] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedConnId, setSelectedConnId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragSession | null>(null);
  const [addingChip, setAddingChip] = useState(false);
  const [newChipText, setNewChipText] = useState("");
  const [stageScale, setStageScale] = useState(1);
  const [cardHeightPx, setCardHeightPx] = useState<number | null>(null);

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const cardInnerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);

  const CARD_OUTER_WIDTH = DIAGRAM_CANVAS_WIDTH + 32;

  const historyRef = useRef<HubSpokeDiagramConfig[]>([]);
  const historyIdxRef = useRef(-1);
  const [, setHistoryTick] = useState(0);

  const latestRef = useRef({ normalized, seededCanvas });
  latestRef.current = { normalized, seededCanvas };

  const pushSnapshot = useCallback((cfg: HubSpokeDiagramConfig) => {
    const sliced = historyRef.current.slice(0, historyIdxRef.current + 1);
    sliced.push(structuredClone(cfg));
    if (sliced.length > 35) sliced.shift();
    historyRef.current = sliced;
    historyIdxRef.current = sliced.length - 1;
    setHistoryTick((t) => t + 1);
  }, []);

  const commitCanvasPatch = useCallback(
    (
      patch: Partial<HubSpokeDiagramConfig>,
      recordHistory = true
    ) => {
      const { normalized: cur, seededCanvas: curCanvas } = latestRef.current;
      if (recordHistory && historyIdxRef.current === -1) {
        pushSnapshot({
          ...cur,
          diagramType: "canvas",
          ...curCanvas,
        });
      }
      const next: HubSpokeDiagramConfig = {
        ...cur,
        diagramType: "canvas",
        canvasHeight: curCanvas.canvasHeight,
        canvasBgColor: curCanvas.canvasBgColor,
        showHeader: curCanvas.showHeader,
        showFooter: curCanvas.showFooter,
        showDotGrid: curCanvas.showDotGrid,
        canvasNodes: curCanvas.canvasNodes,
        canvasConnectors: curCanvas.canvasConnectors,
        ...patch,
      };
      if (recordHistory) pushSnapshot(next);
      onChange(next);
    },
    [onChange, pushSnapshot]
  );

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    onChange(structuredClone(historyRef.current[historyIdxRef.current]));
    setHistoryTick((t) => t + 1);
  }, [onChange]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current += 1;
    onChange(structuredClone(historyRef.current[historyIdxRef.current]));
    setHistoryTick((t) => t + 1);
  }, [onChange]);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 120) {
        setStageScale(Math.min(1, Math.max(0.48, (w - 8) / CARD_OUTER_WIDTH)));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [CARD_OUTER_WIDTH]);

  useEffect(() => {
    const inner = cardInnerRef.current;
    if (!inner || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect?.height;
      if (h && h > 50) setCardHeightPx(Math.ceil(h));
    });
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );
  const selectedConn = useMemo(
    () => connectors.find((c) => c.id === selectedConnId) ?? null,
    [connectors, selectedConnId]
  );

  const snap = (v: number) => (snapGrid ? Math.round(v / 8) * 8 : Math.round(v));

  const toCanvasCoords = useCallback(
    (clientX: number, clientY: number) => {
      const rect = surfaceRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const x = Math.max(0, Math.min(DIAGRAM_CANVAS_WIDTH, (clientX - rect.left) / stageScale));
      const y = Math.max(0, Math.min(canvasHeight, (clientY - rect.top) / stageScale));
      return { x: Math.round(x), y: Math.round(y) };
    },
    [canvasHeight, stageScale]
  );

  const findNodeAtPoint = (x: number, y: number, excludeNodeId?: string) => {
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const n = nodes[i];
      if (n.id === excludeNodeId) continue;
      if (x >= n.x - 10 && x <= n.x + n.w + 10 && y >= n.y - 10 && y <= n.y + n.h + 10) {
        return n;
      }
    }
    return null;
  };

  const detectNearestSide = (node: DiagramNode, x: number, y: number): DiagramAnchorSide => {
    const dTop = Math.abs(y - node.y);
    const dBottom = Math.abs(y - (node.y + node.h));
    const dLeft = Math.abs(x - node.x);
    const dRight = Math.abs(x - (node.x + node.w));
    const m = Math.min(dTop, dBottom, dLeft, dRight);
    if (m === dTop) return "top";
    if (m === dBottom) return "bottom";
    if (m === dLeft) return "left";
    return "right";
  };

  const addNode = (kind: DiagramNodeKind) => {
    const offset = (nodes.length % 5) * 18;
    const base: DiagramNode =
      kind === "hub"
        ? {
            id: makeId("node"),
            kind: "hub",
            x: 110 + offset,
            y: Math.min(canvasHeight - 90, 90 + offset),
            w: 320,
            h: 84,
            badge: "CORE ENGINE",
            title: "Central Hub Block",
            subtitle: "Single source of truth",
            points: [],
            bgColor: normalized.primaryColor || "#0F2544",
            borderColor: normalized.accentGoldColor || "#B4975A",
            textColor: "#FFFFFF",
            subtitleColor: "#DBEAFE",
            iconBgColor: "#1E3A8A",
            iconColor: "#FCD34D",
            borderRadius: 16,
          }
        : kind === "pill"
          ? {
              id: makeId("node"),
              kind: "pill",
              x: 160 + offset,
              y: Math.min(canvasHeight - 50, 120 + offset),
              w: 170,
              h: 40,
              icon: "Zap",
              title: "Workflow Stage",
              bgColor: "#EFF6FF",
              borderColor: "#BFDBFE",
              textColor: "#1E3A8A",
              iconBgColor: "#FFFFFF",
              iconColor: "#2563EB",
              borderRadius: 999,
            }
          : kind === "text"
            ? {
                id: makeId("node"),
                kind: "text",
                x: 80 + offset,
                y: Math.min(canvasHeight - 56, 60 + offset),
                w: 210,
                h: 54,
                title: "Section Label",
                subtitle: "Double-click or edit text in panel",
                points: [],
                bgColor: "transparent",
                borderColor: "transparent",
                textColor: "#0F2544",
                subtitleColor: "#64748B",
                borderRadius: 8,
              }
            : {
                id: makeId("node"),
                kind: "card",
                x: 40 + offset,
                y: Math.min(canvasHeight - 108, 36 + offset),
                w: 230,
                h: 102,
                icon: "Layers",
                title: "New Capability Block",
                subtitle: "Short description",
                points: ["Key highlight point"],
                bgColor: "#F8FAFC",
                borderColor: "#E2E8F0",
                textColor: "#0F2544",
                subtitleColor: "#64748B",
                iconBgColor: "#EFF6FF",
                iconColor: "#2563EB",
                borderRadius: 12,
              };

    commitCanvasPatch({ canvasNodes: [...nodes, base] });
    setSelectedNodeId(base.id);
    setSelectedConnId(null);
    setTool("select");
  };

  const addQuickArrow = () => {
    const conn: DiagramConnector = {
      id: makeId("arrow"),
      x1: 160,
      y1: Math.round(canvasHeight / 2),
      x2: 380,
      y2: Math.round(canvasHeight / 2),
      label: "Sync",
      color: "#2563EB",
      strokeWidth: 2,
      lineStyle: "solid",
      routeStyle: "straight",
      arrowHead: "end",
    };
    commitCanvasPatch({ canvasConnectors: [...connectors, conn] });
    setSelectedConnId(conn.id);
    setSelectedNodeId(null);
    setTool("select");
  };

  const updateNode = (nodeId: string, patch: Partial<DiagramNode>, recordHistory = true) => {
    commitCanvasPatch(
      {
        canvasNodes: nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
      },
      recordHistory
    );
  };

  const duplicateNode = (node: DiagramNode) => {
    const copy: DiagramNode = {
      ...structuredClone(node),
      id: makeId("node"),
      x: Math.min(DIAGRAM_CANVAS_WIDTH - node.w, node.x + 20),
      y: Math.min(canvasHeight - node.h, node.y + 20),
    };
    commitCanvasPatch({ canvasNodes: [...nodes, copy] });
    setSelectedNodeId(copy.id);
  };

  const deleteSelected = useCallback(() => {
    if (selectedNodeId) {
      commitCanvasPatch({
        canvasNodes: nodes.filter((n) => n.id !== selectedNodeId),
        canvasConnectors: connectors.filter(
          (c) => c.fromNodeId !== selectedNodeId && c.toNodeId !== selectedNodeId
        ),
      });
      setSelectedNodeId(null);
      setEditingNodeId(null);
    } else if (selectedConnId) {
      commitCanvasPatch({
        canvasConnectors: connectors.filter((c) => c.id !== selectedConnId),
      });
      setSelectedConnId(null);
    }
  }, [selectedNodeId, selectedConnId, nodes, connectors, commitCanvasPatch]);

  const updateConn = (connId: string, patch: Partial<DiagramConnector>, recordHistory = true) => {
    commitCanvasPatch(
      {
        canvasConnectors: connectors.map((c) => (c.id === connId ? { ...c, ...patch } : c)),
      },
      recordHistory
    );
  };

  const handleLoadPreset = (preset: "hub-spoke" | "workflow" | "blank") => {
    const loaded = convertPresetToDiagramCanvas(normalized, preset);
    commitCanvasPatch({
      ...loaded,
      diagramType: "canvas",
    });
    setSelectedNodeId(null);
    setSelectedConnId(null);
    setEditingNodeId(null);
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const sess = dragRef.current;
      if (!sess) return;

      if (sess.kind === "move-node") {
        const dx = (e.clientX - sess.startClientX) / stageScale;
        const dy = (e.clientY - sess.startClientY) / stageScale;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) sess.moved = true;
        const target = latestRef.current.seededCanvas.canvasNodes.find(
          (n) => n.id === sess.nodeId
        );
        if (!target) return;
        const nx = Math.max(0, Math.min(DIAGRAM_CANVAS_WIDTH - target.w, snap(sess.origX + dx)));
        const ny = Math.max(0, Math.min(canvasHeight - target.h, snap(sess.origY + dy)));
        commitCanvasPatch(
          {
            canvasNodes: latestRef.current.seededCanvas.canvasNodes.map((n) =>
              n.id === sess.nodeId ? { ...n, x: nx, y: ny } : n
            ),
          },
          false
        );
      } else if (sess.kind === "resize-node") {
        const dx = (e.clientX - sess.startClientX) / stageScale;
        const dy = (e.clientY - sess.startClientY) / stageScale;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) sess.moved = true;
        const target = latestRef.current.seededCanvas.canvasNodes.find(
          (n) => n.id === sess.nodeId
        );
        if (!target) return;
        const nextW =
          sess.edge === "s"
            ? target.w
            : Math.max(80, Math.min(DIAGRAM_CANVAS_WIDTH - target.x, snap(sess.origW + dx)));
        const nextH =
          sess.edge === "e"
            ? target.h
            : Math.max(32, Math.min(canvasHeight - target.y, snap(sess.origH + dy)));
        commitCanvasPatch(
          {
            canvasNodes: latestRef.current.seededCanvas.canvasNodes.map((n) =>
              n.id === sess.nodeId ? { ...n, w: nextW, h: nextH } : n
            ),
          },
          false
        );
      } else if (sess.kind === "draw-arrow") {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const nextSess = { ...sess, x2: pt.x, y2: pt.y };
        dragRef.current = nextSess;
        setDragState(nextSess);
      } else if (sess.kind === "drag-conn-endpoint") {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const nextSess = { ...sess, x: pt.x, y: pt.y };
        dragRef.current = nextSess;
        setDragState(nextSess);
      } else if (sess.kind === "resize-canvas-height") {
        const dy = (e.clientY - sess.startClientY) / stageScale;
        const nextH = Math.max(220, Math.min(760, Math.round(sess.origH + dy)));
        commitCanvasPatch({ canvasHeight: nextH }, false);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const sess = dragRef.current;
      if (!sess) return;
      dragRef.current = null;
      setDragState(null);

      const { seededCanvas: curCanvas, normalized: curNorm } = latestRef.current;

      if (sess.kind === "move-node" || sess.kind === "resize-node") {
        if (sess.moved) {
          pushSnapshot({ ...curNorm, diagramType: "canvas", ...curCanvas });
        }
      } else if (sess.kind === "resize-canvas-height") {
        pushSnapshot({ ...curNorm, diagramType: "canvas", ...curCanvas });
      } else if (sess.kind === "draw-arrow") {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const dist = Math.hypot(pt.x - sess.x1, pt.y - sess.y1);
        if (dist < 14) return;
        const hitTarget = findNodeAtPoint(pt.x, pt.y, sess.fromNodeId);
        const newConn: DiagramConnector = {
          id: makeId("arrow"),
          fromNodeId: sess.fromNodeId,
          fromSide: sess.fromNodeId ? sess.fromSide : "auto",
          x1: sess.fromNodeId ? undefined : sess.x1,
          y1: sess.fromNodeId ? undefined : sess.y1,
          toNodeId: hitTarget?.id,
          toSide: hitTarget ? detectNearestSide(hitTarget, pt.x, pt.y) : "auto",
          x2: hitTarget ? undefined : pt.x,
          y2: hitTarget ? undefined : pt.y,
          color: "#2563EB",
          strokeWidth: 2,
          lineStyle: "solid",
          routeStyle: "straight",
          arrowHead: "end",
        };
        commitCanvasPatch({
          canvasConnectors: [...curCanvas.canvasConnectors, newConn],
        });
        setSelectedConnId(newConn.id);
        setSelectedNodeId(null);
        setTool("select");
      } else if (sess.kind === "drag-conn-endpoint") {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const conn = curCanvas.canvasConnectors.find((c) => c.id === sess.connId);
        if (!conn) return;
        const excludeId =
          sess.end === "start" ? conn.toNodeId : conn.fromNodeId;
        const hitTarget = findNodeAtPoint(pt.x, pt.y, excludeId);
        const patch: Partial<DiagramConnector> =
          sess.end === "start"
            ? hitTarget
              ? {
                  fromNodeId: hitTarget.id,
                  fromSide: detectNearestSide(hitTarget, pt.x, pt.y),
                  x1: undefined,
                  y1: undefined,
                }
              : {
                  fromNodeId: undefined,
                  x1: pt.x,
                  y1: pt.y,
                }
            : hitTarget
              ? {
                  toNodeId: hitTarget.id,
                  toSide: detectNearestSide(hitTarget, pt.x, pt.y),
                  x2: undefined,
                  y2: undefined,
                }
              : {
                  toNodeId: undefined,
                  x2: pt.x,
                  y2: pt.y,
                };
        commitCanvasPatch({
          canvasConnectors: curCanvas.canvasConnectors.map((c) =>
            c.id === sess.connId ? { ...c, ...patch } : c
          ),
        });
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isTyping) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedNodeId || selectedConnId) {
          e.preventDefault();
          deleteSelected();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNodeId, selectedConnId, deleteSelected, handleUndo, handleRedo]);

  const startArrowFromPort = (
    e: React.PointerEvent,
    node: DiagramNode,
    side: DiagramAnchorSide
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const x1 =
      side === "left"
        ? node.x
        : side === "right"
          ? node.x + node.w
          : node.x + node.w / 2;
    const y1 =
      side === "top"
        ? node.y
        : side === "bottom"
          ? node.y + node.h
          : node.y + node.h / 2;
    const sess: DragSession = {
      kind: "draw-arrow",
      fromNodeId: node.id,
      fromSide: side,
      x1,
      y1,
      x2: x1,
      y2: y1,
    };
    dragRef.current = sess;
    setDragState(sess);
  };

  const commitNewChip = () => {
    const clean = newChipText.trim();
    if (clean && normalized.downstreamModules.length < 6) {
      commitCanvasPatch({
        downstreamModules: [...normalized.downstreamModules, clean],
      });
    }
    setNewChipText("");
    setAddingChip(false);
  };

  const canUndo = historyIdxRef.current > 0;
  const canRedo = historyIdxRef.current < historyRef.current.length - 1;

  const uniqueColors = useMemo(() => {
    const set = new Set<string>(ARROW_COLOR_SWATCHES);
    for (const c of connectors) {
      if (c.color) set.add(c.color);
    }
    return Array.from(set);
  }, [connectors]);

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/50 p-3.5 sm:p-4">
      {/* Excalidraw / Lucidchart-Style Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setTool("select")}
            title="Select, Drag & Resize"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tool === "select"
                ? "bg-blue-600 text-white"
                : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <MousePointer2 size={13} /> Select
          </button>

          <button
            type="button"
            onClick={() => setTool((t) => (t === "arrow" ? "select" : "arrow"))}
            title="Draw Arrow: Drag from any block port or click anywhere on canvas"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tool === "arrow"
                ? "bg-amber-500 text-white shadow-xs"
                : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <MoveUpRight size={13} /> Draw Arrow
          </button>

          <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <button
            type="button"
            onClick={() => addNode("card")}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40 cursor-pointer"
          >
            <LayoutGrid size={13} className="text-blue-600" /> + Card
          </button>
          <button
            type="button"
            onClick={() => addNode("hub")}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40 cursor-pointer"
          >
            <Box size={13} className="text-[#0F2544] dark:text-amber-400" /> + Hub
          </button>
          <button
            type="button"
            onClick={() => addNode("pill")}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40 cursor-pointer"
          >
            <Tag size={13} className="text-teal-600" /> + Pill
          </button>
          <button
            type="button"
            onClick={() => addNode("text")}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40 cursor-pointer"
          >
            <Type size={13} className="text-purple-600" /> + Text
          </button>
          <button
            type="button"
            onClick={addQuickArrow}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40 cursor-pointer"
          >
            <Plus size={13} className="text-blue-600" /> Arrow Line
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={handleRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 size={14} />
          </button>
          <button
            type="button"
            onClick={() => setSnapGrid((v) => !v)}
            title="Snap blocks to 8px grid"
            className={`p-1.5 rounded-lg border cursor-pointer ${
              snapGrid
                ? "border-blue-300 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:border-blue-700 dark:text-blue-300"
                : "border-transparent text-slate-500 hover:bg-slate-100"
            }`}
          >
            <Grid size={14} />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Load:
          </span>
          <button
            type="button"
            onClick={() => handleLoadPreset("hub-spoke")}
            className="px-2 py-1 text-[11px] font-semibold rounded-md border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Hub &amp; Spoke
          </button>
          <button
            type="button"
            onClick={() => handleLoadPreset("workflow")}
            className="px-2 py-1 text-[11px] font-semibold rounded-md border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Workflow
          </button>
          <button
            type="button"
            onClick={() => handleLoadPreset("blank")}
            className="px-2 py-1 text-[11px] font-semibold rounded-md border border-slate-200 dark:border-slate-600 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            Clear Blank
          </button>
        </div>
      </div>

      {/* Main Split: Interactive Diagram Canvas (Left) + Live Style & Points Inspector (Right) */}
      <div className="flex flex-col lg:flex-row gap-3 items-start">
        {/* Scaled Canvas Wrapper */}
        <div ref={stageWrapRef} className="w-full lg:flex-1 min-w-0 overflow-hidden">
          <div
            className="mx-auto rounded-2xl border border-slate-200/90 bg-white shadow-xl shadow-slate-900/5 text-slate-900 overflow-hidden"
            style={{
              width: Math.round(CARD_OUTER_WIDTH * stageScale),
              height:
                cardHeightPx !== null
                  ? Math.round(cardHeightPx * stageScale)
                  : undefined,
            }}
          >
            <div
              ref={cardInnerRef}
              style={{
                width: CARD_OUTER_WIDTH,
                transform: `scale(${stageScale})`,
                transformOrigin: "top left",
                backgroundColor: canvasBgColor,
              }}
              className="p-4"
            >
              {/* Optional Card Top Header */}
              {showHeader && (
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
                    <input
                      type="text"
                      value={normalized.headerLabel}
                      onChange={(e) =>
                        commitCanvasPatch({ headerLabel: e.target.value }, false)
                      }
                      placeholder="SYSTEM ARCHITECTURE BLUEPRINT"
                      className="w-full text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600 bg-transparent border border-transparent hover:border-slate-300 focus:border-blue-500 rounded px-1 py-0.5 focus:outline-none"
                    />
                  </div>
                  <div className="inline-flex items-center rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5">
                    <input
                      type="text"
                      value={normalized.statusBadge}
                      onChange={(e) =>
                        commitCanvasPatch({ statusBadge: e.target.value }, false)
                      }
                      style={{
                        width: `${Math.min(28, Math.max(13, (normalized.statusBadge || "").length + 2))}ch`,
                      }}
                      className="text-[11px] font-semibold text-amber-800 bg-transparent text-center focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Interactive SVG + Node Drawing Zone */}
              <div
                ref={surfaceRef}
                onPointerDown={(e) => {
                  if (e.target !== surfaceRef.current) return;
                  setSelectedNodeId(null);
                  setSelectedConnId(null);
                  setEditingNodeId(null);
                  if (tool === "arrow") {
                    const pt = toCanvasCoords(e.clientX, e.clientY);
                    const sess: DragSession = {
                      kind: "draw-arrow",
                      fromSide: "auto",
                      x1: pt.x,
                      y1: pt.y,
                      x2: pt.x,
                      y2: pt.y,
                    };
                    dragRef.current = sess;
                    setDragState(sess);
                  }
                }}
                style={{
                  width: DIAGRAM_CANVAS_WIDTH,
                  height: canvasHeight,
                  backgroundImage: showDotGrid
                    ? "radial-gradient(#cbd5e1 1px, transparent 1px)"
                    : undefined,
                  backgroundSize: showDotGrid ? "16px 16px" : undefined,
                }}
                className={`relative mx-auto rounded-xl select-none transition-shadow ${
                  tool === "arrow"
                    ? "cursor-crosshair ring-1 ring-amber-400/60 bg-amber-50/10"
                    : "cursor-default"
                }`}
              >
                {/* SVG Arrows & Endpoints Layer */}
                <svg
                  viewBox={`0 0 ${DIAGRAM_CANVAS_WIDTH} ${canvasHeight}`}
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                >
                  <defs>
                    {uniqueColors.map((col) => {
                      const safeId = col.replace(/[^a-zA-Z0-9]/g, "");
                      return (
                        <React.Fragment key={col}>
                          <marker
                            id={`diag-end-${safeId}`}
                            viewBox="0 0 10 10"
                            refX="8"
                            refY="5"
                            markerWidth="6"
                            markerHeight="6"
                            orient="auto-start-reverse"
                          >
                            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={col} />
                          </marker>
                        </React.Fragment>
                      );
                    })}
                  </defs>

                  {connectors.map((conn) => {
                    const g = resolveDiagramConnectorGeometry(conn, nodes);
                    const isSel = selectedConnId === conn.id;
                    const safeId = conn.color.replace(/[^a-zA-Z0-9]/g, "");
                    const dash =
                      conn.lineStyle === "dashed"
                        ? "5 5"
                        : conn.lineStyle === "dotted"
                          ? "2 4"
                          : undefined;
                    const markerEnd =
                      conn.arrowHead === "end" || conn.arrowHead === "both"
                        ? `url(#diag-end-${safeId})`
                        : undefined;
                    const markerStart =
                      conn.arrowHead === "start" || conn.arrowHead === "both"
                        ? `url(#diag-end-${safeId})`
                        : undefined;

                    return (
                      <g key={conn.id} className="pointer-events-auto">
                        {isSel && (
                          <path
                            d={g.pathD}
                            fill="none"
                            stroke="#60A5FA"
                            strokeWidth={conn.strokeWidth + 5}
                            strokeOpacity={0.35}
                          />
                        )}
                        <path
                          d={g.pathD}
                          fill="none"
                          stroke={conn.color}
                          strokeWidth={conn.strokeWidth}
                          strokeDasharray={dash}
                          strokeLinecap="round"
                          markerEnd={markerEnd}
                          markerStart={markerStart}
                        />
                        {/* Wide easy hit target */}
                        <path
                          d={g.pathD}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={16}
                          className="cursor-pointer"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedConnId(conn.id);
                            setSelectedNodeId(null);
                            setEditingNodeId(null);
                          }}
                        />

                        {conn.label && (
                          <foreignObject
                            x={g.mx - 48}
                            y={g.my - 11}
                            width={96}
                            height={22}
                            className="pointer-events-none overflow-visible"
                          >
                            <div className="flex justify-center">
                              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs whitespace-nowrap">
                                {conn.label}
                              </span>
                            </div>
                          </foreignObject>
                        )}

                        {isSel && (
                          <>
                            <circle
                              cx={g.x1}
                              cy={g.y1}
                              r={6}
                              fill="#FFFFFF"
                              stroke="#2563EB"
                              strokeWidth={2}
                              className="cursor-grab"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                const sess: DragSession = {
                                  kind: "drag-conn-endpoint",
                                  connId: conn.id,
                                  end: "start",
                                  x: g.x1,
                                  y: g.y1,
                                };
                                dragRef.current = sess;
                                setDragState(sess);
                              }}
                            />
                            <circle
                              cx={g.x2}
                              cy={g.y2}
                              r={6}
                              fill="#2563EB"
                              stroke="#FFFFFF"
                              strokeWidth={2}
                              className="cursor-grab"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                const sess: DragSession = {
                                  kind: "drag-conn-endpoint",
                                  connId: conn.id,
                                  end: "finish",
                                  x: g.x2,
                                  y: g.y2,
                                };
                                dragRef.current = sess;
                                setDragState(sess);
                              }}
                            />
                          </>
                        )}
                      </g>
                    );
                  })}

                  {/* Active Draw Arrow Ghost */}
                  {dragState?.kind === "draw-arrow" && (
                    <line
                      x1={dragState.x1}
                      y1={dragState.y1}
                      x2={dragState.x2}
                      y2={dragState.y2}
                      stroke="#2563EB"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                    />
                  )}
                  {dragState?.kind === "drag-conn-endpoint" && (
                    <circle
                      cx={dragState.x}
                      cy={dragState.y}
                      r={7}
                      fill="#2563EB"
                      fillOpacity={0.35}
                      stroke="#2563EB"
                      strokeWidth={2}
                    />
                  )}
                </svg>

                {/* Empty Canvas Prompt */}
                {nodes.length === 0 && connectors.length === 0 && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white/90 px-5 py-4 text-center shadow-xs">
                      <p className="text-xs font-bold text-slate-700">
                        Empty Diagram Canvas
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Click <strong>+ Card</strong>, <strong>+ Hub</strong>, <strong>+ Pill</strong>,{" "}
                        <strong>+ Text</strong>, or <strong>Draw Arrow</strong> above to create your custom diagram, or load a preset.
                      </p>
                    </div>
                  </div>
                )}

                {/* Draggable, Resizable Diagram Nodes */}
                {nodes.map((node) => {
                  const isSel = selectedNodeId === node.id;
                  const isEditing = editingNodeId === node.id;
                  const NodeIcon = node.icon ? resolveHrmsIcon(node.icon) : null;
                  const isCenteredHub = node.kind === "hub";
                  const isPill = node.kind === "pill";

                  return (
                    <div
                      key={node.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(node.id);
                        setSelectedConnId(null);
                        if (tool === "arrow") {
                          const pt = toCanvasCoords(e.clientX, e.clientY);
                          const side = detectNearestSide(node, pt.x, pt.y);
                          startArrowFromPort(e, node, side);
                          return;
                        }
                        if (isEditing) return;
                        const sess: DragSession = {
                          kind: "move-node",
                          nodeId: node.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origX: node.x,
                          origY: node.y,
                          moved: false,
                        };
                        dragRef.current = sess;
                        setDragState(sess);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(node.id);
                        setEditingNodeId(node.id);
                      }}
                      style={{
                        position: "absolute",
                        left: node.x,
                        top: node.y,
                        width: node.w,
                        minHeight: node.h,
                        backgroundColor: node.bgColor,
                        border:
                          node.borderColor === "transparent"
                            ? isSel
                              ? "1.5px dashed #3B82F6"
                              : "1px dashed transparent"
                            : `1.5px solid ${isSel ? "#2563EB" : node.borderColor}`,
                        borderRadius: node.borderRadius ?? 12,
                        color: node.textColor,
                        boxShadow: isSel
                          ? "0 0 0 3px rgba(37,99,235,0.2)"
                          : isCenteredHub
                            ? "0 12px 26px rgba(15,37,68,0.22)"
                            : node.bgColor !== "transparent"
                              ? "0 2px 10px rgba(15,37,68,0.04)"
                              : undefined,
                      }}
                      className={`group z-10 transition-shadow ${
                        isPill
                          ? "px-3 py-1.5 flex items-center justify-center gap-1.5"
                          : isCenteredHub
                            ? "px-4 py-3 text-center flex flex-col justify-center"
                            : "p-3 flex flex-col justify-center"
                      } ${tool === "arrow" ? "cursor-crosshair" : "cursor-move"}`}
                    >
                      {isCenteredHub ? (
                        <>
                          {node.badge && (
                            <p className="inline-flex items-center justify-center gap-1 text-[9px] font-bold uppercase tracking-[0.15em] text-amber-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                              {node.badge}
                            </p>
                          )}
                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={node.title}
                              onChange={(e) =>
                                updateNode(node.id, { title: e.target.value }, false)
                              }
                              onBlur={() => setEditingNodeId(null)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") setEditingNodeId(null);
                              }}
                              className="mt-0.5 w-full bg-transparent text-center text-base font-extrabold focus:outline-none border-b border-white/40"
                            />
                          ) : (
                            <p className="mt-0.5 text-base font-extrabold leading-tight">
                              {node.title}
                            </p>
                          )}
                          {node.subtitle && (
                            <p
                              className="mt-0.5 text-[11px] font-medium leading-snug"
                              style={{ color: node.subtitleColor || "#DBEAFE" }}
                            >
                              {node.subtitle}
                            </p>
                          )}
                        </>
                      ) : isPill ? (
                        <>
                          {NodeIcon && (
                            <NodeIcon
                              size={13}
                              style={{ color: node.iconColor || "#2563EB" }}
                              className="shrink-0"
                            />
                          )}
                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={node.title}
                              onChange={(e) =>
                                updateNode(node.id, { title: e.target.value }, false)
                              }
                              onBlur={() => setEditingNodeId(null)}
                              className="w-full bg-transparent text-center text-xs font-bold focus:outline-none"
                            />
                          ) : (
                            <span className="text-xs font-bold truncate">
                              {node.title}
                            </span>
                          )}
                        </>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          {NodeIcon && (
                            <div
                              style={{
                                backgroundColor: node.iconBgColor || "#EFF6FF",
                                color: node.iconColor || "#2563EB",
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-100/70"
                            >
                              <NodeIcon size={15} />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            {node.badge && (
                              <span className="mb-0.5 inline-block rounded-full bg-amber-100/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-800">
                                {node.badge}
                              </span>
                            )}
                            {isEditing ? (
                              <input
                                type="text"
                                autoFocus
                                value={node.title}
                                onChange={(e) =>
                                  updateNode(node.id, { title: e.target.value }, false)
                                }
                                onBlur={() => setEditingNodeId(null)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") setEditingNodeId(null);
                                }}
                                className="w-full bg-transparent text-[13px] font-bold focus:outline-none border-b border-blue-400"
                              />
                            ) : (
                              <p className="text-[13px] font-bold leading-snug">
                                {node.title}
                              </p>
                            )}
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
                                      style={{
                                        backgroundColor: node.iconColor || "#2563EB",
                                      }}
                                    />
                                    <span>{pt}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 4 Edge Port Handles to Drag-Connect New Arrows */}
                      {(["top", "right", "bottom", "left"] as const).map((side) => {
                        const posCls =
                          side === "top"
                            ? "-top-1.5 left-1/2 -translate-x-1/2"
                            : side === "bottom"
                              ? "-bottom-1.5 left-1/2 -translate-x-1/2"
                              : side === "left"
                                ? "top-1/2 -left-1.5 -translate-y-1/2"
                                : "top-1/2 -right-1.5 -translate-y-1/2";
                        return (
                          <button
                            key={side}
                            type="button"
                            onPointerDown={(e) => startArrowFromPort(e, node, side)}
                            title="Drag from dot to draw an arrow"
                            className={`absolute ${posCls} h-3 w-3 rounded-full border border-white bg-blue-600 shadow-xs transition-opacity cursor-crosshair ${
                              tool === "arrow" || isSel
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100"
                            }`}
                          />
                        );
                      })}

                      {/* Resize Handles when selected */}
                      {isSel && (
                        <>
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              const sess: DragSession = {
                                kind: "resize-node",
                                nodeId: node.id,
                                edge: "se",
                                startClientX: e.clientX,
                                startClientY: e.clientY,
                                origW: node.w,
                                origH: node.h,
                                moved: false,
                              };
                              dragRef.current = sess;
                              setDragState(sess);
                            }}
                            title="Resize block"
                            className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border border-white bg-blue-600 shadow-sm cursor-nwse-resize"
                          />
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Drag Handle for Diagram Area Height */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const sess: DragSession = {
                    kind: "resize-canvas-height",
                    startClientY: e.clientY,
                    origH: canvasHeight,
                  };
                  dragRef.current = sess;
                  setDragState(sess);
                }}
                title="Drag vertically to resize diagram height"
                className="mt-1 flex items-center justify-center py-1 text-[10px] font-medium text-slate-400 hover:text-blue-600 cursor-ns-resize select-none"
              >
                <ArrowUpDown size={11} className="mr-1" /> Height: {canvasHeight}px (drag)
              </div>

              {/* Optional Card Downstream Sync Footer */}
              {showFooter && (
                <div className="mt-2 border-t border-slate-100 pt-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={normalized.downstreamLabel}
                      onChange={(e) =>
                        commitCanvasPatch({ downstreamLabel: e.target.value }, false)
                      }
                      className="flex-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 bg-transparent border border-transparent hover:border-slate-300 focus:border-blue-500 rounded px-1 py-0.5 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={normalized.syncHighlight || ""}
                      onChange={(e) =>
                        commitCanvasPatch({ syncHighlight: e.target.value }, false)
                      }
                      style={{
                        width: `${Math.min(22, Math.max(11, (normalized.syncHighlight || "").length + 2))}ch`,
                      }}
                      className="text-[11px] font-semibold text-blue-600 text-right bg-transparent border border-transparent hover:border-blue-300 focus:border-blue-500 rounded px-1 py-0.5 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {normalized.downstreamModules.map((mod, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-100 bg-blue-50/75 pl-2.5 pr-1 py-1 text-xs font-semibold text-[#0F2544]"
                      >
                        <input
                          type="text"
                          value={mod}
                          onChange={(e) =>
                            commitCanvasPatch(
                              {
                                downstreamModules: normalized.downstreamModules.map(
                                  (m, i) => (i === idx ? e.target.value : m)
                                ),
                              },
                              false
                            )
                          }
                          style={{ width: `${Math.max(4, mod.length + 1)}ch` }}
                          className="bg-transparent focus:outline-none"
                        />
                        {normalized.downstreamModules.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              commitCanvasPatch({
                                downstreamModules: normalized.downstreamModules.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="p-0.5 text-slate-400 hover:text-red-500 cursor-pointer"
                          >
                            <X size={11} />
                          </button>
                        )}
                      </span>
                    ))}
                    {normalized.downstreamModules.length < 6 &&
                      (addingChip ? (
                        <span className="inline-flex items-center rounded-lg border border-blue-300 bg-white px-2 py-0.5">
                          <input
                            type="text"
                            autoFocus
                            value={newChipText}
                            onChange={(e) => setNewChipText(e.target.value)}
                            onBlur={commitNewChip}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                commitNewChip();
                              } else if (e.key === "Escape") {
                                setAddingChip(false);
                                setNewChipText("");
                              }
                            }}
                            placeholder="Module..."
                            className="w-20 text-xs focus:outline-none"
                          />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAddingChip(true)}
                          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-500 hover:border-blue-400 hover:text-blue-600 cursor-pointer"
                        >
                          <Plus size={11} /> Add
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Contextual Properties & Style Inspector */}
        <div className="w-full lg:w-[276px] shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 space-y-3.5 shadow-xs">
          {selectedNode ? (
            <>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {selectedNode.kind === "hub"
                    ? "Center Hub"
                    : selectedNode.kind === "pill"
                      ? "Pill Tag"
                      : selectedNode.kind === "text"
                        ? "Text Block"
                        : "Card Block"}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateNode(selectedNode)}
                    title="Duplicate block"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Delete block"
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Title
                  </span>
                  <input
                    type="text"
                    value={selectedNode.title}
                    onChange={(e) =>
                      updateNode(selectedNode.id, { title: e.target.value }, false)
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </label>

                {selectedNode.kind !== "pill" && (
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Subtitle / Description
                    </span>
                    <textarea
                      rows={2}
                      value={selectedNode.subtitle || ""}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { subtitle: e.target.value }, false)
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </label>
                )}

                {selectedNode.kind !== "text" && (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Top Tag / Badge
                      </span>
                      <input
                        type="text"
                        value={selectedNode.badge || ""}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { badge: e.target.value }, false)
                        }
                        placeholder="Optional..."
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </label>
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                        Icon
                      </span>
                      <HrmsIconPicker
                        compact
                        value={selectedNode.icon}
                        onChange={(icon) => updateNode(selectedNode.id, { icon })}
                        ariaLabel="Choose block icon"
                      />
                    </div>
                  </div>
                )}

                {/* Bullet Points Editor */}
                {(selectedNode.kind === "card" || selectedNode.kind === "text") && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        Bullet Points ({(selectedNode.points || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextPts = [
                            ...(selectedNode.points || []),
                            "New highlight point",
                          ];
                          updateNode(selectedNode.id, {
                            points: nextPts,
                            h: Math.max(selectedNode.h, 88 + nextPts.length * 18),
                          });
                        }}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        <Plus size={12} /> Add Point
                      </button>
                    </div>
                    {(selectedNode.points || []).map((pt, pIdx) => (
                      <div key={pIdx} className="flex items-center gap-1">
                        <input
                          type="text"
                          value={pt}
                          onChange={(e) => {
                            const nextPts = (selectedNode.points || []).map(
                              (item, i) => (i === pIdx ? e.target.value : item)
                            );
                            updateNode(selectedNode.id, { points: nextPts }, false);
                          }}
                          className="flex-1 px-2 py-1 text-[11px] border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateNode(selectedNode.id, {
                              points: (selectedNode.points || []).filter(
                                (_, i) => i !== pIdx
                              ),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Color Theme Swatches */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                    Quick Color Theme
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {NODE_STYLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        onClick={() => updateNode(selectedNode.id, preset.patch)}
                        style={{
                          backgroundColor:
                            preset.swatch === "transparent"
                              ? "#FFFFFF"
                              : preset.swatch,
                        }}
                        className="h-6 w-6 rounded-full border border-slate-300 dark:border-slate-600 shadow-xs hover:scale-110 transition-transform cursor-pointer flex items-center justify-center text-[9px] text-slate-400"
                      >
                        {preset.swatch === "transparent" ? "Ø" : ""}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <MiniColorControl
                      label="Fill Color"
                      value={selectedNode.bgColor}
                      fallback="#F8FAFC"
                      onChange={(bgColor) =>
                        updateNode(selectedNode.id, { bgColor }, false)
                      }
                    />
                    <MiniColorControl
                      label="Border Color"
                      value={selectedNode.borderColor}
                      fallback="#E2E8F0"
                      onChange={(borderColor) =>
                        updateNode(selectedNode.id, { borderColor }, false)
                      }
                    />
                    <MiniColorControl
                      label="Title Color"
                      value={selectedNode.textColor}
                      fallback="#0F2544"
                      onChange={(textColor) =>
                        updateNode(selectedNode.id, { textColor }, false)
                      }
                    />
                    <MiniColorControl
                      label="Body / Point Color"
                      value={selectedNode.subtitleColor}
                      fallback="#64748B"
                      onChange={(subtitleColor) =>
                        updateNode(selectedNode.id, { subtitleColor }, false)
                      }
                    />
                    <MiniColorControl
                      label="Icon Color"
                      value={selectedNode.iconColor}
                      fallback="#2563EB"
                      onChange={(iconColor) =>
                        updateNode(selectedNode.id, { iconColor }, false)
                      }
                    />
                  </div>
                </div>
              </div>
            </>
          ) : selectedConn ? (
            <>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Arrow / Connector
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateConn(selectedConn.id, {
                        fromNodeId: selectedConn.toNodeId,
                        toNodeId: selectedConn.fromNodeId,
                        fromSide: selectedConn.toSide,
                        toSide: selectedConn.fromSide,
                        x1: selectedConn.x2,
                        y1: selectedConn.y2,
                        x2: selectedConn.x1,
                        y2: selectedConn.y1,
                      })
                    }
                    title="Reverse arrow direction"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <ArrowLeftRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Delete arrow"
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Label on Arrow (Optional)
                  </span>
                  <input
                    type="text"
                    value={selectedConn.label || ""}
                    onChange={(e) =>
                      updateConn(selectedConn.id, { label: e.target.value }, false)
                    }
                    placeholder="e.g. Auto Sync, Approval..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </label>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                    Arrowhead
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: "end", label: "→" },
                        { id: "both", label: "↔" },
                        { id: "start", label: "←" },
                        { id: "none", label: "—" },
                      ] as { id: DiagramArrowHead; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateConn(selectedConn.id, { arrowHead: opt.id })
                        }
                        className={`py-1 rounded border text-xs font-bold cursor-pointer ${
                          selectedConn.arrowHead === opt.id
                            ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                    Line Style
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(["solid", "dashed", "dotted"] as DiagramConnectorStyle[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            updateConn(selectedConn.id, { lineStyle: st })
                          }
                          className={`py-1 rounded border text-[11px] font-semibold capitalize cursor-pointer ${
                            selectedConn.lineStyle === st
                              ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                    Route Shape
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: "straight", label: "Straight" },
                        { id: "curved", label: "Curved" },
                        { id: "orthogonal", label: "Elbow" },
                      ] as { id: DiagramConnectorRoute; label: string }[]
                    ).map((rt) => (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() =>
                          updateConn(selectedConn.id, { routeStyle: rt.id })
                        }
                        className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                          selectedConn.routeStyle === rt.id
                            ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {rt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-700">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                    Arrow Color &amp; Weight
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ARROW_COLOR_SWATCHES.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => updateConn(selectedConn.id, { color: col })}
                        style={{ backgroundColor: col }}
                        className={`h-5 w-5 rounded-full border cursor-pointer ${
                          selectedConn.color === col
                            ? "ring-2 ring-blue-500 ring-offset-1"
                            : "border-slate-300"
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={safeHexForInput(selectedConn.color, "#2563EB")}
                      onChange={(e) =>
                        updateConn(selectedConn.id, { color: e.target.value }, false)
                      }
                      className="h-5 w-6 rounded border border-slate-300 bg-transparent p-0 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-1 pt-1">
                    {[1.5, 2, 3].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() =>
                          updateConn(selectedConn.id, { strokeWidth: w })
                        }
                        className={`py-1 rounded border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                          selectedConn.strokeWidth === w
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-slate-200 dark:border-slate-700 text-slate-600"
                        }`}
                      >
                        <Minus size={11} strokeWidth={w + 1} /> {w}px
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Card Canvas Settings & Tips */
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
                <Sparkles size={14} className="text-blue-600" />
                Diagram Canvas Controls
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Click any <strong>block</strong> or <strong>arrow</strong> on the left to add bullet points, labels, and customize colors. Hover a block edge dot (or pick <strong>Draw Arrow</strong>) and drag to connect blocks.
              </p>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                <MiniColorControl
                  label="Card Fill Color"
                  value={canvasBgColor}
                  fallback="#FFFFFF"
                  onChange={(nextBg) =>
                    commitCanvasPatch({ canvasBgColor: nextBg }, false)
                  }
                />

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span>Show Top Header Bar</span>
                  <input
                    type="checkbox"
                    checked={showHeader}
                    onChange={(e) =>
                      commitCanvasPatch({ showHeader: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-blue-600"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span>Show Sync Chips Footer</span>
                  <input
                    type="checkbox"
                    checked={showFooter}
                    onChange={(e) =>
                      commitCanvasPatch({ showFooter: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-blue-600"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span>Show Dotted Blueprint Grid</span>
                  <input
                    type="checkbox"
                    checked={showDotGrid}
                    onChange={(e) =>
                      commitCanvasPatch({ showDotGrid: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-blue-600"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
