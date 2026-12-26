import { createContext, useContext, useState, type ReactNode } from "react";
import Image from "next/image";
import type { Workspace } from "@/api/merchant";
import type { Action } from "@/types/merchant";
export const Context = createContext<
  (Workspace & { run: (a: Action) => boolean; search: string }) | null
>(null);
export const useStore = () => useContext(Context)!;
export const date = (n: number) =>
  new Date(n).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function csv(name: string, rows: (string | number)[][]) {
  const link = document.createElement("a");
  const body = rows
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(x)
              .replace(/^[=+@\-\t\r]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", body], { type: "text/csv" }),
  );
  link.download = name + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Table({
  head,
  rows,
  limit = 10,
}: {
  head: string[];
  rows: ReactNode[][];
  limit?: number;
}) {
  const [hidden, hide] = useState<string[]>([]);
  const [n, set] = useState(0),
    last = Math.max(0, Math.ceil(rows.length / limit) - 1),
    page = Math.min(n, last);
  if (!rows.length) return <p className="empty">No matching records yet.</p>;
  return (
    <>
      <details>
        <summary>Columns</summary>
        <div className="bar">
          {head.map((h) => (
            <label key={h}>
              <input
                type="checkbox"
                checked={!hidden.includes(h)}
                onChange={(e) =>
                  hide(
                    e.target.checked
                      ? hidden.filter((x) => x !== h)
                      : [...hidden, h],
                  )
                }
              />
              {h}
            </label>
          ))}
        </div>
      </details>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th hidden={hidden.includes(h)} key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * limit, (page + 1) * limit).map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td hidden={hidden.includes(head[j])} key={j}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {last > 0 && (
        <div className="bar">
          <button disabled={!page} onClick={() => set(page - 1)}>
            Previous
          </button>
          {page + 1} / {last + 1}
          <button disabled={page === last} onClick={() => set(page + 1)}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
export function Metrics({ entries }: { entries: Record<string, ReactNode> }) {
  return (
    <div className="metrics">
      {Object.entries(entries).map(([label, value]) => (
        <article key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </article>
      ))}
    </div>
  );
}
export function Thumb({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      unoptimized
      width={58}
      height={58}
      style={{ objectFit: "contain" }}
    />
  );
}
export function Upload({
  label,
  onImage,
}: {
  label: string;
  onImage: (src: string) => void;
}) {
  const [crop, square] = useState(false);
  const [error, set] = useState("");
  return (
    <div>
      <label>
        <input
          type="checkbox"
          aria-label={"Square crop " + label}
          checked={crop}
          onChange={(e) => square(e.target.checked)}
        />{" "}
        Square crop
      </label>
      <label>
        {label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const img = await createImageBitmap(f),
                c = document.createElement("canvas"),
                scale = Math.min(1, 680 / Math.max(img.width, img.height));
              const side = Math.min(img.width, img.height),
                w = crop ? side : img.width,
                h = crop ? side : img.height;
              c.width = w * scale;
              c.height = h * scale;
              c.getContext("2d")!.drawImage(
                img,
                (img.width - w) / 2,
                (img.height - h) / 2,
                w,
                h,
                0,
                0,
                c.width,
                c.height,
              );
              img.close();
              onImage(c.toDataURL("image/webp", 0.77));
              set("");
            } catch {
              set("Choose a valid image.");
            }
          }}
        />
        {error && <span role="alert">{error}</span>}
      </label>
    </div>
  );
}
export function Fields({
  names,
  data,
  change,
  types,
}: {
  types?: Record<string, string>;
  names: Record<string, string>;
  data: Record<string, string>;
  change: (d: Record<string, string>) => void;
}) {
  return (
    <>
      {Object.entries(names).map(([k, label]) => (
        <label key={k}>
          {label}
          <input
            required
            type={
              types?.[k] === "number"
                ? "number"
                : types?.[k] === "colour"
                  ? "color"
                  : k === "email"
                    ? "email"
                    : "text"
            }
            placeholder={
              types?.[k] === "multi-select"
                ? "Values separated by commas"
                : undefined
            }
            value={data[k] || ""}
            onChange={(e) => change({ ...data, [k]: e.target.value })}
          />
        </label>
      ))}
    </>
  );
}
