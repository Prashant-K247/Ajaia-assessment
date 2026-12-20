"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const ACCEPT = ".txt,.md,.docx";

async function errorMessage(res: Response) {
  const body = await res.json().catch(() => null);
  return body?.error?.message ?? "Something went wrong";
}

export default function ListActions() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!res.ok) return setError(await errorMessage(res));
      const { id } = await res.json();
      router.push(`/docs/${id}`);
    } catch {
      setError("Couldn't reach the server");
    } finally {
      setBusy(false);
    }
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still fires
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch("/api/import", { method: "POST", body: form });
      if (!res.ok) return setError(await errorMessage(res));
      const { id } = await res.json();
      router.push(`/docs/${id}`);
    } catch {
      setError("Couldn't reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="actions" style={{ marginBottom: 8 }}>
        <button className="primary" onClick={create} disabled={busy}>New document</button>
        <button onClick={() => fileInput.current?.click()} disabled={busy}>Import file</button>
        <span className="muted small">.txt, .md or .docx, up to 2 MB</span>
        <input ref={fileInput} type="file" accept={ACCEPT} onChange={upload} hidden />
      </div>
      <div style={{ minHeight: 22, marginBottom: 14 }}>{error && <p className="error" role="alert">{error}</p>}</div>
    </div>
  );
}
