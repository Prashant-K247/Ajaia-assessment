import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fail, parseBody, requireUser, route, unauthorized } from "@/lib/api";
import { createDocBody } from "@/lib/schemas";
import { emptyContent, listDocsForUser } from "@/lib/docs";

export const GET = route(async () => {
  const user = await requireUser();
  if (!user) return unauthorized();
  return NextResponse.json(await listDocsForUser(user.id));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  if (!user) return unauthorized();
  const { data, error } = await parseBody(req, createDocBody);
  if (error) return error;
  const doc = await db.document.create({
    data: { title: data.title ?? "Untitled document", content: emptyContent, ownerId: user.id, lastEditorId: user.id },
    select: { id: true },
  });
  return NextResponse.json(doc, { status: 201 });
});
