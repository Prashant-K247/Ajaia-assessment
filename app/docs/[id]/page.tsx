import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getDocForUser } from "@/lib/docs";
import Editor from "@/components/Editor";

export const dynamic = "force-dynamic";

export default async function DocPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const found = await getDocForUser((await params).id, user.id);
  if (!found) notFound();
  const { doc, access } = found;

  return (
    <Editor
      id={doc.id}
      initialTitle={doc.title}
      initialContent={doc.content as object}
      access={access!}
      ownerName={doc.owner.name}
      userName={user.name}
      lastEditedBy={doc.lastEditor?.name ?? null}
      updatedAt={doc.updatedAt.toISOString()}
    />
  );
}
