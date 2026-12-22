import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Headphones,
  Store,
} from "lucide-react";
import { Departments } from "@/components/layout/CategoryNav";
import { useShop } from "@/stores/shop";
import { image } from "@/lib/format";
const slides = [
  [
    "SOUND WEEK",
    "Big sound.\nBetter prices.",
    "Save up to 50% on wireless audio",
    "/c/electronics",
    1,
  ],
  [
    "MOBILE DAYS",
    "A smarter\nupgrade.",
    "Shop 5G phones from ₦189,500",
    "/c/phones-tablets",
    0,
  ],
  [
    "STYLE EDIT",
    "Step into\nthe season.",
    "Everyday fashion from ₦8,500",
    "/c/fashion",
    20,
  ],
  [
    "KITCHEN PICKS",
    "Cook more.\nSpend less.",
    "Find deals on kitchen essentials",
    "/c/appliances",
    3,
  ],
  [
    "WORK & STUDY",
    "Make space\nfor ideas.",
    "Discover laptops and accessories",
    "/c/computing",
    2,
  ],
] as const;
export default function Hero() {
  const [ref, api] = useEmblaCarousel({ loop: true });
  const [current, set] = useState(0),
    [pause, stop] = useState(false),
    [hover, hold] = useState(false);
  const { open } = useShop();
  useEffect(() => {
    stop(matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!api) return;
    const sync = () => set(api.selectedScrollSnap());
    api.on("select", sync);
    return () => {
      api.off("select", sync);
    };
  }, [api]);
  useEffect(() => {
    if (!api || pause || hover) return;
    const t = setInterval(() => api.scrollNext(), 5000);
    return () => clearInterval(t);
  }, [api, hover, pause]);
  return (
    <section className="lead">
      <Departments />
      <div
        className="hero"
        aria-label="Promotions"
        onMouseEnter={() => hold(true)}
        onMouseLeave={() => hold(false)}
        onFocus={() => hold(true)}
        onBlur={() => hold(false)}
      >
        <div ref={ref} className="overflow-hidden h-full">
          <div className="flex h-full">
            {slides.map(([tag, title, copy, url, n], i) => (
              <div
                key={tag}
                className={"slide theme" + i}
                aria-hidden={current !== i}
              >
                <Image
                  src={i ? image(n) : "/images/sound.webp"}
                  alt=""
                  fill
                  unoptimized
                  priority={!i}
                />
                <div>
                  <small>{tag}</small>
                  <h2>{title}</h2>
                  <p>{copy}</p>
                  <Link tabIndex={current === i ? 0 : -1} href={url}>
                    Shop now <ChevronRight size={18} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="controls">
          <button
            aria-label={pause ? "Play carousel" : "Pause carousel"}
            onClick={() => stop(!pause)}
          >
            {pause ? <Play /> : <Pause />}
          </button>
          {slides.map(([tag], i) => (
            <button
              key={tag}
              aria-label={"Slide " + (i + 1)}
              aria-pressed={current === i}
              onClick={() => api?.scrollTo(i)}
            >
              <span />
            </button>
          ))}
          <button aria-label="Previous slide" onClick={() => api?.scrollPrev()}>
            <ChevronLeft />
          </button>
          <button aria-label="Next slide" onClick={() => api?.scrollNext()}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <aside>
        <button onClick={() => open("Call to order")}>
          <Headphones />
          <strong>Call to order</strong>
          <span>Get shopping help</span>
          <b>Talk to us →</b>
        </button>
        <Link href="/sell">
          <Store />
          <strong>Sell on Kasuwa</strong>
          <span>Reach more shoppers</span>
          <b>Get started →</b>
        </Link>
      </aside>
    </section>
  );
}
