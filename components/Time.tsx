"use client";
import { useEffect, useState } from "react";
import { formatWhen } from "@/lib/format";

// formatted after mount so it uses the viewer's timezone, not the server's (avoids a hydration mismatch too)
export default function Time({ value }: { value: string | Date }) {
  const [text, setText] = useState("");
  const iso = new Date(value).toISOString();
  useEffect(() => setText(formatWhen(iso)), [iso]);
  return <time dateTime={iso}>{text}</time>;
}
