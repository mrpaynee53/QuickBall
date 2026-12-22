import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { listFinished } from "@/server/modules/matches/service";

export const metadata: Metadata = { title: "Maçlar" };

export const dynamic = "force-dynamic";

const LABEL = { win: "Galibiyet", loss: "Mağlubiyet", draw: "Beraberlik" } as const;

export default async function MatchesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const matches = await listFinished(user.id);
  const date = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

  return (
    <>
      <div className="page-head">
        <h1>Maçlar</h1>
        <p>Arkadaş maçların. Yeni maç için Sosyal ekranından davet gönder.</p>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Kampanya</h2>
          <Link className="btn btn-primary btn-small" href="/matches/campaign">
            Oyna
          </Link>
        </div>
        <p>50 bot takımı, level level. İlk galibiyetlerde ödül var.</p>
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>Son maçlar</h2>
          <Link className="btn btn-secondary btn-small" href="/social">
            Sosyal
          </Link>
        </div>
        {matches.length === 0 ? (
          <EmptyState icon="matches" title="Henüz maç oynamadın" description="Bir arkadaşını ekle ve ona maç daveti gönder." />
        ) : (
          <ul className="social-list">
            {matches.map((m) => (
              <li key={m.matchId}>
                <Link href={`/matches/${m.matchId}`} className={`social-row match-row is-${m.result}`}>
                  <span className="social-who">
                    <strong>{m.opponent}</strong>
                    <small>{date.format(m.playedAt)}</small>
                  </span>
                  <span className="match-row-score">
                    {m.myScore} - {m.theirScore}
                  </span>
                  <span className="match-row-result">{LABEL[m.result]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
