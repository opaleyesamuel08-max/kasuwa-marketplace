"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Menu,
  Moon,
  Sun,
  Boxes,
  ChartColumn,
  LayoutDashboard,
  Package,
  ClipboardList,
  Settings,
  Users,
  Wallet,
  Tags,
  Undo2,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import { useMarket } from "@/api/market";
import { view, command, stores } from "@/api/merchant";
import { Denied } from "../Auth";
import { Upload, Context } from "./Tools";
import { Onboarding, Preferences, Staff, Campaigns, Inbox } from "./Business";
import { Inventory, Products, Editor, Bulk } from "./Products";
import { Orders, Returns } from "./Orders";
import { Overview, Finance } from "./Reports";
import "@/styles/merchant.css";
const links = {
  dashboard: LayoutDashboard,
  products: Package,
  inventory: Boxes,
  orders: ClipboardList,
  returns: Undo2,
  analytics: ChartColumn,
  payouts: Wallet,
  campaigns: Tags,
  messages: MessageSquare,
  staff: Users,
  settings: Settings,
  help: HelpCircle,
};
export default function Center() {
  return (
    <Suspense fallback={<p role="status">Loading store…</p>}>
      <RoutedCenter />
    </Suspense>
  );
}
function RoutedCenter() {
  const term = useSearchParams().get("q") || "";
  return <Workspace key={usePathname() + ":" + term} term={term} />;
}
function Workspace({ term }: { term: string }) {
  const { user, owner, switchTo } = useMarket(),
    route = usePathname().split("/").slice(2),
    [page = "dashboard", ref, mode] = route;
  const router = useRouter(),
    cache = useQueryClient();
  const [kyc, upload] = useState("");
  const [chosen, choose] = useState(
      () => sessionStorage.getItem("store-" + owner) || "",
    ),
    [dark, theme] = useState(
      () => localStorage.getItem("seller-theme") === "dark",
    ),
    [small, collapse] = useState(
      () => sessionStorage.getItem("seller-collapsed") === "1",
    ),
    [menu, drawer] = useState(false),
    [search, find] = useState(term),
    [error, warn] = useState("");
  const options = stores(owner),
    key =
      options.find((s) => s.slug === chosen)?.slug || options[0]?.slug || "";
  const queryKey = ["merchant", owner, key];
  const {
    data: d,
    isError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () => view(owner, key),
    enabled: !!key,
    initialData: () => (key ? view(owner, key) : undefined),
    staleTime: 0,
    retry: false,
  });
  if (page === "onboarding") return <Onboarding />;
  if (!user || !key) return <Denied />;
  if (isError) return <button onClick={() => refetch()}>Refresh store</button>;
  if (!d) return <p role="status">Loading store…</p>;
  const { store: s, access, orders } = d,
    full = access.includes("owner");
  if (!full && !["dashboard", ...access].includes(page)) return <Denied />;
  const open = orders.filter((o) => o.state === "Placed"),
    requests = orders
      .flatMap((o) => o.returned)
      .filter((x) => x.status === "Requested");
  const panels: Record<string, React.ReactNode> = {
    dashboard: full ? (
      <Overview />
    ) : (
      <>
        <h2>Staff workspace</h2>
        {access.map((k) => (
          <Link key={k} className="cta" href={"/seller/" + k}>
            {k}
          </Link>
        ))}
      </>
    ),
    orders: <Orders number={ref} />,
    returns: <Returns />,
    products:
      ref === "bulk-upload" ? (
        <Bulk />
      ) : ref ? (
        <Editor productId={ref} duplicate={mode === "duplicate"} />
      ) : (
        <Products />
      ),
    inventory: <Inventory />,
    analytics: <Overview />,
    performance: <Overview />,
    settings: <Preferences />,
    shipping: <Preferences />,
    "store-design": <Preferences />,
    payouts: <Finance />,
    transactions: <Finance />,
    staff: <Staff />,
    campaigns: <Campaigns />,
    vouchers: <Campaigns />,
    messages: <Inbox />,
    reviews: <Inbox />,
    help: (
      <article>
        <h2>Seller guide</h2>
        <p>
          Save a product draft, check the preview and submit for moderation.
          Only approved listings can appear in your shop.
        </p>
        <p>
          Confirm new orders, pack them and hand them to the demo courier. Print
          a slip from the order page. Settlements unlock seven days after
          delivery when returns are resolved.
        </p>
        <Link href="/help">Contact Kasuwa support</Link>
      </article>
    ),
  };
  return (
    <Context.Provider
      value={{
        ...d,
        search,
        run: (a) => {
          try {
            command(owner, key, a);
            cache.setQueryData(queryKey, view(owner, key));
            if (a.type === "review")
              void cache.invalidateQueries({ queryKey: ["reviews"] });
            void cache.invalidateQueries({ queryKey: ["catalogue"] });
            void cache.invalidateQueries({ queryKey: ["market"] });
            warn("");
            return true;
          } catch (e) {
            warn((e as Error).message);
            return false;
          }
        },
      }}
    >
      <div
        key={key}
        className={
          "mc " +
          (dark ? "night " : "") +
          (small ? "compact " : "") +
          (menu ? "expanded" : "")
        }
      >
        {menu && (
          <button
            className="veil"
            aria-label="Close menu"
            onClick={() => drawer(false)}
          />
        )}
        <aside>
          <Link href="/seller" className="sellerBrand">
            K<span>asuwa</span>
          </Link>
          <small>Merchant Center</small>
          <nav>
            {Object.entries(links)
              .filter(([k]) => full || k === "dashboard" || access.includes(k))
              .map(([k, Icon]) => (
                <Link
                  title={k}
                  aria-label={k}
                  aria-current={page === k ? "page" : undefined}
                  key={k}
                  href={"/seller/" + k}
                  onClick={() => drawer(false)}
                >
                  <Icon size={19} />
                  <span>{k}</span>
                </Link>
              ))}
          </nav>
        </aside>
        <div className="work">
          <header>
            <button
              aria-label="Toggle sidebar"
              onClick={() =>
                matchMedia("(max-width: 850px)").matches
                  ? drawer(!menu)
                  : (sessionStorage.setItem(
                      "seller-collapsed",
                      small ? "0" : "1",
                    ),
                    collapse(!small))
              }
            >
              <Menu />
            </button>
            <select
              aria-label="Switch store"
              value={key}
              onChange={(e) => {
                upload("");
                choose(e.target.value);
                sessionStorage.setItem("store-" + owner, e.target.value);
                find("");
                router.push("/seller");
              }}
            >
              {options.map((x) => (
                <option key={x.slug} value={x.slug}>
                  {x.name}
                </option>
              ))}
            </select>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                router.push(
                  "/seller/" +
                    (access.includes("orders") &&
                    (!access.includes("products") ||
                      orders.some((o) =>
                        o.number.toLowerCase().includes(search.toLowerCase()),
                      ))
                      ? "orders"
                      : "products") +
                    "?q=" +
                    encodeURIComponent(search),
                );
              }}
            >
              <input
                type="search"
                aria-label="Search store"
                placeholder="Search orders, products or SKUs"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            </form>
            <button
              aria-label="Switch theme"
              onClick={() => {
                theme(!dark);
                localStorage.setItem("seller-theme", dark ? "light" : "dark");
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <details>
              <summary aria-label="Notifications">
                <Bell size={18} />
                {open.length + requests.length}
              </summary>
              <article>
                {access.includes("orders") && (
                  <Link href="/seller/orders">{open.length} new orders</Link>
                )}
                {full && s.business.alerts !== "Orders only" && (
                  <Link href="/seller/returns">
                    {requests.length} new returns
                  </Link>
                )}
                {s.business.alerts !== "Orders only" &&
                  s.log.slice(0, 4).map((x, i) => <p key={i}>{x.detail}</p>)}
              </article>
            </details>
            <details>
              <summary aria-label="Merchant profile">{user.name[0]}</summary>
              <article>
                <strong>{user.name}</strong>
                <small>{user.email}</small>
                <Link href={"/store/" + key}>View shop</Link>
                <Link href="/login">Switch account</Link>
                <button
                  onClick={() => {
                    switchTo("guest");
                    router.replace("/");
                  }}
                >
                  Sign out
                </button>
              </article>
            </details>
          </header>
          <div className="body" key={key + route.join("/")}>
            <small>
              <Link href="/seller">Merchant Center</Link> /{" "}
              {route.join(" / ") || "Overview"}
            </small>
            <h1>{page.replaceAll("-", " ")}</h1>
            {error && (
              <div role="alert">
                {error} <button onClick={() => warn("")}>Dismiss</button>
              </div>
            )}
            {!s.verified || ("suspended" in s && s.suspended) ? (
              <article>
                <h2>
                  {"suspended" in s && s.suspended
                    ? s.closed
                      ? "Closed"
                      : "Suspended"
                    : "Pending review"}
                </h2>
                <p>{s.log[0]?.detail}</p>
                <p>
                  Account, business, branding, simulated verification and
                  agreement submitted.
                </p>
                {"review" in s && s.review && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      try {
                        command(owner, key, {
                          type: "verify",
                          kyc,
                          clarification: String(
                            new FormData(e.currentTarget).get("clarification"),
                          ),
                        });
                        void refetch();
                        router.push("/seller");
                      } catch (error) {
                        warn(String(error));
                      }
                    }}
                  >
                    <Upload
                      label="Updated fictional document"
                      onImage={upload}
                    />
                    <label>
                      Additional information
                      <textarea required name="clarification" />
                    </label>
                    <button className="cta" type="submit">
                      Request another review
                    </button>
                  </form>
                )}
              </article>
            ) : (
              panels[page] || <Denied />
            )}
          </div>
        </div>
      </div>
    </Context.Provider>
  );
}
