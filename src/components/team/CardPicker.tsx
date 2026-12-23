"use client";

import { useEffect, useState } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { CardThumb } from "@/components/cards/CardThumb";
import { Button } from "@/components/ui/Button";
import { positionFit, type Fit } from "@/server/modules/squad/position-fit";
import type { Position } from "@/server/modules/squad/formations";

type Item = { userCardId: string; inSquad: boolean; card: QuickballCardData };
type Page = { items: Item[]; total: number; page: number; pageCount: number };

const POSITION_FILTERS = ["GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST"];

/** Lists the player's own cards; the server decides what is allowed when one is placed. */
export function CardPicker({ slotPosition, busy, onPick }: { slotPosition: Position | null; busy: boolean; onPick: (userCardId: string, card: QuickballCardData) => void }) {
  const [q, setQ] = useState("");
  const [position, setPosition] = useState(slotPosition ?? "");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Start with the slot's own position filter so the best fits are on top; the player can clear it.
  useEffect(() => {
    setPosition(slotPosition ?? "");
    setPage(1);
  }, [slotPosition]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setError(null);
      try {
        const params = new URLSearchParams({ q, position, page: String(page) });
        const res = await fetch(`/api/team/cards?${params}`, { signal: controller.signal });
        const body = (await res.json().catch(() => null)) as (Page & { error?: string }) | null;
        if (!res.ok || !body) {
          setError(body?.error ?? "Kartlar yüklenemedi.");
          return;
        }
        setData(body);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Sunucuya ulaşılamadı.");
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, position, page]);

  return (
    <div className="picker">
      <div className="picker-filters">
        <input
          className="picker-search"
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Oyuncu ara"
          aria-label="Oyuncu ara"
          autoComplete="off"
        />
        <select
          value={position}
          onChange={(e) => {
            setPosition(e.target.value);
            setPage(1);
          }}
          aria-label="Pozisyon"
        >
          <option value="">Tüm pozisyonlar</option>
          {POSITION_FILTERS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}
      {data && data.items.length === 0 ? <p className="picker-empty">Bu filtreyle kartın yok.</p> : null}

      <ul className="picker-list">
        {data?.items.map((it) => {
          const fit: Fit | null = slotPosition ? positionFit(it.card.positions_raw.split(" "), it.card.active_positions ?? [], slotPosition) : null;
          return (
            <li key={it.card.card_key}>
              <button
                type="button"
                className={`picker-row${fit ? ` fit-${fit}` : ""}`}
                disabled={busy || it.inSquad}
                onClick={() => onPick(it.userCardId, it.card)}
              >
                <span className="picker-thumb">
                  <CardThumb card={it.card} />
                </span>
                <span className="picker-name">
                  {it.card.player_name} · {it.card.ovr}
                  <small>
                    {it.card.positions_raw}
                    {it.card.club ? ` · ${it.card.club}` : ""}
                  </small>
                </span>
                {it.inSquad ? <span className="picker-tag">Takımda</span> : null}
              </button>
            </li>
          );
        })}
      </ul>

      {data && data.pageCount > 1 ? (
        <div className="picker-pager">
          <Button variant="secondary" className="btn-small" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Önceki
          </Button>
          <span>
            {data.page} / {data.pageCount}
          </span>
          <Button variant="secondary" className="btn-small" disabled={page >= data.pageCount} onClick={() => setPage(page + 1)}>
            Sonraki
          </Button>
        </div>
      ) : null}
    </div>
  );
}
