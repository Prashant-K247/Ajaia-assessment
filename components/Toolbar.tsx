"use client";
import { type Editor, useEditorState } from "@tiptap/react";

export default function Toolbar({ editor, disabled }: { editor: Editor; disabled: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
    }),
  });

  const run = () => editor.chain().focus();
  // onMouseDown preventDefault keeps the selection in the editor when clicking a button
  const btn = (label: string, active: boolean, onClick: () => void, title: string, style?: React.CSSProperties) => (
    <button type="button" aria-pressed={active} aria-label={title} title={title} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick} style={style}>
      {label}
    </button>
  );

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {btn("B", s.bold, () => run().toggleBold().run(), "Bold", { fontWeight: 700 })}
      {btn("I", s.italic, () => run().toggleItalic().run(), "Italic", { fontStyle: "italic" })}
      {btn("U", s.underline, () => run().toggleUnderline().run(), "Underline", { textDecoration: "underline" })}
      <span className="sep" />
      {btn("H1", s.h1, () => run().toggleHeading({ level: 1 }).run(), "Heading 1")}
      {btn("H2", s.h2, () => run().toggleHeading({ level: 2 }).run(), "Heading 2")}
      {btn("H3", s.h3, () => run().toggleHeading({ level: 3 }).run(), "Heading 3")}
      <span className="sep" />
      {btn("• List", s.bullet, () => run().toggleBulletList().run(), "Bullet list")}
      {btn("1. List", s.ordered, () => run().toggleOrderedList().run(), "Numbered list")}
    </div>
  );
}
