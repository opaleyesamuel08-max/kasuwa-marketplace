import Link from "next/link";
export default function Logo() {
  return (
    <Link className="wordmark" href="/" aria-label="Kasuwa homepage">
      kasuwa
      <span aria-hidden="true" />
    </Link>
  );
}
