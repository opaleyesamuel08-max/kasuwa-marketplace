"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CatalogueContext, loadCatalogue } from "@/api/catalogue";
import { useShop } from "@/stores/shop";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Header from "@/components/layout/Header";
import CategoryNav from "@/components/layout/CategoryNav";
import Footer from "@/components/layout/Footer";
import Loading from "./loading";
export default function Store({ children }: { children: ReactNode }) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["catalogue"],
    queryFn: loadCatalogue,
    staleTime: 300000,
    retry: false,
    networkMode: "always",
  });
  const [offline, set] = useState(false);
  const { notice, tell, open } = useShop();
  const path = usePathname();
  useEffect(() => {
    open("");
  }, [path, open]);
  useEffect(() => {
    const check = () => set(!navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => tell(""), 4000);
      return () => clearTimeout(t);
    }
  }, [notice, tell]);
  if (!data)
    return isError ? (
      <main className="container py-24">
        <h1>Unable to load Kasuwa</h1>
        <p>
          Check your connection and allow service workers on localhost or HTTPS.
        </p>
        <button className="action" onClick={() => refetch()}>
          Retry
        </button>{" "}
        <Link href="/help">Help</Link>
      </main>
    ) : (
      <Loading />
    );
  return (
    <CatalogueContext.Provider value={data}>
      <a className="sr-only focus:not-sr-only" href="#content">
        Skip to content
      </a>
      {offline && (
        <p role="status">You’re offline. Showing the last loaded catalogue.</p>
      )}
      <AnnouncementBar />
      <Header />
      <CategoryNav />
      <main className="container py-4 space-y-5" id="content">
        {children}
      </main>
      <Footer />
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </CatalogueContext.Provider>
  );
}
