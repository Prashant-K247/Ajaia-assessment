import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  const users = await db.user.findMany({ orderBy: { name: "asc" }, select: { name: true, email: true } });
  return (
    <main className="narrow">
      <h1>Ajaia Docs</h1>
      <p className="muted">Sign in with a test account. There are no passwords in this version.</p>
      <LoginForm users={users} />
    </main>
  );
}
