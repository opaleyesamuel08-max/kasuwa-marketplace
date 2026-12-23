"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import {
  challengeLogin,
  login,
  prepare,
  verify,
  roles,
  demos,
  useMarket,
} from "@/api/market";
import type { User } from "@/types/market";

export function Denied() {
  return (
    <section className="panel narrow">
      <h1>403 · Access denied</h1>
      <p>This demo role cannot access this page.</p>
      <Link className="action" href="/login">
        Switch account
      </Link>
      <Link href="/">Back to shopping</Link>
    </section>
  );
}
export default function Auth({ screen }: { screen: string }) {
  const { switchTo } = useMarket();
  const router = useRouter();
  const [message, set] = useState(""),
    [visible, show] = useState(false),
    [password, change] = useState(""),
    [timer, tick] = useState(60);
  const register = screen === "register",
    signIn = screen === "login",
    otp = screen === "verify-otp";
  useEffect(() => {
    if (!otp) return;
    const t = setInterval(() => tick((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, [otp]);
  function done(user: User) {
    switchTo(user.id);
    router.replace(roles(user.role));
  }
  async function submit(form: FormData) {
    try {
      const field = (key: string) => String(form.get(key) || "");
      if (otp) {
        done(verify(field("otp")));
        return;
      }
      if (signIn) {
        const user = await login(field("identity"), password);
        if (challengeLogin(user)) router.push("/verify-otp");
        else done(user);
        return;
      }
      await prepare(
        field("name"),
        field("identity"),
        field("phone"),
        password,
        register,
      );
      change("");
      router.push("/verify-otp");
    } catch (e) {
      set((e as Error).message);
    }
  }
  return (
    <div className="authGrid">
      <form
        className="panel flow"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(new FormData(e.currentTarget));
        }}
        autoComplete="off"
      >
        <LockKeyhole className="text-royal" />
        <h1>
          {otp
            ? "Verify OTP"
            : register
              ? "Create account"
              : signIn
                ? "Sign in"
                : "Reset password"}
        </h1>
        <p className="note">
          Simulated authentication. Use fictional information and a disposable
          demo password only.
        </p>
        {otp ? (
          <>
            <label>
              Verification code
              <input
                required
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
              />
            </label>
            <p>Demo OTP · 123456</p>
            <button
              type="button"
              disabled={timer > 0}
              onClick={() => {
                tick(60);
                set("New demo code · 123456");
              }}
            >
              Resend code {timer || ""}
            </button>
          </>
        ) : (
          <>
            {register && (
              <>
                <label>
                  Full name
                  <input required name="name" />
                </label>
                <label>
                  Phone
                  <input required type="tel" name="phone" />
                </label>
              </>
            )}
            <label>
              {register ? "Email" : "Email or phone"}
              <input
                type={register ? "email" : "text"}
                required
                name="identity"
              />
            </label>
            <div>
              <label>
                {signIn ? "Password" : "New password"}
                <input
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => change(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="inline-flex items-center gap-2 text-royal"
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                {visible ? "Hide" : "Show"} password
              </button>
            </div>
            {register && (
              <>
                <meter min={0} max={12} value={password.length} />{" "}
                <label>
                  <input type="checkbox" required /> Accept demo terms
                </label>
              </>
            )}
          </>
        )}
        <p role="alert">{message}</p>
        <button className="buy">
          {otp ? "Verify" : signIn ? "Sign in" : "Send demo OTP"}
        </button>
        {signIn ? (
          <div className="toolbar">
            <Link href="/register">Create account</Link>
            <Link href="/forgot-password">Forgot password?</Link>
          </div>
        ) : (
          <Link href="/login">Back to sign in</Link>
        )}
      </form>
      {signIn && (
        <section className="panel">
          <h2>Demo accounts</h2>
          <p>
            Choose a role for one-click access. Default password <b>demo123</b>.
          </p>
          {demos.map(([id, role]) => (
            <button
              key={id}
              className="demoRow"
              onClick={async () => {
                try {
                  const user = await login(id + "@demo.ng", "demo123");
                  if (challengeLogin(user)) router.push("/verify-otp");
                  else done(user);
                } catch {
                  set("Use your updated demo password.");
                }
              }}
            >
              <span>{id}@demo.ng</span>
              <b>{role}</b>
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
export function RoleHome({ area }: { area: string }) {
  const { user, switchTo } = useMarket();
  const router = useRouter();
  if (!user || roles(user.role) !== "/" + area) return <Denied />;
  const permissions: Record<string, string[]> = {
    owner: ["Products", "Orders", "Inventory", "Payouts", "Settings"],
    staff: ["Products", "Orders"],
    admin: [
      "Customers",
      "Sellers",
      "Catalogue",
      "Orders",
      "Finance",
      "Reports",
      "Settings",
    ],
    support: ["Customers", "Orders", "Disputes", "Reports"],
    catalog: ["Sellers", "Catalogue", "Campaigns", "Reports"],
    finance: ["Payouts", "Finance", "Reports"],
  };
  return (
    <section className="panel narrow">
      <h1>{area === "seller" ? "Merchant Center" : "Admin Console"}</h1>
      <p>
        {user.email} · {user.role}
      </p>
      <p>
        Demo access summary. Workspace tools are scheduled for Phase{" "}
        {area === "seller" ? 3 : 4}.
      </p>
      <p>{permissions[user.role].join(" · ")}</p>
      <Link href="/login">Switch account</Link>
      <button
        onClick={() => {
          switchTo("guest");
          router.replace("/");
        }}
      >
        Sign out
      </button>
    </section>
  );
}
