import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getCurrentUser } from "./session";

// every error from the API looks like { error: { code, message } }
export function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export const notFound = () => fail(404, "not_found", "Document not found");

export async function requireUser() {
  const user = await getCurrentUser();
  return user ?? null;
}

export async function parseBody<T>(req: Request, schema: ZodType<T>) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: fail(400, "bad_json", "Request body must be JSON") };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    return { error: fail(400, "invalid_input", result.error.issues[0]?.message ?? "Invalid input") };
  }
  return { data: result.data };
}

export const unauthorized = () => fail(401, "unauthorized", "Please log in");

// last-resort wrapper so a thrown error becomes JSON instead of an HTML page
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      console.error(err);
      return fail(500, "server_error", "Something went wrong on our side");
    }
  };
}
