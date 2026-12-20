import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ImportError, extensionOf, importFile, markdownToContent, textToContent, titleFromFilename } from "../lib/import";

type Node = { type: string; text?: string; marks?: { type: string }[]; attrs?: Record<string, unknown>; content?: Node[] };
const blocks = (c: unknown) => ((c as Node).content ?? []) as Node[];

describe("text import", () => {
  it("splits paragraphs on blank lines and keeps single newlines as breaks", () => {
    const b = blocks(textToContent("one\ntwo\n\nthree"));
    expect(b.map((n) => n.type)).toEqual(["paragraph", "paragraph"]);
    expect(b[0].content?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);
    expect(b[1].content?.[0].text).toBe("three");
  });

  it("does not treat angle brackets as html", () => {
    const b = blocks(textToContent("a <b>not bold</b> tag"));
    expect(b[0].content?.[0].text).toBe("a <b>not bold</b> tag");
    expect(b[0].content?.[0].marks).toBeUndefined();
  });
});

describe("markdown import", () => {
  const b = blocks(markdownToContent("# Title\n\nSome **bold** and *italic*.\n\n- a\n- b\n\n1. x\n2. y\n"));

  it("headings", () => {
    expect(b[0]).toMatchObject({ type: "heading", attrs: { level: 1 } });
  });
  it("bold and italic marks", () => {
    const marks = b[1].content?.flatMap((n) => n.marks?.map((m) => m.type) ?? []);
    expect(marks).toEqual(["bold", "italic"]);
  });
  it("bullet and numbered lists", () => {
    expect(b[2].type).toBe("bulletList");
    expect(b[2].content).toHaveLength(2);
    expect(b[3].type).toBe("orderedList");
  });
});

describe("importFile", () => {
  const buf = (s: string) => Buffer.from(s);

  it("titles from the filename", () => {
    expect(titleFromFilename("my_meeting-notes.v2.md")).toBe("my meeting notes.v2");
    expect(titleFromFilename(".txt")).toBe("Imported document");
  });

  it("only accepts txt, md, docx", () => {
    expect(extensionOf("a.TXT")).toBe("txt");
    expect(extensionOf("a.pdf")).toBeNull();
    expect(extensionOf("txt")).toBeNull();
  });

  it("rejects bad type, empty, whitespace-only and oversized files", async () => {
    await expect(importFile("a.pdf", buf("x"))).rejects.toThrow("Unsupported file type");
    await expect(importFile("a.txt", buf(""))).rejects.toThrow("empty");
    await expect(importFile("a.txt", buf(" \n\n "))).rejects.toThrow("no text");
    await expect(importFile("a.txt", Buffer.alloc(2 * 1024 * 1024 + 1, "a"))).rejects.toThrow("too large");
    await expect(importFile("a.txt", buf(""))).rejects.toBeInstanceOf(ImportError);
  });

  it("rejects a docx that isn't a docx", async () => {
    await expect(importFile("a.docx", buf("not a zip"))).rejects.toThrow("valid Word");
  });

  it("converts a real docx: headings, marks and lists survive", async () => {
    const out = await importFile("review.docx", readFileSync(new URL("./fixtures/sample.docx", import.meta.url)));
    const b = blocks(out.content);
    expect(out.title).toBe("review");
    expect(b[0]).toMatchObject({ type: "heading", attrs: { level: 1 } });
    const marks = b[1].content?.flatMap((n) => n.marks?.map((m) => m.type) ?? []);
    expect(marks).toEqual(["bold", "italic"]);
    expect(b.map((n) => n.type)).toContain("bulletList");
    expect(b.map((n) => n.type)).toContain("orderedList");
  });
});
