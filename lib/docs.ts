import { db } from "./db";
import { getAccess } from "./permissions";

export const emptyContent = { type: "doc", content: [{ type: "paragraph" }] };

// the one place that loads a doc together with what this user may do with it.
// returns null for "doesn't exist" and "not yours" alike so we never leak which ids exist.
export async function getDocForUser(id: string, userId: string) {
  const doc = await db.document.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      lastEditor: { select: { name: true } },
      shares: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });
  if (!doc) return null;
  const access = getAccess(doc, doc.shares, userId);
  if (!access) return null;
  return { doc, access };
}

export async function listDocsForUser(userId: string) {
  const select = {
    id: true,
    title: true,
    updatedAt: true,
    owner: { select: { name: true } },
  } as const;
  const [mine, shared] = await Promise.all([
    db.document.findMany({ where: { ownerId: userId }, select, orderBy: { updatedAt: "desc" } }),
    db.document.findMany({
      where: { shares: { some: { userId } } },
      select: { ...select, shares: { where: { userId }, select: { role: true } } },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  return { mine, shared };
}
