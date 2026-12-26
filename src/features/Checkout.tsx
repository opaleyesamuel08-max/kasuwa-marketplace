"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import AddressFields, { blank } from "@/components/commerce/AddressFields";
import { Breakdown } from "@/components/commerce/CartSummary";
import { useCatalogue } from "@/api/catalogue";
import { useMarket, id } from "@/api/market";
import { useShop } from "@/stores/shop";
import {
  available,
  estimate,
  quote,
  validPhone,
  voucherError,
} from "@/lib/pricing";
import type { Delivery, Payment } from "@/types/market";
import { formatNaira as money } from "@/lib/format";

const steps = ["Address", "Delivery", "Payment", "Review"];
const payments: Payment[] = [
  "Card",
  "Transfer",
  "USSD",
  "Pay on delivery",
  "Wallet",
];
const methods: Delivery[] = ["Standard", "Express", "Pickup"];
function Countdown() {
  const [remaining, set] = useState(1800);
  useEffect(() => {
    const t = setInterval(() => set((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <p>
      Demo bank · 0000000000 · expires in {Math.floor(remaining / 60)}:
      {String(remaining % 60).padStart(2, "0")}
    </p>
  );
}
export default function Checkout() {
  const { cart, state, city, voucher } = useShop();
  const { products, rules } = useCatalogue();
  const { user, person, place } = useMarket();
  const router = useRouter();
  const [requestId] = useState(id);
  const [step, next] = useState(0),
    [address, set] = useState(
      person.addresses[0] || {
        ...blank,
        state,
        city,
        name: user?.name || "",
        email: user?.email || "",
        phone: user?.phone || "",
      },
    );
  const [delivery, deliver] = useState<Delivery>("Standard"),
    [station, pick] = useState(""),
    [payment, pay] = useState<Payment>("Card");
  const [save, remember] = useState(false),
    [card, select] = useState("4242"),
    [busy, processing] = useState(false),
    [failed, fail] = useState(false),
    [error, warn] = useState("");
  const locked = useRef(false);
  const totals = quote(
    cart,
    products,
    address.state,
    delivery,
    voucher,
    person,
  );
  const cardRequired =
    payment === "Card" ||
    (payment === "Wallet" && totals.total > person.wallet);
  const noStock = !available(cart, products);
  const locations = [
    address.city + " Central",
    address.city + " Market Road",
    ...(rules?.stations ?? []),
  ];
  if (user && user.role !== "customer")
    return <Link href="/login">Switch to a customer account to shop</Link>;
  if (!cart.length && !busy)
    return (
      <Link className="action" href="/cart">
        Your cart is empty
      </Link>
    );
  async function submit() {
    if (locked.current) return;
    warn("");
    if (
      !validPhone(address.phone) ||
      !address.street.trim() ||
      !address.name.trim() ||
      !address.city.trim()
    )
      return warn("Enter a Nigerian phone number and complete your address.");
    if (
      payment === "Pay on delivery" &&
      totals.total > (rules?.podLimit ?? 200000)
    )
      pay("Card");
    if (step < 3) {
      next(step + 1);
      window.scrollTo(0, 0);
      return;
    }
    locked.current = true;
    processing(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      if (cardRequired && card.endsWith("0000")) {
        fail(true);
        return;
      }
      const order = await place({
        requestId,
        address,
        delivery,
        station: delivery === "Pickup" ? station : "",
        payment,
        cart,
        voucher,
        save,
      });
      router.replace("/checkout/success/" + order.number);
      return;
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please try again.");
    } finally {
      if (useShop.getState().cart.length) {
        processing(false);
        locked.current = false;
      }
    }
  }
  if (failed)
    return (
      <div className="panel">
        <h1>Demo payment failed</h1>
        <p>Nothing was charged. Your cart and address are unchanged.</p>
        <button
          className="action"
          onClick={() => {
            fail(false);
            next(2);
          }}
        >
          Retry payment
        </button>
      </div>
    );
  return (
    <>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      <div className="split">
        <form
          className="panel flow"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          aria-describedby="checkout-error"
        >
          <h1>{steps[step]}</h1>
          <p className="note">
            Demo checkout · Use fictional details only. No money moves.
          </p>
          {step === 0 && (
            <>
              {!user ? (
                <p>
                  Guest checkout ·{" "}
                  <Link href="/login">Sign in to use saved details</Link>
                </p>
              ) : (
                <>
                  <label>
                    Saved addresses
                    <select
                      defaultValue={person.addresses.length ? "0" : ""}
                      onChange={(e) =>
                        set(
                          person.addresses[Number(e.target.value)] &&
                            e.target.value !== ""
                            ? person.addresses[Number(e.target.value)]
                            : blank,
                        )
                      }
                    >
                      <option value="">New address</option>
                      {person.addresses.map((a, i) => (
                        <option key={i} value={i}>
                          {a.street}, {a.city}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={save}
                      onChange={(e) => remember(e.target.checked)}
                    />{" "}
                    Save as default address
                  </label>
                </>
              )}
              <AddressFields
                value={address}
                set={(a) => {
                  set(a);
                  pick("");
                }}
              />
            </>
          )}
          {step === 1 && (
            <>
              {methods.map((m) => (
                <label className="choice" key={m}>
                  <input
                    type="radio"
                    name="delivery"
                    checked={delivery === m}
                    onChange={() => deliver(m)}
                  />
                  <span>
                    {m} ·{" "}
                    {money(
                      quote(cart, products, address.state, m, voucher, person)
                        .deliveryFee,
                    )}
                    <small>{estimate(m, address.state)}</small>
                  </span>
                </label>
              ))}
              {delivery === "Pickup" && (
                <label>
                  Pickup station
                  <select
                    required
                    value={station}
                    onChange={(e) => pick(e.target.value)}
                  >
                    <option value="">Choose a station</option>
                    {locations.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
          {step === 2 && (
            <>
              {payments.map((m) => (
                <label className="choice" key={m}>
                  <input
                    type="radio"
                    name="method"
                    disabled={
                      (m === "Wallet" && !person.wallet) ||
                      (m === "Pay on delivery" &&
                        totals.total > (rules?.podLimit ?? 200000))
                    }
                    checked={payment === m}
                    onChange={() => pay(m)}
                  />
                  {m}
                  {m === "Wallet"
                    ? " · " + money(person.wallet)
                    : m === "Pay on delivery"
                      ? " · max ₦" +
                        (rules?.podLimit ?? 200000).toLocaleString("en-NG")
                      : ""}
                </label>
              ))}
              <small>Pay later · preview only</small>
              {cardRequired && (
                <label>
                  Demo debit card{" "}
                  {payment === "Wallet" &&
                    "for " + money(totals.total - person.wallet)}
                  <select value={card} onChange={(e) => select(e.target.value)}>
                    {Array.from(
                      new Set([
                        ...person.cards.map((c) => c.slice(-4)),
                        "4242",
                        "0000",
                      ]),
                    ).map((n) => (
                      <option value={n} key={n}>
                        Demo card •••• {n} ·{" "}
                        {n === "0000" ? "declined" : "success"}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {payment === "Transfer" && <Countdown />}
              {payment === "USSD" && (
                <p>Simulation only · *000*123# · Do not dial</p>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <h3>{address.name}</h3>
              <p>
                {address.street}, {address.city}, {address.state} ·{" "}
                {address.phone}
              </p>
              <p>
                {delivery} {delivery === "Pickup" ? station : ""} ·{" "}
                {estimate(delivery, address.state)}
              </p>
              <p>
                {payment} {cardRequired && " · demo card " + card}
              </p>
              <label>
                <input type="checkbox" required /> I accept the demo terms and
                order total
              </label>
            </>
          )}
          <p id="checkout-error" role="alert">
            {error ||
              voucherError(voucher, totals.subtotal, person, cart, products) ||
              (noStock && !busy ? "Review availability in your cart." : "")}
          </p>
          <div className="toolbar">
            {step > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  next(step - 1);
                  warn("");
                }}
              >
                Back
              </button>
            )}
            <button
              className="buy"
              disabled={
                busy ||
                noStock ||
                !!voucherError(voucher, totals.subtotal, person, cart, products)
              }
            >
              {busy
                ? "Processing demo payment…"
                : step === 3
                  ? "Place order"
                  : "Continue"}
            </button>
          </div>
        </form>
        <aside className="panel">
          <h2>Order summary</h2>
          {cart.map((l) => (
            <div className="cartLine" key={l.sku}>
              <Image width={58} height={58} src={l.image} alt="" />
              <div>
                {products.find((p) => p.id === l.productId)?.name}
                <span>{Object.values(l.options).join(" · ")}</span>
                <strong>
                  {l.quantity} × {money(l.unitPrice)}
                </strong>
              </div>
            </div>
          ))}
          <Breakdown totals={totals} />
          <p>Delivery by {rules?.partner || "Kasuwa Express"}</p>
          <small>
            Prices include {rules?.vat ?? 7.5}% demo VAT ·{" "}
            {money(
              Math.round(
                ((totals.subtotal - totals.discount) * (rules?.vat ?? 7.5)) /
                  (100 + (rules?.vat ?? 7.5)),
              ),
            )}
          </small>
          <Link href="/cart">Review cart</Link>
        </aside>
      </div>
    </>
  );
}
