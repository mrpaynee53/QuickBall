"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";

// In-memory only. A new document starts without a remembered search.
let lastSearch = "";
let firstVisit = true;

export function MarketFiltersForm({ query, children }: { query: string; children: ReactNode }) {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const applied = useRef<string | null>(null);

  useEffect(() => {
    if (applied.current === query) return;
    applied.current = query;
    if (firstVisit) {
      firstVisit = false;
      const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (navigation?.type === "reload" && navigation.name === location.href && location.search) {
        router.replace("/market");
        return;
      }
    }
    if (query || location.search) lastSearch = query;
    else if (lastSearch) router.replace("/market" + lastSearch);
  }, [query, router]);

  function clear() {
    lastSearch = "";
    if (query || location.search) router.replace("/market");
    // Also remount controlled league/club fields for an unsubmitted draft.
    if (!query) setRevision(value => value + 1);
  }

  return (
    <Form key={query + ":" + revision} className="market-filters" action="/market" autoComplete="off">
      {children}
      <div className="mf-actions">
        <Button variant="primary" type="submit">Filtrele</Button>
        <Button variant="secondary" type="button" onClick={clear}>Temizle</Button>
      </div>
    </Form>
  );
}
