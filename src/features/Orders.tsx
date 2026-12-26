"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useMarket, stage, track, returnable } from "@/api/market";
import { estimate } from "@/lib/pricing";
import { formatNaira as money } from "@/lib/format";
import type { Order } from "@/types/market";
import { useShop } from "@/stores/shop";
import { Breakdown } from "@/components/commerce/CartSummary";
import { useCatalogue } from "@/api/catalogue";
import { Denied } from "./Auth";

export function Timeline({
  order,
}: {
  order: Pick<Order, "number" | "events" | "shipments">;
}) {
  return (
    <section className="panel">
      <h2>Tracking · {order.number}</h2>
      {Object.entries(order.shipments || {}).map(([store, x]) => (
        <p key={store}>
          {store} · {x.events.at(-1)?.stage} {x.tracking} {x.reason}
        </p>
      ))}
      <ol className="timeline">
        {order.events.map((e) => (
          <li key={e.stage}>
            <strong>{e.stage}</strong> ·{" "}
            {new Date(e.at).toLocaleString("en-NG")}
          </li>
        ))}
      </ol>
      {order.events.length === 1 && <p>Next · Confirmation and packing</p>}
    </section>
  );
}
export function Tracker() {
  const [result, set] = useState<ReturnType<typeof track> | undefined>();
  return (
    <div className="narrow">
      <form
        className="panel flow"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          set(track(String(data.get("number")), String(data.get("phone"))));
        }}
      >
        <h1>Track an order</h1>
        <label>
          Order number
          <input required name="number" />
        </label>
        <label>
          Phone
          <input required name="phone" />
        </label>
        <button className="action">Find order</button>
      </form>
      {result ? (
        <Timeline order={result} />
      ) : (
        result === null && <p role="alert">No matching order.</p>
      )}
    </div>
  );
}
export function OrderView({
  number,
  confirmation = false,
}: {
  number: string;
  confirmation?: boolean;
}) {
  const { orders, user, cancel } = useMarket();
  const { sellers, products } = useCatalogue();
  const { add, tell } = useShop();
  const [reason, set] = useState(""),
    [refund, pick] = useState("Original payment");
  const order = orders.find((o) => o.number === number);
  if (!order) return <Denied />;
  const o = order;
  return (
    <div className="split">
      <div className="space-y-4">
        <section className="panel">
          <h1>{confirmation ? "Order confirmed" : "Order details"}</h1>
          <h3>{o.number}</h3>
          <p>
            {o.address.name} · {o.address.street}, {o.address.city},{" "}
            {o.address.state}
          </p>
          <p>
            {o.delivery} {o.station} ·{" "}
            {estimate(o.delivery, o.address.state, o.created)}
          </p>
          {Array.from(new Set(o.lines.map((l) => l.seller))).map((s) => (
            <section key={s}>
              <h3>{sellers.find((x) => x.slug === s)?.storeName}</h3>
              {o.lines
                .filter((x) => x.seller === s)
                .map((l) => (
                  <div key={l.sku} className="cartLine">
                    <Image width={64} height={64} src={l.image} alt="" />
                    <div>
                      {l.name}
                      <span>
                        {Object.values(l.options).join(" · ")} · {l.sku}
                      </span>
                      {l.quantity} × {money(l.unitPrice)}
                    </div>
                  </div>
                ))}
            </section>
          ))}
          <div className="chips">
            <button onClick={() => window.print()}>Print invoice</button>
            <button
              onClick={() => {
                const selections = o.lines.flatMap((l) => {
                  const product = products.find((p) => p.id === l.productId),
                    variant = product?.variants.find((x) => x.sku === l.sku);
                  return product && variant
                    ? [{ product, variant, quantity: l.quantity }]
                    : [];
                });
                add(...selections);
              }}
            >
              Buy again
            </button>
            {user && (
              <>
                <Link href={"/account/messages?order=" + number}>
                  Message seller
                </Link>
                <Link href="/account/support">Report a problem</Link>
              </>
            )}
            {user && returnable(o) && (
              <Link href={"/account/returns/new/" + number}>
                Request a return
              </Link>
            )}
          </div>
        </section>
        <Timeline order={o} />
        {["Placed", "Packed", "Confirmed"].includes(stage(o)) &&
          Object.values(o.shipments || {}).every((x) =>
            ["Placed", "Confirmed", "Packed"].includes(x.events.at(-1)!.stage),
          ) && (
            <form
              className="panel flow"
              onSubmit={(e) => {
                e.preventDefault();
                if (cancel(o.number, reason, refund))
                  tell("Order cancelled. Stock restored.");
              }}
            >
              <label>
                Cancellation reason
                <select
                  required
                  value={reason}
                  onChange={(e) => set(e.target.value)}
                >
                  <option value="">Choose a reason</option>
                  <option>Changed my mind</option>
                  <option>Wrong item</option>
                  <option>Wrong address</option>
                </select>
              </label>
              {user && o.payment !== "Pay on delivery" && (
                <label>
                  Refund to
                  <select value={refund} onChange={(e) => pick(e.target.value)}>
                    <option>Original payment</option>
                    <option>Wallet</option>
                  </select>
                </label>
              )}
              <label>
                <input required type="checkbox" /> Confirm cancellation
              </label>
              <button className="action">Cancel order</button>
            </form>
          )}
      </div>
      <aside className="panel">
        <h2>{stage(o)}</h2>
        <p>{o.payment} · simulated</p>
        <Breakdown totals={o} />
        <Link href="/track">Track order</Link>
        {user && <Link href="/account/orders">Order history</Link>}
        <Link className="buy" href="/">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
