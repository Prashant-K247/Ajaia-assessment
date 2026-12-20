import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notFound, fail, requireUser, route, unauthorized } from "@/lib/api";
import { getDocForUser } from "@/lib/docs";
import { canShare } from "@/lib/permissions";

type Ctx = { params: Promise<{ id: string; userId: string }> };

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const { id, userId } = await params;
  const found = await getDocForUser(id, user.id);
  if (!found) return notFound();
  if (!canShare(found.access)) return fail(403, "forbidden", "Only the owner can change sharing");
  await db.documentShare.deleteMany({ where: { documentId: id, userId } });
  return NextResponse.json({ ok: true });
});
