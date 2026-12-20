"use client";
import { useEffect, useState } from "react";

type Share = { userId: string; name: string; email: string; role: "VIEWER" | "EDITOR" };

async function errorMessage(res: Response) {
  const body = await res.json().catch(() => null);
  return body?.error?.message ?? "Something went wrong";
}

export default function ShareDialog({ docId, onClose }: { docId: string; onClose: () => void }) {
  const [shares, setShares] = useState<Share[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"VIEWER" | "EDITOR">("VIEWER");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/documents/${docId}/shares`)
      .then(async (res) => (res.ok ? setShares((await res.json()).shares) : setError(await errorMessage(res))))
      .catch(() => setError("Couldn't load sharing settings"));
  }, [docId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/documents/${docId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      if (!res.ok) return setError(await errorMessage(res));
      const share: Share = await res.json();
      setShares((s) => [...(s ?? []), share]);
      setEmail("");
    } catch {
      setError("Couldn't reach the server");
    } finally {
      setBusy(false);
    }
  }

  async function remove(userId: string) {
    setError("");
    try {
      const res = await fetch(`/api/documents/${docId}/shares/${userId}`, { method: "DELETE" });
      if (!res.ok) return setError(await errorMessage(res));
      setShares((s) => (s ?? []).filter((x) => x.userId !== userId));
    } catch {
      setError("Couldn't reach the server");
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Share document">
        <h2>Share this document</h2>
        <form onSubmit={add} className="row">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email of an existing user" aria-label="Email" required autoFocus />
          <select value={role} onChange={(e) => setRole(e.target.value as "VIEWER" | "EDITOR")} aria-label="Role">
            <option value="VIEWER">Viewer</option>
            <option value="EDITOR">Editor</option>
          </select>
          <button className="primary" disabled={busy}>Share</button>
        </form>
        <div style={{ minHeight: 22, marginTop: 8 }}>{error && <p className="error" role="alert">{error}</p>}</div>

        {shares === null ? (
          !error && <p className="muted small">Loading</p>
        ) : shares.length === 0 ? (
          <p className="muted small">Not shared with anyone yet.</p>
        ) : (
          <ul className="share-list">
            {shares.map((s) => (
              <li key={s.userId}>
                <span>{s.name} <span className="muted small">{s.email}</span></span>
                <span>
                  <span className="muted small">{s.role === "EDITOR" ? "Editor" : "Viewer"}</span>{" "}
                  <button className="link danger" onClick={() => remove(s.userId)}>Remove</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div style={{ textAlign: "right", marginTop: 14 }}><button onClick={onClose}>Done</button></div>
      </div>
    </div>
  );
}
