import Link from "next/link";
import {
  Menu,
  ChevronRight,
  Zap,
  Smartphone,
  Tv,
  Laptop,
  Microwave,
  Shirt,
  Sparkles,
  Armchair,
  ShoppingBasket,
  Baby,
  Dumbbell,
  Gamepad2,
  Car,
} from "lucide-react";
import { useState } from "react";
import { useCatalogue } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { slug, image } from "@/lib/format";
import Image from "next/image";
export const icons = [
  Smartphone,
  Tv,
  Laptop,
  Microwave,
  Shirt,
  Sparkles,
  Armchair,
  ShoppingBasket,
  Baby,
  Dumbbell,
  Gamepad2,
  Car,
];
export function Departments({ drawer = false }: { drawer?: boolean }) {
  const { categories } = useCatalogue();
  const [index, set] = useState(drawer ? 0 : -1);
  const selected = categories[index];
  return (
    <div
      className={drawer ? "departments drawer" : "departments"}
      onMouseLeave={() => !drawer && set(-1)}
      onKeyDown={(e) => {
        if (e.key === "Escape") set(-1);
      }}
      onBlur={(e) => {
        if (!drawer && !e.currentTarget.contains(e.relatedTarget)) set(-1);
      }}
    >
      <div>
        {categories.map((c, i) => {
          const Icon = icons[i] ?? ShoppingBasket;
          return (
            <Link
              key={c.slug}
              href={"/c/" + c.slug}
              onClick={(e) => {
                if (drawer) {
                  e.preventDefault();
                  set(i);
                }
              }}
              onFocus={() => set(i)}
              onMouseEnter={() => set(i)}
            >
              <Icon size={17} />
              {c.name}
              <ChevronRight size={14} />
            </Link>
          );
        })}
      </div>
      {selected && (
        <section>
          <Link href={"/c/" + selected.slug}>
            <strong>All {selected.name}</strong>
          </Link>
          {selected.subs.map((s) => (
            <Link key={s} href={"/c/" + selected.slug + "/" + slug(s)}>
              {s}
            </Link>
          ))}
          <Image alt="" width={144} height={144} src={image(selected.image)} />
        </section>
      )}
    </div>
  );
}
export default function CategoryNav() {
  const { categories } = useCatalogue();
  const { open } = useShop();
  return (
    <nav className="categoryNav" aria-label="Product categories">
      <div className="container">
        <button onClick={() => open("Categories")}>
          <Menu />
          All categories
        </button>
        {categories.slice(0, 6).map((c) => (
          <Link key={c.slug} href={"/c/" + c.slug}>
            {c.name}
          </Link>
        ))}
        <Link href="/official-stores">Official stores</Link>
        <Link href="/flash-sales">
          <Zap size={16} />
          Flash sales
        </Link>
      </div>
    </nav>
  );
}
