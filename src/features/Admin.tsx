"use client";
import { useState, useEffect, useRef } from "react";
import { Editor, Media, Sorter } from "./Editors";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  LayoutDashboard,
  Users,
  Store,
  Package,
  Tags,
  ShoppingBag,
  Undo2,
  Truck,
  Wallet,
  TicketPercent,
  PanelsTopLeft,
  Star,
  Send,
  ChartColumn,
  UserCog,
  Settings,
  ClipboardList,
  Bell,
  Menu,
  Moon,
  Search,
  ArrowDownToLine,
} from "lucide-react";
import { directory, administer, access, grants } from "@/api/admin";
import { useShop } from "@/stores/shop";
import { readMarket } from "@/mocks/market";
import { Denied } from "./Auth";
import "@/styles/admin.css";
const icons: Record<string, typeof Bell> = {
  overview: LayoutDashboard,
  customers: Users,
  merchants: Store,
  products: Package,
  catalogue: Tags,
  orders: ShoppingBag,
  returns: Undo2,
  logistics: Truck,
  finance: Wallet,
  promotions: TicketPercent,
  content: PanelsTopLeft,
  reviews: Star,
  notifications: Send,
  reports: ChartColumn,
  staff: UserCog,
  settings: Settings,
  audit: ClipboardList,
};
type Entry = ReturnType<typeof directory>["rows"][number];
function show(x: unknown): string {
  if (Array.isArray(x)) return x.map(show).join(" · ") || "None";
  if (x && typeof x === "object")
    return Object.entries(x)
      .map(([k, v]) => k + " " + show(v))
      .join(" / ");
  if (typeof x === "number")
    return x > 1e12 ? new Date(x).toLocaleString() : x.toLocaleString();
  return String(x ?? "—");
}
function download(rows: Entry[]) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.details)))];
  const cell = (x: string) =>
    '"' + (/^[=+@-]/.test(x) ? "'" : "") + x.replaceAll('"', '""') + '"';
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          ["ID", "Name", "Status", "Date", ...keys].map(cell).join(","),
          ...rows.map((x) =>
            [
              x.key,
              x.name,
              x.state,
              x.date,
              ...keys.map((k) => show(x.details[k])),
            ]
              .map(cell)
              .join(","),
          ),
        ].join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "kasuwa.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}
export default function Admin() {
  const [ready, set] = useState(false);
  useEffect(() => set(true), []);
  const area = usePathname().slice(7) || "overview";
  return (
    <main>
      {ready ? (
        <Console key={area} area={area} />
      ) : (
        <p role="status">Loading console…</p>
      )}
    </main>
  );
}
function Console({ area }: { area: string }) {
  const user = useShop((s) => s.owner),
    cache = useQueryClient();
  const [q, search] = useState(
      () => new URLSearchParams(location.search).get("q") || "",
    ),
    [filters, filterBy] = useState<Record<string, string>>({}),
    [filter, set] = useState(""),
    [page, go] = useState(0),
    [from, start] = useState(""),
    [to, end] = useState(""),
    [dark, theme] = useState(() => localStorage.adminTheme === "dark"),
    [small, toggle] = useState(false),
    [menu, open] = useState(false),
    [msg, say] = useState(""),
    [selected, select] = useState<string[]>([]),
    [term, find] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { data, isError, refetch } = useQuery({
    queryKey: ["admin", user, area, from, to],
    queryFn: () => directory(user, area, from, to),
    retry: false,
    staleTime: 0,
    refetchInterval: area === "overview" ? 15000 : false,
  });
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open(false);
        find("");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    }
    function changed(e: StorageEvent) {
      if (e.key === "kasuwa-shop" || e.key === "kasuwa-market-v2")
        location.reload();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("storage", changed);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("storage", changed);
    };
  }, []);
  const db = readMarket(),
    u = db.users[user];
  if (
    !u ||
    db.blocked?.[user]?.includes(area) ||
    !access(u.role, area) ||
    db.disabled?.includes(user)
  )
    return <Denied />;
  if (isError)
    return <button onClick={() => refetch()}>Unable to load. Retry</button>;
  if (!data) return <p role="status">Loading records…</p>;
  const { rows, activity } = data;
  const overview = ["overview", "reports"].includes(area);
  const list = rows.filter(
    (x) =>
      x.state !== "Totals" &&
      Object.entries(filters).every(([key, v]) => !v || x.details[key] === v) &&
      (!filter || filter === x.state) &&
      (!x.date || (x.date >= from && (!to || x.date <= to))) &&
      [x.name, x.key, show(x.details)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const nav = Object.keys(grants).filter(
    (a) => !db.blocked?.[user]?.includes(a) && access(u.role, a),
  );
  function act(keys: string[], action: string, fields: Record<string, string>) {
    const reason = prompt(
      action + " · " + keys.length + " record(s). Enter a reason to confirm.",
    );
    if (!reason?.trim()) return;
    let done = 0;
    try {
      for (const k of keys) {
        administer(user, area, k, action, fields, reason);
        done++;
      }
      say(action + " completed · " + done);
    } catch (e) {
      say(String(e) + " · " + done + " completed");
    }
    select([]);
    void cache.invalidateQueries();
  }
  const matches = term.trim()
    ? nav
        .filter((a) =>
          ["orders", "customers", "products", "merchants"].includes(a),
        )
        .flatMap((a) =>
          directory(user, a)
            .rows.filter((r) =>
              (r.name + " " + r.key).toLowerCase().includes(term.toLowerCase()),
            )
            .slice(0, 4)
            .map((r) => (
              <a
                key={a + r.key}
                href={"/admin/" + a + "?q=" + encodeURIComponent(r.key)}
              >
                {a} · {r.name} · {r.key}
              </a>
            )),
        )
    : [];
  return (
    <div
      className={
        "ops " +
        (dark ? "night " : "") +
        (small ? "mini " : "") +
        (menu ? "opened" : "")
      }
    >
      <aside aria-label="Console sections">
        <button title="Close menu" onClick={() => open(false)}>
          Kasuwa <b>Admin</b>
        </button>
        {nav.map((a) => {
          const Icon = icons[a] || LayoutDashboard;
          return (
            <Link
              key={a}
              aria-label={a}
              title={a}
              aria-current={area === a ? "page" : undefined}
              href={"/admin/" + a}
            >
              <small>
                <Icon size={18} aria-hidden />
              </small>{" "}
              <span>{a}</span>
            </Link>
          );
        })}
        <Link href="/">
          ↗ <span>Storefront</span>
        </Link>
      </aside>
      <div className="desk">
        <header>
          <button
            aria-label="Navigation"
            onClick={() => {
              toggle(!small);
              open(!menu);
            }}
          >
            <Menu />
          </button>
          <Search />
          <input
            ref={input}
            aria-label="Search marketplace"
            placeholder="Search marketplace · Ctrl K"
            value={term}
            onChange={(e) => find(e.target.value)}
          />
          <button
            aria-label="Theme"
            onClick={() => {
              localStorage.adminTheme = dark ? "light" : "dark";
              theme(!dark);
            }}
          >
            <Moon />
          </button>
          <details>
            <summary aria-label="Notifications">
              <Bell />
            </summary>
            <article>
              {activity.slice(0, 5).map((a, i) => (
                <p key={i}>
                  {a.action} · {a.target}
                </p>
              ))}
              {!activity.length && "No updates"}
            </article>
          </details>
          <details>
            <summary>
              {u.name} · {u.role}
            </summary>
            <article>
              <p>{u.email}</p>
              <Link href="/login">Switch account</Link>
              <button
                onClick={() => {
                  useShop.getState().switchOwner("guest");
                  location.assign("/");
                }}
              >
                Sign out
              </button>
            </article>
          </details>
        </header>
        {term && <article>{matches.length ? matches : "No matches"}</article>}
        <section>
          <small>Administration / {area}</small>
          <h1>{area}</h1>
          {msg && (
            <button role="status" onClick={() => say("")}>
              {msg} ×
            </button>
          )}
          <div className="filters">
            {[
              "overview",
              "reports",
              "orders",
              "logistics",
              "returns",
              "finance",
              "audit",
            ].includes(area) && (
              <>
                <label>
                  From{" "}
                  <input
                    type="date"
                    max={to}
                    value={from}
                    onChange={(e) => {
                      start(e.target.value);
                      go(0);
                    }}
                  />
                </label>
                <label>
                  To{" "}
                  <input
                    type="date"
                    min={from}
                    value={to}
                    onChange={(e) => {
                      end(e.target.value);
                      go(0);
                    }}
                  />
                </label>
              </>
            )}
            <button onClick={() => download(list)}>
              <ArrowDownToLine size={16} /> CSV
            </button>
          </div>
          {overview && (
            <>
              <div className="metrics">
                {Object.entries(rows[0].details).map(([k, v]) => (
                  <article key={k}>
                    {k}
                    <strong>
                      {["GMV", "Revenue", "Refunds"].includes(k) ? "₦" : ""}
                      {show(v)}
                    </strong>
                  </article>
                ))}
              </div>
              <article aria-live="polite">
                <h2>Latest orders</h2>
                {rows
                  .filter((x) => x.state === "Recent")
                  .map((x) => (
                    <p key={x.key}>
                      {x.name} · {show(x.details)}
                    </p>
                  ))}
              </article>
              <div className="charts">
                {[
                  "Daily",
                  "category",
                  "payment",
                  "Hourly",
                  "state",
                  "Fulfilment",
                ].map((type) => {
                  const points = rows
                    .filter((x) => x.state === type)
                    .map((r) => ({ label: r.name, ...r.details }));
                  return (
                    <article key={type}>
                      <h2>
                        {type === "Daily"
                          ? "Daily revenue & orders"
                          : type === "category"
                            ? "Category sales"
                            : type === "payment"
                              ? "Payment mix"
                              : type === "Hourly"
                                ? "Orders today · Lagos"
                                : type === "state"
                                  ? "Sales by state"
                                  : "Order fulfilment"}
                      </h2>
                      {points.length ? (
                        <div aria-label={type + " chart"}>
                          <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={points}>
                              <XAxis dataKey="label" fontSize={10} />
                              <YAxis width={64} fontSize={11} />
                              <Tooltip />
                              <Bar
                                dataKey={
                                  type === "Daily"
                                    ? "Revenue"
                                    : [
                                          "Hourly",
                                          "payment",
                                          "Fulfilment",
                                        ].includes(type)
                                      ? "Orders"
                                      : "GMV"
                                }
                                fill="#1646B8"
                                maxBarSize={44}
                              />
                              {type === "Daily" && (
                                <>
                                  <YAxis yAxisId="orders" orientation="right" />
                                  <Bar
                                    yAxisId="orders"
                                    dataKey="Orders"
                                    fill="#FFD600"
                                    maxBarSize={44}
                                  />
                                </>
                              )}
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        "No sales during this period"
                      )}
                    </article>
                  );
                })}
              </div>
              <article>
                <h2>Recent activity</h2>
                {activity.slice(0, 5).map((a, i) => (
                  <p key={i}>
                    {show(a.at)} · {a.actor} · {a.action} · {a.target}
                  </p>
                ))}
                {!activity.length && "No activity yet"}
              </article>
            </>
          )}
          <div className="filters">
            <input
              aria-label="Filter records"
              placeholder="Filter records by name, ID or detail"
              value={q}
              onChange={(e) => {
                search(e.target.value);
                go(0);
              }}
            />
            <select
              aria-label="Status"
              value={filter}
              onChange={(e) => {
                set(e.target.value);
                go(0);
              }}
            >
              <option value="">All records</option>
              {[...new Set(rows.map((r) => r.state))]
                .filter((x) => x !== "Totals")
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
            {(area === "orders"
              ? ["seller", "customer", "payment", "zone"]
              : area === "products"
                ? ["seller", "category"]
                : area === "audit"
                  ? ["actor", "action"]
                  : []
            ).map((k) => (
              <select
                key={k}
                aria-label={k}
                onChange={(e) => {
                  filterBy({ ...filters, [k]: e.target.value });
                  go(0);
                }}
              >
                <option value="">All · {k}</option>
                {Array.from(
                  new Set(rows.map((r) => String(r.details[k] ?? ""))),
                )
                  .filter(Boolean)
                  .map((x) => (
                    <option key={x}>{x}</option>
                  ))}
              </select>
            ))}
            {list.length} results
            {selected.length > 0 &&
              ["Approve", "Reject"].map((a) => (
                <button key={a} onClick={() => act(selected, a, {})}>
                  {a} ({selected.length})
                </button>
              ))}
          </div>
          {!list.length && <article>No matching records</article>}
          {list.slice(page * 15, page * 15 + 15).map((r) => (
            <article key={r.key + JSON.stringify(r.fields)} className="record">
              {area === "products" && r.actions.includes("Approve") && (
                <input
                  type="checkbox"
                  aria-label={"Select " + r.name}
                  checked={selected.includes(r.key)}
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? [...selected, r.key]
                        : selected.filter((k) => k !== r.key),
                    )
                  }
                />
              )}
              <details
                onKeyDown={(e) => {
                  if (
                    area !== "products" ||
                    e.target !== e.currentTarget.querySelector("summary") ||
                    !e.currentTarget.open
                  )
                    return;
                  const key = e.key.toLowerCase();
                  const action =
                    key === "a" ? "Approve" : key === "r" ? "Reject" : "";
                  if (r.actions.includes(action))
                    act([r.key], action, r.fields);
                  if (key === "n") {
                    const next =
                      e.currentTarget.parentElement?.nextElementSibling?.querySelector(
                        "summary",
                      );
                    next?.focus();
                    next?.click();
                  }
                }}
              >
                <summary>
                  <b>{r.name}</b>
                  <small>
                    {r.date} {r.key}
                  </small>
                  <em>{r.state}</em>
                </summary>
                {area === "customers" && (
                  <details>
                    <summary>Preview customer account</summary>
                    <div role="status">Read-only customer view · {r.name}</div>
                    <p>Orders {show(r.details.orders)}</p>
                    <p>Wallet ₦{show(r.details.wallet)}</p>
                    <p>Returns {show(r.details.returns)}</p>
                  </details>
                )}
                {area === "products" && r.state === "Pending" && (
                  <fieldset className="filters">
                    <legend>Moderation checks</legend>
                    {[
                      "Photos",
                      "Title",
                      "Brand and category",
                      "Permitted item",
                      "Price and SKUs",
                    ].map((x) => (
                      <label key={x}>
                        <input type="checkbox" /> {x}
                      </label>
                    ))}
                  </fieldset>
                )}
                {r.images.map((url, i) => (
                  <a key={i} href={url} download="evidence.webp">
                    <Image
                      unoptimized
                      key={i}
                      width={104}
                      height={104}
                      alt={r.name}
                      src={url}
                    />
                  </a>
                ))}
                {Object.entries(r.details).map(([k, v]) => (
                  <p key={k}>
                    <b>{k}</b> {show(v)}
                  </p>
                ))}
                {activity
                  .filter((a) => a.target === r.key)
                  .map((a, i) => (
                    <p key={i}>
                      {show(a.at)} · {a.actor} · {a.action} · {a.reason}
                    </p>
                  ))}
                {r.actions.length > 0 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act(
                        [r.key],
                        (
                          (e.nativeEvent as SubmitEvent)
                            .submitter as HTMLButtonElement
                        ).value,
                        Object.fromEntries(
                          new FormData(e.currentTarget),
                        ) as Record<string, string>,
                      );
                    }}
                  >
                    {Object.entries(r.fields).map(([k, v]) =>
                      k === "home" ? (
                        <Sorter key={k} name={k} values={v.split(",")} />
                      ) : k === "logo" ||
                        k === "mobile" ||
                        (k === "image" &&
                          ["content", "promotions"].includes(area)) ? (
                        <Media key={k} name={k} value={v} />
                      ) : k === "target" && area === "content" ? (
                        <Editor
                          key={k}
                          name={k}
                          initial={v}
                          label="Destination, ID or page text"
                        />
                      ) : (
                        <label key={k}>
                          {(
                            {
                              cap: "Sale stock cap",
                              partial:
                                area === "orders"
                                  ? "Refund amount · leave blank for full line and restock"
                                  : "Partial refund amount",
                              restricted: "Restricted modules",
                              podLimit: "Pay on delivery limit",
                              threshold: "Free Lagos delivery threshold",
                              days: "Return window in days",
                              value: "Discount %",
                              option: "Variant label",
                              sub: "Add subcategory",
                              percent: "Commission %",
                              target: "Destination, ID or page text",
                            } as Record<string, string>
                          )[k] || k}
                          {k === "courier" || k === "role" || k === "kind" ? (
                            <select name={k} defaultValue={v}>
                              {(k === "courier"
                                ? (r.details.partners as string[])
                                : k === "role"
                                  ? ["support", "catalog", "finance", "admin"]
                                  : (r.details.types as string[])
                              ).map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              name={k}
                              defaultValue={v}
                              type={
                                ["start", "end"].includes(k) ? "date" : "text"
                              }
                            />
                          )}
                        </label>
                      ),
                    )}
                    {r.actions.map((a) => (
                      <button key={a} value={a}>
                        {a}
                      </button>
                    ))}
                  </form>
                )}
              </details>
            </article>
          ))}
          <div className="filters">
            <button disabled={!page} onClick={() => go(page - 1)}>
              Previous
            </button>
            {page + 1}
            <button
              disabled={(page + 1) * 15 >= list.length}
              onClick={() => go(page + 1)}
            >
              Next
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
