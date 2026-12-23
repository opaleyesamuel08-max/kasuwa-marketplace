"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMarket, stage } from "@/api/market";
import { useCatalogue } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { formatNaira as money } from "@/lib/format";
import { Denied } from "../Auth";
import { OrderView, Timeline } from "../Orders";
import { Rail, Card } from "@/components/commerce/Products";
import { History, Returns, Reviews } from "./Purchases";
import { Money, Settings } from "./Personal";
import Community from "./Community";
import Missing from "@/app/not-found";

const sections = [
  [
    "My Kasuwa",
    "overview",
    "orders",
    "returns",
    "wishlist",
    "recently-viewed",
    "reviews",
  ],
  ["Money", "wallet", "vouchers", "loyalty", "payment-methods"],
  ["Personal", "profile", "addresses", "security", "preferences"],
  ["Connect", "notifications", "messages", "referrals", "support"],
];
const label = (k: string) => k.replaceAll("-", " ");
function Overview() {
  const { user, orders, person } = useMarket();
  const { products } = useCatalogue();
  const first = orders[0];
  return (
    <>
      <section className="welcome">
        <small>
          {person.points >= 1000
            ? "Gold"
            : person.points >= 500
              ? "Silver"
              : "Bronze"}{" "}
          member
        </small>
        <h1>Welcome, {user?.name.split(" ")[0]}</h1>
        <p>Your shopping activity in one place.</p>
      </section>
      <div className="stats">
        {[
          [
            "Open orders",
            orders.filter((x) => !["Delivered", "Cancelled"].includes(stage(x)))
              .length,
            "orders",
          ],
          ["Wallet", money(person.wallet), "wallet"],
          ["Points", person.points, "loyalty"],
          [
            "Vouchers",
            2 + person.rewards.length - person.used.length,
            "vouchers",
          ],
        ].map(([title, n, url]) => (
          <Link key={title} href={"/account/" + url}>
            {title}
            <b>{n}</b>
          </Link>
        ))}
      </div>
      {first ? (
        <>
          <Link className="action" href={"/account/orders/" + first.number}>
            Latest order · {first.number}
          </Link>
          <Timeline order={first} />
        </>
      ) : (
        <section className="panel">
          <h2>No orders yet</h2>
          <Link href="/search">Explore products</Link>
        </section>
      )}
      <div className="chips">
        <Link href="/account/reviews">Write a review</Link>
        <Link href="/account/addresses">Manage addresses</Link>
        <Link href="/account/orders">Buy again</Link>
      </div>
      <Rail
        title="Recommended for you"
        items={products.filter((p) => p.stock && p.rating >= 4.6)}
      />
    </>
  );
}
function Collection({ wishlist }: { wishlist: boolean }) {
  const { saved, recent, update } = useShop();
  const { products } = useCatalogue();
  const ids = wishlist ? saved : recent;
  const [shared, set] = useState(false);
  if (!ids.length)
    return (
      <div className="panel">
        <p>
          {wishlist
            ? "Tap a heart to save an item."
            : "Products you open will appear here."}
        </p>
        <Link href="/search">Start shopping</Link>
      </div>
    );
  const items = ids.flatMap((id) => products.filter((p) => p.id === id));
  return (
    <>
      {wishlist ? (
        <button
          className="action"
          onClick={async () => {
            const link = location.origin + "/search?list=" + ids.join(",");
            try {
              await navigator.clipboard.writeText(link);
              set(true);
            } catch {
              window.prompt("Copy this collection link", link);
            }
          }}
        >
          {shared ? "Copied" : "Share product list"}
        </button>
      ) : (
        <button className="action" onClick={() => update({ recent: [] })}>
          Clear history
        </button>
      )}
      <div className="gridProducts">
        {items.map((p) => (
          <Card p={p} key={p.id} move={wishlist} />
        ))}
      </div>
    </>
  );
}
function Content({ path }: { path: string[] }) {
  const [page, sub, arg] = path;
  switch (page) {
    case undefined:
    case "overview":
      return <Overview />;
    case "orders":
      return sub ? <OrderView number={sub} /> : <History />;
    case "returns":
      return <Returns number={sub === "new" ? arg : undefined} />;
    case "reviews":
      return <Reviews />;
    case "wishlist":
    case "recently-viewed":
      return <Collection wishlist={page === "wishlist"} />;
    case "wallet":
    case "loyalty":
    case "vouchers":
    case "payment-methods":
      return <Money page={page} />;
    case "profile":
    case "addresses":
    case "security":
    case "preferences":
      return <Settings page={page} />;
    case "messages":
    case "support":
    case "notifications":
    case "referrals":
      return <Community page={page} ticket={sub} />;
    default:
      return <Missing />;
  }
}
export default function Dashboard({ path }: { path: string[] }) {
  const { user, switchTo, person } = useMarket();
  const router = useRouter();
  const page = path[0] || "overview";
  if (user?.role !== "customer") return <Denied />;
  return (
    <div className="dashboard">
      <aside className="accountMenu">
        <div className="identity">
          <strong>{user.name.slice(0, 1).toUpperCase()}</strong>
          <span>
            {user.name}
            <small>{user.email}</small>
          </span>
        </div>
        <select
          aria-label="Account navigation"
          value={page}
          onChange={(e) => router.push("/account/" + e.target.value)}
        >
          {sections.map(([title, ...links]) => (
            <optgroup key={title} label={title}>
              {links.map((k) => (
                <option key={k} value={k}>
                  {label(k)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <nav aria-label="Customer">
          {sections.map(([title, ...links]) => (
            <section key={title}>
              <h3>{title}</h3>
              {links.map((k) => (
                <Link
                  key={k}
                  aria-current={k === page ? "page" : undefined}
                  href={"/account/" + k}
                >
                  {label(k)}{" "}
                  {k === "notifications" &&
                  person.notifications.some((n) => !n.read)
                    ? "●"
                    : ""}
                </Link>
              ))}
            </section>
          ))}
        </nav>
        <button
          onClick={() => {
            switchTo("guest");
            router.replace("/");
          }}
        >
          Sign out
        </button>
      </aside>
      <section className="min-w-0 space-y-4">
        {page !== "overview" && <h1 className="capitalize">{label(page)}</h1>}
        <Content path={path} />
      </section>
    </div>
  );
}
