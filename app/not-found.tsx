import Link from "next/link";

export default function NotFound() {
  return (
    <main className="narrow">
      <h1>No access</h1>
      <p className="muted">This document doesn't exist, or it hasn't been shared with you.</p>
      <p><Link href="/">Back to your documents</Link></p>
    </main>
  );
}
