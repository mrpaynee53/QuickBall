import type { CardStat } from "@/server/modules/matches/player-stats";

export function keeperRows(stat: CardStat | undefined | null): [string,string][] {
  const missing = stat?.matches ? "—" : stat ? "0" : "…";
  return [
    ["Yediği gol", String(stat?.conceded ?? missing)],
    ["Gol yemediği maç", String(stat?.cleanSheets ?? missing)],
    ...(stat && stat.matches > (stat.keeperMatches ?? 0) ? [["Eşleşen kaleci maçı", String(stat.keeperMatches ?? 0)] as [string,string]] : []),
  ];
}

export function RecordView({ rows }: { rows: [string, string | number][] }) {
  const name = rows.find(([key]) => key === "Oyuncu")?.[1];
  const main = ["Oynadığı maç", "Yediği gol", "Gol yemediği maç", "Gol", "Asist"];
  const keeper = rows.some(([key]) => key === "Yediği gol");
  const featured = main.filter((_, i) => i === 0 || (keeper ? i <= 2 : i > 2));
  const info = rows.filter(([key]) => key !== "Oyuncu" && !featured.includes(key));
  return <section className="qb-record">
    <h2>{name}</h2>
    <dl className="qb-metrics">{featured.map(key => <div key={key}>
      <dt>{key === "Oynadığı maç" ? "Maç" : key}</dt>
      <dd>{rows.find(([label]) => label === key)?.[1] ?? "–"}</dd>
    </div>)}</dl>
    <dl className="qb-bio">{info.filter(([key]) => ["Pozisyon","Kulüp","Lig","Ülke","Eşleşen kaleci maçı"].includes(key)).map(([key,val]) => <div key={key}><dt>{key}</dt><dd>{val}</dd></div>)}</dl>
    <details><summary>Kart detayları</summary>
      <dl className="qb-bio">{info.filter(([key]) => !["Pozisyon","Kulüp","Lig","Ülke","Eşleşen kaleci maçı"].includes(key)).map(([key,val]) => <div key={key}><dt>{key}</dt><dd>{val}</dd></div>)}</dl>
    </details>
  </section>;
}
