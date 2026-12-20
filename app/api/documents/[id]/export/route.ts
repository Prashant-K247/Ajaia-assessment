import { notFound, requireUser, route, unauthorized } from "@/lib/api";
import { getDocForUser } from "@/lib/docs";
import { toMarkdown } from "@/lib/markdown";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const found = await getDocForUser((await params).id, user.id);
  if (!found) return notFound();
  const name = found.doc.title.replace(/[^\w\- ]+/g, "").trim() || "document";
  return new Response(toMarkdown(found.doc.content as never), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.md"`,
    },
  });
});
