import { describe, expect, it } from "vitest";
import { canDelete, canEdit, canShare, canView, getAccess } from "../lib/permissions";

const doc = { ownerId: "alice" };
const shares = [
  { userId: "bob", role: "EDITOR" as const },
  { userId: "carol", role: "VIEWER" as const },
];

describe("getAccess", () => {
  it("owner", () => expect(getAccess(doc, shares, "alice")).toBe("owner"));
  it("editor", () => expect(getAccess(doc, shares, "bob")).toBe("editor"));
  it("viewer", () => expect(getAccess(doc, shares, "carol")).toBe("viewer"));
  it("stranger gets nothing", () => expect(getAccess(doc, shares, "dave")).toBeNull());
  it("owner wins even if they also appear in shares", () => {
    expect(getAccess(doc, [{ userId: "alice", role: "VIEWER" }], "alice")).toBe("owner");
  });
});

describe("what each access level can do", () => {
  const table = [
    ["owner", true, true, true, true],
    ["editor", true, true, false, false],
    ["viewer", true, false, false, false],
    [null, false, false, false, false],
  ] as const;

  it.each(table)("%s -> view %s, edit %s, share %s, delete %s", (access, view, edit, share, del) => {
    expect(canView(access)).toBe(view);
    expect(canEdit(access)).toBe(edit);
    expect(canShare(access)).toBe(share);
    expect(canDelete(access)).toBe(del);
  });
});
