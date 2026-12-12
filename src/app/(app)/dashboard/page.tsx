import type { Metadata } from "next";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Dashboard" };

const SECTIONS = [
  { title: "Saatlik claim", phase: "Phase 2", icon: "box", text: "Ücretsiz kart claim'i Phase 2'de eklenecek." },
  { title: "Son kazanılan kartlar", phase: "Phase 2", icon: "collection", text: "Kazandığın kartlar burada listelenecek." },
  { title: "Takım özeti", phase: "Phase 3", icon: "team", text: "Takım ratingin ve dizilişin burada görünecek." },
  { title: "Son maçlar", phase: "Phase 4", icon: "matches", text: "Oynadığın maçların sonuçları burada görünecek." },
] as const;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  return (
    <>
      <div className="page-head">
        <h1>Hoş geldin, {user?.displayName}</h1>
        <p>Oyunun ilk aşaması hazır: hesap ve menü. Kartlar ve takım sonraki aşamalarda geliyor.</p>
      </div>
      <div className="grid">
        {SECTIONS.map((s) => (
          <section key={s.title} className="panel">
            <div className="panel-head">
              <h2>{s.title}</h2>
              <span className="badge">{s.phase}</span>
            </div>
            <EmptyState icon={s.icon} title="Henüz hazır değil" description={s.text} />
          </section>
        ))}
      </div>
    </>
  );
}
