import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fail, requireUser, route, unauthorized } from "@/lib/api";
import { ImportError, importFile } from "@/lib/import";
import { MAX_IMPORT_BYTES } from "@/lib/schemas";

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  if (!user) return unauthorized();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "bad_form", "Upload a file as multipart form data");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail(400, "no_file", "Choose a file to import");
  // check the declared size before reading it all into memory
  if (file.size > MAX_IMPORT_BYTES) return fail(413, "too_large", "File is too large (2 MB max)");

  try {
    const { title, content } = await importFile(file.name, Buffer.from(await file.arrayBuffer()));
    const doc = await db.document.create({
      data: { title, content: content as object, ownerId: user.id, lastEditorId: user.id },
      select: { id: true },
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (err) {
    if (err instanceof ImportError) return fail(400, "bad_import", err.message);
    throw err;
  }
});
