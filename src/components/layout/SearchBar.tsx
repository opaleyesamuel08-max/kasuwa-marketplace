import { useState, useEffect } from "react";
import { Search, Mic } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { productPath, suggest, useCatalogue } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import { formatNaira, slug } from "@/lib/format";
import Image from "next/image";
export default function SearchBar() {
  const { categories } = useCatalogue();
  const { searches, update, tell } = useShop();
  const router = useRouter();
  const [q, set] = useState(""),
    [term, debounce] = useState(""),
    [cat, choose] = useState(""),
    [active, highlight] = useState(-1),
    [show, display] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => debounce(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const { data = [], isError } = useQuery({
    queryKey: ["suggest", term],
    queryFn: () => suggest(term),
    enabled: term.length >= 2 && show,
    retry: false,
  });
  const options: { name: string; url?: string; photo?: string }[] =
    q.trim().length < 2
      ? searches.map((name) => ({ name }))
      : [
          ...categories
            .filter((c) => slug(c.name).includes(slug(q)))
            .map((c) => ({ name: c.name, url: "/c/" + c.slug })),
          ...Array.from(new Set(data.map((p) => p.sub))).map((name) => ({
            name,
          })),
          ...data.map((p) => ({
            name: p.name + " · " + formatNaira(p.price),
            url: productPath(p),
            photo: p.images[0],
          })),
        ];
  function go(index: number) {
    const item = options[index],
      value = item && !item.url ? item.name : q.trim();
    if (value)
      update({
        searches: [value, ...searches.filter((x) => x !== value)].slice(0, 5),
      });
    display(false);
    highlight(-1);
    set(value);
    router.push(
      item?.url ||
        "/search?q=" +
          encodeURIComponent(value) +
          (cat ? "&category=" + cat : ""),
    );
  }
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(active);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) display(false);
      }}
    >
      <select
        aria-label="Search department"
        value={cat}
        onChange={(e) => choose(e.target.value)}
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <input
        type="search"
        role="combobox"
        autoComplete="off"
        aria-expanded={show && !!options.length}
        aria-controls="suggestions"
        aria-activedescendant={active >= 0 ? "suggest-" + active : undefined}
        placeholder="Search products, brands and more"
        aria-label="Search products"
        value={q}
        onFocus={() => display(true)}
        onChange={(e) => {
          set(e.target.value);
          display(true);
          highlight(-1);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") display(false);
          if (options.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            display(true);
            highlight(
              (active + (e.key === "ArrowDown" ? 1 : -1) + options.length) %
                options.length,
            );
          }
        }}
      />
      <button
        type="button"
        aria-label="Voice search preview"
        onClick={() =>
          tell("Voice search is a preview. Type your search instead.")
        }
      >
        <Mic />
      </button>
      <button className="action" aria-label="Search">
        <Search />
        <span className="hidden lg:block">Search</span>
      </button>
      {show && (options.length > 0 || isError) && (
        <div className="suggest" id="suggestions" role="listbox">
          {q.length < 2 && <strong>Recent searches</strong>}
          {isError && <p>Suggestions unavailable. Press Enter to search.</p>}
          {options.map((item, i) => (
            <button
              key={i}
              type="button"
              id={"suggest-" + i}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(i)}
            >
              {item.photo ? (
                <Image src={item.photo} alt="" width={40} height={40} />
              ) : (
                <Search size={16} />
              )}
              {item.name}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
