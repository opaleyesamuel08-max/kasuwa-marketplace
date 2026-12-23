"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { productPath, useCatalogue } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { formatNaira, slug } from "@/lib/format";
import { Rail, Stores } from "@/components/commerce/Products";
import Missing from "@/app/not-found";
import Catalogue, { Flash } from "./Catalogue";
import Detail from "./Detail";
import CartSummary from "@/components/commerce/CartSummary";
import Checkout from "./Checkout";
import { OrderView, Tracker } from "./Orders";
function Compare() {
  const { compare, toggle } = useShop();
  const { products } = useCatalogue();
  const items = products.filter((p) => compare.includes(p.id));
  if (!items.length)
    return (
      <>
        <h1>No products to compare yet</h1>
        <Link href="/search">Choose Compare on up to four product pages →</Link>
      </>
    );
  const rows = items.map(
    (p) =>
      ({
        ...p.specs,
        Price: formatNaira(p.price),
        Rating: p.rating,
        Stock: p.stock,
      }) as Record<string, number | string>,
  );
  return (
    <section className="blockBox overflow-auto p-5">
      <h1>Compare products</h1>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            {items.map((p) => (
              <th key={p.id}>
                <Link href={productPath(p)}>
                  <Image src={p.images[0]} width={120} height={120} alt="" />
                  {p.name}
                </Link>
                <button onClick={() => toggle("compare", p.id)}>Remove</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).map((k) => (
            <tr
              key={k}
              className={
                new Set(rows.map((r) => r[k])).size > 1 ? "bg-primary-soft" : ""
              }
            >
              <th>{k}</th>
              {rows.map((row, i) => (
                <td key={i}>{row[k] || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
const pages: Record<string, string> = {
  about:
    "Kasuwa connects shoppers with independent merchants across Nigeria. This frontend demo uses sample listings, prices and reviews.",
  terms:
    "This is a demonstration marketplace. Listings and offers are simulated and no binding purchases or payments can be made.",
  privacy:
    "Browsing history, preferences and saved items stay in this browser. Use Account → Reset demo data to clear them. Please use sample details only.",
  "returns-policy":
    "Eligible items can be returned free within seven days of delivery. Keep the original packaging and accessories. Request a return from your account within seven days of delivery.",
  "shipping-info":
    "Choose your city to preview delivery dates. Lagos orders from ₦25,000 qualify for free delivery. Otherwise pickup starts at ₦650 and door delivery at ₦1,500.",
  track:
    "Order number and phone tracking will be available with simulated orders in Phase 2.",
};
const topics: Record<string, string> = {
  orders: "Open your cart to check out, then track your reference in Orders.",
  payments: "Payments will be simulated. Never enter real banking details.",
  delivery: pages["shipping-info"],
  returns: pages["returns-policy"],
  account: "Sign in with a demo account to view your orders and saved items.",
  selling: "Visit Sell on Kasuwa to preview registration steps.",
  vouchers: "Enter KASUWA10 in the cart on purchases of at least ₦5,000.",
};
export default function Screen({ path: [area, id, sub] }: { path: string[] }) {
  const { products, categories, sellers, brands } = useCatalogue();
  const { toggle, following, open, tell } = useShop();
  const [query, set] = useState("");
  const tab = useSearchParams().get("tab") || "Home";
  if (area === "cart")
    return (
      <>
        <h1>Shopping cart</h1>
        <CartSummary full />
      </>
    );
  if (area === "checkout")
    return id === "success" && sub ? (
      <OrderView number={sub} confirmation />
    ) : !id ? (
      <Checkout />
    ) : (
      <Missing />
    );
  if (area === "track") return <Tracker />;
  if (area === "p") {
    const p = products.find((x) => x.slug === id);
    return p ? <Detail key={p.id} p={p} /> : <Missing />;
  }
  if (area === "c") {
    const c = categories.find((x) => x.slug === id);
    const name = c?.subs.find((s) => slug(s) === sub);
    if (!c || (sub && !name)) return <Missing />;
    return (
      <>
        <div className="chips">
          <Link href={"/c/" + id}>All {c.name}</Link>
          {c.subs.map((s) => (
            <Link key={s} href={"/c/" + id + "/" + slug(s)}>
              {s}
            </Link>
          ))}
        </div>
        <Catalogue
          title={name || c.name}
          base={products.filter(
            (p) => p.category === id && (!name || p.sub === name),
          )}
        />
      </>
    );
  }
  if (area === "search")
    return <Catalogue title="All products" base={products} />;
  if (area === "flash-sales") return <Flash />;
  if (area === "deals")
    return (
      <>
        <div className="chips">
          {categories.map((c) => (
            <Link key={c.slug} href={"/deals?category=" + c.slug}>
              {c.name}
            </Link>
          ))}
        </div>
        <Catalogue title="Deals" base={products.filter((p) => p.oldPrice)} />
      </>
    );
  if (area === "compare") return <Compare />;
  if (area === "official-stores")
    return (
      <>
        <Stores />
        <Rail
          title="Featured products"
          items={products.filter((p) => p.official)}
        />
      </>
    );
  if (area === "brand" || area === "store") {
    const brand =
      area === "brand" ? brands.find((x) => slug(x) === id) : undefined;
    const items = products.filter((p) =>
      area === "brand" ? p.brand === brand : p.seller === id,
    );
    const s = sellers.find((x) => x.slug === items[0]?.seller);
    if (!s) return <Missing />;
    return (
      <>
        <section className="strip">
          <div>
            <h1>{brand || s.storeName}</h1>
            {brand ? (
              <Link href={"/store/" + s.slug}>Visit {s.storeName} →</Link>
            ) : (
              <p>
                {s.score}% positive ·{" "}
                {s.followers + Number(following.includes(s.slug))} followers ·
                Since {s.joinedAt}
              </p>
            )}
          </div>
          <button onClick={() => toggle("following", s.slug)}>
            {following.includes(s.slug) ? "Following" : "Follow"}
          </button>
        </section>
        {!brand && (
          <div className="chips">
            {["Home", "All products", "Reviews", "About"].map((x) => (
              <Link
                aria-current={tab === x ? "page" : undefined}
                key={x}
                href={"?tab=" + encodeURIComponent(x)}
              >
                {x}
              </Link>
            ))}
          </div>
        )}
        {tab === "About" ? (
          <p>
            Based in {s.city}, Nigeria · {s.storeName} specialises in{" "}
            {items[0].category}. Orders dispatch in 24 hours.
          </p>
        ) : tab === "Reviews" ? (
          <p>
            ★ {s.score}% positive · “Quick dispatch and helpful service.” — Ada,
            Lagos (sample)
          </p>
        ) : (
          <>
            {tab === "Home" && <Rail title="Best sellers" items={items} />}
            <Catalogue title="All products" base={items} />
          </>
        )}
      </>
    );
  }
  if (area === "sell")
    return (
      <section className="blockBox p-6 space-y-5">
        <h1>Sell on Kasuwa</h1>
        <p>
          Reach shoppers across Nigeria with a dedicated shop, delivery support
          and sales reports.
        </p>
        <table>
          <tbody>
            <tr>
              <th>Listing</th>
              <td>Free</td>
            </tr>
            <tr>
              <th>Sample commission</th>
              <td>5% per sale</td>
            </tr>
          </tbody>
        </table>
        <ol>
          <li>1. Create an account</li>
          <li>2. Verify your business</li>
          <li>3. List your products</li>
          <li>4. Start shipping</li>
        </ol>
        <blockquote>
          “My shop now reaches customers outside Kano.” — Amina (sample)
        </blockquote>
        <button
          className="action"
          onClick={() => tell("Merchant onboarding arrives in Phase 3")}
        >
          Start selling
        </button>
      </section>
    );
  if (area === "help") {
    if (id && !topics[id]) return <Missing />;
    return (
      <section className="blockBox p-6 space-y-4">
        <h1>Help centre</h1>
        <input
          placeholder="Search help"
          aria-label="Search help"
          onChange={(e) => set(e.target.value.toLowerCase())}
        />
        <div className="chips">
          {Object.keys(topics).map((k) => (
            <Link href={"/help/" + k} key={k}>
              {k}
            </Link>
          ))}
        </div>
        {Object.entries(topics)
          .filter(
            ([k, v]) =>
              (!id || k === id) && (k + v).toLowerCase().includes(query),
          )
          .map(([k, v]) => (
            <details key={k} open={!!id}>
              <summary>{k}</summary>
              {v}
            </details>
          ))}
        <button onClick={() => open("Chat")}>Live chat</button>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            tell("Demo request received. No email was sent.");
            e.currentTarget.reset();
          }}
        >
          <h2>Contact us</h2>
          <input
            required
            type="email"
            aria-label="Email"
            placeholder="Demo email"
          />
          <textarea
            required
            aria-label="Message"
            placeholder="How can we help?"
          />
          <button className="action">Send</button>
        </form>
      </section>
    );
  }
  return (
    <section className="blockBox p-6 space-y-4">
      <h1 className="capitalize">{area.replaceAll("-", " ")}</h1>
      <p>{pages[area]}</p>
      <Link href="/">Back to shopping →</Link>
    </section>
  );
}
