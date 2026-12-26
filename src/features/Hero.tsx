import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowUpRight,
} from "lucide-react";
const slides = [
  [
    "The audio edit",
    "Turn it\nup loud.",
    "Wireless headphones",
    "electronics",
  ],
  [
    "Style edit",
    "Fresh fits.\nEvery day.",
    "Fashion finds from ₦8,500",
    "fashion",
  ],
  [
    "Kitchen essentials",
    "Cook smarter.",
    "Air fryers, blenders and more",
    "appliances",
  ],
  [
    "Market fresh",
    "Fill your\nbasket.",
    "Fresh picks from local markets",
    "supermarket",
  ],
  [
    "Beauty edit",
    "Glow your\nown way.",
    "Daily skincare from ₦4,600",
    "health-beauty",
  ],
] as const;
export default function Hero() {
  const [ref, api] = useEmblaCarousel({ loop: true });
  const [current, set] = useState(0),
    [pause, stop] = useState(false),
    [hover, hold] = useState(false);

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
    const t = setInterval(() => api.scrollNext(), 8000);
    return () => clearInterval(t);
  }, [api, hover, pause]);
  return (
    <section className="lead">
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
            {slides.map(([tag, title, copy, category], i) => (
              <div
                key={tag}
                className={"slide theme" + i}
                aria-hidden={current !== i}
              >
                {i === 0 ? (
                  <figure className="soundArt" aria-hidden="true">
                    <Image
                      src="/images/item-1.webp"
                      alt=""
                      fill
                      priority
                      sizes="(max-width:700px) 55vw, 440px"
                    />
                  </figure>
                ) : (
                  <Image
                    src={"/images/hero-" + i + ".webp"}
                    alt=""
                    fill
                    sizes="(max-width: 930px) 100vw, 800px"
                  />
                )}
                <div>
                  <small>{tag}</small>
                  <h2>
                    {title.split("\n")[0]}
                    <span>{title.split("\n")[1]}</span>
                  </h2>
                  <p>{copy}</p>
                  <Link
                    tabIndex={current === i ? 0 : -1}
                    href={"/c/" + category}
                  >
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
      <aside className="edits">
        {(
          [
            ["Style picks", "Sneaker", "season", "fashion/sneakers", 20],
            ["Home edit", "Cosy", "corners", "home-office", 6],
          ] as const
        ).map(([tag, a, b, cat, id]) => (
          <Link href={"/c/" + cat} key={cat}>
            <Image
              src={"/images/item-" + id + ".webp"}
              width={250}
              height={250}
              alt=""
            />
            <small>{tag}</small>
            <strong>
              {a}
              <br />
              {b}
            </strong>
            <span>
              <ArrowUpRight size={18} />
            </span>
          </Link>
        ))}
      </aside>
    </section>
  );
}
