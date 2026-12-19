"use client";

import { useState } from "react";
import { Select } from "@/components/ui/Select";

type Props = {
  leagues: { id: string; name: string }[];
  /** League id -> club names that exist in the card data. */
  clubs: Record<string, string[]>;
  defaultLeague: string;
  defaultClub: string;
};

/** League dropdown, then a Club dropdown that only lists the clubs of the chosen league. Plain GET form fields. */
export function LeagueClubSelect({ leagues, clubs, defaultLeague, defaultClub }: Props) {
  const [league, setLeague] = useState(defaultLeague);
  const [club, setClub] = useState(defaultClub);
  const list = league ? (clubs[league] ?? []) : [];

  return (
    <>
      <div className="mf-wide">
        <Select
          id="league"
          label="Lig"
          placeholder="Lig (Hepsi)"
          value={league}
          onChange={(e) => {
            setLeague(e.target.value);
            setClub("");
          }}
          options={leagues.map((l) => ({ value: l.id, label: l.name }))}
        />
      </div>
      <div className="mf-wide">
        <Select
          id="club"
          label="Takım"
          placeholder={league ? "Takım (Hepsi)" : "Önce lig seç"}
          value={club}
          disabled={!league}
          onChange={(e) => setClub(e.target.value)}
          options={list.map((c) => ({ value: c, label: c }))}
        />
      </div>
    </>
  );
}
