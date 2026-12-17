"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { CardThumb } from "@/components/cards/CardThumb";
import { ClubBadge } from "@/components/club/ClubBadge";
import { Button } from "@/components/ui/Button";
import { teamChemistry } from "@/lib/chemistry";
import { postJson } from "@/lib/post-json";
import { playSound, unlockSound } from "@/lib/sound";
import type { Position } from "@/server/modules/squad/formations";
import { positionFit, type Fit } from "@/server/modules/squad/position-fit";

export type SlotView = {
  index: number;
  label: string;
  /** Pitch position of a starter slot; null for substitutes. */
  position: Position | null;
  x: number;
  y: number;
  entry: { userCardId: string; card: QuickballCardData; fit: Fit | null } | null;
};

type Item = { userCardId: string; card: QuickballCardData };
/** What is being dragged: a squad slot, or a card from the collection. */
type Source = { slot: number; card: QuickballCardData } | { userCardId: string; card: QuickballCardData };

export function TeamBoard({ formation, formations, pitch, bench, average, filled, clubName, clubLogo }: {
  formation: string; formations: string[]; pitch: SlotView[]; bench: SlotView[];
  average: number | null; filled: number; clubName: string; clubLogo: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Optimistic edits; dropped as soon as fresh data arrives from the server.
  const [edits, setEdits] = useState<Record<number, SlotView["entry"]>>({});
  useEffect(() => setEdits({}), [pitch, bench]);
  const shown = (s: SlotView): SlotView => {
    if (!(s.index in edits)) return s;
    const e = edits[s.index];
    const fit = e && s.position ? positionFit(e.card.positions_raw.split(" "), [], s.position) : null;
    return { ...s, entry: e ? { ...e, fit } : null };
  };
  const starters = pitch.map(shown);
  const subs = bench.map(shown);
  const all = [...starters, ...subs];
  const entryAt = (i: number) => all.find((s) => s.index === i)?.entry ?? null;
  const chemistry = teamChemistry(starters);
  const power = average === null ? null : (Number(average) + chemistry.total / 10).toFixed(1);

  // Collection cards for the tray, loaded page by page.
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/team/cards?${new URLSearchParams({ q, position: "", page: String(page) })}`, { signal: controller.signal });
        if (!res.ok) return setError("Kartlar yüklenemedi.");
        const body = (await res.json()) as { items: Item[]; pageCount: number };
        setItems((list) => (page === 1 ? body.items : [...list, ...body.items]));
        setPageCount(body.pageCount);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Sunucuya ulaşılamadı.");
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, page]);
  const inSquad = new Set(all.map((s) => s.entry?.userCardId));
  const rest = items.filter((it) => !inSquad.has(it.userCardId));

  async function send(payload: Record<string, unknown>) {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<unknown>("/api/team", payload);
    setBusy(false);
    if (!res.ok) { setEdits({}); setError(res.error); playSound("error"); } else playSound("place");
    router.refresh();
  }

  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; card: QuickballCardData } | null>(null);
  const stop = () => { start.current = null; setDrag(null); };

  function drop(source: Source, element: Element | null) {
    const slotEl = element?.closest<HTMLElement>("[data-slot]");
    if (slotEl) {
      const to = Number(slotEl.dataset.slot);
      if ("slot" in source) {
        if (to === source.slot) return;
        setEdits((o) => ({ ...o, [source.slot]: entryAt(to), [to]: entryAt(source.slot) }));
        void send({ action: "swap", a: source.slot, b: to });
      } else {
        setEdits((o) => ({ ...o, [to]: { userCardId: source.userCardId, card: source.card, fit: null } }));
        void send({ action: "place", slotIndex: to, userCardId: source.userCardId });
      }
    } else if ("slot" in source && element?.closest("[data-tray]")) {
      setEdits((o) => ({ ...o, [source.slot]: null }));
      void send({ action: "remove", slotIndex: source.slot });
    }
  }

  const dragProps = (source: Source) => ({
    onPointerDown: (ev: PointerEvent<HTMLElement>) => {
      if (busy || ev.button !== 0) return;
      unlockSound();
      start.current = { x: ev.clientX, y: ev.clientY, moved: false };
      ev.currentTarget.setPointerCapture(ev.pointerId);
    },
    onPointerMove: (ev: PointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s || (!s.moved && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 8)) return;
      if (!s.moved) playSound("pick");
      s.moved = true;
      setDrag({ x: ev.clientX, y: ev.clientY, card: source.card });
    },
    onPointerUp: (ev: PointerEvent<HTMLElement>) => {
      const moved = start.current?.moved;
      stop();
      if (moved) drop(source, document.elementFromPoint(ev.clientX, ev.clientY));
    },
    onPointerCancel: stop,
  });

  const cardIn = (s: SlotView) =>
    s.entry ? (
      <span className="slot-card">
        <CardThumb card={s.entry.card} />
        <span className="slot-label">{s.entry.card.player_name.split(" ").pop()}</span>
      </span>
    ) : (
      <span className="slot-empty"><b>+</b><small>{s.label}</small></span>
    );

  return (
    <div className="squad">
      <aside className="squad-side">
        <ClubBadge logo={clubLogo} size={72} />
        <h1>{clubName}</h1>
        <dl className="side-stats">
          <div><dt>Rating</dt><dd>{average ?? "–"}</dd></div>
          <div><dt>Kimya</dt><dd>{chemistry.total}<small>/100</small></dd></div>
          <div><dt>Takım gücü</dt><dd>{power ?? "–"}</dd></div>
          <div><dt>Kadro</dt><dd>{filled}<small>/11</small></dd></div>
        </dl>
        <progress max={100} value={chemistry.total} aria-label="Kimya" />
        <div className="field">
          <label htmlFor="formation">Formasyon</label>
          <select id="formation" value={formation} disabled={busy} onChange={(e) => void send({ action: "formation", formation: e.target.value })}>
            {formations.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <Button variant="secondary" disabled={busy} onClick={() => void send({ action: "autobench" })}>Yedekleri doldur</Button>
        {error ? <div className="form-error" role="alert">{error}</div> : null}
      </aside>

      <div className="pitch" role="group" aria-label="Saha">
        <span className="pitch-formation" aria-hidden="true">{formation}</span>
        <div className="pitch-lines" aria-hidden="true" />
        <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {chemistry.links.map((l) => <line key={`${l.a.index}-${l.b.index}`} className={`chem-${l.value ?? "none"}`} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {starters.map((s) => (
          <div key={s.index} data-slot={s.index} className={`slot slot-pitch${s.entry?.fit ? ` fit-${s.entry.fit}` : ""}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} {...(s.entry ? dragProps({ slot: s.index, card: s.entry.card }) : {})}>
            {cardIn(s)}
            <span className="slot-foot" aria-hidden="true">
              <b>{s.position}</b>
              {[2, 5, 8].map((min) => <i key={min} className={(chemistry.players[s.index] ?? 0) >= min ? "on" : ""} />)}
            </span>
          </div>
        ))}
      </div>

      <section className="tray" data-tray aria-label="Yedekler ve koleksiyon">
        <div className="tray-bar">
          <strong>Yedekler + Koleksiyon</strong>
          <input type="search" placeholder="Oyuncu ara" aria-label="Oyuncu ara" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <span>Sahaya sürükle · çıkarmak için buraya bırak</span>
        </div>
        <div className="tray-cards">
          {subs.map((s, i) => (
            <div key={s.index} data-slot={s.index} className={`tray-card is-bench${i === subs.length - 1 ? " is-last" : ""}`} {...(s.entry ? dragProps({ slot: s.index, card: s.entry.card }) : {})}>
              {cardIn(s)}
              <em>Yedek {i + 1}</em>
            </div>
          ))}
          {rest.map((it) => (
            <div key={it.userCardId} className="tray-card" {...dragProps({ userCardId: it.userCardId, card: it.card })}>
              <CardThumb card={it.card} />
            </div>
          ))}
          {page < pageCount ? <button type="button" className="tray-more" onClick={() => setPage(page + 1)}>Daha fazla</button> : null}
        </div>
      </section>

      {drag ? <span className="drag-ghost" style={{ left: drag.x, top: drag.y, width: 90 }}><CardThumb card={drag.card} /></span> : null}
    </div>
  );
}
