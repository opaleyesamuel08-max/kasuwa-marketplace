import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { useShop } from "@/stores/shop";
import { useCatalogue, getReviews, brandPath } from "@/api/catalogue";
import { formatNaira, discount } from "@/lib/format";
import type { Product } from "@/types/catalogue";
import { Rail, Save, Price, Countdown } from "@/components/commerce/Products";
import Dialog from "@/components/ui/Dialog";
function Reviews({ p }: { p: Product }) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["reviews", p.id],
    queryFn: () => getReviews(p.id),
  });
  const { votes, toggle, open } = useShop();
  const [star, set] = useState(""),
    [photos, photo] = useState(false),
    [verified, verify] = useState(false),
    [order, sort] = useState("Newest"),
    [limit, more] = useState(3);
  if (isError) return <button onClick={() => refetch()}>Retry reviews</button>;
  if (!data) return <div className="shimmer h-32" />;
  const rows = data
    .filter(
      (r) =>
        (!star || +star === r.score) &&
        (!photos || r.photo) &&
        (!verified || r.verified),
    )
    .sort((a, b) =>
      order === "Newest"
        ? 0
        : order === "Highest"
          ? b.score - a.score
          : a.score - b.score,
    );
  return (
    <section id="reviews" className="blockBox p-5 space-y-3">
      <h2>Customer reviews · {p.rating} ★</h2>
      {[5, 4, 3, 2, 1].map((n) => (
        <div key={n}>
          {n} ★{" "}
          <progress max={5} value={data.filter((r) => r.score === n).length} />
        </div>
      ))}
      <div className="toolbar">
        <select aria-label="Review stars" onChange={(e) => set(e.target.value)}>
          <option value="">All ratings</option>
          {[1, 2, 3, 4, 5].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Review order"
          onChange={(e) => sort(e.target.value)}
        >
          <option>Newest</option>
          <option>Highest</option>
          <option>Lowest</option>
        </select>
        <label>
          <input type="checkbox" onChange={(e) => photo(e.target.checked)} />{" "}
          With photos
        </label>
        <label>
          <input type="checkbox" onChange={(e) => verify(e.target.checked)} />{" "}
          Verified
        </label>
      </div>
      {!rows.length && <p>No matching reviews</p>}
      {rows.slice(0, limit).map((r) => (
        <article key={r.name}>
          <b>
            {r.name} · {r.score} ★
          </b>{" "}
          {r.verified && "Verified purchase"}
          <p>{r.text}</p>
          {r.photo && (
            <Image src={p.images[0]} width={80} height={80} alt={p.name} />
          )}
          <button onClick={() => toggle("votes", p.id + r.name)}>
            {votes.includes(p.id + r.name) ? "✓ Helpful" : "Helpful?"}
          </button>
        </article>
      ))}
      {rows.length > limit && (
        <button onClick={() => more(5)}>More reviews</button>
      )}
      <h2>Questions & answers</h2>
      <p>Is this item available for pickup?</p>
      <p>
        <b>Seller</b> · Yes, choose a pickup station in your city.
      </p>
      <button onClick={() => open("Account")}>Sign in to ask a question</button>
    </section>
  );
}
export default function Detail({ p }: { p: Product }) {
  const { products, sellers, categories } = useCatalogue();
  const { city, state, open, update, compare, toggle, following, tell } =
    useShop();
  const [index, choose] = useState(0),
    [image, view] = useState(0),
    [quantity, count] = useState(1),
    [modal, show] = useState(""),
    [start, touch] = useState(0),
    [pickup, set] = useState(false);
  const v = p.variants[index],
    stock = v?.stock ?? p.stock,
    price = v?.price ?? p.price;
  const colours = Array.from(new Set(p.variants.map((x) => x.colour)));
  const gallery = p.images.slice(index >= 3 ? 5 : 0, index >= 3 ? 10 : 5);
  const seller = sellers.find((s) => s.slug === p.seller)!;
  const related = products.filter(
    (x) => x.category === p.category && x.id !== p.id,
  );
  const url =
    typeof window === "undefined"
      ? ""
      : encodeURIComponent(window.location.href);
  const days =
    (state === "Lagos" ? 2 : 4) +
    (pickup ? 0 : 1) +
    (p.origin === "Abroad" ? 7 : 0);
  const date = (offset: number) =>
    new Date(Date.now() + (days + offset) * 86400000).toLocaleDateString(
      "en-NG",
      { weekday: "short", month: "short", day: "numeric" },
    );
  useEffect(() => {
    update({
      recent: [
        p.id,
        ...useShop.getState().recent.filter((x) => x !== p.id),
      ].slice(0, 50),
    });
    console.info("view_item", p.id);
  }, [p.id, update]);
  return (
    <>
      <div>
        <Link href="/">Home</Link> /{" "}
        <Link href={"/c/" + p.category}>
          {categories.find((c) => c.slug === p.category)?.name}
        </Link>{" "}
        / {p.sub}
      </div>
      <div className="detail">
        <div className="min-w-0">
          <div className="blockBox p-4">
            <button
              className="gallery"
              aria-label="Enlarge product image"
              onClick={() => show("Gallery")}
              onTouchStart={(e) => touch(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                const delta = start - e.changedTouches[0].clientX;
                if (Math.abs(delta) > 45)
                  view((image + (delta > 0 ? 1 : 4)) % 5);
              }}
            >
              <Image
                width={520}
                height={520}
                src={gallery[image]}
                alt={p.name + " " + (v?.size || "")}
                unoptimized
                priority
              />
            </button>
            <div className="flex">
              {gallery.map((src, i) => (
                <button
                  className="thumb"
                  key={src}
                  aria-pressed={image === i}
                  onClick={() => view(i)}
                >
                  <Image
                    src={src}
                    width={70}
                    height={70}
                    alt={"View " + (i + 1)}
                  />
                </button>
              ))}
            </div>
          </div>
          <section className="blockBox p-5 my-4 space-y-3">
            <h2>Sold by {seller.storeName}</h2>
            <p>
              {seller.score}% positive ·{" "}
              {seller.followers + Number(following.includes(seller.slug))}{" "}
              followers
            </p>
            <p>Dispatch in 24 hours · Quality {seller.score}%</p>
            <div className="chips">
              <Link href={"/store/" + p.seller}>Visit store</Link>
              <button onClick={() => toggle("following", p.seller)}>
                {following.includes(p.seller) ? "Following" : "Follow"}
              </button>
              <button onClick={() => open("Chat")}>Chat with seller</button>
            </div>
          </section>
        </div>
        <section className="buybox blockBox p-5 space-y-4">
          <Link href={brandPath(p.brand)}>{p.brand}</Link>
          <h1>{p.name}</h1>
          <a href="#reviews">⭐ {p.rating} · See all reviews</a>
          {p.flash && (
            <div className="flash p-2">
              Flash sale ends in <Countdown />
            </div>
          )}
          <Price product={{ ...p, price }} />
          {p.oldPrice && price < p.oldPrice && (
            <b>Save {discount({ ...p, price })}%</b>
          )}
          <div>
            SKU · {v?.sku || p.id} ·{" "}
            {stock
              ? stock < 6
                ? "Only " + stock + " left"
                : "In stock (" + stock + ")"
              : "Sold out"}
          </div>
          {v && (
            <div className="chips">
              {colours.length > 1 &&
                colours.map((colour, i) => (
                  <button
                    key={colour}
                    onClick={() => {
                      choose(i * 3 + (index % 3));
                      view(0);
                      count(1);
                    }}
                    aria-pressed={colour === v.colour}
                  >
                    <Image
                      width={36}
                      height={36}
                      alt=""
                      src={p.images[i * 5]}
                    />
                    {colour}
                  </button>
                ))}
              {p.variants.map(
                (x, i) =>
                  x.colour === v.colour && (
                    <button
                      key={x.sku}
                      disabled={!x.stock}
                      aria-pressed={index === i}
                      onClick={() => {
                        choose(i);
                        view(i % 3);
                        count(1);
                      }}
                    >
                      {x.size}
                    </button>
                  ),
              )}
              {p.category === "fashion" && (
                <button onClick={() => open("Size guide")}>Size guide</button>
              )}
            </div>
          )}
          <div className="chips">
            <button
              disabled={quantity <= 1}
              onClick={() => count(quantity - 1)}
            >
              −
            </button>
            {stock ? quantity : 0}
            <button
              disabled={quantity >= stock}
              onClick={() => count(quantity + 1)}
            >
              +
            </button>
            <Save id={p.id} />
            <button onClick={() => show("Share")}>Share</button>
            <button onClick={() => toggle("compare", p.id)}>
              {compare.includes(p.id) ? "Remove comparison" : "Compare"}
            </button>
          </div>
          <div className="purchase">
            <strong>{formatNaira(price * quantity)}</strong>
            <button
              className="buy"
              disabled={!stock}
              onClick={() => open("Cart")}
            >
              Add to cart
            </button>
          </div>
          <button
            className="buy w-full"
            disabled={!stock}
            onClick={() => open("Checkout")}
          >
            Buy now
          </button>
          <h3>
            Delivery to{" "}
            <button onClick={() => open("Delivery location")}>{city} ▾</button>
          </h3>
          <div className="chips">
            {["Door delivery", "Pickup station"].map((x, i) => (
              <button
                key={x}
                aria-pressed={pickup === !!i}
                onClick={() => set(!!i)}
              >
                {x}
              </button>
            ))}
          </div>
          <p>
            {formatNaira(
              state === "Lagos" && price * quantity >= 25000
                ? 0
                : (pickup ? 650 : 1500) + (state === "Lagos" ? 0 : 1200),
            )}{" "}
            · {date(0)} – {date(2)}
          </p>
          <Link href="/returns-policy">Free returns within 7 days</Link>
          <p>
            {p.category === "supermarket"
              ? "Freshness guarantee"
              : "6-month seller warranty"}
          </p>
        </section>
      </div>
      <section className="blockBox p-5 space-y-4">
        <h2>Description</h2>
        <p>{p.description}</p>
        <Image width={180} height={180} alt={p.name} src={p.images[0]} />
        <h3>Key features</h3>
        <p>
          {p.sub} · {p.brand} · Ships from {p.origin}
        </p>
        <h3>Specifications</h3>
        <table>
          <tbody>
            {Object.entries(p.specs).map(([k, val]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>
                  {k === "Colour" && v && colours.length > 1
                    ? v.colour
                    : k === "Storage" && v
                      ? v.size
                      : val}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3>What’s in the box</h3>
        <p>1 × {p.name}</p>
      </section>
      <Reviews p={p} />
      <Rail title="Customers also viewed" items={related} />
      <section className="blockBox p-5">
        <h2>Frequently bought together</h2>
        <p>
          {p.name} + {related[0].name}
        </p>
        <button
          disabled={!stock || !related[0].stock}
          className="buy"
          onClick={() => open("Cart")}
        >
          Add both · {formatNaira(price + related[0].price)}
        </button>
      </section>
      <Rail
        title="More from this seller"
        items={products.filter((x) => x.seller === p.seller && x.id !== p.id)}
      />
      {modal && (
        <Dialog title={modal} close={() => show("")}>
          {modal === "Gallery" ? (
            <>
              <Image
                width={800}
                height={800}
                src={gallery[image]}
                alt={p.name}
                unoptimized
              />
              <button onClick={() => view((image + 1) % 5)}>
                Next image →
              </button>
            </>
          ) : (
            <div className="stack">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    tell("Link copied");
                    show("");
                  } catch {
                    window.prompt("Copy this link", location.href);
                  }
                }}
              >
                Copy link
              </button>
              <a href={"https://wa.me/?text=" + url}>WhatsApp</a>
              <a href={"https://x.com/intent/post?url=" + url}>X</a>
              <a href={"https://www.facebook.com/sharer/sharer.php?u=" + url}>
                Facebook
              </a>
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
