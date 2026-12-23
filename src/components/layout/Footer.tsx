import { useMarket, roles } from "@/api/market";
import { useRouter } from "next/navigation";
import CartSummary from "../commerce/CartSummary";
import Logo from "./Logo";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { useShop } from "@/stores/shop";
import { useCatalogue, productPath } from "@/api/catalogue";
import Dialog from "../ui/Dialog";
import { Departments } from "./CategoryNav";
import { formatNaira } from "@/lib/format";
import { locations } from "@/lib/locations";
function Location() {
  const { city, state, update, open } = useShop();
  const [region, set] = useState(state);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        update({
          state: region,
          city: String(new FormData(e.currentTarget).get("city")),
        });
        open("");
      }}
    >
      <label>
        State
        <select value={region} onChange={(e) => set(e.target.value)}>
          {Object.keys(locations).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        City
        <select key={region} name="city" defaultValue={city}>
          {locations[region].split(",").map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <button className="action">Save location</button>
    </form>
  );
}
function Chat() {
  const [lines, add] = useState([
    "Hello! Ask about delivery, returns or shopping.",
  ]);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.namedItem(
          "question",
        ) as HTMLInputElement;
        add([
          ...lines,
          input.value,
          /return/i.test(input.value)
            ? "Eligible items have a seven-day return window."
            : /delivery/i.test(input.value)
              ? "Choose your city on a product page to see dates and fees."
              : "This is a demo chat. Visit Help for more topics.",
        ]);
        input.value = "";
      }}
    >
      <div aria-live="polite">
        {lines.map((line, i) => (
          <p key={i}>
            {i % 2 ? "You" : "Kasuwa"} · {line}
          </p>
        ))}
      </div>
      <input name="question" required aria-label="Chat message" />
      <button className="action">Send</button>
    </form>
  );
}
export default function Footer() {
  const {
    panel,
    open,
    saved,
    compare,
    newsletter,
    update,
    reset,
    toggle,
    tell,
  } = useShop();
  const { products } = useCatalogue();
  const path = usePathname();
  const router = useRouter();
  const { user, person, switchTo } = useMarket();
  const [simulate, set] = useState(false);
  useEffect(() => set(!!localStorage.getItem("simulate")), []);
  return (
    <>
      <footer>
        <div className="container">
          <section>
            <Logo />
            <h2>Get Kasuwa deals</h2>
            <p>New arrivals and special offers in your inbox.</p>
            {newsletter ? (
              <p role="status">You’re on the demo list.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  update({ newsletter: true });
                }}
              >
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  aria-label="Email address"
                />
                <button className="action">Subscribe</button>
              </form>
            )}
            <p>Card · Transfer · USSD · Pay on delivery · Wallet</p>
            <p>Delivery partners · SwiftBox & Ekó Dispatch</p>
          </section>
          <section>
            <b>Explore Kasuwa</b>
            <Link href="/about">About us</Link>
            <Link href="/sell">Sell on Kasuwa</Link>
            <Link href="/official-stores">Official stores</Link>
            <Link href="/compare">Compare products</Link>
          </section>
          <section>
            <b>Customer care</b>
            <Link href="/help">Help centre</Link>
            <Link href="/shipping-info">Shipping info</Link>
            <Link href="/returns-policy">Return policy</Link>
            <Link href="/track">Track order</Link>
          </section>
          <section>
            <b>Stay connected</b>
            <button onClick={() => open("Get the app")}>
              App Store · Google Play
            </button>
            <button
              onClick={() => tell("Nigeria · English is the only demo region")}
            >
              Nigeria · English ▾
            </button>
            <a
              href="https://www.facebook.com/sharer/sharer.php"
              onClick={(e) => {
                e.currentTarget.href =
                  "https://www.facebook.com/sharer/sharer.php?u=" +
                  encodeURIComponent(location.href);
              }}
            >
              Share on Facebook
            </a>
            <p>
              <Link href="/privacy">Privacy</Link> ·{" "}
              <Link href="/terms">Terms</Link>
            </p>
          </section>
          <p>© Kasuwa · Demo data</p>
        </div>
      </footer>
      <button
        className="chat"
        aria-label="Open chat"
        onClick={() => open("Chat")}
      >
        <MessageCircle />
      </button>
      {!!compare.length && path !== "/compare" && (
        <div className="tray">
          <Link href="/compare">Compare ({compare.length}/4)</Link>
          <button
            aria-label="Clear comparison"
            onClick={() => update({ compare: [] })}
          >
            <X />
          </button>
        </div>
      )}
      {panel && (
        <Dialog key={panel} title={panel} close={() => open("")}>
          <div
            className="stack"
            onClick={(e) => {
              if (
                (e.target as HTMLElement).closest("a") &&
                !(e.target as HTMLElement).closest(".drawer > div")
              )
                open("");
            }}
          >
            {panel === "Cart" ? (
              <CartSummary />
            ) : panel === "Categories" ? (
              <Departments drawer />
            ) : panel === "Delivery location" ? (
              <Location />
            ) : panel === "Chat" ? (
              <Chat />
            ) : panel === "Saved items" ? (
              saved.length ? (
                products
                  .filter((p) => saved.includes(p.id))
                  .map((p) => (
                    <div key={p.id}>
                      <Link href={productPath(p)}>
                        {p.name} · {formatNaira(p.price)}
                      </Link>
                      <button
                        aria-label="Remove saved product"
                        onClick={() => toggle("saved", p.id)}
                      >
                        <X />
                      </button>
                    </div>
                  ))
              ) : (
                "Tap a heart to save products here."
              )
            ) : panel === "Account" ? (
              <>
                {user ? (
                  <>
                    <b>{user.name}</b>
                    <Link href={roles(user.role)}>
                      {user.role === "customer"
                        ? "My account"
                        : "Role overview"}
                    </Link>
                    {user.role === "customer" && (
                      <>
                        <Link href="/account/orders">Orders</Link>
                        <Link href="/account/wallet">
                          Wallet · {formatNaira(person.wallet)}
                        </Link>
                        <Link href="/account/vouchers">Vouchers</Link>
                        <Link href="/account/notifications">
                          Notifications (
                          {person.notifications.filter((n) => !n.read).length})
                        </Link>
                      </>
                    )}
                    <button
                      onClick={() => {
                        switchTo("guest");
                        router.replace("/");
                      }}
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link className="action" href="/login">
                      Sign in
                    </Link>
                    <Link href="/register">Create account</Link>
                  </>
                )}
                <Link href="/login">Switch account</Link>
                <Link href="/cart">Shopping cart</Link>
                <button onClick={() => open("Saved items")}>
                  Saved items ({saved.length})
                </button>
                <button onClick={() => open("Delivery location")}>
                  Change delivery location
                </button>
                <label>
                  <input
                    type="checkbox"
                    checked={simulate}
                    onChange={() => {
                      if (simulate) localStorage.removeItem("simulate");
                      else localStorage.setItem("simulate", "1");
                      set(!simulate);
                    }}
                  />{" "}
                  Simulate 2% catalogue errors
                </label>
                <button
                  onClick={() => {
                    reset();
                    set(false);
                  }}
                >
                  Reset demo data
                </button>
              </>
            ) : panel === "Help" || panel === "Call to order" ? (
              <>
                <p>
                  Phone ordering is simulated. Our shopping assistant can answer
                  questions here.
                </p>
                <Link href="/help">Help centre</Link>
                <button onClick={() => open("Chat")}>Chat with us</button>
              </>
            ) : panel === "Get the app" ? (
              "This demo is web only. Use your browser’s Add to Home Screen option."
            ) : panel === "Size guide" ? (
              "Chest measurements · XS 80 cm · S 88 cm · M 96 cm · L 104 cm · XL 112 cm · XXL 120 cm. Trousers use waist inches, children’s sizes use age and shoes use EU sizes."
            ) : (
              "Use Checkout in your cart to simulate a purchase."
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
