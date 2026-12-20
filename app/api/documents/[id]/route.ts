import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { notFound, fail, parseBody, requireUser, route, unauthorized } from "@/lib/api";
import { updateDocBody } from "@/lib/schemas";
import { getDocForUser } from "@/lib/docs";
import { canDelete, canEdit } from "@/lib/permissions";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const found = await getDocForUser((await params).id, user.id);
  if (!found) return notFound();
  const { doc, access } = found;
  return NextResponse.json({ id: doc.id, title: doc.title, content: doc.content, access, updatedAt: doc.updatedAt });
});

export const PATCH = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const found = await getDocForUser((await params).id, user.id);
  if (!found) return notFound();
  if (!canEdit(found.access)) return fail(403, "read_only", "You have view-only access to this document");

  const { data, error } = await parseBody(req, updateDocBody);
  if (error) return error;
  const updated = await db.document.update({
    where: { id: found.doc.id },
    data: { title: data.title, content: data.content as Prisma.InputJsonValue | undefined, lastEditorId: user.id },
    select: { updatedAt: true, title: true },
  });
  return NextResponse.json(updated);
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const found = await getDocForUser((await params).id, user.id);
  if (!found) return notFound();
  if (!canDelete(found.access)) return fail(403, "forbidden", "Only the owner can delete this document");
  await db.document.delete({ where: { id: found.doc.id } });
  return NextResponse.json({ ok: true });
});
