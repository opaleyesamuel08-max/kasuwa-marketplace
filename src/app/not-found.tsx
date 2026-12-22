import Link from "next/link";
export default function Missing() {
  return (
    <main className="container py-20 space-y-4">
      <h1>404 · We couldn’t find that page</h1>
      <form action="/search">
        <input
          name="q"
          aria-label="Search products"
          placeholder="Search products"
        />
        <button className="action">Search</button>
      </form>
      <div className="chips">
        <Link href="/">Home</Link>
        <Link href="/c/electronics">Electronics</Link>
        <Link href="/c/fashion">Fashion</Link>
      </div>
    </main>
  );
}
