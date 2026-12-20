import { z } from "zod";

export const title = z.string().trim().min(1, "Title can't be empty").max(120, "Title is too long (120 characters max)");

// we only check the envelope here. TipTap drops anything it doesn't know when it loads the doc.
const content = z
  .object({ type: z.literal("doc"), content: z.array(z.any()).optional() })
  .passthrough()
  .refine((c) => JSON.stringify(c).length < 1_000_000, "Document is too large");

export const createDocBody = z.object({ title: title.optional() });
export const updateDocBody = z
  .object({ title: title.optional(), content: content.optional() })
  .refine((b) => b.title !== undefined || b.content !== undefined, "Nothing to update");

export const shareBody = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  role: z.enum(["VIEWER", "EDITOR"], { error: "Role must be Viewer or Editor" }),
});

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const IMPORT_EXTENSIONS = ["txt", "md", "docx"] as const;
