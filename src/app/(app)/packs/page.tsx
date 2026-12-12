import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Packs" };

export default function Page() {
  return (
    <>
      <div className="page-head">
        <h1>Packs</h1>
        <p>Paket aç, yeni kartlar kazan.</p>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Packs</h2>
          <span className="badge">Phase 2</span>
        </div>
        <EmptyState icon="packs" title="Paketler henüz hazır değil" description="Paket sistemi Phase 2'de eklenecek." />
      </section>
    </>
  );
}
