import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Matches" };

export default function Page() {
  return (
    <>
      <div className="page-head">
        <h1>Matches</h1>
        <p>Maçlarını canlı yayın gibi izle.</p>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Matches</h2>
          <span className="badge">Phase 4</span>
        </div>
        <EmptyState icon="matches" title="Maç ekranı henüz hazır değil" description="Maç simülasyonu Phase 4'te eklenecek." />
      </section>
    </>
  );
}
