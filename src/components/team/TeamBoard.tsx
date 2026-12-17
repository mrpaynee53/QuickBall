"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { CardThumb } from "@/components/cards/CardThumb";
import { ClubBadge } from "@/components/club/ClubBadge";
import { Button } from "@/components/ui/Button";
import { teamChemistry } from "@/lib/chemistry";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { playSound, unlockSound } from "@/lib/sound";
import { sellValueOrNull } from "@/server/modules/economy/economy-logic";
import type { Position } from "@/server/modules/squad/formations";
import { positionFit, type Fit } from "@/server/modules/squad/position-fit";
import "./team-board.css";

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
type CardsPage = { items: Item[]; pageCount: number };
/** A squad slot (filled or empty), or a card from the collection. */
type Source = { slot: number; card: QuickballCardData | null } | { userCardId: string; card: QuickballCardData };
type Menu = { source: Source & { card: QuickballCardData }; x: number; y: number; confirmSell: boolean };

async function fetchCards(q: string, page: number, signal?: AbortSignal): Promise<CardsPage> {
  const res = await fetch(`/api/team/cards?${new URLSearchParams({ q, position: "", page: String(page) })}`, { signal });
  if (!res.ok) throw new Error("Kartlar yüklenemedi.");
  return (await res.json()) as CardsPage;
}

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

  // Collection cards shown after the bench, loaded page by page.
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const body = await fetchCards(q, page, controller.signal);
        setItems((list) => (page === 1 ? body.items : [...list, ...body.items]));
        setPageCount(body.pageCount);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Kartlar yüklenemedi.");
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, page]);
  const inSquad = new Set(all.map((s) => s.entry?.userCardId));
  const rest = [...new Map(items.map((it) => [it.userCardId, it])).values()].filter((it) => !inSquad.has(it.userCardId));

  // Arrow buttons move the row by 4 cards.
  const row = useRef<HTMLDivElement>(null);
  const loadMore = () => {
    const el = row.current;
    if (el && page < pageCount && items.length >= page * 12 && el.scrollLeft + el.clientWidth > el.scrollWidth - 360) setPage(page + 1);
  };
  const step = (direction: 1 | -1) => {
    const el = row.current;
    const card = el?.querySelector<HTMLElement>(".qb-card");
    if (el && card) el.scrollBy({ left: direction * (card.offsetWidth + 8) * 4, behavior: "smooth" });
    loadMore();
  };

  async function send(payload: Record<string, unknown>) {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<unknown>("/api/team", payload);
    setBusy(false);
    if (!res.ok) { setEdits({}); setError(res.error); playSound("error"); } else playSound("place");
    router.refresh();
  }

  /** Puts `from` into the slot `to` (swapping with whatever is there). */
  function move(from: Source, to: number) {
    if ("slot" in from) {
      if (to === from.slot) return;
      setEdits((o) => ({ ...o, [from.slot]: entryAt(to), [to]: entryAt(from.slot) }));
      void send({ action: "swap", a: from.slot, b: to });
    } else {
      setEdits((o) => ({ ...o, [to]: { userCardId: from.userCardId, card: from.card, fit: null } }));
      void send({ action: "place", slotIndex: to, userCardId: from.userCardId });
    }
  }

  function remove(slot: number) {
    setEdits((o) => ({ ...o, [slot]: null }));
    void send({ action: "remove", slotIndex: slot });
  }

  async function sell(cardId: string) {
    setMenu(null);
    setBusy(true);
    setError(null);
    const res = await postJson<{ payout: number }>("/api/collection/sell", { cardId });
    if (res.ok) {
      playSound("coin");
      try {
        const pages = await Promise.all(Array.from({ length: page }, (_, i) => fetchCards(q, i + 1)));
        setItems(pages.flatMap((p) => p.items));
        setPageCount(pages[pages.length - 1].pageCount);
      } catch {
        setError("Kartlar yüklenemedi.");
      }
    } else {
      setError(res.error);
      playSound("error");
    }
    setBusy(false);
    router.refresh();
  }

  // Click on a card opens its menu; "pick" means we are waiting for the second card.
  const [menu, setMenu] = useState<Menu | null>(null);
  const [pick, setPick] = useState<Source | null>(null);
  const showBench = () => row.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });

  function startPick(source: Source) {
    setMenu(null);
    setPick(source);
    if ("slot" in source) {
      row.current?.scrollTo({ left: 0, behavior: "smooth" });
      showBench();
    }
  }

  function tap(target: Source, element: HTMLElement) {
    if (busy) return;
    unlockSound();
    if (pick) {
      if ("slot" in target) move(pick, target.slot);
      else if ("slot" in pick) move(target, pick.slot);
      else return setPick(target);
      return setPick(null);
    }
    if (!target.card) return startPick(target);
    const r = element.getBoundingClientRect();
    setMenu({
      source: target as Menu["source"],
      x: Math.min(Math.max(r.left + r.width / 2, 88), window.innerWidth - 88),
      y: Math.max(8, Math.min(r.top + 8, window.innerHeight - 190)),
      confirmSell: false,
    });
  }

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { setMenu(null); setPick(null); } };
    const onScroll = () => setMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll); };
  }, []);

  // Dragging still works; a press without movement is a normal click.
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ x: number; y: number; card: QuickballCardData } | null>(null);
  const stop = () => { start.current = null; setDrag(null); };

  const cardProps = (source: Source) => ({
    role: "button",
    tabIndex: 0,
    onClick: (ev: MouseEvent<HTMLElement>) => {
      if (dragged.current) { dragged.current = false; return; }
      tap(source, ev.currentTarget);
    },
    onKeyDown: (ev: KeyboardEvent<HTMLElement>) => {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tap(source, ev.currentTarget); }
    },
    onPointerDown: (ev: PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (busy || ev.button !== 0 || !source.card) return;
      start.current = { x: ev.clientX, y: ev.clientY, moved: false };
      ev.currentTarget.setPointerCapture(ev.pointerId);
    },
    onPointerMove: (ev: PointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s || !source.card || (!s.moved && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 8)) return;
      if (!s.moved) { playSound("pick"); setMenu(null); setPick(null); }
      s.moved = true;
      setDrag({ x: ev.clientX, y: ev.clientY, card: source.card });
    },
    onPointerUp: (ev: PointerEvent<HTMLElement>) => {
      const moved = start.current?.moved;
      stop();
      if (!moved) return;
      dragged.current = true;
      const element = document.elementFromPoint(ev.clientX, ev.clientY);
      const slotEl = element?.closest<HTMLElement>("[data-slot]");
      if (slotEl) move(source, Number(slotEl.dataset.slot));
      else if ("slot" in source && element?.closest("[data-tray]")) remove(source.slot);
    },
    onPointerCancel: stop,
  });

  const picked = (source: Source) =>
    pick && ("slot" in pick ? "slot" in source && source.slot === pick.slot : "userCardId" in source && source.userCardId === pick.userCardId)
      ? " is-swap-from"
      : "";

  const cardIn = (s: SlotView) =>
    s.entry ? (
      <span className="slot-card">
        <CardThumb card={s.entry.card} />
        <span className="slot-label">{s.entry.card.player_name.split(" ").pop()}</span>
      </span>
    ) : (
      <span className="slot-empty"><b>+</b><small>{s.label}</small></span>
    );

  const menuValue = menu ? sellValueOrNull(menu.source.card.ovr) : null;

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
        {starters.map((s) => {
          const source: Source = { slot: s.index, card: s.entry?.card ?? null };
          return (
            <div key={s.index} data-slot={s.index} className={`slot slot-pitch${s.entry?.fit ? ` fit-${s.entry.fit}` : ""}${picked(source)}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} {...cardProps(source)}>
              {cardIn(s)}
              <span className="slot-foot" aria-hidden="true">
                <b>{s.position}</b>
                {[2, 5, 8].map((min) => <i key={min} className={(chemistry.players[s.index] ?? 0) >= min ? "on" : ""} />)}
              </span>
            </div>
          );
        })}
      </div>

      <section className="qb-bench" data-tray aria-label="Yedekler ve koleksiyon">
        <div className="qb-bench-bar">
          <strong>Yedekler ve koleksiyon</strong>
          <input type="search" placeholder="Oyuncu ara" aria-label="Oyuncu ara" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); row.current?.scrollTo({ left: 0 }); }} />
          {pick ? (
            <>
              <span role="status">Yer değiştirilecek kartı seç</span>
              <Button variant="secondary" className="btn-small" onClick={() => setPick(null)}>Vazgeç</Button>
            </>
          ) : null}
        </div>
        <div className="qb-bench-row">
          <button type="button" className="qb-arrow" aria-label="Sola git" onClick={() => step(-1)}>‹</button>
          <div className="qb-strip" ref={row} onScroll={loadMore}>
            {subs.map((s, i) => {
              const source: Source = { slot: s.index, card: s.entry?.card ?? null };
              return (
                <div key={s.index} data-slot={s.index} className={`qb-card${i === subs.length - 1 ? " is-last" : ""}${picked(source)}`} {...cardProps(source)}>
                  {cardIn(s)}
                  <em>Yedek {i + 1}</em>
                </div>
              );
            })}
            {rest.map((it) => {
              const source: Source = { userCardId: it.userCardId, card: it.card };
              return (
                <div key={it.userCardId} className={`qb-card${picked(source)}`} aria-label={it.card.player_name} {...cardProps(source)}>
                  <CardThumb card={it.card} />
                </div>
              );
            })}
          </div>
          <button type="button" className="qb-arrow" aria-label="Sağa git" onClick={() => step(1)}>›</button>
        </div>
      </section>

      {menu ? (
        <>
          <div className="slot-menu-backdrop" onClick={() => setMenu(null)} />
          <div className="slot-menu" style={{ left: menu.x, top: menu.y }}>
            {menu.confirmSell ? (
              <>
                <small>1 adet satılsın mı? Fazla kopyan varsa önce o satılır.</small>
                <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void sell(menu.source.card.card_key)}>Evet, sat</Button>
                <Button variant="secondary" className="btn-small" onClick={() => setMenu(null)}>Vazgeç</Button>
              </>
            ) : (
              <>
                <Button variant="primary" className="btn-small" disabled={menuValue === null} onClick={() => setMenu({ ...menu, confirmSell: true })}>
                  {menuValue === null ? "Satılamaz" : `Sat +${formatCoins(menuValue)}`}
                </Button>
                {"slot" in menu.source ? (
                  <Button variant="secondary" className="btn-small" onClick={() => { if ("slot" in menu.source) remove(menu.source.slot); setMenu(null); }}>Çıkar</Button>
                ) : null}
                <Button variant="secondary" className="btn-small" onClick={() => startPick(menu.source)}>Yer değiştir</Button>
              </>
            )}
          </div>
        </>
      ) : null}

      {drag ? <span className="drag-ghost" style={{ left: drag.x, top: drag.y, width: 90 }}><CardThumb card={drag.card} /></span> : null}
    </div>
  );
}
```[cite: 5]

Bunu projendeki `TeamBoard.tsx` dosyasının üzerine yazıp push'layabilirsin; önceki build hatasının kaynağını da istersen Vercel logundaki satırı atarak birlikte netleştirebiliriz.
