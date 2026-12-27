"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { CardThumb } from "@/components/cards/CardThumb";
import { ClubBadge } from "@/components/club/ClubBadge";
import { Button } from "@/components/ui/Button";
import { benchBonus } from "@/lib/bench-bonus";
import { teamChemistry } from "@/lib/chemistry";
import { postJson } from "@/lib/post-json";
import { shirtNumbers } from "@/lib/shirt-numbers";
import { playSound, unlockSound } from "@/lib/sound";
import type { Position } from "@/server/modules/squad/formations";
import { positionFit, type Fit } from "@/server/modules/squad/position-fit";
import { CardDetailDialog } from "./CardDetailDialog";
import "./team-board.css";
import "@/components/dashboard/dashboard.css";

export type SlotView = {
  index: number;
  label: string;
  /** Pitch position of a starter slot; null for substitutes. */
  position: Position | null;
  x: number;
  y: number;
  entry: { userCardId: string; card: QuickballCardData; fit: Fit | null; number?: number | null } | null;
};

type Item = { userCardId: string; card: QuickballCardData };
type CardsPage = { items: Item[]; pageCount: number };
/** A squad slot (filled or empty), or a card from the collection. */
type Source = { slot: number; card: QuickballCardData | null } | { userCardId: string; card: QuickballCardData };
/** The card whose window is open. */
type Menu = { source: Source & { card: QuickballCardData } };

// Same as the server page size. Not imported: that module pulls Node-only code into the browser bundle.
const CARDS_PER_PAGE = 12;

async function fetchCards(q: string, page: number, signal?: AbortSignal): Promise<CardsPage> {
  const res = await fetch(`/api/team/cards?${new URLSearchParams({ q, position: "", page: String(page) })}`, { signal, cache: "no-store" });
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
    const fit = e && s.position ? positionFit(e.card.positions_raw.split(" "), e.card.active_positions ?? [], s.position) : null;
    return { ...s, entry: e ? { ...e, fit } : null };
  };
  const starters = pitch.map(shown);
  const subs = bench.map(shown);
  const all = [...starters, ...subs];
  const entryAt = (i: number) => all.find((s) => s.index === i)?.entry ?? null;
  const chemistry = teamChemistry(starters);
  const bench5 = benchBonus(subs.flatMap((s) => (s.entry ? [s.entry.card.ovr] : [])));
  const power = average === null ? null : (Number(average) + chemistry.total / 10 + bench5).toFixed(1);

  const numbers = shirtNumbers(all.flatMap((s) => (s.entry ? [{ id: s.entry.userCardId, position: s.position ?? s.entry.card.positions_raw.split(" ")[0], number: s.entry.number }] : [])));
  // Formation rows decide how tall a card may be (see team-board.css).
  const rowCount = new Set(starters.map((s) => s.y)).size;
  const safeWidth = Math.min(22, ...starters.flatMap(a => starters
    .filter(b => b.y === a.y && b.x > a.x)
    .map(b => (projectX(b.x, b.y) - projectX(a.x, a.y)) * 0.94)));

  // Collection cards shown after the bench, loaded page by page.
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  // Which request the list on screen belongs to, so the next page is only asked for once this one has arrived.
  const [loaded, setLoaded] = useState("");
  const busyKey = useRef("");
  // Cards won meanwhile (another tab, a match, a claim) show up without a page reload.
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const reload = () => {
      if (document.visibilityState !== "visible") return;
      setPage(1);
      setVersion((v) => v + 1);
    };
    window.addEventListener("focus", reload);
    document.addEventListener("visibilitychange", reload);
    window.addEventListener("pageshow", reload);
    return () => {
      window.removeEventListener("focus", reload);
      document.removeEventListener("visibilitychange", reload);
      window.removeEventListener("pageshow", reload);
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    busyKey.current = `${q}|${page}|${version}|${filled}`;
    const timer = setTimeout(async () => {
      try {
        const body = await fetchCards(q, page, controller.signal);
        setItems((list) => (page === 1 ? body.items : [...list, ...body.items]));
        setPageCount(body.pageCount);
        setLoaded(busyKey.current);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Kartlar yüklenemedi.");
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, page, version, filled]);
  const inSquad = new Set(all.map((s) => s.entry?.userCardId));
  const rest = [...new Map(items.map((it) => [it.userCardId, it])).values()].filter((it) => !inSquad.has(it.userCardId));

  // Cards already in the squad are hidden here, so a page can leave the row (almost) empty:
  // keep loading until there is something to show, without waiting for the arrow button.
  useEffect(() => {
    if (loaded === `${q}|${page}|${version}|${filled}` && page < pageCount && rest.length < CARDS_PER_PAGE) setPage(page + 1);
  }, [loaded, q, page, version, filled, pageCount, rest.length]);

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

  // Click on a card opens its window; "pick" means we are waiting for the second card.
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

  function tap(target: Source) {
    if (busy) return;
    unlockSound();
    if (pick) {
      if ("slot" in target) move(pick, target.slot);
      else if ("slot" in pick) move(target, pick.slot);
      else return setPick(target);
      return setPick(null);
    }
    if (!target.card) return startPick(target);
    setMenu({ source: target as Menu["source"] });
  }

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { setMenu(null); setPick(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Dragging still works; a press without movement is a normal click.
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ x: number; y: number; card: QuickballCardData } | null>(null);
  const stop = () => { start.current = null; setDrag(null); };

  // The right-hand panel shows the last card touched; before that, the best starter.
  const [focus, setFocus] = useState<string | null>(null);
  const filledStarters = starters.filter((s) => s.entry);
  const focused =
    all.find((s) => s.entry && s.entry.userCardId === focus) ??
    [...filledStarters].sort((a, b) => b.entry!.card.ovr - a.entry!.card.ovr)[0];
  const look = (id: string | undefined) => { if (id && !drag) setFocus(id); };

  const cardProps = (source: Source) => ({
    onMouseEnter: () => look(all.find((s) => "slot" in source && s.index === source.slot)?.entry?.userCardId),
    role: "button",
    tabIndex: 0,
    onClick: (_ev: MouseEvent<HTMLElement>) => {
      if (dragged.current) { dragged.current = false; return; }
      tap(source);
    },
    onKeyDown: (ev: KeyboardEvent<HTMLElement>) => {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tap(source); }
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
        <PlayerCard squad card={s.position && s.entry.fit === "exact" ? { ...s.entry.card, shown_position: s.position } : s.entry.card} />
      </span>
    ) : (
      <span className="slot-empty"><b>+</b><small>{s.label}</small></span>
    );

  return (
    <div className="squad is-board">
      <span className="board-formation" aria-hidden="true">{formation}</span>
      <aside className="squad-side">
        <div className="board-club">
          <ClubBadge logo={clubLogo} size={44} />
          <div><small>Kulüp</small><h1>{clubName}</h1></div>
        </div>
        <dl className="side-stats">
          <div><dt>Rating</dt><dd>{average ?? "–"}</dd></div>
          <div><dt>Kimya</dt><dd>{chemistry.total}<small>/100</small></dd></div>
          <div><dt>Takım gücü</dt><dd>{power ?? "–"}</dd><small>Yedek bonusu +{bench5}</small></div>
          <div><dt>Kadro</dt><dd>{filled}<small>/11</small></dd></div>
        </dl>
        <progress max={100} value={chemistry.total} aria-label="Kimya" />
        <div className="field">
          <label htmlFor="formation">Formasyon</label>
          <select id="formation" value={formation} disabled={busy} onChange={(e) => void send({ action: "formation", formation: e.target.value })}>
            {formations.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <Button variant="primary" disabled={busy} onClick={() => void send({ action: "autobench" })}>Yedekleri doldur</Button>
        {error ? <div className="form-error" role="alert">{error}</div> : null}
      </aside>

      <div className="pitch" role="group" aria-label="Saha" style={{ "--rows": rowCount, "--safe-width": safeWidth + "cqw" } as CSSProperties}>
        <MatchTurf />
        <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {chemistry.links.map((l) => <line key={`${l.a.index}-${l.b.index}`} className={`chem-${l.value ?? "none"}`} x1={projectX(l.a.x, l.a.y)} y1={l.a.y} x2={projectX(l.b.x, l.b.y)} y2={l.b.y} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {starters.map((s) => {
          const source: Source = { slot: s.index, card: s.entry?.card ?? null };
          return (
            <div key={s.index} data-slot={s.index} className={`slot slot-pitch${s.entry?.fit ? ` fit-${s.entry.fit}` : ""}${picked(source)}`} style={{ left: `${projectX(s.x, s.y)}%`, "--y": s.y } as CSSProperties} {...cardProps(source)}>
              {cardIn(s)}
              <span className="slot-foot" aria-hidden="true">
                <b>{s.position}</b>
                {s.entry ? <b className="slot-number">{numbers.get(s.entry.userCardId)}</b> : null}
                {[2, 5, 8].map((min) => <i key={min} className={(chemistry.players[s.index] ?? 0) >= min ? "on" : ""} />)}
              </span>
            </div>
          );
        })}
      </div>

      <aside className="board-focus" aria-label="Seçili oyuncu">
        <h2>Seçili oyuncu</h2>
        {focused?.entry ? (
          <>
            <div className="board-focus-card"><CardThumb card={focused.entry.card} /></div>
            <strong>{focused.entry.card.player_name}</strong>
            <p>{focused.entry.card.positions_raw.split(" ")[0]} · {focused.entry.card.ovr} OVR · {focused.entry.card.card_category}</p>
            <dl>
              {focused.position ? (
                <>
                  <div><dt>Kimya</dt><dd><progress max={10} value={chemistry.players[focused.index] ?? 0} />{chemistry.players[focused.index] ?? 0}/10</dd></div>
                  <div><dt>Mevki</dt><dd>{focused.entry.fit === "exact" ? "Tam uyum" : focused.entry.fit === "close" ? "Yakın mevki" : "Yanlış mevki"}</dd></div>
                </>
              ) : (
                <div><dt>Yeri</dt><dd>{focused.label}</dd></div>
              )}
              <div><dt>Kulüp</dt><dd>{focused.entry.card.club || "–"}</dd></div>
              <div><dt>Lig</dt><dd>{focused.entry.card.league || "–"}</dd></div>
              <div><dt>Ülke</dt><dd>{focused.entry.card.country ?? "–"}</dd></div>
            </dl>
          </>
        ) : (
          <p>Sahaya oyuncu koyunca bilgileri burada görünür.</p>
        )}
      </aside>

      <section className="qb-bench" data-tray aria-label="Yedekler ve koleksiyon">
        <div className="qb-bench-bar">
          <strong>Yedekler</strong>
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
                  <PlayerCard squad card={it.card} />
                </div>
              );
            })}
          </div>
          <button type="button" className="qb-arrow" aria-label="Sağa git" onClick={() => step(1)}>›</button>
        </div>
      </section>

      {menu ? (
        <CardDetailDialog
          card={"slot" in menu.source ? (entryAt(menu.source.slot)?.card ?? menu.source.card) : menu.source.card}
          inSquadSlot={"slot" in menu.source}
          busy={busy}
          number={"slot" in menu.source && entryAt(menu.source.slot) ? numbers.get(entryAt(menu.source.slot)!.userCardId) : undefined}
          onNumber={(number) => {
            if ("slot" in menu.source) void send({ action: "number", slotIndex: menu.source.slot, number });
          }}
          onClose={() => setMenu(null)}
          onSell={(cardId) => void sell(cardId)}
          onRemove={() => {
            if ("slot" in menu.source) remove(menu.source.slot);
            setMenu(null);
          }}
          onSwap={() => startPick(menu.source)}
        />
      ) : null}

      {drag ? <span className="drag-ghost" style={{ left: drag.x, top: drag.y, width: 90 }}><PlayerCard squad card={drag.card} /></span> : null}
    </div>
  );
}

// Project only the display coordinates. Formation and chemistry use the original slots.
function projectX(x: number, y: number) {
  return 50 + (x - 50) * (0.72 + 0.0035 * y);
}

function MatchTurf() {
  return (
    <svg className="match-turf" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="grass" x2="0" y2="1">
          <stop stopColor="#0b392f"/><stop offset=".55" stopColor="#176148"/><stop offset="1" stopColor="#104335"/>
        </linearGradient>
        <radialGradient id="shade" r=".67"><stop stopColor="#a0ffc3" stopOpacity=".06"/><stop offset="1" stopColor="#03131e" stopOpacity=".54"/></radialGradient>
        <clipPath id="touchlines"><path d="M172 4H828L998 698H2Z"/></clipPath>
      </defs>
      <path d="M172 4H828L998 698H2Z" fill="url(#grass)" stroke="#629e8c" strokeWidth="6"/>
      <g clipPath="url(#touchlines)">
        {[0, 2, 4, 6, 8, 10].map(n => {
          const line = (k:number) => 700*k/(18-k/2);
          return <rect key={n} y={line(n)} width="1000" height={line(n+1)-line(n)} fill="#9effac" opacity=".075"/>;
        })}
        <rect width="1000" height="700" fill="url(#shade)"/>
      </g>
      <g stroke="#c0f5d9" strokeWidth="2" strokeOpacity=".39" fill="none">
        <path d="M184 13H816L977 687H23ZM115 280H885"/>
        <ellipse cx="500" cy="280" rx="105" ry="59"/>
        <path d="M306 13L293 91H707L694 13M412 13L410 39H590L588 13M443 91Q500 124 557 91"/>
        <path d="M217 687L241 537H759L783 687M371 687L375 631H625L629 687M430 537Q500 478 570 537"/>
        <path d="M462 13V4H538V13M446 687V699H554V687"/>
      </g>
      {[63,280,581].map(y=><circle key={y} cx="500" cy={y} r="4" fill="#dcfff0" opacity=".45"/>)}
    </svg>
  );
}
