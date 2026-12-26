import Link from "next/link";
import Image from "next/image";
import { Heart, Trash2, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useCatalogue, productPath } from "@/api/catalogue";
import { useMarket } from "@/api/market";
import { useShop, type CartLine } from "@/stores/shop";
import { available, estimate, quote, voucherError } from "@/lib/pricing";
import { formatNaira as money } from "@/lib/format";
import type { Totals } from "@/types/market";
export function Breakdown({ totals: t }: { totals: Totals }) {
  return (
    <div className="breakdown">
      {Object.entries({
        Subtotal: t.subtotal,
        Discount: -t.discount,
        Delivery: t.deliveryFee,
        Total: t.total,
      }).map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{money(value)}</strong>
        </div>
      ))}
    </div>
  );
}
export default function CartSummary({ full = false }: { full?: boolean }) {
  const { cart, removeLine, later, saved, add, update, state, voucher, open } =
    useShop();
  const { products, sellers } = useCatalogue();
  const { person } = useMarket();
  const [error, set] = useState("");
  const totals = quote(cart, products, state, "Standard", voucher, person);
  const problem = voucherError(
    voucher,
    totals.subtotal,
    person,
    cart,
    products,
  );
  function row(line: CartLine, parked = false) {
    const p = products.find((x) => x.id === line.productId);
    const v = p?.variants.find((x) => x.sku === line.sku);
    function quantity(n: number) {
      update({
        cart: cart.map((l) => (l.sku === line.sku ? { ...l, quantity: n } : l)),
      });
    }
    return (
      <article key={line.sku} className="cartLine">
        <Image
          src={line.image}
          width={64}
          height={64}
          alt={p?.name || line.sku}
        />
        <div>
          {p && <Link href={productPath(p)}>{p.name}</Link>}
          <span>{Object.values(line.options).join(" · ")}</span>
          <span>SKU {line.sku}</span>
          <strong>
            {line.quantity} × {money(line.unitPrice)} ={" "}
            {money(line.quantity * line.unitPrice)}
          </strong>
          {!available([line], products) && (
            <p role="alert">Check stock or pricing. Choose the item again.</p>
          )}
          {parked ? (
            <button
              className="text-royal"
              disabled={!v || line.quantity > v.stock}
              onClick={() => {
                if (!p || !v) return;
                const before = useShop.getState().cart;
                add({ product: p, variant: v, quantity: line.quantity });
                if (useShop.getState().cart !== before)
                  update({
                    later: later.filter((x) => x.sku !== line.sku),
                    saved: saved.filter((x) => x !== p.id),
                  });
              }}
            >
              Move to cart
            </button>
          ) : (
            <>
              <div className="stepper">
                <button
                  aria-label="Decrease quantity"
                  disabled={line.quantity <= 1}
                  onClick={() => quantity(line.quantity - 1)}
                >
                  −
                </button>
                {line.quantity}
                <button
                  aria-label="Increase quantity"
                  disabled={!v || line.quantity >= v.stock}
                  onClick={() => quantity(line.quantity + 1)}
                >
                  +
                </button>
              </div>
              <button
                className="inline-flex gap-2 items-center text-royal"
                onClick={() =>
                  update({
                    cart: cart.filter((x) => x.sku !== line.sku),
                    later: [line, ...later.filter((x) => x.sku !== line.sku)],
                    saved: Array.from(new Set([...saved, line.productId])),
                  })
                }
              >
                <Heart size={16} />
                Save for later
              </button>
            </>
          )}
        </div>
        <button
          aria-label={"Remove " + line.sku}
          onClick={() =>
            parked
              ? update({ later: later.filter((x) => x.sku !== line.sku) })
              : removeLine(line.sku)
          }
        >
          <Trash2 size={18} />
        </button>
      </article>
    );
  }
  const groups = Array.from(
    new Set(
      cart.map((l) => products.find((p) => p.id === l.productId)?.seller),
    ),
  );
  return (
    <section aria-label="Cart contents" className={full ? "split" : ""}>
      <div className="space-y-4">
        {!cart.length && (
          <div className="panel">
            <ShoppingBag size={40} />
            <h2>Your cart is empty</h2>
            <Link className="action" href="/search">
              Browse products
            </Link>
          </div>
        )}
        {groups.map((s) => (
          <section className={full ? "panel" : ""} key={s}>
            <h3>
              {sellers.find((x) => x.slug === s)?.storeName ||
                "Unavailable seller"}
            </h3>
            <small>Standard · {estimate("Standard", state)}</small>
            {cart
              .filter(
                (l) => products.find((p) => p.id === l.productId)?.seller === s,
              )
              .map((l) => row(l))}
          </section>
        ))}
        {!!later.length && (
          <section className="panel">
            <h3>Saved for later</h3>
            {later.map((l) => row(l, true))}
          </section>
        )}
      </div>
      {!!cart.length && (
        <aside className="panel">
          <h2>Order summary</h2>
          <button onClick={() => open("Delivery location")}>
            Delivery to {state} ▾
          </button>
          {state === "Lagos" && (
            <div>
              <progress
                aria-label="Free delivery progress"
                value={Math.min(totals.subtotal, 25000)}
                max={25000}
              />
              <p>
                {totals.subtotal >= 25000
                  ? "Free standard delivery unlocked"
                  : "Add " +
                    money(25000 - totals.subtotal) +
                    " for free delivery"}
              </p>
            </div>
          )}
          {voucher ? (
            <button onClick={() => update({ voucher: "" })}>
              Remove {voucher} ×
            </button>
          ) : (
            <form
              className="inlineForm"
              onSubmit={(e) => {
                e.preventDefault();
                const code = String(new FormData(e.currentTarget).get("code"))
                  .trim()
                  .toUpperCase();
                const message = voucherError(
                  code,
                  totals.subtotal,
                  person,
                  cart,
                  products,
                );
                set(message);
                if (!message) update({ voucher: code });
              }}
            >
              <input
                name="code"
                placeholder="Try KASUWA10"
                required
                aria-label="Voucher"
              />
              <button className="action">Apply</button>
            </form>
          )}
          {(error || problem) && <p role="alert">{error || problem}</p>}
          <Breakdown totals={totals} />
          {!full && (
            <Link className="action" href="/cart">
              View cart
            </Link>
          )}
          {available(cart, products) && !problem ? (
            <Link className="buy" href="/checkout">
              Checkout
            </Link>
          ) : (
            <p role="alert">Review your cart before checkout.</p>
          )}
        </aside>
      )}
    </section>
  );
}
