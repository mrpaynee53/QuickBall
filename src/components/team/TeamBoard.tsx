"use client";

import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DOMAttributes, type MouseEvent, type PointerEvent } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { CardThumb } from "@/components/cards/CardThumb";
import { Button } from "@/components/ui/Button";
import { ClubBadge } from "@/components/club/ClubBadge";
import { teamChemistry } from "@/lib/chemistry";
import { postJson } from "@/lib/post-json";
import type { Position } from "@/server/modules/squad/formations";
import { positionFit, type Fit } from "@/server/modules/squad/position-fit";
import { CardPicker } from "./CardPicker";

export type SlotView = {
  index: number;
  label: string;
  /** Pitch position of a starter slot; null for substitutes. */
  position: Position | null;
  x: number;
  y: number;
  entry: { userCardId: string; card: QuickballCardData; fit: Fit | null } | null;
};

const FIT_TEXT: Record<Fit, string> = { exact: "Doğru pozisyon", close: "Yakın pozisyon", wrong: "Yanlış pozisyon" };

type DragHandlers = Pick<DOMAttributes<HTMLButtonElement>, "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel">;

/** Last name, keeping particles such as "de Jong" or "van Dijk". */
function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const particle = parts.length > 2 && /^(de|da|di|del|der|van|von|le)$/i.test(parts[parts.length - 2]);
  return parts.slice(particle ? -2 : -1).join(" ");
}

/** Puts a card in a slot on screen, before the server has answered. */
function withEntry(slot: SlotView, entry: SlotView["entry"]): SlotView {
  if (!entry) return { ...slot, entry: null };
  const fit = slot.position ? positionFit(entry.card.positions_raw.split(" "), [], slot.position) : null;
  return { ...slot, entry: { ...entry, fit } };
}

function Slot({ chem, slot, selected, swapping, onClick, pitch, drag }: { chem?: number; drag: DragHandlers; slot: SlotView; selected: boolean; swapping: boolean; onClick: (ev: MouseEvent<HTMLButtonElement>) => void; pitch: boolean }) {
  const e = slot.entry;
  const style = pitch ? { left: `${slot.x}%`, top: `${slot.y}%` } : undefined;
  const cls = ["slot", pitch ? "slot-pitch" : "slot-bench", selected ? "is-selected" : "", swapping ? "is-swap-from" : "", e?.fit ? `fit-${e.fit}` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={cls}
      style={style}
      onClick={onClick}
      data-slot={slot.index}
      {...(e ? drag : {})}
      aria-pressed={selected}
      aria-label={e ? `${slot.label}: ${e.card.player_name}, ${e.card.ovr}${e.fit ? `, ${FIT_TEXT[e.fit]}` : ""}` : `${slot.label}: boş`}
    >
      {e ? (
        <span className="slot-card">
          <CardThumb card={e.card} />
          <span className="slot-label">{shortName(e.card.player_name)}</span>
        </span>
      ) : (
        <span className="slot-empty">
          <b>+</b>
          <small>{slot.label}</small>
        </span>
      )}
      {pitch ? (
        <span className="slot-foot" aria-hidden="true">
          <b>{slot.position}</b>
          {[2, 5, 8].map((min) => (
            <i key={min} className={(chem ?? 0) >= min ? "on" : ""} />
          ))}
        </span>
      ) : null}
    </button>
  );
}

/** Shows the squad and sends the player's choices. The server checks and stores everything. */
export function TeamBoard({
  formation,
  formations,
  pitch,
  bench,
  average,
  filled,
  clubName,
  clubLogo,
}: {
  formation: string;
  formations: string[];
  pitch: SlotView[];
  bench: SlotView[];
  average: number | null;
  filled: number;
  clubName: string;
  clubLogo: string | null;
}) {
  const router = useRouter();
  const panelRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [swapFrom, setSwapFrom] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Optimistic edits; dropped as soon as fresh data arrives from the server.
  const [edits, setEdits] = useState<Record<number, SlotView["entry"]>>({});
  useEffect(() => setEdits({}), [pitch, bench]);
  const shown = (s: SlotView) => (s.index in edits ? withEntry(s, edits[s.index]) : s);
  const shownPitch = pitch.map(shown);
  const shownBench = bench.map(shown);
  const all = [...shownPitch, ...shownBench];
  const entryAt = (i: number) => all.find((s) => s.index === i)?.entry ?? null;
  const current = selected === null ? null : (all.find((s) => s.index === selected) ?? null);

  async function send(payload: Record<string, unknown>): Promise<boolean> {
    unlockSound();
    setBusy(true);
    setError(null);
    if (payload.action === "swap") {
      const a = Number(payload.a);
      const b = Number(payload.b);
      setEdits((old) => ({ ...old, [a]: entryAt(b), [b]: entryAt(a) }));
      playSound("place");
    } else if (payload.action === "remove") {
      setEdits((old) => ({ ...old, [Number(payload.slotIndex)]: null }));
    }
    const res = await postJson<unknown>("/api/team", payload);
    setBusy(false);
    if (!res.ok) setEdits({});
    if (!res.ok) playSound("error");
    else if (payload.action !== "swap") playSound("place");
    if (!res.ok) setError(res.error);
    router.refresh();
    return res.ok;
  }

  const start = useRef<{ from: number; x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const [drag, setDrag] = useState<{ from: number; x: number; y: number; width: number } | null>(null);

  function dragHandlers(from: number): DragHandlers {
    return {
      onPointerDown: (ev: PointerEvent<HTMLButtonElement>) => {
        skipClick.current = false;
        if (busy || ev.button !== 0) return;
        unlockSound();
        start.current = { from, x: ev.clientX, y: ev.clientY, moved: false };
        ev.currentTarget.setPointerCapture(ev.pointerId);
      },
      onPointerMove: (ev) => {
        const s = start.current;
        if (!s) return;
        if (!s.moved) {
          if (Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 8) return;
          s.moved = true;
          playSound("pick");
        }
        setDrag({ from, x: ev.clientX, y: ev.clientY, width: ev.currentTarget.offsetWidth });
      },
      onPointerUp: (ev) => {
        const s = start.current;
        start.current = null;
        setDrag(null);
        if (!s?.moved) return;
        skipClick.current = true;
        const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-slot]");
        if (!target) return;
        const to = Number(target.dataset.slot);
        setSelected(null);
        setSwapFrom(null);
        if (to !== from) void send({ action: "swap", a: from, b: to });
      },
      onPointerCancel: () => {
        start.current = null;
        setDrag(null);
      },
    };
  }

  const dragged = drag ? all.find((s) => s.index === drag.from)?.entry : null;

  // Small menu that opens right next to the tapped card.
  const [menu, setMenu] = useState<{ index: number; x: number; y: number } | null>(null);
  const tapped = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  function openPicker(index: number) {
    setMenu(null);
    setSelected(index);
    setError(null);
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  function onSlot(index: number, element: HTMLElement) {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    if (swapFrom !== null) {
      const from = swapFrom;
      setSwapFrom(null);
      if (from !== index) void send({ action: "swap", a: from, b: index }).then(() => setSelected(null));
      return;
    }
    tapped.current = element;
    if (!entryAt(index)) return openPicker(index);
    const box = element.getBoundingClientRect();
    const half = 80;
    const height = 150;
    const x = Math.min(Math.max(box.left + box.width / 2, half + 8), window.innerWidth - half - 8);
    // Below the card, or above it when the bottom of the screen is too close.
    const y = box.bottom + height + 80 < window.innerHeight ? box.bottom + 4 : Math.max(8, box.top - height - 4);
    setSelected(null);
    setMenu({ index, x, y });
  }

  async function place(userCardId: string, card: QuickballCardData) {
    if (selected === null) return;
    const slotIndex = selected;
    setEdits((old) => ({ ...old, [slotIndex]: { userCardId, card, fit: null } }));
    setSelected(null);
    // On phones the list is below the pitch; go back to the slot that was just filled.
    if (window.innerWidth < 960) tapped.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    await send({ action: "place", slotIndex, userCardId });
  }

  async function remove() {
    if (selected === null) return;
    if (await send({ action: "remove", slotIndex: selected })) setSelected(null);
  }

  const chemistry = teamChemistry(shownPitch);
  const power = average === null ? null : (Number(average) + chemistry.total / 10).toFixed(1);

  const stars = average === null ? 0 : Math.max(1, Math.min(5, Math.floor((Number(average) - 60) / 6)));
  // Right panel shows the tapped player, otherwise the best one in the starting 11.
  const best = shownPitch.reduce<SlotView["entry"]>((top, s) => (s.entry && (!top || s.entry.card.ovr > top.card.ovr) ? s.entry : top), null);
  const spotlight = current?.entry ?? best;

  return (
    <div className="team">
      <div className="team-main">
        <header className="squad-hud">
          <ClubBadge logo={clubLogo} size={64} />
          <div className="hud-name">
            <h1>{clubName}</h1>
            <span className="hud-stars" aria-label={`${stars} yıldız`}>{"★".repeat(stars)}<em>{"★".repeat(5 - stars)}</em></span>
          </div>
          <dl className="hud-stats">
            <div><dt>Rating</dt><dd>{average === null ? "–" : average}</dd></div>
            <div><dt>Güç</dt><dd>{power ?? "–"}</dd></div>
            <div><dt>Kadro</dt><dd>{filled}/11</dd></div>
          </dl>
          <div className="hud-chem">
            <span>Kimya <b>{chemistry.total}/100</b></span>
            <progress max={100} value={chemistry.total} />
          </div>
        </header>

        <div className="team-bar">
          <div className="field">
            <label htmlFor="formation">Formasyon</label>
            <select
              id="formation"
              value={formation}
              disabled={busy}
              onChange={(e) => {
                setSelected(null);
                setSwapFrom(null);
                void send({ action: "formation", formation: e.target.value });
              }}
            >
              {formations.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div className="form-error" role="alert">
            {error}
          </div>
        ) : null}
        {swapFrom !== null ? (
          <div className="form-success" role="status">
            Yer değiştirmek istediğin ikinci yuvaya dokun.{" "}
            <button type="button" className="link-button" onClick={() => setSwapFrom(null)}>
              Vazgeç
            </button>
          </div>
        ) : null}

        <div className="pitch" role="group" aria-label="Saha">
          <span className="pitch-formation" aria-hidden="true">{formation}</span>
          <div className="pitch-lines" aria-hidden="true" />
          <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {chemistry.links.map((l) => (
              <line key={`${l.a.index}-${l.b.index}`} className={`chem-${l.value ?? "none"}`} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {shownPitch.map((s) => (
            <Slot key={s.index} slot={s} chem={chemistry.players[s.index]} pitch selected={selected === s.index} swapping={swapFrom === s.index} onClick={(ev) => onSlot(s.index, ev.currentTarget)} drag={dragHandlers(s.index)} />
          ))}
        </div>

        <Button variant="secondary" disabled={busy} onClick={() => void send({ action: "autobench" })}>
          {busy ? "Bekle…" : "Yedekleri otomatik doldur"}
        </Button>

        <div className="bench" role="group" aria-label="Yedekler">
          {shownBench.map((s) => (
            <Slot key={s.index} slot={s} pitch={false} selected={selected === s.index} swapping={swapFrom === s.index} onClick={(ev) => onSlot(s.index, ev.currentTarget)} drag={dragHandlers(s.index)} />
          ))}
        </div>

        <ul className="fit-legend" aria-label="Renkler">
          <li className="fit-exact">Yeşil çizgi: güçlü bağ</li>
          <li className="fit-close">Sarı çizgi: zayıf bağ</li>
          <li className="fit-wrong">Kırmızı çizgi: bağ yok</li>
        </ul>
        <p className="field-hint">İsim sarıysa oyuncu yakın pozisyonda, kırmızıysa yanlış pozisyonda.</p>
      </div>

      {drag && dragged ? (
        <span className="drag-ghost" style={{ left: drag.x, top: drag.y, width: drag.width }}>
          <CardThumb card={dragged.card} />
        </span>
      ) : null}

      {menu ? (
        <>
          <div className="slot-menu-backdrop" onClick={() => setMenu(null)} />
          <div className="slot-menu" style={{ left: menu.x, top: menu.y }} role="group" aria-label={entryAt(menu.index)?.card.player_name}>
            <Button variant="primary" className="btn-small" disabled={busy} onClick={() => openPicker(menu.index)}>
              Değiştir
            </Button>
            <Button
              variant="secondary"
              className="btn-small"
              disabled={busy}
              onClick={() => {
                setSwapFrom(menu.index);
                setMenu(null);
              }}
            >
              Yer değiştir
            </Button>
            <Button
              variant="secondary"
              className="btn-small"
              disabled={busy}
              onClick={() => {
                const slotIndex = menu.index;
                setMenu(null);
                void send({ action: "remove", slotIndex });
              }}
            >
              Çıkar
            </Button>
          </div>
        </>
      ) : null}

      <section className="panel team-panel" ref={panelRef} aria-label="Yuva">
        {spotlight ? (
          <div className="spotlight">
            <span className="spotlight-title">{current?.entry ? "Seçili oyuncu" : "Yıldız oyuncu"}</span>
            <div className="spotlight-card">
              <CardThumb card={spotlight.card} />
            </div>
            <strong>{spotlight.card.player_name}</strong>
            <small>{[spotlight.card.country, spotlight.card.club, spotlight.card.league].filter(Boolean).join(" · ")}</small>
          </div>
        ) : null}
        {current ? (
          <>
            <div className="panel-head">
              <h2>{current.label}</h2>
              <Button variant="icon" aria-label="Kapat" onClick={() => setSelected(null)}>
                ×
              </Button>
            </div>
            {current.entry ? (
              <div className="team-current">
                <strong>
                  {current.entry.card.player_name} · {current.entry.card.ovr}
                </strong>
                {current.entry.fit ? <span className={`fit-tag fit-${current.entry.fit}`}>{FIT_TEXT[current.entry.fit]}</span> : null}
                <div className="row">
                  <Button
                    variant="secondary"
                    className="btn-small"
                    disabled={busy}
                    onClick={() => {
                      setSwapFrom(current.index);
                      setSelected(null);
                    }}
                  >
                    Yer değiştir
                  </Button>
                  <Button variant="secondary" className="btn-small" disabled={busy} onClick={remove}>
                    Çıkar
                  </Button>
                </div>
              </div>
            ) : null}
            <CardPicker slotPosition={current.position} busy={busy} onPick={place} />
          </>
        ) : (
          <p className="team-hint">Bir yuvaya dokun: kart seç, çıkar ya da yer değiştir.</p>
        )}
      </section>
    </div>
  );
}
