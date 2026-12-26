import { Sorter } from "../Editors";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMarket } from "@/api/market";
import Link from "next/link";
import { register, unavailable } from "@/api/merchant";
import { base, today } from "@/mocks/business";
import type { Member, Promo } from "@/types/merchant";
import { useStore, Thumb, Fields, Upload, Table, date } from "./Tools";
import { slug, formatNaira as money } from "@/lib/format";
type Data = Record<string, string>;
function Branding({ data, change }: { data: Data; change: (x: Data) => void }) {
  return (
    <>
      {["logo", "banner"].map((k) => (
        <div key={k}>
          <Upload
            label={"Store " + k}
            onImage={(src) => change({ ...data, [k]: src })}
          />
          {data[k] && <Thumb src={data[k]} />}
        </div>
      ))}
    </>
  );
}
export function Onboarding() {
  const { switchTo, owner } = useMarket(),
    router = useRouter(),
    key = "onboard-" + owner;
  const [saved] = useState(() => JSON.parse(localStorage.getItem(key) || "{}")),
    [d, set] = useState<Data>(saved.data || {}),
    [i, step] = useState<number>(saved.i || 0),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  function save(n: number) {
    localStorage.setItem(key, JSON.stringify({ data: d, i: n }));
    step(n);
  }
  function select(k: string, label: string, opts: string[]) {
    return (
      <label>
        {label}
        <select
          required
          value={d[k] || ""}
          onChange={(e) => set({ ...d, [k]: e.target.value })}
        >
          <option value="">Choose</option>
          {opts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="mc onboard">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          warn("");
          try {
            if (i === 2 && unavailable(d.storeName))
              throw Error("Store name unavailable");
            if (i < 4) {
              save(i + 1);
              return;
            }
            wait(true);
            const f = new FormData(e.currentTarget);
            const user = await register(
              d,
              String(f.get("pw")),
              String(f.get("otp")),
            );
            localStorage.removeItem(key);
            switchTo(user);
            router.replace("/seller");
          } catch (e) {
            warn((e as Error).message);
            wait(false);
          }
        }}
      >
        <small>KASUWA / MERCHANT REGISTRATION · {i + 1} of 5</small>
        <progress value={i + 1} max={5} />
        <h1>
          {
            [
              "Account",
              "Business details",
              "Store branding",
              "Verification & bank",
              "Agreement",
            ][i]
          }
        </h1>
        <p>
          Simulation only. Use fictional information, sample images and a
          disposable password.
        </p>
        {i === 0 && (
          <Fields
            names={{ name: "Owner name", email: "Email", phone: "Phone" }}
            data={d}
            change={set}
          />
        )}
        {i === 1 && (
          <>
            {select("type", "Business type", [
              "Individual",
              "Registered company",
            ])}
            <Fields
              names={{
                company: "Business name",
                address: "Business address",
                city: "City",
                tin: "Demo TIN",
              }}
              data={d}
              change={set}
            />
            {d.type === "Registered company" && (
              <label>
                Demo CAC
                <input
                  required
                  pattern="(RC|BN)[0-9]{5,10}"
                  placeholder="RC123456"
                  value={d.cac || ""}
                  onChange={(e) => set({ ...d, cac: e.target.value })}
                />
              </label>
            )}
            {select(
              "category",
              "Goods",
              base.categories.map((x) => x.name),
            )}
          </>
        )}
        {i === 2 && (
          <>
            <Fields
              names={{ storeName: "Store name", description: "Description" }}
              data={d}
              change={set}
            />
            {d.storeName && (
              <p>
                {unavailable(d.storeName)
                  ? "Unavailable"
                  : "/store/" + slug(d.storeName) + " available"}
              </p>
            )}
            <Branding data={d} change={set} />
          </>
        )}
        {i === 3 && (
          <>
            <Upload
              label="Fictional ID image (optional)"
              onImage={(kyc) => set({ ...d, kyc })}
            />
            {select("document", "Demo document", ["NIN", "Passport"])}
            {select("identity", "Identity number", ["DEMO-1234"])}
            {select("bank", "Fictional bank record", [
              "GTBank demo",
              "UBA demo",
              "Access Bank demo",
            ])}
            {select("account", "Demo account", ["0000000000"])}
            {d.account && <p>Simulated lookup · ADEBAYO STORES LTD</p>}
          </>
        )}
        {i === 4 && (
          <>
            <p>
              {d.storeName} · Commission defaults to 5% unless overridden.
              Settlements follow the configured return window. Only list goods
              you can supply.
            </p>
            <label>
              <input
                type="checkbox"
                required
                checked={!!d.terms}
                onChange={(e) =>
                  set({ ...d, terms: e.target.checked ? "yes" : "" })
                }
              />{" "}
              I agree to these terms
            </label>
            <Fields
              data={d}
              change={set}
              names={{ signature: "Signature (owner name)" }}
            />
            <label>
              Demo password
              <input name="pw" minLength={6} required type="password" />
            </label>
            <label>
              Demo OTP · 123456
              <input name="otp" required />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="bar">
          {i > 0 && (
            <button type="button" onClick={() => save(i - 1)}>
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              save(i);
              warn("Progress saved in this browser.");
            }}
          >
            Save progress
          </button>
          <button disabled={busy} className="cta">
            {i === 4 ? "Submit application" : "Continue"}
          </button>
        </div>
      </form>
    </div>
  );
}
export function Preferences() {
  const { store: s, run } = useStore();
  const [d, set] = useState<Data>({
      ...s.business,
      storeName: s.storeName,
      description: s.description || "",
      contact: s.contact || "",
      hours: s.hours || "Mon – Fri, 9 am – 5 pm",
      shipping: s.shipping || "Standard delivery",
      policy: s.policy || "7 days",
      city: s.city,
      logo: s.logo || "",
      banner: s.banner || "",
    }),
    [done, save] = useState(false);
  return (
    <article>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(
            run({
              type: "settings",
              data: {
                ...d,
                sections: String(new FormData(e.currentTarget).get("sections")),
              },
            }),
          );
        }}
      >
        <h2>Public storefront</h2>
        <div className="fields">
          <Fields
            data={d}
            change={set}
            names={{
              storeName: "Store name",
              city: "City",
              description: "Description",
              contact: "Business contact",
              hours: "Opening hours",
              shipping: "Shipping preferences",
              policy: "Return policy",
            }}
          />
          <Branding data={d} change={set} />
        </div>
        <h2>Store layout</h2>
        <Sorter
          name="sections"
          values={(
            s.business.sections || "Featured,New arrivals,Popular"
          ).split(",")}
        />
        <label>
          Low stock threshold
          <input
            type="number"
            min="0"
            value={d.low ?? "5"}
            onChange={(e) => set({ ...d, low: e.target.value })}
          />
        </label>
        <label>
          Regional shipping supplements
          <input
            placeholder="Lagos=300, Kano=600"
            value={d.regions || ""}
            onChange={(e) => set({ ...d, regions: e.target.value })}
          />
        </label>
        <label>
          Vacation through
          <input
            type="date"
            value={d.holiday || ""}
            onChange={(e) => set({ ...d, holiday: e.target.value })}
          />
        </label>
        <label>
          Weekly payout requests
          <select
            value={d.weekly || "Off"}
            onChange={(e) => set({ ...d, weekly: e.target.value })}
          >
            <option>Off</option>
            <option>On</option>
          </select>
        </label>
        <h2>Account settings</h2>
        <label>
          Notification preference
          <select
            value={d.alerts || "All"}
            onChange={(e) => set({ ...d, alerts: e.target.value })}
          >
            <option>All</option>
            <option>Orders only</option>
          </select>
        </label>
        <p>
          Simulated settlement account · {s.business.bank || "Demo bank"} · ••••
          0000
        </p>
        <Link href="/reset-password">Change demo password</Link>
        <button className="cta">Save settings</button>
        {done && <p role="status">Store updated</p>}
      </form>
      <details>
        <summary>Re-verify settlement account</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              run({
                type: "bank",
                bank: String(f.get("bank")),
                otp: String(f.get("otp")),
              })
            )
              e.currentTarget.reset();
          }}
        >
          <select name="bank" aria-label="Demo bank">
            <option>GTBank demo</option>
            <option>UBA demo</option>
            <option>Access Bank demo</option>
          </select>
          <label>
            Demo OTP · 123456
            <input name="otp" required />
          </label>
          <button>Verify bank</button>
        </form>
      </details>
      <button
        onClick={() => {
          const confirmation = prompt(
            "Close permanently. Type the exact store name",
          );
          if (confirmation) run({ type: "close", confirmation });
        }}
      >
        Close store
      </button>
    </article>
  );
}
export function Staff() {
  const { store: s, run } = useStore();
  const blank: Member = {
    id: "",
    active: true,
    title: "Order handler",
    email: "",
    permissions: ["orders"],
  };
  const [m, set] = useState(blank);
  return (
    <>
      <article>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (run({ type: "staff", staff: m })) set(blank);
          }}
        >
          <h2>{m.id ? "Edit permissions" : "Invite staff"}</h2>
          <p>
            Simulated invites activate a local account with the initial password
            demo123.
          </p>
          <div className="bar">
            <label>
              Email
              <input
                disabled={!!m.id}
                type="email"
                required
                value={m.email}
                onChange={(e) =>
                  set({ ...m, email: e.target.value.trim().toLowerCase() })
                }
              />
            </label>
            <label>
              Role
              <select
                value={m.title}
                onChange={(e) =>
                  set({
                    ...m,
                    title: e.target.value,
                    permissions:
                      e.target.value === "Manager"
                        ? ["orders", "products", "inventory"]
                        : e.target.value === "Order handler"
                          ? ["orders"]
                          : ["products"],
                  })
                }
              >
                <option>Order handler</option>
                <option>Manager</option>
                <option>Product editor</option>
              </select>
            </label>
            {(["orders", "products", "inventory"] as const).map((x) => (
              <label key={x}>
                <input
                  type="checkbox"
                  checked={m.permissions.includes(x)}
                  onChange={(e) =>
                    set({
                      ...m,
                      permissions: e.target.checked
                        ? [...m.permissions, x]
                        : m.permissions.filter((k) => k !== x),
                    })
                  }
                />
                {x}
              </label>
            ))}
            <button className="cta" disabled={!m.permissions.length}>
              {m.id ? "Save permissions" : "Invite"}
            </button>
          </div>
        </form>
        <Table
          head={["Member", "Role", "Access", "Actions"]}
          rows={s.staff.map((x) => [
            x.email,
            x.title,
            x.permissions.join(", "),
            <>
              <button onClick={() => set(x)}>Edit</button>
              <button
                onClick={() =>
                  run({ type: "staff", staff: { ...x, active: !x.active } })
                }
              >
                {x.active ? "Deactivate" : "Activate"}
              </button>
            </>,
          ])}
        />
      </article>
      <article>
        <h2>Activity</h2>
        <Table
          head={["Date", "Actor", "Event"]}
          rows={s.log.map((x) => [date(x.at), x.actor, x.detail])}
        />
      </article>
    </>
  );
}
export function Campaigns() {
  const {
    store: s,
    items,
    run,
    performance,
    campaigns,
    applications,
  } = useStore();
  return (
    <article>
      <h2>Marketplace campaigns</h2>
      {campaigns
        .filter((c) => c.end >= today())
        .map((c) => (
          <form
            key={c.id}
            onSubmit={(e) => {
              e.preventDefault();
              run({
                type: "enrol",
                campaign: c.id,
                product: String(new FormData(e.currentTarget).get("product")),
              });
            }}
          >
            <strong>
              {c.title} · {c.value}% · {c.start} – {c.end}
            </strong>
            <select aria-label="Eligible product" name="product">
              {items
                .filter((p) => !c.target || p.category === c.target)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
            <button>Apply</button>
            {applications
              .filter((a) => a.campaign === c.id)
              .map((a) => (
                <p key={a.id}>
                  {a.product} · {a.state}
                </p>
              ))}
          </form>
        ))}
      <h2>Schedule a discount</h2>
      <p>
        Campaigns automatically reduce one listing by a percentage. Vouchers
        apply to eligible cart items. Dates use Lagos time.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const x = Object.fromEntries(new FormData(e.currentTarget)) as Data;
          if (
            run({
              type: "promo",
              promo: {
                code: x.code.trim().toUpperCase(),
                kind: x.kind as Promo["kind"],
                value: +x.value,
                limit: +x.limit,
                min: +x.min,
                start: x.start,
                end: x.end,
                product: x.product,
                paused: false,
              },
            })
          )
            e.currentTarget.reset();
        }}
      >
        <div className="fields">
          <label>
            Code
            <input name="code" required />
          </label>
          <label>
            Type
            <select name="kind">
              <option value="Campaign">Campaign %</option>
              <option value="Percent">Voucher %</option>
              <option value="Fixed">Voucher ₦</option>
            </select>
          </label>
          <label>
            Product
            <select name="product">
              <option value="">All products (voucher)</option>
              {items
                .filter((p) => !s.archived.includes(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          {["value", "limit", "min", "start", "end"].map((k, i) => (
            <label key={k}>
              {["Discount", "Usage limit", "Minimum spend", "Start", "End"][i]}
              <input
                name={k}
                type={i >= 3 ? "date" : "number"}
                required
                min={i >= 3 ? today() : i === 2 ? 0 : 1}
                defaultValue={i >= 3 ? today() : i === 2 ? 0 : undefined}
              />
            </label>
          ))}
        </div>
        <button className="cta">Schedule</button>
      </form>
      <Table
        head={["Code", "Offer", "Dates", "Uses", "Sales", "Action"]}
        rows={s.promos.map((p, i) => [
          p.code,
          p.kind + " " + p.value,
          p.start + " – " + p.end,
          performance[i].uses + "/" + p.limit,
          money(performance[i].revenue),
          <button
            key="pause"
            onClick={() => run({ type: "pause", code: p.code })}
          >
            {p.paused ? "Resume" : "Pause"}
          </button>,
        ])}
      />
    </article>
  );
}
export function Inbox() {
  const [rating, filter] = useState("");
  const { threads, feedback, run, store, questions } = useStore();
  function reply(id: string, type: "message" | "review" | "answer") {
    return (
      <form
        className="bar"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            run({
              id,
              type,
              text: String(new FormData(e.currentTarget).get("reply")),
            })
          )
            e.currentTarget.reset();
        }}
      >
        <input list="templates" aria-label="Reply" name="reply" required />
        <button>Reply</button>
      </form>
    );
  }
  return (
    <>
      <article>
        <datalist id="templates">
          <option value="Thanks for reaching out. We will check this today." />
          <option value="Yes, this item is in stock." />
          <option value="Your order is ready for dispatch." />
        </datalist>
        <h2>Product questions</h2>
        {questions.map((q) => (
          <div key={q.id}>
            <strong>{q.product}</strong>
            <p>{q.text}</p>
            <p>{q.answer}</p>
            {reply(q.id, "answer")}
          </div>
        ))}
        <h2>Buyer messages</h2>
        {!threads.length && <p>No conversations yet.</p>}
        {threads.map((t, i) => (
          <div key={t.id}>
            <strong>Buyer {i + 1}</strong>
            {t.lines.map((l, j) => (
              <p key={j}>{l.replace(/^You · /, "Buyer · ")}</p>
            ))}
            {reply(t.id, "message")}
          </div>
        ))}
      </article>
      <article>
        <h2>Reviews</h2>
        {!feedback.length && <p>No verified buyer ratings yet.</p>}
        <select
          aria-label="Review score"
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All scores</option>
          {[1, 2, 3, 4, 5].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {feedback
          .filter((r) => !rating || r.score === +rating)
          .map((r) => (
            <div key={r.id}>
              {r.sku} · {r.score}/5 · {r.text}
              <p>{store.replies[r.id]}</p>
              {reply(r.id, "review")}
            </div>
          ))}
      </article>
    </>
  );
}
