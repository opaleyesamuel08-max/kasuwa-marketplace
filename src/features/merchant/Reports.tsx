import { useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore, Metrics, Table, csv, date } from "./Tools";
import { formatNaira as money } from "@/lib/format";
import { balances, today } from "@/mocks/business";
type Point = { name: string; sales: number; orders: number };
function Plot({
  rows,
  title,
  metric,
}: {
  rows: Point[];
  title: string;
  metric: "sales" | "orders";
}) {
  return (
    <article>
      <h2>{title}</h2>
      {rows.length ? (
        <div
          role="group"
          aria-label={title}
          style={{ height: 245, minWidth: 0 }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <CartesianGrid vertical={false} stroke="#91a5cd42" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#8493b3" }} />
              <YAxis
                width={66}
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#8493b3" }}
                tickFormatter={(x) =>
                  Intl.NumberFormat("en", { notation: "compact" }).format(x)
                }
              />
              <Tooltip contentStyle={{ color: "#071D49" }} />
              <Bar
                isAnimationActive={false}
                dataKey={metric}
                fill={metric === "sales" ? "#3566dd" : "#ffcf00"}
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="empty">No sales in this period.</p>
      )}
    </article>
  );
}
export function Overview() {
  const {
    items,
    orders,
    store: s,
    feedback,
    traffic,
    cohorts,
    questions,
  } = useStore();
  const [end, to] = useState(today()),
    [start, from] = useState(today(Date.now() - 29 * 86400000));
  const rows = orders.filter(
    (o) => today(o.created) >= start && today(o.created) <= end,
  );
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
  const before = orders.filter(
    (o) =>
      today(o.created) < start &&
      today(o.created) >= today(Date.parse(start) - days * 86400000),
  );
  const gross = rows.reduce((n, r) => n + r.gross, 0),
    prior = before.reduce((n, r) => n + r.gross, 0);
  const live = items.filter((p) => !s.archived.includes(p.id));
  const pending = rows.filter((o) =>
    ["Placed", "Confirmed", "Packed"].includes(o.state),
  );
  const returns = rows.flatMap((o) => o.returned);
  const trends: Point[] = [],
    categories: Point[] = [],
    best: Point[] = [];
  function add(pool: Point[], name: string, sales: number, count: number) {
    let x = pool.find((x) => x.name === name);
    if (!x) {
      x = { name, sales: 0, orders: 0 };
      pool.push(x);
    }
    x.sales += sales;
    x.orders += count;
  }
  for (const o of rows) {
    add(trends, today(o.created).slice(5), o.gross, 1);
    if (o.state === "Cancelled") continue;
    for (const l of o.lines) {
      const v = l.quantity * l.unitPrice - (l.reduction || 0);
      add(
        categories,
        l.category ||
          items.find((x) => x.id === l.productId)?.category ||
          "Other",
        v,
        l.quantity,
      );
      add(best, l.name, v, l.quantity);
    }
  }
  best.sort((a, b) => b.orders - a.orders);
  trends.reverse();
  return (
    <>
      <div className="bar">
        {[1, 7, 30].map((n) => (
          <button
            key={n}
            onClick={() => {
              from(today(Date.now() - (n - 1) * 86400000));
              to(today());
            }}
          >
            {n === 1 ? "Today" : n + " days"}
          </button>
        ))}
        <input
          aria-label="From"
          type="date"
          max={end}
          value={start}
          onChange={(e) => {
            if (e.target.value && e.target.value <= end) from(e.target.value);
          }}
        />
        <input
          aria-label="Until"
          type="date"
          min={start}
          value={end}
          onChange={(e) => {
            if (e.target.value >= start) to(e.target.value);
          }}
        />
      </div>
      <Metrics
        entries={{
          "Gross sales": money(gross),
          "Net earnings": money(balances(rows, s).net),
          "Total orders": rows.length,
          "To ship": pending.length,
          "Active listings": live.length,
          "Low stock": live.filter((p) => p.variants.some((v) => v.stock <= 5))
            .length,
          Returns: returns.length,
          "Store rating": feedback.length
            ? (
                feedback.reduce((n, x) => n + x.score, 0) / feedback.length
              ).toFixed(1) + "/5"
            : s.score
              ? s.score + "% positive"
              : "Unrated",
        }}
      />
      <p>
        Compared with the previous {days} days · {money(gross - prior)} sales
        difference · {rows.length - before.length} order difference ·{" "}
        {rows.length
          ? Math.round(
              (rows.filter((r) => r.returned.length).length / rows.length) *
                100,
            )
          : 0}
        % of orders with returns
      </p>
      <div className="charts">
        <Plot title="Revenue · ₦" rows={trends} metric="sales" />
        <Plot title="Order volume" rows={trends} metric="orders" />
      </div>
      <article>
        <h2>Recent orders</h2>
        <Table
          head={["Reference", "Status", "Date", "Sales"]}
          rows={rows.slice(0, 5).map((o) => [
            <Link key="order" href={"/seller/orders/" + o.number}>
              {o.number}
            </Link>,
            <mark key="status">{o.state}</mark>,
            date(o.created),
            money(o.gross),
          ])}
        />
      </article>
      <div className="charts">
        <Plot title="Sales by category · ₦" rows={categories} metric="sales" />
        <article>
          <h2>Best sellers</h2>
          <Table
            head={["Product", "Units", "Sales"]}
            rows={best.map((x) => [x.name, x.orders, money(x.sales)])}
          />
        </article>
      </div>
      <article>
        <h2>Traffic and conversion · all time</h2>
        <Metrics
          entries={{
            Views: traffic.reduce((n, x) => n + (x.views || 0), 0),
            "Cart additions": traffic.reduce((n, x) => n + (x.carts || 0), 0),
            "New customers": cohorts.filter((n) => n === 1).length,
            "Returning customers": cohorts.filter((n) => n > 1).length,
          }}
        />
        <Table
          head={["Product", "Views", "Adds", "Orders", "Conversion"]}
          rows={traffic
            .filter((t) => t.views || t.carts)
            .map((t) => {
              const count = orders.filter(
                (o) =>
                  o.state !== "Cancelled" &&
                  o.lines.some((l) => l.productId === t.id),
              ).length;
              return [
                t.name,
                t.views || 0,
                t.carts || 0,
                count,
                t.views ? Math.round((100 * count) / t.views) + "%" : "—",
              ];
            })}
        />
        <h2>Performance</h2>
        <Metrics
          entries={{
            Fulfilment: orders.length
              ? Math.round(
                  (100 * orders.filter((o) => o.state === "Delivered").length) /
                    orders.length,
                ) + "%"
              : "—",
            Cancelled: orders.filter((o) => o.state === "Cancelled").length,
            "Late dispatch": orders.filter((o) =>
              o.events.some(
                (e) => e.stage === "Shipped" && e.at - o.created > 48 * 3600000,
              ),
            ).length,
            "Questions answered": questions.length
              ? Math.round(
                  (100 * questions.filter((q) => q.answer).length) /
                    questions.length,
                ) + "%"
              : "—",
            Rating: feedback.length
              ? (
                  feedback.reduce((n, f) => n + f.score, 0) / feedback.length
                ).toFixed(1)
              : "—",
          }}
        />
        <h2>Warnings</h2>
        {s.log
          .filter((x) => /reject|warning|suspend|correction/i.test(x.detail))
          .map((x, i) => (
            <p key={i}>
              {date(x.at)} · {x.detail}
            </p>
          ))}
        <h2>Business updates</h2>
        <Link href="/seller/orders">
          {pending.length} awaiting shipment
        </Link> ·{" "}
        <Link href="/seller/returns">
          {returns.filter((r) => r.status === "Requested").length} open requests
        </Link>
        {s.log.slice(0, 4).map((x, i) => (
          <p key={i}>
            {date(x.at)} · {x.detail}
          </p>
        ))}
      </article>
    </>
  );
}
export function Finance() {
  const { orders, store: s, run } = useStore(),
    b = balances(orders, s);
  const headings = [
    "Order",
    "Gross",
    "Refunds",
    "Commission",
    "Net",
    "Settlement",
  ];
  const ledger = orders.map((o) => [
    o.number,
    o.gross,
    o.refund,
    o.fee,
    o.net,
    o.state === "Cancelled"
      ? "Cancelled"
      : o.settled
        ? "Available"
        : o.release
          ? "Review · " + date(o.release)
          : "Awaiting delivery",
  ]);
  return (
    <>
      <Metrics
        entries={{
          "Gross sales": money(orders.reduce((n, r) => n + r.gross, 0)),
          Commission: money(orders.reduce((n, r) => n + r.fee, 0)),
          "Net earnings": money(b.net),
          Pending: money(b.pending),
          Available: money(b.available),
          "Paid or reserved": money(b.paid),
        }}
      />
      <article>
        <h2>Demo payouts</h2>
        <p>
          Commission follows each order’s agreed rates. Settlement unlocks after
          the return window following delivery once returns close. Requests
          reserve funds until finance approval.
        </p>
        <form
          className="bar"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              run({
                type: "payout",
                amount: Number(new FormData(e.currentTarget).get("amount")),
              })
            )
              e.currentTarget.reset();
          }}
        >
          <input
            aria-label="Payout amount"
            type="number"
            name="amount"
            required
            min={1}
            max={b.available}
          />
          <button disabled={b.available <= 0} className="cta">
            Request payout
          </button>
          <button
            type="button"
            onClick={() =>
              csv("payouts", [
                ["Date", "Amount"],
                ...s.payouts.map((p) => [date(p.at), p.amount]),
              ])
            }
          >
            Download payouts
          </button>
        </form>
        <Table
          head={["Date", "Amount", "Status"]}
          rows={s.payouts.map((p) => [
            date(p.at),
            money(p.amount),
            p.status || "Paid",
          ])}
        />
      </article>
      <article>
        <div className="bar">
          <h2>Transaction history</h2>
          <button onClick={() => csv("transactions", [headings, ...ledger])}>
            Export CSV
          </button>
        </div>
        <Table
          head={headings}
          rows={ledger.map(([id, ...rest]) => [
            <Link key="order" href={"/seller/orders/" + id}>
              {id}
            </Link>,
            ...rest.map((x) => (typeof x === "number" ? money(x) : x)),
          ])}
        />
      </article>
    </>
  );
}
