"use client";
import Link from "next/link";
import Image from "next/image";

import { Rail, Stores } from "@/components/commerce/Products";
import { homeRails } from "@/lib/selection";
import { Headphones, TicketPercent, Truck, Store } from "lucide-react";
import { Copy } from "@/features/Editors";
import { Fragment } from "react";
import Hero from "@/features/Hero";
import { useCatalogue, brandPath } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { image } from "@/lib/format";
const shortcuts = [
  ["Phones", 0, "phones-tablets"],
  ["Electronics", 1, "electronics"],
  ["Fashion", 13, "fashion"],
  ["Computing", 2, "computing"],
  ["Beauty", 5, "health-beauty"],
  ["Appliances", 3, "appliances"],
  ["Groceries", 7, "supermarket"],
  ["Gaming", 10, "gaming"],
  ["Home", 22, "home-office"],
  ["Sports", 25, "sporting-goods"],
] as const;
export default function Home() {
  const { products, categories, brands, rules, content = [] } = useCatalogue();
  const open = useShop((s) => s.open);
  const recent = useShop((s) => s.recent);
  const viewed = recent.flatMap((id) => products.filter((p) => p.id === id));
  const rails = homeRails(products, viewed);
  const sections: Record<string, React.ReactNode> = {
    Hero: <Hero />,
    Shortcuts: (
      <nav className="shortcuts">
        {shortcuts
          .filter(([, , key]) => categories.some((c) => c.slug === key))
          .map(([title, id, url]) => (
            <Link key={title} href={"/c/" + url}>
              <span>
                <Image src={image(id)} alt="" width={88} height={88} />
              </span>
              {title}
            </Link>
          ))}
      </nav>
    ),
    Flash: (
      <Rail title="Flash Sales" href="/flash-sales" flash items={rails.flash} />
    ),
    Categories: (
      <section className="blockBox">
        <div className="sectionHead">
          <h2>Shop by category</h2>
        </div>
        <div className="tiles">
          {categories.map((c) => (
            <Link key={c.slug} href={"/c/" + c.slug}>
              <Image src={image(c.image)} alt="" width={96} height={96} />
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    ),
    Top: (
      <>
        <nav className="serviceLinks" aria-label="Marketplace services">
          <Link href="/shipping-info">
            <Truck />
            Delivery options
          </Link>
          <Link href="/help/vouchers">
            <TicketPercent />
            Vouchers
          </Link>
          <button onClick={() => open("Call to order")}>
            <Headphones />
            Call to order
          </button>
          <Link href="/sell">
            <Store />
            Sell on Kasuwa
          </Link>
        </nav>
        <Rail title="Top selling items" href="/search" items={rails.top} />
      </>
    ),
    Deals: (
      <Link className="strip" href="/deals">
        Featured deals · Up to 50% off <span>Explore deals →</span>
      </Link>
    ),
    Cheap: (
      <Rail
        title="Deals under ₦10,000"
        items={rails.cheap}
        href="/deals?max=9999"
      />
    ),
    Phones: (
      <Rail
        title="Phones and tablets"
        items={rails.phones}
        href="/c/phones-tablets"
      />
    ),
    Home: (
      <Link className="strip" href="/c/home-office">
        Refresh your home <span>Shop furniture →</span>
      </Link>
    ),
    Appliances: (
      <Rail title="Appliances" items={rails.appliances} href="/c/appliances" />
    ),
    Fashion: (
      <Rail
        title="Fashion deals"
        items={rails.fashion}
        href="/deals?category=fashion"
      />
    ),
    Grocery: (
      <Link className="strip" href="/c/supermarket">
        Fresh market picks <span>Shop grocery →</span>
      </Link>
    ),
    Recommended: <Rail title="Recommended for you" items={rails.recommended} />,
    Stores: <Stores />,
    Recent: <Rail title="Recently viewed" items={viewed} />,
    Brands: (
      <section className="blockBox">
        <div className="sectionHead">
          <h2>Top brands</h2>
        </div>
        <div className="tiles">
          {brands.slice(0, 12).map((b) => (
            <Link href={brandPath(b)} key={b}>
              <b>{b}</b>
            </Link>
          ))}
        </div>
      </section>
    ),
    About: (
      <details className="blockBox p-5">
        <summary>Shopping online in Nigeria with Kasuwa · Read more</summary>
        Explore local merchants, compare prices in naira and check delivery to
        your city before you shop. Browse phones, fashion, groceries and
        everyday essentials in one place.
      </details>
    ),
  };
  return (
    <>
      <h1 className="sr-only">{rules?.name || "Kasuwa"} Marketplace</h1>
      {rules?.maintenance && (
        <p role="alert" className="strip">
          Checkout temporarily paused for maintenance.
        </p>
      )}
      {content
        .filter((c) => c.kind !== "Campaign")
        .map((c) =>
          c.kind === "Product" || c.kind === "Flash" ? (
            <Rail
              key={c.id}
              title={c.title}
              items={products.filter((p) => p.id === c.target)}
            />
          ) : ["FAQ", "Page"].includes(c.kind) ? (
            <details key={c.id} className="blockBox p-5">
              <summary>{c.title}</summary>
              <Copy text={c.target} />
            </details>
          ) : (
            <Link
              key={c.id}
              className="strip"
              href={
                (c.kind === "Merchant"
                  ? "/store/"
                  : c.kind === "Category"
                    ? "/c/"
                    : c.kind === "Voucher"
                      ? "/help/vouchers"
                      : "") + (c.kind === "Voucher" ? "" : c.target)
              }
            >
              {c.image && (
                <picture>
                  <source
                    media="(max-width:600px)"
                    srcSet={c.mobile || c.image}
                  />
                  <Image
                    src={c.image}
                    unoptimized
                    width={680}
                    height={220}
                    alt={c.title}
                  />
                </picture>
              )}
              {c.title} {c.kind === "Voucher" && c.value + "% off"}
            </Link>
          ),
        )}
      {(rules?.home ?? Object.keys(sections))
        .filter((k) => !rules?.disabledSections?.includes(k))
        .map((k) => (
          <Fragment key={k}>{sections[k]}</Fragment>
        ))}
    </>
  );
}
