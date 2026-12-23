import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMarket, credit, deleteProfile, notify } from "@/api/market";
import { vouchers, validPhone } from "@/lib/pricing";
import { formatNaira as money } from "@/lib/format";
import AddressFields, { blank } from "@/components/commerce/AddressFields";
import { useCatalogue } from "@/api/catalogue";

export function Money({ page }: { page: string }) {
  const { person: p, edit } = useMarket();
  const [filter, set] = useState("All");
  if (page === "wallet")
    return (
      <>
        <section className="welcome">
          <small>Available demo balance</small>
          <h1>{money(p.wallet)}</h1>
        </section>
        <form
          className="panel flow"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            edit((x) => {
              credit(x, Number(data.get("amount")), String(data.get("method")));
              notify(x, "Wallet credited");
            }, "Demo credit added");
          }}
        >
          <label>
            Amount (₦)
            <input
              name="amount"
              type="number"
              min="100"
              max="100000"
              required
            />
          </label>
          <label>
            Source
            <select name="method">
              <option>Demo transfer</option>
              <option>Demo card</option>
            </select>
          </label>
          <button className="action">Top up wallet</button>
        </form>
        <section className="panel">
          <h2>Transactions</h2>
          <select
            aria-label="Transaction type"
            onChange={(e) => set(e.target.value)}
          >
            <option>All</option>
            <option>Credit</option>
            <option>Debit</option>
          </select>
          {!p.ledger.length && <p>No transactions yet.</p>}
          {p.ledger
            .filter(
              (l) =>
                filter === "All" ||
                filter === (l.amount > 0 ? "Credit" : "Debit"),
            )
            .map((l, i) => (
              <div className="demoRow" key={i}>
                {l.label} · {new Date(l.at).toLocaleDateString("en-NG")}{" "}
                <strong>{money(l.amount)}</strong>
              </div>
            ))}
        </section>
      </>
    );
  if (page === "loyalty")
    return (
      <div className="panel">
        <h2>{p.points} points</h2>
        <progress max={1000} value={p.points} />
        <p>
          Earn one point per ₦100 spent. Silver starts at 500 points and Gold at
          1,000.
        </p>
        <button
          disabled={p.points < 500 || p.rewards.includes("LOYAL500")}
          className="action"
          onClick={() =>
            edit((x) => {
              x.points -= 500;
              x.rewards.push("LOYAL500");
            }, "Voucher earned")
          }
        >
          Redeem 500 points for ₦500
        </button>
        <Link href="/account/vouchers">View vouchers</Link>
      </div>
    );
  if (page === "vouchers")
    return (
      <>
        {Object.entries(vouchers)
          .filter(([code]) => code !== "LOYAL500" || p.rewards.includes(code))
          .map(([code, v]) => (
            <section className="panel" key={code}>
              <h2>{code}</h2>
              <p>
                {v.label} · Minimum {money(v.min)} · All departments
              </p>
              {p.used.includes(code) ? (
                "Used"
              ) : (
                <button
                  className="action"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(code);
                      set(code);
                    } catch {
                      window.prompt("Voucher", code);
                    }
                  }}
                >
                  {filter === code ? "Copied" : "Copy code"}
                </button>
              )}
            </section>
          ))}
      </>
    );
  return (
    <section className="panel">
      <h2>Demo payment methods</h2>
      <p>Only preset test cards are supported.</p>
      {p.cards.map((card, i) => (
        <div key={card} className="demoRow">
          {card}
          {i === 0 ? (
            " · Default"
          ) : (
            <button
              onClick={() =>
                edit((x) => {
                  x.cards = [card, ...x.cards.filter((c) => c !== card)];
                })
              }
            >
              Make default
            </button>
          )}
          <button
            onClick={() =>
              edit((x) => {
                x.cards.splice(i, 1);
              })
            }
          >
            Remove
          </button>
        </div>
      ))}
      {["Demo Visa •••• 4242", "Demo Mastercard •••• 4444"]
        .filter((c) => !p.cards.includes(c))
        .map((c) => (
          <button
            className="action"
            key={c}
            onClick={() => edit((x) => x.cards.push(c))}
          >
            Add {c}
          </button>
        ))}
    </section>
  );
}
export function Settings({ page }: { page: string }) {
  const { user, person: p, edit, switchTo, owner } = useMarket();
  const { categories } = useCatalogue();
  const [value, set] = useState(blank),
    [row, index] = useState(-1),
    [error, warn] = useState("");
  const router = useRouter();
  if (!user) return null;
  const pref = (name: string, values: string[]) => (
    <label key={name}>
      {name}
      <select
        value={p.preferences[name] || values[0]}
        onChange={(e) =>
          edit((x) => {
            x.preferences[name] = e.target.value;
          })
        }
      >
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  if (page === "addresses")
    return (
      <>
        {p.addresses.map((a, i) => (
          <div className="panel" key={i}>
            <strong>
              {a.name} {i === 0 ? "· Default" : ""}
            </strong>
            <p>
              {a.street}, {a.city} · {a.phone}
            </p>
            <div className="chips">
              <button
                onClick={() => {
                  set(a);
                  index(i);
                }}
              >
                Edit
              </button>
              {i > 0 && (
                <button
                  onClick={() => {
                    edit((x) => {
                      x.addresses.unshift(...x.addresses.splice(i, 1));
                    });
                    set(blank);
                    index(-1);
                  }}
                >
                  Set default
                </button>
              )}
              <button
                onClick={() => {
                  if (confirm("Delete this demo address?")) {
                    edit((x) => {
                      x.addresses.splice(i, 1);
                    });
                    set(blank);
                    index(-1);
                  }
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        <form
          className="panel flow"
          onSubmit={(e) => {
            e.preventDefault();
            if (!validPhone(value.phone)) {
              warn("Enter a valid Nigerian phone number.");
              return;
            }
            edit((x) => {
              if (row < 0) x.addresses.push(value);
              else x.addresses[row] = value;
            }, "Address saved");
            set(blank);
            index(-1);
            warn("");
          }}
        >
          <h2>{row < 0 ? "New address" : "Edit address"}</h2>
          <AddressFields value={value} set={set} />
          <p role="alert">{error}</p>
          <button className="action">Save address</button>
        </form>
      </>
    );
  if (page === "preferences")
    return (
      <section className="panel flow">
        <h2>Demo preferences</h2>
        <p>
          Display settings are previews. The storefront uses English, naira and
          light mode.
        </p>
        {pref("Language", ["English", "Hausa", "Yoruba", "Igbo", "Pidgin"])}
        {pref("Theme", ["Light", "Dark", "System"])}
        {pref("Currency", ["NGN"])}
        {pref(
          "Favourite department",
          categories.map((c) => c.name),
        )}
        {[
          "Newsletter",
          "Order updates",
          "Price alerts",
          "Email",
          "SMS",
          "Push",
        ].map((name) => pref(name, ["On", "Off"]))}
      </section>
    );
  if (page === "security")
    return (
      <div className="panel flow">
        <h2>This browser · Demo session</h2>
        <Link href="/reset-password">Change password using OTP</Link>
        {pref("Two-step sign-in", ["Off", "On"])}
        <button
          className="action"
          onClick={() => {
            switchTo("guest");
            router.replace("/");
          }}
        >
          End demo session
        </button>
        {owner !== "ada" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              deleteProfile(owner);
              switchTo("guest");
              router.replace("/");
            }}
          >
            <label>
              Type DELETE to remove the demo profile
              <input required pattern="DELETE" />
            </label>
            <button>Delete account</button>
          </form>
        )}
      </div>
    );
  return (
    <form
      className="panel flow"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        edit((x, u) => {
          u.name = String(f.get("name"));
          x.preferences.birth = String(f.get("birth"));
        }, "Profile updated");
      }}
    >
      <div className="identity">
        <strong>{user.name[0]}</strong>
        <span>
          {user.email} · verified
          <br />
          {user.phone}
        </span>
      </div>
      <label>
        Display name
        <input name="name" required defaultValue={user.name} />
      </label>
      <label>
        Date of birth
        <input name="birth" type="date" defaultValue={p.preferences.birth} />
      </label>
      {pref("Gender", ["Prefer not to say", "Female", "Male", "Other"])}
      <button className="action">Save profile</button>
    </form>
  );
}
