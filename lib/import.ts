import { marked } from "marked";
import mammoth from "mammoth";
import { generateJSON } from "@tiptap/html/server";
import { extensions } from "./extensions";
import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES } from "./schemas";

export type Imported = { title: string; content: Record<string, unknown> };

export class ImportError extends Error {}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function htmlToContent(html: string) {
  return generateJSON(html, extensions);
}

// blank line = new paragraph, single newline = line break
export function textToContent(text: string) {
  const paras = text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`);
  return htmlToContent(paras.join(""));
}

export function markdownToContent(md: string) {
  return htmlToContent(marked.parse(md, { async: false }) as string);
}

export function titleFromFilename(name: string) {
  const base = name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  return (base || "Imported document").slice(0, 120);
}

export function extensionOf(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return (IMPORT_EXTENSIONS as readonly string[]).includes(ext) && name.includes(".") ? ext : null;
}

export async function importFile(name: string, bytes: Buffer): Promise<Imported> {
  const ext = extensionOf(name);
  if (!ext) throw new ImportError("Unsupported file type. Use .txt, .md or .docx");
  if (bytes.length === 0) throw new ImportError("That file is empty");
  if (bytes.length > MAX_IMPORT_BYTES) throw new ImportError("File is too large (2 MB max)");

  const noText = () => new ImportError("There was no text to import in that file");

  let content: Record<string, unknown>;
  if (ext === "docx") {
    let html: string;
    try {
      // known limitation: tables and images don't survive, the editor schema has no node for them
      html = (await mammoth.convertToHtml({ buffer: bytes })).value;
    } catch {
      throw new ImportError("Couldn't read that .docx file. Is it a valid Word document?");
    }
    if (!html.trim()) throw noText();
    content = htmlToContent(html);
  } else {
    const text = bytes.toString("utf8");
    if (!text.trim()) throw noText();
    content = ext === "txt" ? textToContent(text) : markdownToContent(text);
  }
  return { title: titleFromFilename(name), content };
}
