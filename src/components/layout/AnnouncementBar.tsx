import { useState, useEffect } from "react";
import Link from "next/link";
import { Truck, X } from "lucide-react";
import { useShop } from "@/stores/shop";
export default function AnnouncementBar() {
  const { dismissed, update, open } = useShop();
  const [first, set] = useState(true);
  useEffect(() => {
    const t = setInterval(() => set((v) => !v), 6000);
    return () => clearInterval(t);
  }, []);
  if (dismissed) return null;
  return (
    <div className="promo">
      <div className="container flex items-center justify-between gap-2">
        <Truck size={16} />
        <span className="flex-1">
          {first
            ? "Free delivery above ₦25,000 in Lagos"
            : "Shop trusted sellers across Nigeria"}
        </span>
        <button
          className="hidden md:block"
          onClick={() => open("Call to order")}
        >
          Call to order
        </button>
        <Link href="/sell">Sell on Kasuwa</Link>
        <button className="hidden md:block" onClick={() => open("Get the app")}>
          Get the app
        </button>
        <button
          aria-label="Dismiss announcement"
          onClick={() => update({ dismissed: true })}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
