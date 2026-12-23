import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Star,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Zap,
  BadgeCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCatalogue, productPath } from "@/api/catalogue";
import { formatNaira, discount } from "@/lib/format";
import { useShop } from "@/stores/shop";
import type { Product } from "@/types/catalogue";
export function Countdown() {
  const { endsAt } = useCatalogue();
  const [left, set] = useState(0);
  useEffect(() => {
    const tick = () =>
      set(Math.max(0, Math.floor((endsAt - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [endsAt]);
  return (
    <time aria-label="Time remaining">
      {[Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
        .map((x) => String(x).padStart(2, "0"))
        .join(":")}
    </time>
  );
}
export function Price({ product: p }: { product: Product }) {
  return (
    <div className="price">
      <strong>{formatNaira(p.price)}</strong>{" "}
      {p.oldPrice && <del>{formatNaira(p.oldPrice)}</del>}
    </div>
  );
}
export function Save({ id }: { id: string }) {
  const { saved, toggle } = useShop();
  return (
    <button
      className="save"
      aria-label="Save product"
      aria-pressed={saved.includes(id)}
      onClick={() => toggle("saved", id)}
    >
      <Heart />
    </button>
  );
}
export function Card({ p, move = false }: { p: Product; move?: boolean }) {
  const { add, update } = useShop.getState();
  const variant = p.variants.find((v) => v.stock);
  function quickAdd() {
    if (!variant) return;
    const before = useShop.getState().cart;
    add({ product: p, variant, quantity: 1 });
    if (move && before !== useShop.getState().cart)
      update({ saved: useShop.getState().saved.filter((x) => x !== p.id) });
  }
  return (
    <article className={"product" + (!p.stock ? " sold" : "")}>
      <Link href={productPath(p)}>
        <div className="photo">
          {p.images.slice(0, 2).map((src, i) => (
            <Image
              key={src}
              src={src}
              width={312}
              height={312}
              sizes="(max-width:640px) 44vw, 210px"
              alt={i ? "" : p.name}
            />
          ))}
          <div className="badges">
            {!p.stock ? (
              <b>Sold out</b>
            ) : p.oldPrice ? (
              <b>−{discount(p)}%</b>
            ) : p.daysOld < 7 ? (
              <small>New</small>
            ) : null}
          </div>
        </div>
        <div className="cardtext">
          <div className="flags">
            {p.official && (
              <span>
                <BadgeCheck size={14} /> Official
              </span>
            )}
            {p.express && (
              <span>
                <Zap size={13} /> Express
              </span>
            )}
          </div>
          <p>{p.name}</p>
          <Price product={p} />
          <small className="rating">
            <Star size={15} fill="currentColor" /> <b>{p.rating.toFixed(1)}</b>{" "}
            (5 reviews)
          </small>
          {p.flash && (
            <div className="stock">
              {p.stock} items left
              <progress aria-label="Remaining stock" value={p.stock} max={50} />
            </div>
          )}
        </div>
      </Link>
      <Save id={p.id} />
      {p.stock ? (
        <>
          <Link className="optionLink" href={productPath(p) + "#options"}>
            {Object.values(variant?.options || {}).join(" · ")} ▾
          </Link>
          <button className="buy compact" onClick={quickAdd}>
            <ShoppingCart size={17} />
            {move ? "Move to cart" : "Add to cart"}
          </button>
        </>
      ) : (
        <button className="buy compact" disabled>
          Sold out
        </button>
      )}
    </article>
  );
}
export function Rail({
  title,
  items,
  href,
  flash = false,
}: {
  title: string;
  items: Product[];
  href?: string;
  flash?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  return (
    <section className="blockBox">
      <div className={flash ? "sectionHead flash" : "sectionHead"}>
        <h2>
          {flash && <Zap fill="currentColor" />}
          {title}
        </h2>
        {flash && <Countdown />}
        {href && (
          <Link href={href}>
            See all <ChevronRight size={16} />
          </Link>
        )}
        {[-1, 1].map((n) => (
          <button
            key={n}
            aria-label={n < 0 ? "Scroll left" : "Scroll right"}
            onClick={() =>
              ref.current?.scrollBy({ left: n * ref.current.clientWidth * 0.8 })
            }
          >
            {n < 0 ? <ChevronLeft /> : <ChevronRight />}
          </button>
        ))}
      </div>
      <div className="rail" tabIndex={0} aria-label={title} ref={ref}>
        {items.slice(0, 14).map((p) => (
          <Card p={p} key={p.id} />
        ))}
      </div>
    </section>
  );
}
export function Stores() {
  const { sellers } = useCatalogue();
  return (
    <section className="blockBox">
      <div className="sectionHead">
        <h2>Official stores</h2>
        <Link href="/official-stores">See all →</Link>
      </div>
      <div className="tiles">
        {sellers
          .filter((s) => s.isOfficial)
          .map((s) => (
            <Link key={s.slug} href={"/store/" + s.slug}>
              <b>{s.storeName.split(" ")[0]}</b>
              <small>✓ {s.score}% seller score</small>
            </Link>
          ))}
      </div>
    </section>
  );
}
