"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="container py-20">
      <h1>We couldn’t load this page</h1>
      <button className="action" onClick={reset}>
        Retry
      </button>{" "}
      <Link href="/help">Get help</Link>
    </main>
  );
}
