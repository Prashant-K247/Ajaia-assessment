import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notFound, fail, parseBody, requireUser, route, unauthorized } from "@/lib/api";
import { shareBody } from "@/lib/schemas";
import { getDocForUser } from "@/lib/docs";
import { canShare } from "@/lib/permissions";

type Ctx = { params: Promise<{ id: string }> };

const shape = (s: { role: string; user: { id: string; name: string; email: string } }) => ({
  userId: s.user.id,
  name: s.user.name,
  email: s.user.email,
  role: s.role,
});

export const GET = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const found = await getDocForUser((await params).id, user.id);
  if (!found) return notFound();
  if (!canShare(found.access)) return fail(403, "forbidden", "Only the owner can manage sharing");
  return NextResponse.json({ shares: found.doc.shares.map(shape) });
});

export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const found = await getDocForUser((await params).id, user.id);
  if (!found) return notFound();
  if (!canShare(found.access)) return fail(403, "forbidden", "Only the owner can share this document");

  const { data, error } = await parseBody(req, shareBody);
  if (error) return error;

  if (data.email === user.email) return fail(400, "self_share", "You already own this document");
  const target = await db.user.findUnique({ where: { email: data.email } });
  if (!target) return fail(404, "no_user", "No user with that email");
  if (found.doc.shares.some((s) => s.userId === target.id)) {
    return fail(409, "duplicate", `Already shared with ${target.name}. Remove them first to change the role.`);
  }

  const share = await db.documentShare.create({
    data: { documentId: found.doc.id, userId: target.id, role: data.role },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  return NextResponse.json(shape(share), { status: 201 });
});
