"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { readMarket, writeMarket } from "@/mocks/market";
import { useEffect } from "react";
import { useState, type ReactNode } from "react";

export default function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient());

  useEffect(() => {
    async function settle() {
      const run = async () => {
        const { settleWeekly } = await import("@/mocks/business");
        const db = readMarket();
        if (settleWeekly(db)) {
          writeMarket(db);
          void client.invalidateQueries();
        }
      };
      if (navigator.locks)
        await navigator.locks.request("kasuwa-settlement", run);
      else await run();
    }
    void settle();
    const timer = setInterval(settle, 3600000);
    return () => clearInterval(timer);
  }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
