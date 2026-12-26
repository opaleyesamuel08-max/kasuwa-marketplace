import type { Order, Stage } from "@/types/market";
import type { Shipment } from "@/types/merchant";
export const stage = (o: Order) => o.events[o.events.length - 1].stage;
export const steps: Stage[] = [
  "Placed",
  "Confirmed",
  "Packed",
  "Shipped",
  "Out for delivery",
  "Delivered",
];
export function split(o: Order) {
  return (o.shipments ??= Object.fromEntries(
    [...new Set(o.lines.map((l) => l.seller))].map((s) => [
      s,
      { events: [...o.events] } as Shipment,
    ]),
  ));
}
export function status(o: Order, slug: string) {
  return stage(o) === "Cancelled"
    ? "Cancelled"
    : o.shipments?.[slug]?.events.at(-1)?.stage || stage(o);
}
export function sync(o: Order) {
  const states = Object.keys(split(o))
    .map((s) => status(o, s))
    .filter((s) => s !== "Cancelled");
  const next = states.length
    ? steps[Math.min(...states.map((s) => steps.indexOf(s)))]
    : "Cancelled";
  if (stage(o) !== next) o.events.push({ stage: next, at: Date.now() });
}
