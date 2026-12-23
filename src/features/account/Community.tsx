import { useState } from "react";
import Link from "next/link";
import { id, useMarket } from "@/api/market";
import { useCatalogue } from "@/api/catalogue";
export default function Community({
  page,
  ticket,
}: {
  page: string;
  ticket?: string;
}) {
  const { person: p, edit, owner, orders } = useMarket();
  const { sellers } = useCatalogue();
  const [seller, set] = useState(
    () =>
      orders.find(
        (o) => o.number === new URLSearchParams(location.search).get("order"),
      )?.lines[0].seller || sellers[0].slug,
  );
  const [copied, copy] = useState(false);
  if (page === "notifications")
    return (
      <section className="panel">
        <button
          onClick={() =>
            edit((x) => x.notifications.forEach((n) => (n.read = true)))
          }
        >
          Mark all read
        </button>
        {!p.notifications.length && <p>You’re all caught up.</p>}
        {p.notifications.map((n, i) => (
          <div className="demoRow" key={i}>
            {n.label}
            <button
              onClick={() =>
                edit((x) => {
                  x.notifications[i].read = !n.read;
                })
              }
            >
              {n.read ? "Read" : "Unread"}
            </button>
          </div>
        ))}
      </section>
    );
  if (page === "referrals")
    return (
      <div className="panel">
        <h2>Invite a friend</h2>
        <p>Code · KAS-{owner.slice(0, 8).toUpperCase()}</p>
        <button
          className="action"
          onClick={async () => {
            const url = location.origin + "/register?ref=" + owner;
            try {
              await navigator.clipboard.writeText(url);
              copy(true);
            } catch {
              window.prompt("Share referral", url);
            }
          }}
        >
          {copied ? "Copied" : "Copy referral link"}
        </button>
        <p>Demo invitations · No rewards paid</p>
      </div>
    );
  if (page === "support" && !ticket)
    return (
      <>
        <form
          className="panel flow"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            edit(
              (x) =>
                x.tickets.unshift({
                  id: id(),
                  topic: String(data.get("topic")),
                  order: String(data.get("order")),
                  attachment: (data.get("attachment") as File)?.name,
                  messages: [String(data.get("message"))],
                }),
              "Ticket opened",
            );
            e.currentTarget.reset();
          }}
        >
          <label>
            Topic
            <input required name="topic" />
          </label>
          <label>
            Order
            <select name="order">
              <option value="">General question</option>
              {orders.map((o) => (
                <option key={o.number}>{o.number}</option>
              ))}
            </select>
          </label>
          <label>
            Message
            <textarea required name="message" />
          </label>
          <label>
            Attachment (filename only)
            <input type="file" name="attachment" />
          </label>
          <button className="action">Open ticket</button>
        </form>
        {p.tickets.map((t) => (
          <Link className="panel" key={t.id} href={"/account/support/" + t.id}>
            {t.topic} · {t.order} · Open
          </Link>
        ))}
      </>
    );
  const record = p.tickets.find((t) => t.id === ticket);
  if (ticket && !record) return <p>Ticket unavailable.</p>;
  const messages = record?.messages || p.threads[seller] || [];
  return (
    <section className="panel">
      {record ? (
        <h3>
          {record.topic} · {record.attachment}
        </h3>
      ) : (
        <label>
          Merchant
          <select value={seller} onChange={(e) => set(e.target.value)}>
            {sellers.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.storeName}
              </option>
            ))}
          </select>
        </label>
      )}
      <div aria-live="polite">
        {messages.map((m, i) => (
          <p className="bubble" key={i}>
            {m}
          </p>
        ))}
      </div>
      <form
        className="inlineForm"
        onSubmit={(e) => {
          e.preventDefault();
          const body = String(new FormData(e.currentTarget).get("body"));
          edit((x) => {
            const thread = record
              ? x.tickets.find((t) => t.id === ticket)!.messages
              : (x.threads[seller] ??= []);
            thread.push(
              "You · " + body,
              record
                ? "Kasuwa · Your ticket has been updated."
                : "Seller · Thanks! We usually dispatch within 24 hours.",
            );
          });
          e.currentTarget.reset();
        }}
      >
        <input
          required
          name="body"
          placeholder="Write a message"
          aria-label="Message"
        />
        <button className="action">Send</button>
      </form>
    </section>
  );
}
