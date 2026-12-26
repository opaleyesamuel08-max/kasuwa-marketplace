"use client";
import { Fragment, useState } from "react";
import Image from "next/image";
import { Upload } from "./merchant/Tools";
export function Copy({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {text.split("\n").map((line, i) => {
        const parts = line
          .replace(/^(## |- )/, "")
          .split(/(\*\*.+?\*\*|_.+?_)/g)
          .map((x, j) =>
            x.startsWith("**") ? (
              <b key={j}>{x.slice(2, -2)}</b>
            ) : x.startsWith("_") && x.endsWith("_") ? (
              <i key={j}>{x.slice(1, -1)}</i>
            ) : (
              <Fragment key={j}>{x}</Fragment>
            ),
          );
        return line.startsWith("## ") ? (
          <h3 key={i}>{parts}</h3>
        ) : (
          <p key={i}>
            {line.startsWith("- ") ? "• " : ""}
            {parts}
          </p>
        );
      })}
    </div>
  );
}
export function Editor({
  initial,
  name,
  label,
  change,
}: {
  initial: string;
  name: string;
  label: string;
  change?: (v: string) => void;
}) {
  const [draft, set] = useState(initial);
  const value = change ? initial : draft;
  function update(v: string) {
    set(v);
    change?.(v);
  }
  return (
    <div>
      <label>
        {label}
        <textarea
          style={{
            width: "100%",
            padding: 10,
            border: "1px solid #94a3b8",
            borderRadius: 8,
          }}
          rows={4}
          name={name}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      </label>
      <div className="bar">
        {[
          ["Bold", "**"],
          ["Italic", "_"],
          ["Heading", "## "],
          ["Bullet", "- "],
        ].map(([title, mark]) => (
          <button
            key={mark}
            type="button"
            onClick={(e) => {
              const el =
                e.currentTarget.parentElement!.parentElement!.querySelector(
                  "textarea",
                )!;
              const a = el.selectionStart,
                b = el.selectionEnd;
              const text = value.slice(a, b) || title;
              update(
                value.slice(0, a) +
                  (mark.endsWith(" ") && a ? "\n" : "") +
                  mark +
                  text +
                  (mark.endsWith(" ") ? "" : mark) +
                  value.slice(b),
              );
              el.focus();
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <details>
        <summary>Preview</summary>
        <Copy text={value} />
      </details>
    </div>
  );
}
export function Media({ name, value }: { name: string; value: string }) {
  const [src, set] = useState(value);
  return (
    <div>
      <Upload label={name + " image"} onImage={set} />
      <input type="hidden" name={name} value={src} />
      {src && (
        <>
          <Image
            unoptimized
            src={src}
            width={160}
            height={90}
            alt="Campaign preview"
          />
          <button type="button" onClick={() => set("")}>
            Remove
          </button>
        </>
      )}
    </div>
  );
}
export function Sorter({ name, values }: { name: string; values: string[] }) {
  const [items, set] = useState(values);
  function move(i: number, j: number) {
    if (i < 0 || i >= items.length || j < 0 || j >= items.length) return;
    const copy = [...items];
    copy.splice(j, 0, ...copy.splice(i, 1));
    set(copy);
  }
  return (
    <div>
      <input type="hidden" name={name} value={items.join(",")} />
      {items.map((x, i) => (
        <div
          key={x}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            move(Number(e.dataTransfer.getData("text/plain")), i);
          }}
          className="bar"
          style={{ display: "flex", alignItems: "center", gap: 6, padding: 5 }}
        >
          <span>⠿ {x}</span>
          <button
            type="button"
            aria-label={"Move " + x + " up"}
            onClick={() => move(i, i - 1)}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={"Move " + x + " down"}
            onClick={() => move(i, i + 1)}
          >
            ↓
          </button>
        </div>
      ))}
    </div>
  );
}
