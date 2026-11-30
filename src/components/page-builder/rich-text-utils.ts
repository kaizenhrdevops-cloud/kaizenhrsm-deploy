// src/components/page-builder/rich-text-utils.ts
import { Mark, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";

/**
 * Shared Tailwind prose rules applied identically to BOTH the live TipTap
 * canvas editor and the published read-only renderer (true 1:1 WYSIWYG).
 */
export const RICH_TEXT_CONTENT_CLASSES =
  "w-full h-full focus:outline-none [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1.5 [&_ol]:space-y-1 [&_li_p]:mb-0 [&_blockquote]:border-l-2 [&_blockquote]:border-current/40 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:my-2 [&_a]:underline [&_a]:font-semibold [&_mark]:px-1 [&_mark]:rounded [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-black/10";

/**
 * Custom per-selection inline font color mark built on @tiptap/core
 * (requires no extra npm package beyond what is already installed).
 */
export const InlineTextColor = Mark.create({
  name: "inlineTextColor",

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.color || null,
        renderHTML: (attributes: Record<string, unknown>) => {
          const color =
            typeof attributes.color === "string" ? attributes.color.trim() : "";
          if (!color || /["';<>`]/.test(color)) return {};
          return { style: `color: ${color}` };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[style]",
        getAttrs: (node) => {
          if (typeof node === "string") return false;
          return (node as HTMLElement).style.color ? {} : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

export function createCanvasTextExtensions() {
  return [
    StarterKit.configure({
      heading: false,
      codeBlock: false,
      horizontalRule: false,
      link: false,
    }),
    Placeholder.configure({
      placeholder: "Type your text here…",
    }),
    Link.configure({
      autolink: true,
      linkOnPaste: true,
      openOnClick: false,
      HTMLAttributes: {
        target: "_blank",
        rel: "noopener noreferrer nofollow",
      },
    }),
    Highlight.configure({
      multicolor: true,
    }),
    TextAlign.configure({
      types: ["paragraph"],
    }),
    InlineTextColor,
  ];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Converts legacy plain-text content (with newlines) into clean TipTap HTML. */
export function plainTextToRichHtml(text: string): string {
  if (!text) return "<p></p>";
  const paragraphs = text.split(/\n{2,}/);
  return paragraphs
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br />")}</p>`)
    .join("");
}

/**
 * Defensive sanitizer for stored richHtml before rendering on public pages.
 * Strips script/iframe/style tags, inline event handlers, and unsafe URLs.
 */
export function sanitizeRichTextHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(
      /<\s*(script|style|iframe|object|embed|form|input|textarea|button)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ""
    )
    .replace(
      /<\s*(script|style|iframe|object|embed|meta|link|base)[^>]*\/?>/gi,
      ""
    )
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[\s\S]*?\2/gi,
      '$1="#"'
    );
}
