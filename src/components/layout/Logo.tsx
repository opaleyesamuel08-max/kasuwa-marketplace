import Link from "next/link";

export default function Logo() {
  return (
    <Link
      href="/"
      aria-label="Kasuwa homepage"
      className="inline-flex min-h-11 items-center font-heading text-3xl font-extrabold tracking-tight text-primary"
    >
      kas
      <span className="relative">
        u
        <span
          aria-hidden="true"
          className="absolute -top-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-accent"
        />
      </span>
      wa
    </Link>
  );
}
