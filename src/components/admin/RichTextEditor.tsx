// src/components/admin/RichTextEditor.tsx
"use client";

import UnifiedRichTextEditor from "./UnifiedRichTextEditor";

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

/** Shared word-style editor with spreadsheet table support. */
export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Type your message...",
}: RichTextEditorProps) {
  return (
    <UnifiedRichTextEditor
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      minHeight="120px"
      enableTables
    />
  );
}
