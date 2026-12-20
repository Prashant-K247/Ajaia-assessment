"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type U = { name: string; email: string };

export default function LoginForm({ users }: { users: U[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error?.message ?? "Couldn't sign in");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <label htmlFor="email">Email</label>
      <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alice@example.com" required autoFocus />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>Sign in</button>
      <div className="muted small">
        Test accounts:
        <ul className="plain">
          {users.map((u) => (
            <li key={u.email}>
              <button type="button" className="link" onClick={() => setEmail(u.email)}>{u.email}</button> <span>({u.name})</span>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
