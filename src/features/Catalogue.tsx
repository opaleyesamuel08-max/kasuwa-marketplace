import { matchOptions, searchMatch } from "@/lib/selection";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { useCatalogue } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { Card, Rail } from "@/components/commerce/Products";
import Dialog from "@/components/ui/Dialog";
import { discount } from "@/lib/format";
import type { Product } from "@/types/catalogue";
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const char of a) {
    const next = [row[0] + 1];
    for (let i = 0; i < b.length; i++)
      next.push(
        Math.min(row[i + 1] + 1, next[i] + 1, row[i] + Number(char !== b[i])),
      );
    row = next;
  }
  return row[b.length];
}
const sorts: Record<string, (a: Product, b: Product) => number> = {
  Popularity: (a, b) => b.sales - a.sales,
  Newest: (a, b) => a.daysOld - b.daysOld,
  "Price low–high": (a, b) => a.price - b.price,
  "Price high–low": (a, b) => b.price - a.price,
  Rating: (a, b) => b.rating - a.rating,
  Discount: (a, b) => discount(b) - discount(a),
};
export default function Catalogue({
  base,
  title,
}: {
  base: Product[];
  title: string;
}) {
  const { products, categories, sellers } = useCatalogue();
  const path = usePathname(),
    params = useSearchParams(),
    router = useRouter();
  const [sheet, show] = useState(false),
    [term, filter] = useState("");
  const get = (k: string) => params.get(k) || "";
  const q = get("q").trim().toLowerCase(),
    cat = get("category"),
    brands = params.getAll("brand");
  const page = Math.max(1, Math.floor(Number(get("page")) || 1));
  const [mobile, set] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  function change(k: string, v: string, replace = false) {
    const next = new URLSearchParams(params);
    if (k === "clear") {
      for (const key of Array.from(next.keys()))
        if (!["q", "tab"].includes(key)) next.delete(key);
    } else if (k === "brand") {
      if (brands.includes(v)) next.delete(k, v);
      else next.append(k, v);
    } else if (v) next.set(k, v);
    else next.delete(k);
    if (k !== "page") next.delete("page");
    router[replace ? "replace" : "push"](path + "?" + next, { scroll: false });
  }
  const list = get("list").split(",");
  const pool = base.filter(
    (p) =>
      (!get("list") || list.includes(p.id)) &&
      (!cat || p.category === cat) &&
      (!q || searchMatch(p, q)),
  );
  const results = pool
    .filter(
      (p) =>
        (!get("sub") || p.sub === get("sub")) &&
        (!brands.length || brands.includes(p.brand)) &&
        p.price >= Number(get("min")) &&
        p.price <= Number(get("max") || Infinity) &&
        p.rating >= Number(get("rating")) &&
        discount(p) >= Number(get("discount")) &&
        (!get("express") || p.express) &&
        (!get("official") || p.official) &&
        (!get("seller") || p.seller === get("seller")) &&
        (!get("origin") || p.origin === get("origin")) &&
        matchOptions(p, get),
    )
    .sort(sorts[get("sort")] || sorts.Popularity);
  const pages = Math.ceil(results.length / 40);
  useEffect(() => {
    const sync = () => set(innerWidth < 768);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  useEffect(() => {
    if (!mobile || !sentinel.current || page >= pages) return;
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        observer.disconnect();
        const next = new URLSearchParams(params);
        next.set("page", String(page + 1));
        router.replace(path + "?" + next, { scroll: false });
      }
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [mobile, page, pages, params, path, router]);
  const unique = (values: string[]) =>
    Array.from(new Set(values.filter(Boolean)));
  function select(key: string, values: string[], label = key) {
    if (!values.length) return null;
    if (key === "Colour")
      return (
        <fieldset key={key}>
          <legend>Colour</legend>
          <div className="chips">
            {values.map((colour) => (
              <button
                type="button"
                key={colour}
                aria-label={colour}
                title={colour}
                aria-pressed={get(key) === colour}
                onClick={() => change(key, get(key) === colour ? "" : colour)}
              >
                <span
                  className="inline-block size-4 rounded-full border border-gray-400"
                  style={{
                    backgroundColor:
                      (
                        {
                          Burgundy: "#800020",
                          Grey: "grey",
                          Peach: "peachpuff",
                          Mint: "mediumaquamarine",
                        } as Record<string, string>
                      )[colour] || colour,
                  }}
                />
              </button>
            ))}
          </div>
        </fieldset>
      );
    return (
      <label key={key}>
        {label}
        <select value={get(key)} onChange={(e) => change(key, e.target.value)}>
          <option value="">Any</option>
          {values.map((v) => (
            <option key={v} value={v}>
              {sellers.find((s) => s.slug === v)?.storeName || v}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const filters = (
    <div className="stack filters">
      {!path.startsWith("/c/") && (
        <label>
          Category
          <select
            value={cat}
            onChange={(e) => change("category", e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option value={c.slug} key={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {select("sub", unique(pool.map((p) => p.sub)), "Subcategory")}
      <fieldset>
        <legend>Price (₦)</legend>
        <div className="flex gap-1">
          {["min", "max"].map((key) => (
            <input
              type="number"
              min={0}
              key={key + get(key)}
              defaultValue={get(key)}
              aria-label={key}
              placeholder={key}
              onBlur={(e) => change(key, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          ))}
        </div>
        <input
          aria-label="Maximum price"
          type="range"
          min="0"
          max="1500000"
          step="1000"
          defaultValue={get("max") || 600000}
          key={get("max")}
          onPointerUp={(e) => change("max", e.currentTarget.value)}
          onKeyUp={(e) => change("max", e.currentTarget.value)}
        />
      </fieldset>
      <fieldset>
        <legend>Brand</legend>
        <input
          type="search"
          placeholder="Find brand"
          aria-label="Find brand"
          value={term}
          onChange={(e) => filter(e.target.value)}
        />
        <div className="max-h-36 overflow-auto">
          {unique(pool.map((p) => p.brand))
            .filter((b) => b.toLowerCase().includes(term.toLowerCase()))
            .map((b) => (
              <label key={b}>
                <input
                  type="checkbox"
                  checked={brands.includes(b)}
                  onChange={() => change("brand", b)}
                />{" "}
                {b}
              </label>
            ))}
        </div>
      </fieldset>
      {select("rating", ["4.5", "4", "3"], "Minimum rating ★")}
      {select("discount", ["10", "25", "50"], "Minimum discount %")}
      {["express", "official"].map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={!!get(k)}
            onChange={(e) => change(k, e.target.checked ? "yes" : "")}
          />{" "}
          {k === "express" ? "Express delivery" : "Official stores"}
        </label>
      ))}
      {select("seller", unique(pool.map((p) => p.seller)), "Seller")}
      {select("origin", ["Nigeria", "Abroad"], "Shipped from")}
      {[
        "Size",
        "RAM",
        "Storage",
        "Screen",
        "Colour",
        "Capacity",
        "Weight",
        "Volume",
        "Pack",
        "Fragrance",
        "Shade",
        "Finish",
      ].map((k) =>
        select(
          k === "Size" ? "size" : k,
          unique(
            pool.flatMap((p) =>
              p.variants
                .filter((v) => v.stock)
                .map((v) => v.options[k] ?? p.specs[k]),
            ),
          ),
          k,
        ),
      )}
      <button
        className="action"
        onClick={() => {
          change("clear", "");
          show(false);
        }}
      >
        Clear all
      </button>
    </div>
  );
  const guess =
    !pool.length && q && q.length < 50
      ? unique(products.flatMap((p) => p.name.toLowerCase().split(" "))).find(
          (w) => w.length > 3 && distance(q, w) <= 2,
        )
      : null;
  return (
    <>
      <div>
        <Link href="/">Home</Link> / {title}
      </div>
      <div className="listing">
        <aside className="hidden md:block">{filters}</aside>
        <div className="min-w-0 space-y-4">
          <div className="toolbar">
            <div>
              <h1>{q ? "Results for “" + q + "”" : title}</h1>
              {results.length} products found
            </div>
            <button className="md:hidden" onClick={() => show(true)}>
              Filters
            </button>
            <select
              aria-label="Sort by"
              value={get("sort") || "Popularity"}
              onChange={(e) => change("sort", e.target.value)}
            >
              {Object.keys(sorts).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button onClick={() => change("view", get("view") ? "" : "list")}>
              {get("view") ? "Grid" : "List"}
            </button>
          </div>
          {sheet && (
            <Dialog title="Filters" close={() => show(false)}>
              {filters}
              <button
                className="action sticky bottom-0"
                onClick={() => show(false)}
              >
                Show {results.length} results
              </button>
            </Dialog>
          )}
          <div className="chips">
            {Array.from(params.entries())
              .filter(([k]) => !["page", "q", "view", "tab"].includes(k))
              .map(([k, v]) => (
                <button
                  key={k + v}
                  onClick={() => change(k, k === "brand" ? v : "")}
                >
                  {k} · {v} ×
                </button>
              ))}
          </div>
          {results.length && page <= pages ? (
            <>
              <div className={get("view") ? "list" : "gridProducts"}>
                {results
                  .slice(mobile ? 0 : (page - 1) * 40, page * 40)
                  .map((p) => (
                    <Card p={p} key={p.id} />
                  ))}
              </div>
              <div ref={sentinel} />
              <nav className="chips">
                {!mobile &&
                  Array.from({ length: pages }, (_, i) => (
                    <button
                      key={i}
                      aria-current={page === i + 1 ? "page" : undefined}
                      onClick={() => {
                        change("page", String(i + 1));
                        window.scrollTo(0, 0);
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
              </nav>
            </>
          ) : (
            <>
              <h2>No matching products</h2>
              {guess && (
                <Link
                  className="action"
                  href={"/search?q=" + encodeURIComponent(guess)}
                >
                  Did you mean {guess}?
                </Link>
              )}{" "}
              <Link href="/search">Browse everything</Link>
              <Rail title="Popular items" items={products.slice(0, 8)} />
            </>
          )}
        </div>
      </div>
    </>
  );
}
export function Flash() {
  const { products } = useCatalogue();
  const { toggle, reminders, tell } = useShop();
  const [slot, set] = useState("Now");
  return (
    <>
      <div className="chips">
        {["Now", "12:00", "16:00", "20:00", "Tomorrow"].map((x) => (
          <button key={x} aria-pressed={slot === x} onClick={() => set(x)}>
            {x}
          </button>
        ))}
      </div>
      {slot === "Now" ? (
        <Catalogue title="Flash sales" base={products.filter((p) => p.flash)} />
      ) : (
        <button
          className="action"
          onClick={() => {
            toggle("reminders", slot);
            tell(
              reminders.includes(slot)
                ? "Reminder removed"
                : "Demo reminder saved",
            );
          }}
        >
          {reminders.includes(slot) ? "Cancel reminder" : "Remind me"} · {slot}
        </button>
      )}
    </>
  );
}
