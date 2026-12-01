// src/components/admin/UnifiedRichTextEditor.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Extensions } from "@tiptap/core";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import {
  CustomTableCell,
  CustomTableHeader,
} from "@/app/admin/editor/components/table-extensions";
import TableContextMenu from "@/app/admin/editor/components/table-context-menu";
import {
  InlineTextColor,
  RICH_TEXT_CONTENT_CLASSES,
} from "@/components/page-builder/rich-text-utils";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Highlighter,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Palette,
  Quote,
  Redo,
  Strikethrough,
  Table as TableIcon,
  Undo,
  Unlink,
} from "lucide-react";

const TEXT_COLORS = [
  "#0F2544", "#1E293B", "#475569", "#008080", "#1D4ED8",
  "#D97706", "#059669", "#DC2626", "#FFFFFF",
];

const HIGHLIGHT_COLORS = [
  "#FEF08A", "#CCFBF1", "#DBEAFE", "#DCFCE7", "#FFE4E6", "#F3E8FF",
];

function ToolBtn({
  active = false,
  disabled = false,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`p-1.5 rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
        active
          ? "bg-blue-600 text-white shadow-xs"
          : "text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700"
      }`}
    >
      {children}
    </button>
  );
}

function ToolDivider() {
  return (
    <span className="mx-0.5 h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />
  );
}

export default function UnifiedRichTextEditor({
  value,
  onChange,
  placeholder = "Start writing... (right-click inside any table for spreadsheet options)",
  minHeight = "120px",
  enableTables = true,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  enableTables?: boolean;
}) {
  const lastEmittedRef = useRef(value);
  const [openMenu, setOpenMenu] = useState<
    "color" | "highlight" | "link" | "table" | null
  >(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [tableMenuPos, setTableMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [, setTick] = useState(0);

  const extensions = useMemo<Extensions>(() => {
    const base: Extensions = [
      StarterKit.configure({ heading: false, codeBlock: false, link: false }),
      Placeholder.configure({ placeholder }),
      Link.configure({
        autolink: true,
        linkOnPaste: true,
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-700 dark:text-blue-400 underline font-semibold transition-colors",
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        },
      }),
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({
        types: enableTables ? ["paragraph", "tableHeader", "tableCell"] : ["paragraph"],
      }),
      InlineTextColor,
    ];

    if (enableTables) {
      base.push(
        Table.configure({
          resizable: true,
          HTMLAttributes: { class: "border-collapse w-full" },
        }),
        TableRow,
        CustomTableHeader,
        CustomTableCell
      );
    }
    return base;
  }, [placeholder, enableTables]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value || "",
    editorProps: {
      attributes: {
        class: `${RICH_TEXT_CONTENT_CLASSES} px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 select-text`,
        style: `min-height: ${minHeight}`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      lastEmittedRef.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== lastEmittedRef.current && value !== editor.getHTML()) {
      lastEmittedRef.current = value;
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    const bump = () => setTick((t) => t + 1);
    editor.on("selectionUpdate", bump);
    editor.on("transaction", bump);
    return () => {
      editor.off("selectionUpdate", bump);
      editor.off("transaction", bump);
    };
  }, [editor]);

  const applyLink = () => {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setOpenMenu(null);
      return;
    }
    const href = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href, target: "_blank", rel: "noopener noreferrer nofollow" })
      .run();
    setLinkUrl("");
    setOpenMenu(null);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!editor || !enableTables) return;
    const target = e.target as HTMLElement | null;
    const inTable = Boolean(target?.closest?.("table"));
    if (!inTable && !editor.isActive("table")) return;

    e.preventDefault();
    if (!editor.isActive("table")) {
      try {
        const coords = editor.view.posAtCoords({ left: e.clientX, top: e.clientY });
        if (coords) editor.commands.setTextSelection(coords.pos);
      } catch {
        // operate on current selection
      }
    }
    setTableMenuPos({ x: e.clientX, y: e.clientY });
  };

  if (!editor) {
    return (
      <div
        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 animate-pulse"
        style={{ minHeight }}
      />
    );
  }

  return (
    <div className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-visible focus-within:ring-2 focus-within:ring-blue-500/25 focus-within:border-blue-500 transition-all">
      <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/80 rounded-t-xl">
        <ToolBtn title="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
          <Undo size={14} />
        </ToolBtn>
        <ToolBtn title="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
          <Redo size={14} />
        </ToolBtn>

        <ToolDivider />

        <ToolBtn title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={14} />
        </ToolBtn>
        <ToolBtn title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={14} />
        </ToolBtn>
        <ToolBtn title="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough size={14} />
        </ToolBtn>

        <div className="relative">
          <ToolBtn title="Text Color" active={openMenu === "color"} onClick={() => setOpenMenu((m) => (m === "color" ? null : "color"))}>
            <Palette size={14} />
          </ToolBtn>
          {openMenu === "color" && (
            <div className="absolute left-0 top-full mt-1.5 w-44 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-40 space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      editor.chain().focus().setMark("inlineTextColor", { color: c }).run();
                      setOpenMenu(null);
                    }}
                    style={{ backgroundColor: c }}
                    className="h-5 w-5 rounded border border-slate-300 dark:border-slate-600 cursor-pointer hover:scale-110 transition-transform"
                  />
                ))}
              </div>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().unsetMark("inlineTextColor").run();
                  setOpenMenu(null);
                }}
                className="w-full py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Reset color
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <ToolBtn
            title="Highlight"
            active={editor.isActive("highlight") || openMenu === "highlight"}
            onClick={() => setOpenMenu((m) => (m === "highlight" ? null : "highlight"))}
          >
            <Highlighter size={14} />
          </ToolBtn>
          {openMenu === "highlight" && (
            <div className="absolute left-0 top-full mt-1.5 w-40 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-40 space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      editor.chain().focus().toggleHighlight({ color: c }).run();
                      setOpenMenu(null);
                    }}
                    style={{ backgroundColor: c }}
                    className="h-5 w-5 rounded border border-slate-300 cursor-pointer hover:scale-110 transition-transform"
                  />
                ))}
              </div>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().unsetHighlight().run();
                  setOpenMenu(null);
                }}
                className="w-full py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Clear highlight
              </button>
            </div>
          )}
        </div>

        <ToolDivider />

        <ToolBtn title="Align Left" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}>
          <AlignLeft size={14} />
        </ToolBtn>
        <ToolBtn title="Align Center" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}>
          <AlignCenter size={14} />
        </ToolBtn>
        <ToolBtn title="Align Right" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}>
          <AlignRight size={14} />
        </ToolBtn>
        <ToolBtn title="Justify" active={editor.isActive({ textAlign: "justify" })} onClick={() => editor.chain().focus().setTextAlign("justify").run()}>
          <AlignJustify size={14} />
        </ToolBtn>

        <ToolDivider />

        <ToolBtn title="Bullet List" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List size={14} />
        </ToolBtn>
        <ToolBtn title="Numbered List" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered size={14} />
        </ToolBtn>
        <ToolBtn title="Blockquote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote size={14} />
        </ToolBtn>

        <ToolDivider />

        <div className="relative">
          <ToolBtn
            title="Insert / Edit Link"
            active={editor.isActive("link") || openMenu === "link"}
            onClick={() => {
              if (openMenu === "link") {
                setOpenMenu(null);
              } else {
                setLinkUrl((editor.getAttributes("link").href as string) || "");
                setOpenMenu("link");
              }
            }}
          >
            <LinkIcon size={14} />
          </ToolBtn>
          {openMenu === "link" && (
            <div className="absolute left-0 top-full mt-1.5 w-64 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-40 space-y-2">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); applyLink(); }
                  if (e.key === "Escape") setOpenMenu(null);
                }}
                placeholder="https://... or /company/contact-us"
                autoFocus
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
              <div className="flex gap-1.5">
                <button type="button" onClick={applyLink} className="flex-1 py-1 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer">
                  Apply
                </button>
                {editor.isActive("link") && (
                  <button
                    type="button"
                    onClick={() => { editor.chain().focus().unsetLink().run(); setOpenMenu(null); }}
                    title="Remove link"
                    className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Unlink size={13} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {enableTables && (
          <div className="relative">
            <ToolBtn
              title={editor.isActive("table") ? "Table Options (or right-click cells)" : "Insert 3x3 Table"}
              active={editor.isActive("table") || openMenu === "table"}
              onClick={() => {
                if (editor.isActive("table")) {
                  setOpenMenu((m) => (m === "table" ? null : "table"));
                } else {
                  editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
                }
              }}
            >
              <TableIcon size={14} />
            </ToolBtn>
            {openMenu === "table" && editor.isActive("table") && (
              <div className="absolute left-0 top-full mt-1.5 w-44 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-40 text-xs">
                {[
                  { label: "Add row above", fn: () => editor.chain().focus().addRowBefore().run() },
                  { label: "Add row below", fn: () => editor.chain().focus().addRowAfter().run() },
                  { label: "Delete row", fn: () => editor.chain().focus().deleteRow().run() },
                  { label: "Add column left", fn: () => editor.chain().focus().addColumnBefore().run() },
                  { label: "Add column right", fn: () => editor.chain().focus().addColumnAfter().run() },
                  { label: "Delete column", fn: () => editor.chain().focus().deleteColumn().run() },
                  { label: "Merge cells", fn: () => editor.chain().focus().mergeCells().run() },
                  { label: "Split cell", fn: () => editor.chain().focus().splitCell().run() },
                ].map((act) => (
                  <button
                    key={act.label}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { act.fn(); setOpenMenu(null); }}
                    className="w-full px-3 py-1.5 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {act.label}
                  </button>
                ))}
                <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { editor.chain().focus().deleteTable().run(); setOpenMenu(null); }}
                  className="w-full px-3 py-1.5 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                >
                  Delete table
                </button>
              </div>
            )}
          </div>
        )}

        <ToolBtn title="Clear formatting" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <Eraser size={14} />
        </ToolBtn>
      </div>

      <div
        onContextMenu={handleContextMenu}
        onClick={() => openMenu && setOpenMenu(null)}
        className="relative"
      >
        <EditorContent editor={editor} />
        {tableMenuPos && (
          <TableContextMenu editor={editor} position={tableMenuPos} onClose={() => setTableMenuPos(null)} />
        )}
      </div>
    </div>
  );
}
