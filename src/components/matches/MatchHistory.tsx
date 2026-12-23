import Link from "next/link";
import type { FinishedRow } from "@/server/modules/matches/service";
import "../social/social.css";

const LABEL = { win: "Galibiyet", draw: "Beraberlik", loss: "Mağlubiyet" } as const;
const MARK = { win: "G", draw: "B", loss: "M" } as const;

export function MatchHistory({ title, record, matches }: { title: string; record: { played: number; win: number; draw: number; loss: number }; matches: FinishedRow[] }) {
  const date = new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Istanbul" });
  return (
    <section className="panel" aria-label={title}>
      <div className="panel-head">
        <h2>{title}</h2>
        <span className="badge">{record.played} maç</span>
      </div>
      <p>
        <strong>{record.win}</strong> galibiyet · <strong>{record.draw}</strong> beraberlik · <strong>{record.loss}</strong> mağlubiyet
      </p>
      {matches.length === 0 ? (
        <p className="social-empty">Henüz maç yok.</p>
      ) : (
        <ul className="social-list">
          {matches.map((m) => (
            <li key={m.matchId} className="social-row">
              <b className={`result-mark is-${m.result}`} title={LABEL[m.result]}>{MARK[m.result]}</b>
              <span className="social-who">
                <strong>{m.myScore} - {m.theirScore} · {m.opponent}</strong>
                <small>{LABEL[m.result]} · {date.format(m.playedAt)}</small>
              </span>
              <Link className="btn btn-secondary btn-small" href={`/matches/${m.matchId}`}>İzle</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
