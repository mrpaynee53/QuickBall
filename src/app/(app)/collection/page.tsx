import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Collection" };

export default function Page() {
  return (
    <>
      <div className="page-head">
        <h1>Collection</h1>
        <p>Sahip olduğun tüm kartlar burada görünecek.</p>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Collection</h2>
          <span className="badge">Phase 2</span>
        </div>
        <EmptyState icon="collection" title="Henüz kartın yok" description="Kart koleksiyonu Phase 2'de eklenecek." />
      </section>
    </>
  );
}
