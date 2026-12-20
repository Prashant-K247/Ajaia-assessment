type Node = { type: string; text?: string; marks?: { type: string }[]; attrs?: Record<string, unknown>; content?: Node[] };

function inline(nodes: Node[] = []) {
  return nodes
    .map((n) => {
      if (n.type === "hardBreak") return "  \n";
      let t = n.text ?? "";
      const marks = (n.marks ?? []).map((m) => m.type);
      if (marks.includes("bold")) t = `**${t}**`;
      if (marks.includes("italic")) t = `*${t}*`;
      // markdown has no underline, plain html is the usual fallback
      if (marks.includes("underline")) t = `<u>${t}</u>`;
      return t;
    })
    .join("");
}

function block(n: Node, indent = ""): string {
  switch (n.type) {
    case "heading":
      return `${"#".repeat(Number(n.attrs?.level ?? 1))} ${inline(n.content)}`;
    case "paragraph":
      return inline(n.content);
    case "bulletList":
    case "orderedList": {
      const start = Number(n.attrs?.start ?? 1);
      return (n.content ?? [])
        .map((li, i) => {
          const marker = n.type === "bulletList" ? "-" : `${start + i}.`;
          const [first, ...rest] = li.content ?? [];
          const head = first ? block(first, indent) : "";
          const tail = rest.map((r) => block(r, indent + "  ")).join("\n");
          return `${indent}${marker} ${head}${tail ? "\n" + tail : ""}`;
        })
        .join("\n");
    }
    default:
      return inline(n.content); // known limitation: unknown nodes lose their wrapper
  }
}

export function toMarkdown(doc: Node) {
  return (doc.content ?? []).map((n) => block(n)).join("\n\n") + "\n";
}
