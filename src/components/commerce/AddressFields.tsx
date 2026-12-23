import { locations } from "@/lib/locations";
import type { Address } from "@/types/market";
export const blank: Address = {
  name: "",
  email: "",
  phone: "",
  state: "Lagos",
  city: "Ikeja",
  street: "",
  landmark: "",
};
export default function AddressFields({
  value: a,
  set,
}: {
  value: Address;
  set: (v: Address) => void;
}) {
  return (
    <div className="fields">
      {(["name", "email", "phone"] as const).map((k) => (
        <label key={k}>
          {{ name: "Full name", email: "Email", phone: "Phone (+234)" }[k]}
          <input
            type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
            autoComplete="off"
            required
            value={a[k]}
            onChange={(e) => set({ ...a, [k]: e.target.value })}
          />
        </label>
      ))}
      <label>
        State
        <select
          value={a.state}
          onChange={(e) =>
            set({
              ...a,
              state: e.target.value,
              city: locations[e.target.value].split(",")[0],
            })
          }
        >
          {Object.keys(locations)
            .sort()
            .map((s) => (
              <option key={s}>{s}</option>
            ))}
        </select>
      </label>
      <label>
        City or LGA
        <input
          required
          list="localCities"
          value={a.city}
          onChange={(e) => set({ ...a, city: e.target.value })}
        />
        <datalist id="localCities">
          {locations[a.state].split(",").map((c) => (
            <option key={c}>{c}</option>
          ))}
        </datalist>
      </label>
      <label>
        Street address
        <input
          required
          value={a.street}
          onChange={(e) => set({ ...a, street: e.target.value })}
        />
      </label>
      <label>
        Landmark (optional)
        <input
          value={a.landmark}
          onChange={(e) => set({ ...a, landmark: e.target.value })}
        />
      </label>
    </div>
  );
}
