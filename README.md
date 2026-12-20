Deployed link - https://ajaia-assessment-o9jl.onrender.com/login
video explaination - https://drive.google.com/file/d/1-xNpj-Xw852Bb4P_O1g2ol64wBQuNnI4/view?usp=sharing
Code Drive link - https://drive.google.com/drive/folders/1-DF27pDCCkzUEZQyzxLW6dw2voM_y5Us?usp=drive_link

# Ajaia Docs

A small collaborative-ish document editor, built for the take-home. You can write, format, import, and share documents with other users. It is not real-time: two people editing the same doc at once will overwrite each other (see Known issues).

Stack: Next.js (App Router) + TypeScript, TipTap for the editor, Postgres through Prisma, zod for validation, mammoth / marked for imports, Vitest for tests.

## Running it locally

You need Node 20+ and a Postgres database. A local one is fine, or a free Neon project.

```bash
git clone <this repo> && cd ajaia-docs
npm install
cp .env.example .env        # then fill in DATABASE_URL and SESSION_SECRET
npx prisma migrate dev      # creates the tables
npm run seed                # 3 users, 3 documents
npm run dev                 # http://localhost:3000
```

Env vars:

- `DATABASE_URL` - Postgres connection string
- `SESSION_SECRET` - at least 16 random characters, signs the session cookie

`npm run seed` can be re-run any time. It resets the demo users' documents back to the starting state.

## Test accounts

| Email | Name | What to look at |
| --- | --- | --- |
| alice@example.com | Alice Chen | owns "Weekly product sync" (shared with Bob and Carol) and the project brief |
| bob@example.com | Bob Martin | editor on the sync notes, owns "Reading list" |
| carol@example.com | Carol Okafor | viewer on the sync notes |

## Auth is mocked on purpose

There are no passwords. The login page takes an email, and if a user with that email exists the server sets a signed, httpOnly cookie (HMAC of the user id and an expiry, 7 days). Anyone who knows an email can log in as that person. That was a deliberate shortcut to spend the time on the document and sharing logic. Everything that checks "who is this" goes through one function (`getCurrentUser` in `lib/session.ts`), so swapping in a real provider means changing that one place and the login page.

## Importing files

The "Import file" button on the document list takes `.txt`, `.md` and `.docx`, up to 2 MB, and creates a new document titled after the filename.

- `.txt`: blank lines become paragraphs, single newlines become line breaks.
- `.md`: headings, bold, italic, bullet and numbered lists.
- `.docx`: best-effort. Headings, bold, italic and lists survive. Tables and images don't. Text inside a table comes through as plain paragraphs, images are dropped. Underline in Word files is not preserved.

Empty files, whitespace-only files, other file types and anything over 2 MB get an error message instead of a document.

## Tests

```bash
npm test
```

Covers the permission rules (owner / editor / viewer / stranger), the import converter (txt, md, a real docx fixture, and the bad-input cases), the session token, and a markdown export round trip. These are unit tests. There are no tests for the API routes or the React components. I checked those by hand (see SUBMISSION.md).
