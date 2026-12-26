import { Editor as TextEditor } from "../Editors";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useShop } from "@/stores/shop";
import { useRouter } from "next/navigation";
import { attribute } from "@/api/merchant";
import { readMarket } from "@/mocks/market";
import { base } from "@/mocks/business";
import { formatNaira as money } from "@/lib/format";
import type { Product, Variant } from "@/types/catalogue";
import { useStore, Table, Thumb, Upload, csv, Fields } from "./Tools";
import { Denied } from "../Auth";
export function Products() {
  const { items, store: s, run, search } = useStore();
  const [filter, set] = useState(""),
    [ids, select] = useState<string[]>([]),
    [category, pick] = useState("");
  const all = [
    ...s.drafts.map((d) => d.product),
    ...items.filter((p) => !s.drafts.some((d) => d.product.id === p.id)),
  ];
  const state = (p: Product) =>
    s.drafts.find((d) => d.product.id === p.id)?.state ||
    (s.archived.includes(p.id)
      ? "Archived"
      : p.variants.some((v) => v.stock)
        ? "Active"
        : "Out of stock");
  const rows = all.filter(
    (p) =>
      (!category || p.category === category) &&
      (!filter || state(p) === filter) &&
      [p.name, p.brand, ...p.variants.map((v) => v.sku)]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <article>
      <div className="bar">
        <Link className="cta" href="/seller/products/new">
          Add product
        </Link>
        <Link href="/seller/products/bulk-upload">Import CSV</Link>
        <select aria-label="Status" onChange={(e) => set(e.target.value)}>
          <option value="">All statuses</option>
          {[
            "Active",
            "Draft",
            "Pending",
            "Rejected",
            "Archived",
            "Out of stock",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Category filter"
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">All categories</option>
          {(readMarket().categories ?? base.categories).map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
        <button
          onClick={() =>
            csv("products", [
              ["Product", "Status", "Price", "Stock"],
              ...rows.map((p) => [
                p.name,
                state(p),
                p.price,
                p.variants.reduce((n, v) => n + v.stock, 0),
              ]),
            ])
          }
        >
          Export CSV
        </button>
      </div>
      <div className="bar">
        <button onClick={() => select(ids.length ? [] : rows.map((p) => p.id))}>
          {ids.length ? "Clear" : "Select all"} ({ids.length})
        </button>
        <button
          disabled={!ids.length}
          onClick={() => {
            const value = prompt(
              "Price change in percent (-90 to 100). Saves drafts for review.",
            );
            if (
              value?.trim() &&
              run({ type: "prices", ids, percent: Number(value) })
            )
              select([]);
          }}
        >
          Adjust prices
        </button>
        {(["archive", "restore", "submit", "discard"] as const).map((type) => (
          <button
            key={type}
            disabled={!ids.length}
            onClick={() => {
              if (type === "discard" && !confirm("Discard selected drafts?"))
                return;
              if (run({ type, ids })) select([]);
            }}
          >
            {type}
          </button>
        ))}
      </div>
      <Table
        head={[
          "Select",
          "Photo",
          "Product",
          "Price",
          "Units",
          "Status",
          "Actions",
        ]}
        rows={rows.map((p) => [
          <input
            key="pick"
            aria-label={"Select " + p.id}
            type="checkbox"
            checked={ids.includes(p.id)}
            onChange={(e) =>
              select(
                e.target.checked
                  ? [...ids, p.id]
                  : ids.filter((x) => x !== p.id),
              )
            }
          />,
          <Thumb key="photo" src={p.images[0]} />,
          <>
            {p.name}
            <small>
              {p.sub} · {p.variants[0].sku}
            </small>
          </>,
          money(p.price),
          p.variants.reduce((n, v) => n + v.stock, 0),
          <>
            <mark key="status">{state(p)}</mark>
            {s.drafts.find((d) => d.product.id === p.id)?.reason}
          </>,
          <div key="links" className="bar">
            <Link href={"/seller/products/" + p.id + "/edit"}>Edit</Link>
            <Link href={"/seller/products/" + p.id + "/duplicate"}>
              Duplicate
            </Link>
          </div>,
        ])}
      />
    </article>
  );
}
function blank(seller: string): Product {
  const image = "/images/item-0.webp";
  return {
    seller,
    id: "M-" + crypto.randomUUID(),
    name: "",
    description: "",
    slug: "",
    brand: "",
    family: "",
    origin: "Nigeria",
    stock: 0,
    price: 0,
    images: [image],
    specs: {},
    category: (readMarket().categories ?? base.categories)[0].slug,
    sub: (readMarket().categories ?? base.categories)[0].subs[0],
    flash: false,
    daysOld: 0,
    official: false,
    express: false,
    rating: 0,
    sales: 0,
    variants: [
      {
        image,
        options: {},
        size: "Standard",
        colour: "Black",
        sku: "",
        price: 0,
        stock: 0,
      },
    ],
  };
}
export function Editor({
  productId,
  duplicate,
}: {
  productId: string;
  duplicate: boolean;
}) {
  const { store: s, items, run } = useStore(),
    router = useRouter();
  const owner = useShop((x) => x.owner);
  const storage = ["editing", owner, s.slug, productId, duplicate].join(":");
  const existing =
    s.drafts.find((d) => d.product.id === productId)?.product ||
    items.find((x) => x.id === productId);
  const [p, set] = useState<Product>(() => {
    if (!existing) return blank(s.slug);
    const images = Array.from(
      new Set([...existing.variants.map((v) => v.image), ...existing.images]),
    ).slice(0, 8);
    return {
      ...existing,
      images,
      ...(duplicate
        ? {
            id: "M-" + crypto.randomUUID(),
            sales: 0,
            rating: 0,
            name: existing.name + " copy",
            variants: existing.variants.map((v) => ({
              ...v,
              sku: v.sku + "-COPY",
            })),
          }
        : {}),
    };
  });
  const [recovery, recover] = useState<Product | null>(() =>
    JSON.parse(sessionStorage.getItem(storage) || "null"),
  );
  const [colors, setColors] = useState(""),
    [sizes, setSizes] = useState("");
  useEffect(() => {
    if (recovery || !p.name.trim()) return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(storage, JSON.stringify(p));
      } catch {
        recover(p);
      }
    }, 10000);
    return () => clearTimeout(timer);
  }, [p, storage, recovery]);
  const [extra, more] = useState(""),
    [value, enter] = useState("");
  if (!existing && productId !== "new") return <Denied />;
  const update = (changes: Partial<Product>) => set({ ...p, ...changes });
  const change = (i: number, v: Partial<Variant>) =>
    update({
      variants: p.variants.map((x, j) => (j === i ? { ...x, ...v } : x)),
    });
  const cat = (readMarket().categories ?? base.categories).find(
      (c) => c.slug === p.category,
    )!,
    field = cat.attribute || attribute(p.category);
  const dimension =
    cat.option ||
    (p.category === "fashion"
      ? "Size"
      : field === "Storage" || field === "RAM"
        ? "Storage"
        : field);
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        const submit =
          (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
          "review";
        const variants = p.variants.map((v) => ({
          ...v,
          options: { ...v.options, [dimension]: v.size, Colour: v.colour },
          sku: v.sku.trim().toUpperCase(),
        }));
        if (run({ type: "save", product: { ...p, variants }, submit })) {
          const cost = new FormData(e.currentTarget).get("cost");
          if (cost) run({ type: "cost", product: p.id, amount: Number(cost) });
          sessionStorage.removeItem(storage);
          router.push("/seller/products");
        }
      }}
    >
      <article>
        <h2>Product details</h2>
        {recovery && (
          <div className="bar">
            Unsaved form{" "}
            <button
              type="button"
              onClick={() => {
                set(recovery);
                recover(null);
              }}
            >
              Restore
            </button>
            <button
              type="button"
              onClick={() => {
                recover(null);
                sessionStorage.removeItem(storage);
              }}
            >
              Dismiss
            </button>
          </div>
        )}
        <div className="fields">
          <label>
            Product name
            <input
              required
              value={p.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
          <label>
            Brand
            <input
              list="market-brands"
              required
              value={p.brand}
              onChange={(e) => update({ brand: e.target.value })}
            />
            <datalist id="market-brands">
              {[
                ...new Set([...base.brands, ...(readMarket().brands ?? [])]),
              ].map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </label>
          <label>
            Category
            <select
              value={p.category}
              onChange={(e) => {
                const c = (readMarket().categories ?? base.categories).find(
                  (x) => x.slug === e.target.value,
                )!;
                update({
                  category: c.slug,
                  sub: c.subs[0],
                  leaf: "",
                  specs: {},
                });
              }}
            >
              {(readMarket().categories ?? base.categories).map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Subcategory
            <select
              value={p.sub}
              onChange={(e) => update({ sub: e.target.value, leaf: "" })}
            >
              {cat.subs.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        {cat.children?.[p.sub]?.length && (
          <label>
            Product group
            <select
              value={p.leaf || ""}
              onChange={(e) => update({ leaf: e.target.value })}
            >
              <option value="">General</option>
              {cat.children[p.sub].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        )}
        <TextEditor
          key={p.id}
          name="description"
          label="Description"
          initial={p.description}
          change={(description) => update({ description })}
        />
        <label>
          SEO description
          <input
            maxLength={160}
            value={p.seo || ""}
            onChange={(e) => update({ seo: e.target.value })}
          />
        </label>
        <label>
          Video URL (HTTPS)
          <input
            type="url"
            value={p.video || ""}
            onChange={(e) => update({ video: e.target.value })}
          />
        </label>
        {s.owner === owner && (
          <label>
            Private unit cost
            <input
              name="cost"
              type="number"
              min={0}
              defaultValue={s.costs?.[p.id]}
            />
          </label>
        )}
        <div className="fields">
          <Fields
            data={p.specs}
            types={cat.attributes}
            names={Object.fromEntries(
              Array.from(
                new Set([
                  field,
                  "Weight (kg)",
                  "Dimensions",
                  "Shipping",
                  "Warranty",
                  ...Object.keys(p.specs),
                  ...Object.keys(cat.attributes ?? {}),
                ]),
              ).map((k) => [k, k]),
            )}
            change={(specs) => update({ specs })}
          />
        </div>
        <div className="bar">
          <input
            aria-label="Attribute"
            placeholder="Attribute"
            value={extra}
            onChange={(e) => more(e.target.value)}
          />
          <input
            aria-label="Value"
            placeholder="Value"
            value={value}
            onChange={(e) => enter(e.target.value)}
          />
          <button
            type="button"
            disabled={!extra.trim() || !value.trim()}
            onClick={() => {
              update({ specs: { ...p.specs, [extra]: value } });
              more("");
              enter("");
            }}
          >
            Add specification
          </button>
        </div>
        <label>
          <input
            type="checkbox"
            checked={p.express}
            onChange={(e) => update({ express: e.target.checked })}
          />{" "}
          Express delivery
        </label>
      </article>
      <article>
        <h2>Media · {p.images.length} / 8</h2>
        <p>
          Local demo preview. Use your own product photos. Remove the sample
          before submitting.
        </p>
        {p.images.length < 8 && (
          <Upload
            label="Upload image"
            onImage={(image) => update({ images: [...p.images, image] })}
          />
        )}
        <div className="bar">
          {p.images.map((x, i) => (
            <button
              type="button"
              key={i}
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", String(i))
              }
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = Number(e.dataTransfer.getData("text/plain"));
                const images = [...p.images];
                if (
                  Number.isInteger(from) &&
                  from >= 0 &&
                  from < images.length
                ) {
                  images.splice(i, 0, ...images.splice(from, 1));
                  update({ images });
                }
              }}
              disabled={p.images.length === 1}
              onClick={() => {
                const images = p.images.filter((_, index) => index !== i);
                update({
                  images,
                  variants: p.variants.map((v) =>
                    v.image === x ? { ...v, image: images[0] } : v,
                  ),
                });
              }}
            >
              <Thumb src={x} />
              {i + 1} ×
            </button>
          ))}
        </div>
        <strong>
          {p.name} · {money(p.variants[0].price)}
        </strong>
        <small>
          Estimated earnings per unit{" "}
          {money(Math.round(p.variants[0].price * 0.95))}
        </small>
      </article>
      <article>
        <h2>Variants</h2>
        <details>
          <summary>Generate colour and size combinations</summary>
          <p>
            Enter comma-separated lists. The first row supplies prices and
            stock. This replaces current options.
          </p>
          <div className="bar">
            <input
              placeholder="Blue, Red"
              aria-label="Colours"
              value={colors}
              onChange={(e) => setColors(e.target.value)}
            />
            <input
              aria-label="Sizes"
              placeholder="S, M, L"
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                const values = (s: string) =>
                  Array.from(
                    new Set(
                      s
                        .split(",")
                        .map((v) => v.trim())
                        .filter(Boolean),
                    ),
                  );
                const first = p.variants[0],
                  axis = values(sizes),
                  palette = values(colors);
                if (
                  !first.sku ||
                  !axis.length ||
                  !palette.length ||
                  axis.length * palette.length > 100
                ) {
                  alert("Enter a starting SKU and up to 100 combinations.");
                  return;
                }
                if (confirm("Replace the variant rows?"))
                  update({
                    variants: palette.flatMap((colour, i) =>
                      axis.map((size, j) => ({
                        ...first,
                        size,
                        colour,
                        sku: first.sku + "-" + (i + 1) + "-" + (j + 1),
                        image: p.images[i] || first.image,
                      })),
                    ),
                  });
              }}
            >
              Generate
            </button>
          </div>
        </details>
        {p.variants.map((v, i) => (
          <fieldset key={i}>
            <legend>Option {i + 1}</legend>
            <div className="fields">
              <label>
                SKU
                <input
                  required
                  value={v.sku}
                  onChange={(e) => change(i, { sku: e.target.value })}
                />
              </label>
              <label>
                Colour
                <input
                  required
                  value={v.colour}
                  onChange={(e) => change(i, { colour: e.target.value })}
                />
              </label>
              <label>
                {dimension} option
                <input
                  required
                  placeholder="M, EU 42, 128 GB…"
                  value={v.size}
                  onChange={(e) => change(i, { size: e.target.value })}
                />
              </label>
              {["phones-tablets", "computing"].includes(p.category) && (
                <label>
                  RAM
                  <input
                    required
                    value={v.options.RAM || ""}
                    onChange={(e) =>
                      change(i, {
                        options: { ...v.options, RAM: e.target.value },
                      })
                    }
                  />
                </label>
              )}
              <label>
                Regular price
                <input
                  type="number"
                  required
                  min={1}
                  value={v.regular ?? v.price}
                  onChange={(e) =>
                    change(
                      i,
                      v.regular
                        ? { regular: +e.target.value }
                        : { price: +e.target.value },
                    )
                  }
                />
              </label>
              <label>
                Sale price
                <input
                  type="number"
                  min={1}
                  max={(v.regular ?? v.price) - 1}
                  value={v.regular ? v.price : ""}
                  onChange={(e) =>
                    change(
                      i,
                      e.target.value
                        ? {
                            regular: v.regular ?? v.price,
                            price: +e.target.value,
                          }
                        : { regular: undefined, price: v.regular ?? v.price },
                    )
                  }
                />
              </label>
              <label>
                Stock
                <input
                  type="number"
                  required
                  min={0}
                  disabled={items.some(
                    (x) =>
                      x.id === p.id && x.variants.some((y) => y.sku === v.sku),
                  )}
                  value={v.stock}
                  onChange={(e) => change(i, { stock: +e.target.value })}
                />
              </label>
              <label>
                Image
                <select
                  value={v.image}
                  onChange={(e) => change(i, { image: e.target.value })}
                >
                  {p.images.map((x, j) => (
                    <option key={j} value={x}>
                      Image {j + 1}
                    </option>
                  ))}
                </select>
              </label>
              <Thumb src={v.image} />
            </div>
            <button
              type="button"
              disabled={p.variants.length === 1}
              onClick={() =>
                update({ variants: p.variants.filter((x) => x !== v) })
              }
            >
              Remove option
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() =>
            update({
              variants: [...p.variants, { ...p.variants.at(-1)!, sku: "" }],
            })
          }
        >
          Add variant
        </button>
        <p>
          Adjust live quantities in Inventory. Editing a published product
          creates a separate revision.
        </p>
      </article>
      <article className="bar">
        <button formNoValidate value="draft">
          Save draft
        </button>
        <button className="cta" value="review">
          Submit for review
        </button>
      </article>
    </form>
  );
}
export function Inventory() {
  const { items, orders, store, run, search } = useStore(),
    [filter, set] = useState("All"),
    [updates, edit] = useState<Record<string, string>>({});
  const rows = items
    .flatMap((p) => p.variants.map((v) => ({ ...v, name: p.name })))
    .filter(
      (v) =>
        (v.sku + " " + v.name).toLowerCase().includes(search.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Low"
            ? v.stock <= Number(store.business.low || 5)
            : !v.stock)),
    );
  return (
    <>
      <article>
        <div className="bar">
          <label>
            Import SKU,stock CSV{" "}
            <input
              type="file"
              accept=".csv"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const pairs = (await file.text())
                  .trim()
                  .split(/\r?\n/)
                  .filter((x) => !/^sku,stock$/i.test(x))
                  .map((x) => x.split(","));
                if (
                  pairs.some(
                    ([sku, n, ...extra]) =>
                      extra.length ||
                      !rows.some((r) => r.sku === sku) ||
                      !/^\d+$/.test(n),
                  )
                )
                  return alert("Check SKU and stock values");
                edit(Object.fromEntries(pairs));
              }}
            />
          </label>
          <select
            aria-label="Availability"
            onChange={(e) => set(e.target.value)}
          >
            <option>All</option>
            <option>Low</option>
            <option>Out of stock</option>
          </select>
          <button
            className="cta"
            disabled={!Object.keys(updates).length}
            onClick={() => {
              if (
                run({
                  type: "stock",
                  items: Object.entries(updates).map(([sku, v]) => ({
                    sku,
                    amount: v === "" ? -1 : +v,
                  })),
                })
              )
                edit({});
            }}
          >
            Update stock ({Object.keys(updates).length})
          </button>
        </div>
        <Table
          head={["Item", "SKU", "Available", "Reserved", "Price", "Alert"]}
          rows={rows.map((v) => [
            v.name,
            v.sku,
            <input
              key={v.sku}
              type="number"
              min={0}
              aria-label={"Stock " + v.sku}
              value={updates[v.sku] ?? v.stock}
              onChange={(e) => edit({ ...updates, [v.sku]: e.target.value })}
            />,
            orders
              .filter((o) =>
                ["Placed", "Packed", "Confirmed"].includes(o.state),
              )
              .flatMap((o) => o.lines)
              .filter((l) => l.sku === v.sku)
              .reduce((n, l) => n + l.quantity, 0),
            money(v.price),
            <mark key="status">
              {!v.stock
                ? "Sold out"
                : v.stock <= Number(store.business.low || 5)
                  ? "Low"
                  : "Available"}
            </mark>,
          ])}
        />
      </article>
      <article>
        <h2>Adjustment history</h2>
        <Table
          head={["When", "By", "Change"]}
          rows={store.log
            .filter((x) => x.detail.startsWith("Stock "))
            .map((x) => [new Date(x.at).toLocaleString(), x.actor, x.detail])}
        />
      </article>
    </>
  );
}

export function Bulk() {
  const { store, items, run } = useStore();
  const [rows, show] = useState<{ p: Product; error: string }[]>([]),
    [message, set] = useState("");
  const header = [
    "Name",
    "Brand",
    "Category",
    "Subcategory",
    "SKU",
    "Price",
    "Stock",
  ];
  return (
    <article>
      <h2>Import draft products</h2>
      <p>
        Use the template headings and one SKU per row. Complete the media,
        attributes and shipping details before submitting for review.
      </p>
      <button
        onClick={() =>
          csv("drafts", [
            header,
            [
              "Demo phone",
              "River",
              "phones-tablets",
              "Smartphones",
              "DEMO-001",
              50000,
              10,
            ],
          ])
        }
      >
        Download template
      </button>
      <input
        type="file"
        accept=".csv"
        aria-label="Product CSV"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const [first, ...lines] = (await f.text()).trim().split(/\r?\n/);
          const cells = (line: string) =>
            line
              .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
              .map((x) => x.trim().replace(/^"|"$/g, "").replaceAll('""', '"'));
          if (cells(first).join() !== header.join() || lines.length > 100) {
            show([]);
            set("Check column names and use up to 100 rows.");
            return;
          }
          const skus = new Set(
            [...items, ...store.drafts.map((d) => d.product)].flatMap((p) =>
              p.variants.map((v) => v.sku),
            ),
          );
          show(
            lines.map((line) => {
              const [name, brand, category, sub, sku, price, stock] =
                cells(line);
              const p = blank(store.slug);
              const error =
                !name ||
                !brand ||
                !(readMarket().categories ?? base.categories).some(
                  (x) => x.slug === category && x.subs.includes(sub),
                )
                  ? "Check name, brand or category"
                  : !sku || !/^[A-Z0-9_-]{2,48}$/.test(sku) || skus.has(sku)
                    ? "Invalid or duplicate SKU"
                    : !price ||
                        !stock ||
                        !Number.isSafeInteger(+price) ||
                        +price <= 0 ||
                        !Number.isSafeInteger(+stock) ||
                        +stock < 0
                      ? "Invalid price or stock"
                      : "";
              skus.add(sku);
              return {
                p: {
                  ...p,
                  name,
                  brand,
                  category,
                  sub,
                  variants: [
                    { ...p.variants[0], sku, price: +price, stock: +stock },
                  ],
                },
                error,
              };
            }),
          );
          set("");
        }}
      />
      <p role="status">{message}</p>
      <Table
        head={["Product", "SKU", "Check"]}
        rows={rows.map((x) => [
          x.p.name,
          x.p.variants[0].sku,
          x.error || "Ready",
        ])}
      />
      <button
        disabled={!rows.some((x) => !x.error)}
        onClick={() => {
          const done = rows.filter(
            (x) =>
              !x.error && run({ type: "save", product: x.p, submit: false }),
          );
          show(rows.filter((x) => !done.includes(x)));
          set(done.length + " drafts saved");
        }}
      >
        Import valid drafts
      </button>
    </article>
  );
}
