import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Takım" };

export default function Page() {
  return (
    <>
      <div className="page-head">
        <h1>Takım</h1>
        <p>İlk 11'ini ve yedeklerini buradan yöneteceksin.</p>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Takım</h2>
          <span className="badge">Phase 3</span>
        </div>
        <EmptyState icon="team" title="Takım ekranı henüz hazır değil" description="Formasyon, ilk 11 ve yedek seçimi Phase 3'te eklenecek." />
      </section>
    </>
  );
}
