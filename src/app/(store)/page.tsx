"use client";
import Link from "next/link";
import Image from "next/image";
import {
  Zap,
  BadgeCheck,
  Smartphone,
  ShoppingBasket,
  Shirt,
  Truck,
  Utensils,
  TicketPercent,
} from "lucide-react";
import { Rail, Stores } from "@/components/commerce/Products";
import Hero from "@/features/Hero";
import { useCatalogue, brandPath } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { image } from "@/lib/format";
const shortcuts = [
  ["Flash sales", Zap, "/flash-sales"],
  ["Official stores", BadgeCheck, "/official-stores"],
  ["Phones week", Smartphone, "/c/phones-tablets"],
  ["Grocery", ShoppingBasket, "/c/supermarket"],
  ["Fashion", Shirt, "/c/fashion"],
  ["Free delivery", Truck, "/shipping-info"],
  ["Kasuwa Food", Utensils, "/c/supermarket"],
  ["Vouchers", TicketPercent, "/help/vouchers"],
] as const;
export default function Home() {
  const { products, categories, brands } = useCatalogue();
  const recent = useShop((s) => s.recent);
  const viewed = recent.flatMap((id) => products.filter((p) => p.id === id));
  const groups = categories.map((c) =>
    products.filter((p) => p.category === c.slug),
  );
  return (
    <>
      <h1 className="sr-only">Kasuwa Marketplace</h1>
      <Hero />
      <nav className="shortcuts">
        {shortcuts.map(([title, Icon, url]) => (
          <Link key={title} href={url}>
            <span>
              <Icon />
            </span>
            {title}
          </Link>
        ))}
      </nav>
      <Rail
        title="Flash Sales"
        href="/flash-sales"
        flash
        items={products.filter((p) => p.flash)}
      />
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
      <Rail
        title="Top selling items"
        href="/search"
        items={products.slice(12)}
      />
      <Link className="strip" href="/deals">
        Featured deals · Up to 50% off <span>Explore deals →</span>
      </Link>
      <Rail
        title="Deals under ₦10,000"
        items={products.filter((p) => p.price < 10000 && p.oldPrice)}
        href="/deals?max=9999"
      />
      <Rail
        title="Phones and tablets"
        items={groups[0]}
        href="/c/phones-tablets"
      />
      <Link className="strip" href="/c/home-office">
        Refresh your home <span>Shop furniture →</span>
      </Link>
      <Rail title="Appliances" items={groups[3]} href="/c/appliances" />
      <Rail
        title="Fashion deals"
        items={groups[4].filter((p) => p.oldPrice)}
        href="/deals?category=fashion"
      />
      <Link className="strip" href="/c/supermarket">
        Fresh market picks <span>Shop grocery →</span>
      </Link>
      <Rail
        title="Recommended for you"
        items={
          viewed.length
            ? products.filter(
                (p) =>
                  p.category === viewed[0].category && !recent.includes(p.id),
              )
            : products.slice(20)
        }
      />
      <Stores />
      <Rail title="Recently viewed" items={viewed} />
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
      <details className="blockBox p-5">
        <summary>Shopping online in Nigeria with Kasuwa · Read more</summary>
        Explore local merchants, compare prices in naira and check delivery to
        your city before you shop. Browse phones, fashion, groceries and
        everyday essentials in one place.
      </details>
    </>
  );
}
