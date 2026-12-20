import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { listDocsForUser } from "@/lib/docs";
import Time from "@/components/Time";
import ListActions from "@/components/ListActions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { mine, shared } = await listDocsForUser(user.id);

  return (
    <main className="page">
      <h1>Documents</h1>
      <ListActions />

      <section className="section">
        <h2>My documents</h2>
        {mine.length === 0 ? (
          <div className="empty">You don't have any documents yet. Create one or import a file.</div>
        ) : (
          <table className="docs">
            <thead><tr><th>Title</th><th>Last edited</th></tr></thead>
            <tbody>
              {mine.map((d) => (
                <tr key={d.id}>
                  <td><Link href={`/docs/${d.id}`}>{d.title}</Link></td>
                  <td className="muted"><Time value={d.updatedAt} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="section">
        <h2>Shared with me</h2>
        {shared.length === 0 ? (
          <div className="empty">Nothing has been shared with you.</div>
        ) : (
          <table className="docs">
            <thead><tr><th>Title</th><th>Owner</th><th>Last edited</th></tr></thead>
            <tbody>
              {shared.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link href={`/docs/${d.id}`}>{d.title}</Link>
                    <span className="tag">{d.shares[0]?.role === "EDITOR" ? "Can edit" : "View only"}</span>
                  </td>
                  <td>{d.owner.name}</td>
                  <td className="muted"><Time value={d.updatedAt} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
