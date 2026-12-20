"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import { extensions } from "@/lib/extensions";
import Time from "./Time";
import Toolbar from "./Toolbar";
import ShareDialog from "./ShareDialog";

type Props = {
  id: string;
  initialTitle: string;
  initialContent: object;
  access: "owner" | "editor" | "viewer";
  ownerName: string;
  userName: string;
  lastEditedBy: string | null;
  updatedAt: string;
};

type Status = "saved" | "dirty" | "saving" | "error";

const SAVE_DELAY = 1000;
const RETRY_DELAY = 5000;

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return body?.error?.message ?? "Couldn't save";
}

export default function Editor(p: Props) {
  const router = useRouter();
  const canEdit = p.access !== "viewer";
  const isOwner = p.access === "owner";

  const [title, setTitle] = useState(p.initialTitle);
  const [titleError, setTitleError] = useState("");
  const [status, setStatus] = useState<Status>("saved");
  const [saveError, setSaveError] = useState("");
  const [savedAt, setSavedAt] = useState(p.updatedAt);
  const [lastBy, setLastBy] = useState(p.lastEditedBy);
  const [showShare, setShowShare] = useState(false);

  const savedTitle = useRef(p.initialTitle);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const dirty = useRef(false);

  const editor = useEditor({
    extensions,
    content: p.initialContent,
    editable: canEdit,
    immediatelyRender: false, // avoids an SSR hydration mismatch
    onUpdate: () => {
      dirty.current = true;
      setStatus("dirty");
      schedule(SAVE_DELAY);
    },
  });

  const save = useCallback(async () => {
    if (!editor || !dirty.current) return;
    if (inFlight.current) return; // the finally block below re-checks dirty
    inFlight.current = true;
    dirty.current = false; // anything typed from here on marks it dirty again
    setStatus("saving");
    try {
      const res = await fetch(`/api/documents/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editor.getJSON() }),
      });
      if (!res.ok) throw new Error(await readError(res));
      const { updatedAt } = await res.json();
      setSavedAt(updatedAt);
      setLastBy(p.userName);
      setSaveError("");
      setStatus(dirty.current ? "dirty" : "saved");
    } catch (err) {
      dirty.current = true; // content stays in the editor and gets retried
      setSaveError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "");
      setStatus("error");
      schedule(RETRY_DELAY);
    } finally {
      inFlight.current = false;
      if (dirty.current && !timer.current) schedule(SAVE_DELAY);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, p.id]);

  function schedule(ms: number) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      save();
    }, ms);
  }

  // warn before leaving with unsaved changes
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current || inFlight.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function commitTitle() {
    const next = title.trim();
    if (next === savedTitle.current) return setTitle(next);
    if (!next) {
      setTitle(savedTitle.current);
      return setTitleError("Title can't be empty");
    }
    setTitleError("");
    try {
      const res = await fetch(`/api/documents/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: next }),
      });
      if (!res.ok) {
        setTitle(savedTitle.current);
        return setTitleError(await readError(res));
      }
      savedTitle.current = next;
      setTitle(next);
      setSavedAt((await res.json()).updatedAt);
      setLastBy(p.userName);
    } catch {
      setTitleError("Couldn't rename, check your connection");
    }
  }

  async function remove() {
    if (!confirm("Delete this document? This can't be undone.")) return;
    const res = await fetch(`/api/documents/${p.id}`, { method: "DELETE" });
    if (!res.ok) return alert(await readError(res));
    dirty.current = false;
    router.push("/");
    router.refresh();
  }

  const statusText =
    status === "saving" ? "Saving..." :
    status === "error" ? "Couldn't save, retrying" :
    status === "dirty" ? "Unsaved changes" : "Saved";

  return (
    <div className="editor-wrap">
      <div className="doc-head">
        <a href="/" className="muted small">← All documents</a>
        <div className="btns">
          <a className="btn" href={`/api/documents/${p.id}/export`} download>Export .md</a>
          {isOwner && <button onClick={() => setShowShare(true)}>Share</button>}
          {isOwner && <button className="danger" onClick={remove}>Delete</button>}
        </div>
      </div>

      <input
        className="title-input"
        type="text"
        value={title}
        maxLength={120}
        disabled={!canEdit}
        aria-label="Document title"
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commitTitle}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
      {titleError && <p className="error" role="alert">{titleError}</p>}

      <div className="meta">
        <span>
          {p.access === "owner" ? "Owned by you" : `Owned by ${p.ownerName}`}
          {lastBy && <> · Last edited by {lastBy}, <Time value={savedAt} /></>}
        </span>
        {canEdit && (
          <span className={status === "error" ? "status err" : "status"} aria-live="polite">
            {statusText}
            {status === "error" && (
              <> {saveError && <>({saveError}) </>}<button className="link" onClick={() => { if (timer.current) clearTimeout(timer.current); timer.current = null; save(); }}>Retry now</button></>
            )}
          </span>
        )}
      </div>

      {!canEdit && <div className="notice">You have view-only access to this document.</div>}

      {editor && <Toolbar editor={editor} disabled={!canEdit} />}
      <div className="page-sheet"><EditorContent editor={editor} /></div>

      {showShare && <ShareDialog docId={p.id} onClose={() => setShowShare(false)} />}
    </div>
  );
}
