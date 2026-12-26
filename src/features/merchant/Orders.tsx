import { useState } from "react";
import { Barcode } from "./Barcode";
import Link from "next/link";
import { Table, useStore, Thumb, date } from "./Tools";
import { transitions } from "@/api/merchant";
import { steps, amount } from "@/mocks/business";
import { formatNaira as money } from "@/lib/format";
import { Denied } from "../Auth";
export function Orders({ number }: { number?: string }) {
  const { orders, run, search, access } = useStore(),
    [state, set] = useState(""),
    [reason, write] = useState(""),
    [labels, select] = useState<string[]>([]);
  const o = orders.find((x) => x.number === number);
  if (!number)
    return (
      <article>
        <div className="bar">
          <label>
            Status
            <select onChange={(e) => set(e.target.value)}>
              <option value="">All orders</option>
              {[...steps, "Cancelled"].map((x) => (
                <option key={x} value={x}>
                  {x === "Placed"
                    ? "New"
                    : x === "Confirmed"
                      ? "Processing"
                      : x}
                </option>
              ))}
            </select>
          </label>
          <button disabled={!labels.length} onClick={() => window.print()}>
            Print labels ({labels.length})
          </button>
        </div>
        <div className="batch-labels">
          {orders
            .filter((o) => labels.includes(o.number))
            .map((o) => (
              <section key={o.number}>
                <h2>{o.number}</h2>
                <p>
                  {o.buyer} · {o.city} · {o.method} {o.station}
                </p>
                <Barcode value={o.tracking || o.number} />
                <p>{o.tracking || o.number}</p>
              </section>
            ))}
        </div>
        <Table
          head={[
            "Label",
            "Reference",
            "Date",
            "Delivery",
            "Units",
            "Value",
            "Status",
          ]}
          rows={orders
            .filter(
              (o) =>
                (!state || o.state === state) &&
                [o.number, ...o.lines.map((l) => l.sku)]
                  .join(" ")
                  .toLowerCase()
                  .includes(search.toLowerCase()),
            )
            .map((o) => [
              <input
                key="pick"
                type="checkbox"
                aria-label={"Select " + o.number}
                checked={labels.includes(o.number)}
                onChange={(e) =>
                  select(
                    e.target.checked
                      ? [...labels, o.number]
                      : labels.filter((x) => x !== o.number),
                  )
                }
              />,
              <Link key="order" href={"/seller/orders/" + o.number}>
                {o.number}
              </Link>,
              date(o.created),
              o.method + " · " + o.city,
              o.lines.reduce((n, l) => n + l.quantity, 0),
              money(o.gross),
              <mark key="status">{o.state}</mark>,
            ])}
        />
      </article>
    );
  if (!o) return <Denied />;
  const i = steps.indexOf(o.state);
  return (
    <article className="slip">
      <Barcode value={o.tracking || o.number} />
      <h2>Packing slip · {number}</h2>
      <p>
        {o.buyer} · {o.city} · {o.method} {o.station}
      </p>
      <p>
        {o.tracking} {o.reason}
      </p>
      <Table
        limit={9999}
        head={["Item", "Details", "SKU", "Quantity", "Value"]}
        rows={o.lines.map((l) => [
          <Thumb key="photo" src={l.image} />,
          l.name + " · " + Object.values(l.options).join(" / "),
          l.sku,
          l.quantity,
          money(amount(l)),
        ])}
      />
      {access.includes("owner") && <p>Estimated payout {money(o.net)}</p>}
      <ol>
        {o.events.map((e) => (
          <li key={e.stage}>
            {e.stage} · {new Date(e.at).toLocaleString()}
          </li>
        ))}
      </ol>
      <div className="bar">
        <button onClick={() => window.print()}>Print packing slip</button>
        {i >= 0 && i < 5 && (
          <button
            className="cta"
            onClick={() => run({ type: "ship", number, from: o.state })}
          >
            {
              [
                "Confirm order",
                "Mark packed",
                "Create demo shipment",
                "Out for delivery",
                "Mark delivered",
              ][i]
            }
          </button>
        )}
      </div>
      {i >= 0 && i < 3 && (
        <div className="bar">
          <input
            placeholder="Cancellation reason"
            aria-label="Cancellation reason"
            value={reason}
            onChange={(e) => write(e.target.value)}
          />
          <button
            disabled={!reason.trim()}
            onClick={() =>
              run({ type: "ship", number, from: o.state, cancel: reason })
            }
          >
            Cancel shipment
          </button>
        </div>
      )}
    </article>
  );
}
export function Returns() {
  const { orders, run } = useStore();
  const rows = orders.flatMap((o) =>
    o.returned.map((r) => ({
      ...r,
      line: o.lines.find((l) => l.sku === r.sku)!,
    })),
  );
  if (!rows.length) return <article>No customer requests yet.</article>;
  return (
    <>
      {rows.map((r) => (
        <article key={r.id}>
          <h2>
            {r.order} · {r.status}
          </h2>
          <p>
            {r.line.name} · {r.sku} · {r.method}
          </p>
          <details>
            <summary>Return evidence</summary>
            <Thumb src={r.evidence || r.line.image} />
          </details>
          <p>
            {r.reason} · {r.condition}
          </p>
          {r.history?.map((h) => (
            <p key={h.at}>
              {date(h.at)} · {h.status} · {h.message}
            </p>
          ))}
          {r.status === "Disputed" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  run({
                    type: "caseReply",
                    id: r.id,
                    message: String(
                      new FormData(e.currentTarget).get("message"),
                    ),
                  })
                )
                  e.currentTarget.reset();
              }}
            >
              <label>
                Dispute response
                <textarea required name="message" />
              </label>
              <button>Respond to case</button>
            </form>
          )}
          {!r.resolved && transitions[r.status] && (
            <form
              className="bar"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                if (
                  run({
                    type: "return",
                    id: r.id,
                    from: r.status,
                    status: String(data.get("status")),
                    message: String(data.get("message")),
                  })
                )
                  e.currentTarget.reset();
              }}
            >
              <label>
                Decision
                <select name="status">
                  {transitions[r.status]?.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Response
                <input name="message" required />
              </label>
              <button className="cta">Update return</button>
            </form>
          )}
          <p>Simulated refunds only. Disputes await platform review.</p>
        </article>
      ))}
    </>
  );
}
