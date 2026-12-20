# Architecture

One Next.js app. Pages are server components that read from Postgres directly; the editor and dialogs are client components that talk to JSON route handlers under `app/api`.

## Data model

Three tables, in `prisma/schema.prisma`:

- **User**: id, unique email, name. Seeded, there is no sign-up.
- **Document**: id, title, `content` (JSON), `ownerId`, `lastEditorId`, timestamps. One owner per document.
- **DocumentShare**: document, user, role (`VIEWER` or `EDITOR`), unique on (document, user). Cascades when either side is deleted.

Ownership lives on the document and sharing lives in its own table, so "can this user do X" is always owner check plus at most one share row.

## Why TipTap JSON, not HTML

The editor's own format round-trips exactly: what you load is what you saved. HTML would pass through a parser on the way in, and every parse is a chance for formatting to drift. JSON is also easy to validate (envelope only, see below), easy to convert to other formats later (I already do Markdown on the server), and safe to render, because we never inject stored HTML into the page. Postgres `jsonb` stores it as is.

Imports go the other way: txt, md and docx are turned into HTML and then into TipTap JSON with the same extensions the editor uses, so anything the editor can't represent is dropped at import time rather than at load time.

## How permissions are enforced

- `lib/permissions.ts` is a pure module: `getAccess(doc, shares, userId)` returns `owner | editor | viewer | null`, and `canView / canEdit / canShare / canDelete` map that to what's allowed. This is what the tests cover.
- `getDocForUser` in `lib/docs.ts` is the only way routes and pages load a document by id. It returns the document and the caller's access, or `null`.
- Every route handler goes: authenticate, `getDocForUser`, check the specific `can*` function, then parse the body. Someone with no access gets 404 (same as a missing document, so ids don't leak). Someone with access but not enough of it gets 403 with a clear message.
- The UI hides buttons and disables the editor as a courtesy, but nothing relies on that. I tested the API directly with viewer, editor and stranger sessions.

Content validation only checks the envelope (`type: "doc"`, size under 1 MB). It doesn't walk the tree, since TipTap ignores nodes it doesn't know when it loads.

## Why mocked auth

The assignment is about documents and sharing. Real auth would have taken a big share of the time for something the reviewer doesn't need. The mock still does the important server-side part: a signed, httpOnly, expiring cookie, and every request resolves the user from it. Replacing it means changing `lib/session.ts` and the login page.

## Autosave

The editor waits 1 second after the last change, then sends the whole document. Only one save is in flight at a time. If you type during a save, it's marked dirty again and another save follows. If a save fails, the content stays in the editor, the status says "Couldn't save, retrying", and it retries every 5 seconds or immediately on "Retry now". Leaving with unsaved changes triggers the browser's warning.

## What I prioritised

Server-side permission checks, saving that doesn't lose content, honest error messages for imports and sharing, and a UI that stays out of the way. Then tests for the two pieces with real logic, and a seed that shows sharing straight away.

## What I cut, and why

All of it for time. A few hours is better spent making the core solid than adding more surface.

- **Real-time collaboration**: needs a sync layer (CRDT or OT) and a websocket host, which doesn't fit Vercel's free tier anyway. Last-write-wins is the honest limitation.
- **Comments / suggestions**: a second data model and a lot of editor work.
- **Version history**: needs snapshots plus a diff or restore UI. Could be added cheaply as periodic snapshots later.
- **PDF export**: Markdown export covers "get my text out". PDF means a rendering pipeline.
- **Real authentication / passwords**: see above.
- **Link-based sharing**: introduces public access and token management, a separate security surface.
- **Image uploads in the editor**: needs file storage, and the free tier has none I'd rely on.
- **Full permission matrix**: Viewer / Editor covers the brief. More roles is a change to one enum and `permissions.ts`.
