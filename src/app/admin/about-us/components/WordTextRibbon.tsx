// src/app/admin/about-us/components/WordTextRibbon.tsx
"use client";

import React, { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  Code,
  Eraser,
  Highlighter,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Palette,
  Plus,
  Quote,
  Redo,
  Strikethrough,
  Table as TableIcon,
  Underline,
  Undo,
  Unlink,
} from "lucide-react";
import {
  FONT_FAMILY_OPTIONS,
  type Breakpoint,
  type FontFamilyKey,
  type TextElement,
} from "@/data/about-us-defaults";

const TEXT_COLOR_SWATCHES = [
  { name: "White", value: "#FFFFFF" },
  { name: "Slate 900", value: "#0F172A" },
  { name: "Slate 600", value: "#475569" },
  { name: "Kaizen Teal", value: "#008080" },
  { name: "Teal Light", value: "#5EEAD4" },
  { name: "Royal Blue", value: "#2563EB" },
  { name: "Amber Gold", value: "#FACC15" },
  { name: "Emerald", value: "#059669" },
  { name: "Crimson", value: "#DC2626" },
];

const HIGHLIGHT_SWATCHES = [
  { name: "Yellow", value: "#FEF08A" },
  { name: "Soft Teal", value: "#CCFBF1" },
  { name: "Sky Blue", value: "#BAE6FD" },
  { name: "Mint", value: "#BBF7D0" },
  { name: "Rose", value: "#FECDD3" },
  { name: "Lavender", value: "#E9D5FF" },
];

const TOKENS = [
  { token: "{{years_experience}}", label: "Years Exp" },
  { token: "{{founding_year}}", label: "Founding Yr" },
  { token: "{{company_slogan}}", label: "Slogan" },
];

function RibbonBtn({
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
      // Prevent blur so text selection in TipTap stays intact!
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

function RibbonDivider() {
  return (
    <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" />
  );
}

/**
 * Unscaled Microsoft Word–style rich-text formatting ribbon docked above
 * the canvas whenever a Text element is being edited inline.
 */
export default function WordTextRibbon({
  editor,
  element,
  breakpoint,
  onChangeFontFamily,
  onChangeFontSize,
  onDone,
}: {
  editor: Editor;
  element: TextElement;
  breakpoint: Breakpoint;
  onChangeFontFamily: (font: FontFamilyKey) => void;
  onChangeFontSize: (size: number) => void;
  onDone: () => void;
}) {
  // Re-render toolbar active states smoothly whenever cursor/selection moves
  const [, setTick] = useState(0);
  const [openMenu, setOpenMenu] = useState<
    "color" | "highlight" | "link" | "table" | null
  >(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [customColor, setCustomColor] = useState("#008080");

  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    editor.on("selectionUpdate", bump);
    editor.on("transaction", bump);
    return () => {
      editor.off("selectionUpdate", bump);
      editor.off("transaction", bump);
    };
  }, [editor]);

  const currentFontSize =
    breakpoint === "mobile"
      ? (element.props.mobileFontSize ?? element.props.fontSize)
      : element.props.fontSize;

  const activeTextColor =
    (editor.getAttributes("inlineTextColor").color as string | undefined) ||
    element.props.color;

  const applyLink = () => {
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

  return (
    <div
      className="relative z-40 px-3 py-2 bg-slate-50 dark:bg-slate-900 border-b border-blue-200 dark:border-blue-900/70 shadow-sm flex flex-wrap items-center gap-1.5 shrink-0"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Undo / Redo */}
      <RibbonBtn
        title="Undo text edit (Ctrl+Z)"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Redo text edit (Ctrl+Y)"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo size={14} />
      </RibbonBtn>

      <RibbonDivider />

      {/* 10 Font Families */}
      <select
        value={element.props.fontFamily || "geist"}
        onChange={(e) => onChangeFontFamily(e.target.value as FontFamilyKey)}
        aria-label="Font family"
        className="px-2 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white max-w-[165px]"
      >
        {FONT_FAMILY_OPTIONS.map((f) => (
          <option key={f.value} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>

      {/* Font Size Stepper */}
      <div className="inline-flex items-center rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChangeFontSize(Math.max(10, currentFontSize - 2))}
          title="Decrease font size"
          className="px-1.5 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Minus size={12} />
        </button>
        <span className="px-2 text-xs font-semibold tabular-nums text-slate-800 dark:text-white min-w-[34px] text-center">
          {currentFontSize}
        </span>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChangeFontSize(Math.min(120, currentFontSize + 2))}
          title="Increase font size"
          className="px-1.5 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Plus size={12} />
        </button>
      </div>

      <RibbonDivider />

      {/* Bold / Italic / Underline / Strike / Code */}
      <RibbonBtn
        title="Bold (Ctrl+B)"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Italic (Ctrl+I)"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Underline (Ctrl+U)"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Inline Code"
        active={editor.isActive("code")}
        onClick={() => editor.chain().focus().toggleCode().run()}
      >
        <Code size={14} />
      </RibbonBtn>

      <RibbonDivider />

      {/* Per-Word Font Color Popover */}
      <div className="relative">
        <RibbonBtn
          title="Selected Text Color"
          active={openMenu === "color"}
          onClick={() => setOpenMenu((m) => (m === "color" ? null : "color"))}
        >
          <div className="flex flex-col items-center">
            <Palette size={13} />
            <span
              className="h-1 w-3.5 rounded-full mt-0.5 border border-slate-300"
              style={{ backgroundColor: activeTextColor }}
            />
          </div>
        </RibbonBtn>

        {openMenu === "color" && (
          <div className="absolute left-0 top-full mt-2 w-52 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-50 space-y-2.5">
            <p className="text-[11px] font-semibold text-slate-500">
              Font Color (Selected Text)
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {TEXT_COLOR_SWATCHES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  title={s.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor
                      .chain()
                      .focus()
                      .setMark("inlineTextColor", { color: s.value })
                      .run();
                    setOpenMenu(null);
                  }}
                  style={{ backgroundColor: s.value }}
                  className="h-6 w-6 rounded-md border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform cursor-pointer"
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-700">
              <input
                type="color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                className="h-7 w-8 rounded border border-slate-300 cursor-pointer"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor
                    .chain()
                    .focus()
                    .setMark("inlineTextColor", { color: customColor })
                    .run();
                  setOpenMenu(null);
                }}
                className="flex-1 py-1 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().unsetMark("inlineTextColor").run();
                  setOpenMenu(null);
                }}
                className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Per-Word Highlight Color Popover */}
      <div className="relative">
        <RibbonBtn
          title="Text Highlight Color"
          active={editor.isActive("highlight") || openMenu === "highlight"}
          onClick={() =>
            setOpenMenu((m) => (m === "highlight" ? null : "highlight"))
          }
        >
          <Highlighter size={14} />
        </RibbonBtn>

        {openMenu === "highlight" && (
          <div className="absolute left-0 top-full mt-2 w-48 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-50 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500">
              Highlight Marker
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HIGHLIGHT_SWATCHES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  title={s.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor
                      .chain()
                      .focus()
                      .toggleHighlight({ color: s.value })
                      .run();
                    setOpenMenu(null);
                  }}
                  style={{ backgroundColor: s.value }}
                  className="h-6 w-6 rounded-md border border-slate-300 hover:scale-110 transition-transform cursor-pointer"
                />
              ))}
              <button
                type="button"
                title="Remove highlight"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().unsetHighlight().run();
                  setOpenMenu(null);
                }}
                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      <RibbonDivider />

      {/* Alignment */}
      <RibbonBtn
        title="Align Left"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Align Center"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Align Right"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      >
        <AlignRight size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Justify"
        active={editor.isActive({ textAlign: "justify" })}
        onClick={() => editor.chain().focus().setTextAlign("justify").run()}
      >
        <AlignJustify size={14} />
      </RibbonBtn>

      <RibbonDivider />

      {/* Lists & Blockquote */}
      <RibbonBtn
        title="Bullet List"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Numbered List"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered size={14} />
      </RibbonBtn>
      <RibbonBtn
        title="Quote Indent"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote size={14} />
      </RibbonBtn>

      <RibbonDivider />

      {/* Hyperlink Popover */}
      <div className="relative">
        <RibbonBtn
          title={editor.isActive("link") ? "Edit Link" : "Insert Link"}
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
        </RibbonBtn>

        {openMenu === "link" && (
          <div className="absolute left-0 top-full mt-2 w-64 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-50 space-y-2">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                } else if (e.key === "Escape") {
                  setOpenMenu(null);
                }
              }}
              placeholder="https://... or /company/contact-us"
              autoFocus
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={applyLink}
                className="flex-1 py-1 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
              >
                Apply Link
              </button>
              {editor.isActive("link") && (
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetLink().run();
                    setOpenMenu(null);
                  }}
                  title="Remove link"
                  className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Unlink size={13} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Standardized Spreadsheet Table Controls */}
      <div className="relative">
        <RibbonBtn
          title={editor.isActive("table") ? "Table Options" : "Insert 3x3 Table"}
          active={editor.isActive("table") || openMenu === "table"}
          onClick={() => {
            if (editor.isActive("table")) {
              setOpenMenu((m) => (m === "table" ? null : "table"));
            } else {
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run();
            }
          }}
        >
          <TableIcon size={14} />
        </RibbonBtn>

        {openMenu === "table" && editor.isActive("table") && (
          <div className="absolute left-0 top-full mt-2 w-44 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-50 text-xs">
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
                onClick={() => {
                  act.fn();
                  setOpenMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                {act.label}
              </button>
            ))}
            <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                editor.chain().focus().deleteTable().run();
                setOpenMenu(null);
              }}
              className="w-full px-3 py-1.5 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
            >
              Delete table
            </button>
          </div>
        )}
      </div>

      {/* Clear Formatting */}
      <RibbonBtn
        title="Clear all inline formatting"
        onClick={() =>
          editor.chain().focus().unsetAllMarks().clearNodes().run()
        }
      >
        <Eraser size={14} />
      </RibbonBtn>

      <RibbonDivider />

      {/* Insert Dynamic Setting Tokens at Cursor */}
      <div className="hidden xl:flex items-center gap-1">
        {TOKENS.map((t) => (
          <button
            key={t.token}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().insertContent(t.token).run()}
            className="px-2 py-1 text-[10px] font-semibold rounded bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-300 cursor-pointer"
          >
            + {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1" />

      {/* Done Editing Button */}
      <button
        type="button"
        onClick={onDone}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
      >
        <Check size={13} /> Done Editing
      </button>
    </div>
  );
}
