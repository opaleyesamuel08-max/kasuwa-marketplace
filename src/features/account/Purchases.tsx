import { readMarket } from "@/mocks/market";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMarket, returnable, stage } from "@/api/market";
import { useShop } from "@/stores/shop";
import { formatNaira as money } from "@/lib/format";

export function History() {
  const { orders } = useMarket();
  const [q, set] = useState(""),
    [status, filter] = useState("All"),
    [days, range] = useState(0);
  const matches = orders.filter(
    (o) =>
      (!days || Date.now() - o.created < days * 86400000) &&
      (status === "All" ||
        status === stage(o) ||
        (status === "Ongoing" &&
          !["Delivered", "Cancelled"].includes(stage(o)))) &&
      [o.number, ...o.lines.map((l) => l.name)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Product or reference"
          aria-label="Find order"
          onChange={(e) => set(e.target.value)}
        />
        <select aria-label="Status" onChange={(e) => filter(e.target.value)}>
          {["All", "Ongoing", "Delivered", "Cancelled"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Order date"
          onChange={(e) => range(+e.target.value)}
        >
          <option value="0">All dates</option>
          <option value="30">30 days</option>
          <option value="180">6 months</option>
          <option value="365">Year</option>
        </select>
      </div>
      {!matches.length && (
        <p>
          No matching orders. <Link href="/search">Browse products</Link>
        </p>
      )}
      {matches.map((o) => (
        <section key={o.number} className="panel">
          <h3>
            {o.number} · {stage(o)}
          </h3>
          <p>
            {new Date(o.created).toLocaleString("en-NG")} · {money(o.total)}
          </p>
          <div className="toolbar">
            {o.lines.slice(0, 4).map((l) => (
              <Image
                key={l.sku}
                width={70}
                height={70}
                alt={l.name}
                src={l.image}
              />
            ))}
          </div>
          <Link className="action" href={"/account/orders/" + o.number}>
            Details & tracking
          </Link>
        </section>
      ))}
    </>
  );
}

import { Upload } from "../merchant/Tools";
function Preview() {
  const [file, set] = useState("");
  return (
    <>
      <label>
        Photo preview only
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            if (file) URL.revokeObjectURL(file);
            const next = e.target.files?.[0];
            set(next ? URL.createObjectURL(next) : "");
          }}
        />
      </label>
      {file && (
        <Image
          width={100}
          height={100}
          unoptimized
          alt="Attachment preview"
          src={file}
        />
      )}
    </>
  );
}
export function Returns({ number }: { number?: string }) {
  const { orders, returns, respond, requestReturn } = useMarket();
  const router = useRouter();
  const [message, set] = useState("");
  const [evidence, attach] = useState("");
  const eligible = orders.filter(returnable);
  const order = eligible.find((x) => x.number === number);
  if (number && !order)
    return <p>Unavailable or outside the configured return window.</p>;
  if (order) {
    const items = order.lines.filter(
      (l) => !returns.some((r) => r.sku === l.sku && r.order === number),
    );
    if (!items.length) return <p>All items have a return request.</p>;
    return (
      <form
        className="panel flow"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const get = (k: string) => String(data.get(k));
          const ok = requestReturn({
            order: order.number,
            evidence,
            sku: get("sku"),
            reason: get("reason"),
            condition: get("condition"),
            method: get("method"),
            refund: get("refund"),
          });
          if (ok) router.push("/account/returns");
          else set("Return is no longer available.");
        }}
      >
        <h2>Request a return</h2>
        <label>
          Item
          <select name="sku">
            {items.map((l) => (
              <option key={l.sku} value={l.sku}>
                {l.name} · {l.sku}
              </option>
            ))}
          </select>
        </label>
        <label>
          Reason
          <textarea required name="reason" />
        </label>
        <label>
          Condition
          <select name="condition">
            <option>Unopened</option>
            <option>Opened</option>
            <option>Damaged</option>
          </select>
        </label>
        <Upload label="Evidence photo" onImage={attach} />
        {evidence && (
          <Image
            unoptimized
            src={evidence}
            alt="Evidence"
            width={120}
            height={100}
          />
        )}
        <label>
          Hand over
          <select name="method">
            <option>Pickup</option>
            <option>Drop-off</option>
          </select>
        </label>
        <label>
          Refund destination
          <select name="refund">
            <option>Original payment</option>
            <option>Wallet</option>
          </select>
        </label>
        <p role="alert">{message}</p>
        <button className="action">Submit return</button>
      </form>
    );
  }
  return (
    <>
      <section className="panel">
        <h2>Eligible deliveries</h2>
        <p>
          Request a return within {readMarket().rules?.days ?? 7} days of
          delivery.
        </p>
        {eligible.map((o) => (
          <Link key={o.number} href={"/account/returns/new/" + o.number}>
            Return an item · {o.number}
          </Link>
        ))}
      </section>
      {!returns.length && <p>No requests yet.</p>}
      {returns.map((r) => (
        <div className="panel" key={r.id}>
          <h3>
            {r.order} · {r.status}
            {!r.resolved &&
              ["Rejected", "Disputed", "Information requested"].includes(
                r.status,
              ) &&
              !(
                r.status === "Rejected" &&
                r.history?.some((h) => h.status === "Disputed")
              ) && (
                <button
                  className="action"
                  onClick={() => {
                    const m = prompt("Enter your response");
                    if (m?.trim()) respond(r.id, m);
                  }}
                >
                  {r.status === "Rejected" ? "Open dispute" : "Respond"}
                </button>
              )}
          </h3>
          <p>
            {r.history?.map((h, i) => (
              <span className="block" key={i}>
                {h.status} · {h.message}
              </span>
            ))}
            {r.partial && <strong>Partial refund ₦{r.partial} </strong>}
            {r.sku} · {r.reason} · {r.method} · {r.refund}
          </p>
        </div>
      ))}
    </>
  );
}

export function Reviews() {
  const { orders, person, edit } = useMarket();
  const tell = useShop((s) => s.tell);
  const [selected, set] = useState("");
  const lines = orders
    .filter((x) => stage(x) === "Delivered")
    .flatMap((o) => o.lines);
  if (!lines.length) return <p>You can review products after delivery.</p>;
  return (
    <>
      {lines.map((l, i) => {
        const saved = person.reviews[l.sku];
        return (
          <article className="panel flow" key={i}>
            <h3>{l.name}</h3>
            {selected === l.sku ? (
              <form
                className="flow"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  edit((p) => {
                    p.reviews[l.sku] = {
                      score: Number(f.get("score")),
                      title: String(f.get("title")),
                      text: String(f.get("text")),
                    };
                  });
                  set("");
                  tell("Review saved");
                }}
              >
                <label>
                  Stars
                  <select name="score" defaultValue={saved?.score || 5}>
                    {[5, 4, 3, 2, 1].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Title
                  <input name="title" defaultValue={saved?.title} required />
                </label>
                <label>
                  Review
                  <textarea name="text" defaultValue={saved?.text} required />
                </label>
                <Preview />
                <button className="action">Save review</button>
              </form>
            ) : (
              <>
                {saved && (
                  <p>
                    {saved.score} ★ · {saved.title} · {saved.text}
                  </p>
                )}
                <button className="action" onClick={() => set(l.sku)}>
                  {saved ? "Edit review" : "Write a review"}
                </button>
                {saved && (
                  <button
                    onClick={() =>
                      edit((p) => {
                        delete p.reviews[l.sku];
                      })
                    }
                  >
                    Delete review
                  </button>
                )}
              </>
            )}
          </article>
        );
      })}
    </>
  );
}
