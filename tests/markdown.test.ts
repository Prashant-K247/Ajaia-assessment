import { expect, it } from "vitest";
import { markdownToContent } from "../lib/import";
import { toMarkdown } from "../lib/markdown";

it("round trips common markdown", () => {
  const md = "# Title\n\nSome **bold** and *italic* text.\n\n- one\n- two\n\n1. first\n2. second\n";
  expect(toMarkdown(markdownToContent(md) as never)).toBe(md);
});
