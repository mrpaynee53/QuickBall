import Link from "next/link";

import { formatCoins } from "@/lib/format";
import type { CampaignOverview } from "@/server/modules/matches/campaign-service";
import { BotEmblem } from "./BotEmblem";
import "./campaign.css";


const power = (n: number) => n.toLocaleString("tr-TR");

// All positions and connectors share one coordinate space. Only the pitch of
// the rows scales vertically; text and emblems keep their own proportions.
const WIDTH = 1152;
const STEP = 196;
function point(index: number, count: number) {
  const row = Math.floor(index / 5);
  const column = row % 2 ? 4 - index % 5 : index % 5;
  const lastRow = Math.floor((count - 2) / 5);
  const x = row === lastRow && count % 5 === 0
    ? 576 + (index % 5 - 1.5) * 244 * (row % 2 ? -1 : 1)
    : 144 + column * 216;
  return { x, y: 104 + row * STEP + (column % 2 ? -18 : 10) };
}

function FinalShield({ level }: { level: number }) {
  return (
    <svg className="final-shield" viewBox="-150 -96 300 198" aria-hidden="true">
      <defs>
        <linearGradient id="career-metal" x2=".9" y2="1">
          <stop stopColor="#ce9443"/><stop offset=".32" stopColor="#fff1b4"/>
          <stop offset=".68" stopColor="#e6ac47"/><stop offset="1" stopColor="#fff0bb"/>
        </linearGradient>
      </defs>
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`} fill="url(#career-metal)">
          <path d="M40 78Q128 55 123 -40" stroke="#e7bd6a" strokeWidth="2" fill="none"/>
          {Array.from({length: 7}, (_, k) => (
            <path key={k} transform={`rotate(${k * 11 - 17}) translate(123 -5)`}
              d="M0 5Q1 -12 22 -23Q19 -4 0 5M0 4Q-15 -3 -15 -24Q-2 -13 0 4"/>
          ))}
        </g>
      ))}
      <path d="M-82 -61L0 -85 82 -61V-4Q82 56 0 92Q-82 56 -82 -4Z" fill="#101b25" stroke="url(#career-metal)" strokeWidth="6"/>
      <path d="M-72 -54L0 -74 72 -54V-5Q72 48 0 81Q-72 48 -72 -5Z" stroke="#a58249" fill="#192731"/>
      <path d="M0 -64L6 -51 21 -50 10 -40 13 -26 0 -33 -13 -26 -10 -40 -21 -50 -6 -51Z" fill="url(#career-metal)"/>
      <text x="0" y="37" textAnchor="middle" fill="#ffda80">{level}</text>
    </svg>
  );
}

function Route({ levels }: Pick<CampaignOverview, "levels">) {
  const count = levels.length;
  const endY = Math.floor((count - 2) / 5) * STEP + 400;
  const height = endY + 226;
  const stops = levels.map((_, i) => i === count - 1 ? { x: WIDTH / 2, y: endY } : point(i, count));
  return (
    <div className="career-road" style={{ height }}>
      <svg className="road-lines" viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {levels.slice(1).map((level, i) => {
          const { x, y } = stops[i];
          const { x: u, y: v } = stops[i + 1];
          const end = i === count - 2;
          const turn = i % 5 === 4;
          const dir = x > WIDTH / 2 ? 1 : -1;
          const mid = (x + u) / 2;
          const d = end
            ? `M${x} ${y} C${x+dir*223} ${y} ${x+dir*223} ${v} ${x} ${v} H${u}`
            : turn ? `M${x} ${y} C${x+dir*152} ${y} ${u+dir*152} ${v} ${u} ${v}`
            : `M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}`;
          const color = end ? "#cfa95d" : level.cleared ? "#4ec7ac" : level.unlocked ? "var(--accent)" : "#536778";
          return (
            <g key={level.level} fill="none" stroke={color}>
              <path d={d} stroke="#193443" strokeWidth="12"/>
              <path d={d} strokeWidth="3" strokeDasharray={level.unlocked ? undefined : "8 8"}/>
              {!end && <path transform={`translate(${turn ? mid+dir*114 : mid} ${(y+v)/2}) rotate(${turn ? 90 : x>u ? 180 : 0})`} d="M-5 -7L3 0 -5 7" strokeWidth="4"/>}
            </g>
          );
        })}
      </svg>
      <ol aria-label="Seviyeler">
        {levels.map((l, i) => {
          const final = i === count - 1;
          const current = !l.cleared && l.unlocked;
          const state = l.cleared ? "cleared" : current ? "current" : "locked";
          return (
            <li key={l.level} className={`road-stop road-${state}${final ? " road-final" : ""}`}
              style={{ left: stops[i].x / WIDTH * 100 + "%", top: stops[i].y }}>
              <Link href={`/matches/level/${l.level}`} prefetch={false} aria-current={current ? "step" : undefined}
                aria-label={`${final ? "Final, " : ""}Level ${i + 1}, ${l.name}, güç ${power(l.power)}, ${l.cleared ? "tamamlandı" : current ? "sıradaki maç" : "kilitli"}${l.cardOvr ? ", " + l.cardOvr + " kart ödülü" : ""}`}>
                <span className="road-token">
                  {final ? <><b>Final</b><FinalShield level={i + 1}/></> : <><b>{i + 1}</b><BotEmblem club={l.emblem} big /></>}
                  {!current && <i aria-hidden="true">{l.cleared ? "✓" : (
                    <svg width="14" height="14" viewBox="0 0 16 16">
                      <rect x="2" y="7" width="12" height="9" rx="2" fill="currentColor"/>
                      <path d="M5 8V5a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                  )}</i>}
                </span>
                <strong>{l.name}</strong>
                <small>Güç {power(l.power)}</small>
                {l.cardOvr ? <em>{l.cardOvr} reytingli kart ödülü</em> : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
export function LevelPath({ overview }: { overview: CampaignOverview }) {
  const { levels, highestCleared } = overview;
  const next = levels[Math.min(highestCleared, levels.length - 1)];
  const done = highestCleared >= levels.length;

  return (
    <div className="career">
      <Link className="next-match" href={`/matches/level/${next.level}`}>
        <span className="next-emblem"><BotEmblem club={next.emblem} big /></span>
        <span className="next-info">
          <small>{done ? (next.condition ? "★ Prestij 1 şampiyonu" : "Bölüm 1 tamamlandı") : `Sıradaki maç · Level ${highestCleared + 1}`}</small>
          <strong>{next.name}</strong>
          {next.condition && !done && <span>İlk 11 · {next.condition}</span>}
          <span className="next-facts">
            <b>Güç {power(next.power)}</b>
            {!done && <b>{formatCoins(next.coins)} coin</b>}
            {!done && next.cardOvr ? <b className="is-gold">+ {next.cardOvr} kart</b> : null}
            {next.remainingMs > 0 ? <b>{Math.ceil(next.remainingMs / 60000)} dk bekle</b> : null}
          </span>
        </span>
        <span className="next-go">Rakibi gör ›</span>
      </Link>

      <Route levels={levels} />
    </div>
  );
}
