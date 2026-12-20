"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function TopBar({ userName }: { userName: string | null }) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="topbar">
      <Link href="/" className="brand">Ajaia Docs</Link>
      {userName && (
        <div className="who">
          <span>{userName}</span>
          <button onClick={logout}>Log out</button>
        </div>
      )}
    </header>
  );
}
