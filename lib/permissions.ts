export type Role = "VIEWER" | "EDITOR";
export type Access = "owner" | "editor" | "viewer" | null;

type DocLike = { ownerId: string };
type ShareLike = { userId: string; role: Role };

export function getAccess(doc: DocLike, shares: ShareLike[], userId: string): Access {
  if (doc.ownerId === userId) return "owner";
  const share = shares.find((s) => s.userId === userId);
  if (!share) return null;
  return share.role === "EDITOR" ? "editor" : "viewer";
}

export const canView = (a: Access) => a !== null;
export const canEdit = (a: Access) => a === "owner" || a === "editor";
// sharing and deleting stay with the owner, editors don't get to widen access
export const canShare = (a: Access) => a === "owner";
export const canDelete = (a: Access) => a === "owner";
