"use client";
import { createContext, useContext } from "react";
import type { Catalogue, Product, Review } from "@/types/catalogue";
import { slug } from "@/lib/format";
let ready: Promise<unknown> | undefined;
async function get<T>(path: string): Promise<T> {
  if (!process.env.NEXT_PUBLIC_API_URL) {
    ready ??= import("@/mocks/browser")
      .then((m) => m.start())
      .catch((e) => {
        ready = undefined;
        throw e;
      });
    await ready;
  }
  const res = await fetch((process.env.NEXT_PUBLIC_API_URL || "/mock") + path);
  if (!res.ok) throw Error("Request failed");
  return res.json();
}
export const loadCatalogue = () => get<Catalogue>("/products");
export const getReviews = (id: string) => get<Review[]>("/reviews/" + id);
export const suggest = (q: string) =>
  get<Product[]>("/search/suggest?q=" + encodeURIComponent(q));
export const CatalogueContext = createContext<Catalogue | null>(null);
export function useCatalogue() {
  const db = useContext(CatalogueContext);
  if (!db) throw Error("Missing catalogue provider");
  return db;
}
export const productPath = (p: Product) => "/p/" + p.slug;
export const brandPath = (brand: string) => "/brand/" + slug(brand);
