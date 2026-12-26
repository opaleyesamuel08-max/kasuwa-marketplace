import { useRouter } from "next/navigation";
import { galleryFor } from "@/lib/selection";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { useShop } from "@/stores/shop";
import { useCatalogue, getReviews, brandPath } from "@/api/catalogue";
import { formatNaira, discount } from "@/lib/format";
import type { Product } from "@/types/catalogue";
import { Rail, Save, Price, Countdown } from "@/components/commerce/Products";
import { Copy } from "./Editors";
import { readMarket, track } from "@/mocks/market";
import { useMarket, ask } from "@/api/market";
import Dialog from "@/components/ui/Dialog";
function Reviews({ p }: { p: Product }) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["reviews", p.id],
    queryFn: () => getReviews(p.id),
  });
  const { votes, toggle, open } = useShop();
  const { owner, user } = useMarket();
  const [question, type] = useState("");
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
          {r.reply && <p>Seller · {r.reply}</p>}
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
      {readMarket()
        .questions?.filter(
          (q) => q.product === p.id && (q.answer || q.buyer === owner),
        )
        .map((q) => (
          <article key={q.id}>
            <strong>{q.text}</strong>
            <p>{q.answer || "Waiting for seller"}</p>
          </article>
        ))}
      {user?.role === "customer" ? (
        <form
          className="chips"
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) {
              ask(owner, p.id, p.seller, question);
              type("");
            }
          }}
        >
          <input
            aria-label="Product question"
            maxLength={500}
            required
            value={question}
            onChange={(e) => type(e.target.value)}
          />
          <button>Ask seller</button>
        </form>
      ) : (
        <button onClick={() => open("Account")}>
          Sign in to ask a question
        </button>
      )}
    </section>
  );
}
export default function Detail({ p }: { p: Product }) {
  const { products, sellers, categories } = useCatalogue();
  const { city, state, open, add, update, compare, toggle, following, tell } =
    useShop();
  const [index, choose] = useState(() =>
      Math.max(
        0,
        p.variants.findIndex((x) => x.stock),
      ),
    ),
    [image, view] = useState(0),
    [quantity, count] = useState(1),
    [modal, show] = useState(""),
    [start, touch] = useState(0),
    [pickup, set] = useState(false);
  const router = useRouter();
  const v = p.variants[index] ?? p.variants[0];
  const { stock, price } = v;
  const gallery = p.custom
    ? [v.image, ...p.images.filter((x) => x !== v.image)]
    : galleryFor(v);
  const chosen = { product: p, variant: v, quantity };
  const specs = { ...p.specs, ...v.options };
  const current = {
    ...p,
    price,
    oldPrice: p.oldPrice
      ? Math.round((p.oldPrice * price) / p.price)
      : undefined,
  };
  const seller = sellers.find((s) => s.slug === p.seller)!;
  useEffect(() => {
    if (!p.seo) return;
    const el = document.querySelector('meta[name="description"]');
    const old = el?.getAttribute("content");
    el?.setAttribute("content", p.seo);
    return () => {
      if (old) el?.setAttribute("content", old);
    };
  }, [p.seo]);
  const related = products.filter(
    (x) => x.category === p.category && x.family !== p.family && x.stock > 0,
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
    track(p.id, "views");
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
                src={gallery[image] || gallery[0]}
                alt={p.name + " " + Object.values(v.options).join(" ")}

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
          <Price product={current} />
          {current.oldPrice && price < current.oldPrice && (
            <b>Save {discount(current)}%</b>
          )}
          <div>
            SKU · {v.sku} ·{" "}
            {stock
              ? stock < 6
                ? "Only " + stock + " left"
                : "In stock (" + stock + ")"
              : "Sold out"}
          </div>

          <div id="options" className="scroll-mt-36 space-y-4">
            {Array.from(new Set(p.variants.map((x) => x.colour))).length >
              1 && (
              <fieldset className="variantPicker">
                <legend>
                  {["Fragrance", "Shade", "Finish"].find((k) => v.options[k]) ||
                    "Colour"}
                </legend>
                <div className="chips">
                  {Array.from(new Set(p.variants.map((x) => x.colour))).map(
                    (colour) => {
                      const next = p.variants.findIndex(
                        (x) =>
                          x.colour === colour && x.size === v.size && x.stock,
                      );
                      const match =
                        next >= 0 || !p.custom
                          ? next
                          : p.variants.findIndex(
                              (x) => x.colour === colour && x.stock,
                            );
                      const sample = p.variants.find(
                        (x) => x.colour === colour,
                      )!;
                      return (
                        <button
                          key={colour}
                          disabled={match < 0}
                          onClick={() => {
                            choose(match);
                            view(0);
                            count(1);
                          }}
                          aria-pressed={colour === v.colour}
                        >
                          <Image
                            width={42}
                            height={42}
                            alt=""
                            src={sample.image}
                          />
                          {colour}
                        </button>
                      );
                    },
                  )}
                </div>
              </fieldset>
            )}
            <fieldset className="variantPicker">
              <legend>
                {Object.keys(v.options)[0]}
                {v.options.RAM ? " · " + v.options.RAM + " RAM" : ""}
              </legend>
              <div className="chips">
                {p.variants.map(
                  (x, i) =>
                    x.colour === v.colour && (
                      <button
                        key={x.sku}
                        disabled={!x.stock}
                        aria-pressed={v.sku === x.sku}
                        onClick={() => {
                          choose(i);
                          count(1);
                          view(0);
                        }}
                      >
                        {x.size}
                        {p.custom && x.options.RAM ? " · " + x.options.RAM : ""}
                      </button>
                    ),
                )}
                {p.category === "fashion" && (
                  <button onClick={() => open("Size guide")}>Size guide</button>
                )}
              </div>
            </fieldset>
          </div>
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
              onClick={() => add(chosen)}
            >
              Add to cart
            </button>
          </div>
          <button
            className="buy w-full"
            disabled={!stock}
            onClick={() => {
              const before = useShop.getState().cart;
              add(chosen);
              if (useShop.getState().cart !== before) {
                open("");
                router.push("/checkout");
              }
            }}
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
          <Link href="/returns-policy">
            Free returns within {p.rules?.days ?? 7} days
          </Link>
          <p>
            {p.category === "supermarket"
              ? "Freshness guarantee"
              : "6-month seller warranty"}
          </p>
        </section>
      </div>
      <section className="blockBox p-5 space-y-4">
        <h2>Description</h2>
        <Copy text={p.description} />
        {p.video?.startsWith("https://") && (
          <video
            controls
            preload="none"
            src={p.video}
            aria-label="Product video"
          />
        )}
        <Image width={180} height={180} alt={p.name} src={v.image} />
        <h3>Key features</h3>
        <p>
          {p.sub} · {p.brand} · Ships from {p.origin}
        </p>
        <h3>Specifications</h3>
        <table>
          <tbody>
            {Object.entries(specs).map(([k, val]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{val}</td>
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
          onClick={() =>
            add(chosen, {
              product: related[0],
              variant: related[0].variants[0],
              quantity: 1,
            })
          }
        >
          Add both · {formatNaira(price * quantity + related[0].price)}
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
                src={gallery[image] || gallery[0]}
                alt={p.name}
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
