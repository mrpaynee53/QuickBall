import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Market" };

export default function Page() {
  return (
    <>
      <div className="page-head">
        <h1>Market</h1>
        <p>Diğer oyuncularla kart alıp sat.</p>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Market</h2>
          <span className="badge">Phase 5</span>
        </div>
        <EmptyState icon="market" title="Market henüz hazır değil" description="Kart alım satımı Phase 5'te eklenecek." />
      </section>
    </>
  );
}
