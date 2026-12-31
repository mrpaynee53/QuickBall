import { PackArt } from "@/components/packs/PackArt";
import Link from "next/link";
import { BetPanel } from "@/components/bets/BetPanel";
import { ClaimPanel, type ClaimInfo } from "@/components/claims/ClaimPanel";
import { ClubBadge } from "@/components/club/ClubBadge";
import { DailyTasks } from "@/components/tasks/DailyTasks";
import { WeeklyTasks } from "@/components/tasks/WeeklyTasks";
import { formatCoins } from "@/lib/format";
import type { DailyTasks as DailyTasksData } from "@/server/modules/tasks/tasks-logic";
import "./dashboard.css";

const STARTERS = 11;

export function DashboardView(p: {
  userId: string; displayName: string; clubName: string | null; clubLogo: string | null; coins: number; cards: number;
  rating: number | null; chemistry: number; starters: number; formation: string; claims: ClaimInfo[];
  tasks: DailyTasksData & { rewardClaimed?: boolean };
  bets: Parameters<typeof BetPanel>[0]["initialData"];
  weekly: Parameters<typeof WeeklyTasks>[0]["data"];
}) {
  // One clear next step for the player.
  const nextStep =
    p.cards === 0
      ? { href: "/packs", label: "İlk paketini aç" }
      : p.starters < STARTERS
        ? { href: "/team", label: "Takımını tamamla" }
        : { href: "/matches", label: "Maça çık" };
  const tiles = [
    { href: "/packs", title: "Paket aç", icon: "packs" as const, text: "Gold, özel ve Icon paketleri" },
    { href: "/collection", title: "Koleksiyon", icon: "collection" as const, text: p.cards === 0 ? "Henüz kartın yok" : `${p.cards} kart` },
    { href: "/team", title: "Takımım", icon: "team" as const, text: p.starters === 0 ? "İlk 11'ini kur" : `${p.formation} formasyonu, ${p.starters}/${STARTERS} oyuncu` },
  ];
  const stats = [
    { label: "Coin", value: formatCoins(p.coins), tone: "gold" },
    { label: "Kart", value: p.cards, tone: "" },
    { label: "Ort. reyting", value: p.rating ?? "–", tone: "accent" },
    { label: "Kimya", value: p.chemistry, tone: "good", suffix: "/100" },
  ];

  return (
    <div className="dash">
      <section className="dash-hero" aria-label="Kulüp özeti">
        <div className="dash-club">
          <ClubBadge logo={p.clubLogo} size={116} />
          <div>
            <p>Hoş geldin, <b>{p.displayName}</b></p>
            <h1>{p.clubName ?? "Takımım"}</h1>
          </div>
        </div>
        <dl className="dash-stats">
          {stats.map((s) => (
            <div key={s.label} className={s.tone}>
              <dt>{s.label}</dt>
              <dd>{s.value}{s.suffix ? <small>{s.suffix}</small> : null}</dd>
            </div>
          ))}
        </dl>
        <Link href={nextStep.href} className="btn btn-primary">{nextStep.label} <span aria-hidden="true">→</span></Link>
      </section>

      <div className="dash-main">
        <ClaimPanel claims={p.claims} />
        <BetPanel initialData={p.bets} />
      </div>
      <div className="dash-side">
        <DailyTasks data={p.tasks} />
        <WeeklyTasks data={p.weekly} />
      </div>

      <nav className="dash-tiles" aria-label="Kısayollar">
        {tiles.map((t) => (
          <Link key={t.title} href={t.href} className={t.href === "/team" ? "is-key" : undefined}>
            <ShortcutArt kind={t.icon} />
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function ShortcutArt({ kind }: { kind: "packs" | "collection" | "team" }) {
  return (
    <div className={"shortcut-art art-" + kind} aria-hidden="true">
      {kind === "packs" ? (
        <>
          <PackArt pack="SPECIAL" />
          <PackArt pack="ICONS" />
          <PackArt pack="GOLD" />
        </>
      ) : kind === "collection" ? (
        <svg viewBox="0 0 150 110">
          <defs>
            <linearGradient id="ivory" x2=".7" y2="1"><stop stopColor="#fffdf6"/><stop offset=".6" stopColor="#dfcda6"/><stop offset="1" stopColor="#fff4d6"/></linearGradient>
            <linearGradient id="foil" x2=".8" y2="1"><stop stopColor="#fff2b4"/><stop offset=".55" stopColor="#d59e32"/><stop offset="1" stopColor="#ffdf78"/></linearGradient>
            <clipPath id="qb-mini"><rect x="1" y="1" width="56" height="63" rx="5"/></clipPath>
          </defs>
          {([
            ["mohamed-salah",90,"#202344","#85edff","translate(15 22) rotate(-17 29 40)"],
            ["erling-haaland",91,"url(#foil)","#ffe59a","translate(77 22) rotate(17 29 40)"],
            ["pele",95,"url(#ivory)","#ffe5a0","translate(46 8)"]
          ] as const).map(([name,ovr,fill,line,transform])=>(
            <g key={name} transform={transform}>
              <rect y="4" width="58" height="81" rx="6" fill="#010614" opacity=".5"/>
              <rect width="58" height="81" rx="6" fill={fill} stroke={line} strokeWidth="2"/>
              <g clipPath="url(#qb-mini)"><image href={"/cards/players/"+name+".webp"} x="5" y="8" width="57" height="57" preserveAspectRatio="xMidYMax meet"/></g>
              <text x="4" y="17" fontSize="16" fontWeight="900" fill={ovr===90?"white":"#211907"}>{ovr}</text>
              <path d="M2 64H56" stroke={line}/>
              <path d="M14 72H44" stroke={ovr===90?line:"#72511b"} strokeWidth="3" strokeLinecap="round"/>
            </g>
          ))}
        </svg>
      ) : (
        <svg viewBox="0 0 150 110">
          <defs>
            <linearGradient id="qb-turf" x2=".3" y2="1"><stop stopColor="#66bc64"/><stop offset="1" stopColor="#096252"/></linearGradient>
          </defs>
          <g transform="rotate(-8 75 55)" strokeLinejoin="round">
            <path d="M29 16H121L137 99H13Z" stroke="#062e2b" strokeWidth="6" fill="#143a30"/>
            <path d="M29 11H121L137 94H13Z" stroke="#bfff81" strokeWidth="2" fill="url(#qb-turf)"/>
            <path d="M27 22H123M23 41H127M19 62H131M15 83H135" stroke="#082d36" opacity=".15" strokeWidth="10"/>
            <g fill="none" stroke="#e4ffd8" opacity=".7">
              <path d="M21 50H129M51 11L50 25H100L99 11M45 94L47 78H103L105 94"/>
              <ellipse cx="75" cy="50" rx="14" ry="10"/>
            </g>
            {[[75,85],[31,67],[60,70],[90,70],[119,67],[44,45],[75,49],[106,45],[43,26],[75,18],[107,26]].map(([x,y],i)=>(
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle cy="2" r="6.5" fill="#06382c"/>
                <circle r="5" fill={i?"#f4ffec":"#ffcf59"} stroke="#16382c" strokeWidth="1.3"/>
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}
