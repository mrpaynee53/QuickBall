import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LiveMatchBanner } from "@/components/matches/LiveMatchBanner";
import { formatCoins } from "@/lib/format";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { DRAFT_COINS, DRAFT_ENTRY, DRAFT_ROUNDS } from "@/server/modules/draft/draft-logic";
import { getCampaignOverview } from "@/server/modules/matches/campaign-service";
import "./modes.css";

export const metadata: Metadata = { title: "Maçlar" };

// Always fresh: progress changes with every match.
export const dynamic = "force-dynamic";

export default async function MatchesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { highestCleared } = await getCampaignOverview(user.id);

  return (
    <>
      <div className="page-head">
        <h1>Maçlar</h1>
        <p>Modunu seç, sahaya çık.</p>
        <Link className="btn btn-secondary btn-small" href="/matches/history">Maç geçmişi</Link>
      </div>
      <LiveMatchBanner />
      <div className="modes">
        <Link className="mode mode-career" href="/matches/career">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/mode-career.svg" alt="" />
          <span className="mode-body">
            <small>Kariyer</small>
            <h2>Level Yolu</h2>
            <span className="mode-text">50 rakibi yen, Prestij 1’i aç. Prestij’de 95 güçten başlayan 50 yeni kadroyla karşılaş. Her maçta farklı bir ilk 11 şartı var.</span>
            <span className="mode-facts"><b>{highestCleared >= 50 ? "Prestij 1" : "Bölüm 1"} · {highestCleared >= 50 ? highestCleared - 50 : highestCleared}/50</b><b>Giriş ücretsiz</b></span>
            <progress max={100} value={highestCleared} aria-label="Level ilerlemesi" />
            <span className="mode-go">{highestCleared === 100 ? "Tamamlandı" : highestCleared === 0 ? "Yola çık" : "Devam et"} ›</span>
          </span>
        </Link>
        <Link className="mode mode-draft" href="/draft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/mode-draft.svg" alt="" />
          <span className="mode-body">
            <small>Turnuva</small>
            <h2>Quick Draft</h2>
            <span className="mode-text">Diziliş ve kaptan seç, sana sunulan kartlardan geçici bir yıldız kadro kur. {DRAFT_ROUNDS} eleme maçında şampiyonluğu kovala; yenilirsen biter.</span>
            <span className="mode-facts"><b>Giriş {formatCoins(DRAFT_ENTRY)} coin</b><b>Ödül {formatCoins(DRAFT_COINS[DRAFT_ROUNDS])} coin + Gold Pack</b></span>
            <span className="mode-go">Draft’a git ›</span>
          </span>
        </Link>
      </div>
    </>
  );
}
