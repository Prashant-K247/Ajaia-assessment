import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fail, parseBody, route } from "@/lib/api";
import { loginBody } from "@/lib/schemas";
import { setSession } from "@/lib/session";

export const POST = route(async (req: Request) => {
  const { data, error } = await parseBody(req, loginBody);
  if (error) return error;
  const user = await db.user.findUnique({ where: { email: data.email } });
  if (!user) return fail(404, "no_user", "No account with that email. Try one of the test accounts.");
  await setSession(user.id);
  return NextResponse.json({ ok: true });
});
