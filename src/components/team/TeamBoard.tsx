"use client";

import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DOMAttributes, type PointerEvent } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { CardThumb } from "@/components/cards/CardThumb";
import { Button } from "@/components/ui/Button";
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

function Slot({ slot, selected, swapping, onClick, pitch, drag }: { drag: DragHandlers; slot: SlotView; selected: boolean; swapping: boolean; onClick: () => void; pitch: boolean }) {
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
}: {
  formation: string;
  formations: string[];
  pitch: SlotView[];
  bench: SlotView[];
  average: number | null;
  filled: number;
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

  function onSlot(index: number) {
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
    setSelected(index);
    setError(null);
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  async function place(userCardId: string, card: QuickballCardData) {
    if (selected === null) return;
    const slotIndex = selected;
    setEdits((old) => ({ ...old, [slotIndex]: { userCardId, card, fit: null } }));
    setSelected(null);
    await send({ action: "place", slotIndex, userCardId });
  }

  async function remove() {
    if (selected === null) return;
    if (await send({ action: "remove", slotIndex: selected })) setSelected(null);
  }

  const chemistry = teamChemistry(shownPitch);
  const power = average === null ? null : (Number(average) + chemistry.total / 10).toFixed(1);

  return (
    <div className="team">
      <div className="team-main">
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
          <div className="team-stat">
            <span>İlk 11 ortalama OVR</span>
            <strong>{average === null ? "–" : average}</strong>
            <small>{filled}/11 oyuncu</small>
            <span>Kimya: <b className="chem-score">{chemistry.total}/100</b></span>
            <small>Takım gücü: {power ?? "–"}</small>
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
          <div className="pitch-lines" aria-hidden="true" />
          <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {chemistry.links.map((l) => (
              <line key={`${l.a.index}-${l.b.index}`} className={`chem-${l.value ?? "none"}`} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {shownPitch.map((s) => (
            <Slot key={s.index} slot={s} pitch selected={selected === s.index} swapping={swapFrom === s.index} onClick={() => onSlot(s.index)} drag={dragHandlers(s.index)} />
          ))}
        </div>

        <Button variant="secondary" disabled={busy} onClick={() => void send({ action: "autobench" })}>
          {busy ? "Bekle…" : "Yedekleri otomatik doldur"}
        </Button>

        <div className="bench" role="group" aria-label="Yedekler">
          {shownBench.map((s) => (
            <Slot key={s.index} slot={s} pitch={false} selected={selected === s.index} swapping={swapFrom === s.index} onClick={() => onSlot(s.index)} drag={dragHandlers(s.index)} />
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

      <section className="panel team-panel" ref={panelRef} aria-label="Yuva">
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
