import { Suspense } from "react";
import { notFound } from "next/navigation";
import { metadataFor, siteOrigin } from "@/api/indexing";
import Screen from "@/features/Screen";
import Loading from "../loading";
type Props = { params: Promise<{ path: string[] }> };
export async function generateMetadata({ params }: Props) {
  const { path } = await params;
  return {
    metadataBase: new URL(await siteOrigin()),
    title: metadataFor(path).name + " | Kasuwa",
    openGraph: { images: [metadataFor(path).photo] },
    alternates: { canonical: "/" + path.join("/") },
  };
}
export default async function Page({ params }: Props) {
  const { path } = await params;
  const [area] = path;
  const { p, name } = metadataFor(path);
  // Browser-managed categories and subcategories are checked in Screen.
  if (area === "p" && !p && !/-m-[a-f0-9-]{36}$/.test(path[1] || ""))
    notFound();
  const site = await siteOrigin();
  const url = site + "/" + path.join("/");
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Kasuwa", item: site },
        { "@type": "ListItem", position: 2, name, item: url },
      ],
    },
    ...(p
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name,
            image: site + p.images[0],
            offers: {
              "@type": "Offer",
              priceCurrency: "NGN",
              price: p.price,
              url,
              availability:
                "https://schema.org/" + (p.stock ? "InStock" : "OutOfStock"),
            },
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: p.rating,
              reviewCount: 5,
            },
          },
        ]
      : []),
  ];
  if (
    !/^(cart|checkout|c|brand|store|p|search|deals|flash-sales|compare|official-stores|sell|track|help|shipping-info|about|privacy|terms|returns-policy)$/.test(
      area,
    ) ||
    path.length >
      (area === "c" || area === "checkout"
        ? 3
        : ["store", "brand", "p", "help"].includes(area)
          ? 2
          : 1)
  )
    notFound();
  return (
    <Suspense fallback={<Loading />}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Screen path={path} />
    </Suspense>
  );
}
