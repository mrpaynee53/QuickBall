import { SYMBOLS, type Emblem } from "./club-emblems";
import { clubMark } from "./clubMarks";
import { leagueMark } from "./leagueMarks";

const leagues = new Map(Object.entries({
  "premier league": "PL", "premier lig": "PL", "süper lig": "SL", "super lig": "SL",
  "trendyol süper lig": "SL", "laliga": "LL", "la liga": "LL", "laliga ea sports": "LL",
  "serie a": "SA", "serie a enilive": "SA", "bundesliga": "BL", "ligue 1": "L1",
  "ligue 1 mcdonald's": "L1", "eredivisie": "ED", "major league soccer": "MLS",
  "liga portugal": "PT", "liga portugal betclic": "PT", "saudi pro league": "SPL",
  "roshn saudi league": "SPL", "scottish premiership": "SCO", "efl championship": "EFL",
  "dünya": "WORLD"
}));

function leagueId(title: string) {
  const key = title.replace(/ Yıldızları$/, "").trim().toLowerCase();
  return leagues.get(key) ?? key.toUpperCase();
}

export function LeagueEmblem({ title }: { title: string }) {
  const mark = leagueMark(leagueId(title));
  const code = title.split(/\s+/).map(w => w[0]).join("").slice(0,3).toUpperCase();
  return <svg className="qb-league-art" viewBox="0 0 64 64" role="img" aria-label={title}>
    <title>{title}</title>
    {mark ?? <><rect x="2" y="5" width="60" height="54" fill="#142544" rx="12" stroke="white" strokeWidth="3"/>
      <text x="32" y="42" textAnchor="middle" fontSize="25" fontWeight="900" fill="white">{code.length > 1 ? code : title.slice(0,2).toUpperCase()}</text></>}
  </svg>;
}

export function ClubEmblem({ emblem, title }: { emblem: Emblem; title: string }) {
  const art = title.endsWith(" Yıldızları") ? leagueMark(leagueId(title)) : clubMark(emblem.mark ?? "");
  return <svg className="pc-emblem" viewBox={art ? "0 0 64 64" : "0 0 48 52"} role="img" aria-label={title}>
    <title>{title}</title>
    {art ?? <>
      <path d="M3 8Q24 -2 45 8V27Q44 42 24 50Q4 42 3 27Z" fill={emblem.bg} stroke={emblem.fg} strokeWidth="3"/>
      {emblem.symbol && <path d={SYMBOLS[emblem.symbol]} fill={emblem.fg} fillRule="evenodd" opacity=".28" />}
      <text x="24" y="32" textAnchor="middle" fontSize="16" fontWeight="900" fill={emblem.fg}>{emblem.initials}</text>
    </>}
  </svg>;
}
