"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { QuickballCardData } from "@/components/cards/card-types";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/post-json";
import type { Position } from "@/server/modules/squad/formations";
import type { Fit } from "@/server/modules/squad/position-fit";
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

function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : name;
}

function Slot({ slot, selected, swapping, onClick, pitch }: { slot: SlotView; selected: boolean; swapping: boolean; onClick: () => void; pitch: boolean }) {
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
      aria-pressed={selected}
      aria-label={e ? `${slot.label}: ${e.card.player_name}, ${e.card.ovr}${e.fit ? `, ${FIT_TEXT[e.fit]}` : ""}` : `${slot.label}: boş`}
    >
      {e ? (
        <span className={`pc pc--${e.card.card_category.toLowerCase()} slot-card`}>
          <b className="slot-ovr">{e.card.ovr}</b>
          <span className="slot-pos">{slot.position ?? e.card.positions_raw.split(" ")[0]}</span>
          <span className="slot-name">{shortName(e.card.player_name)}</span>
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

  const all = [...pitch, ...bench];
  const current = selected === null ? null : (all.find((s) => s.index === selected) ?? null);

  async function send(payload: Record<string, unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);
    const res = await postJson<unknown>("/api/team", payload);
    setBusy(false);
    if (!res.ok) setError(res.error);
    router.refresh();
    return res.ok;
  }

  function onSlot(index: number) {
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

  async function place(userCardId: string) {
    if (selected === null) return;
    if (await send({ action: "place", slotIndex: selected, userCardId })) setSelected(null);
  }

  async function remove() {
    if (selected === null) return;
    if (await send({ action: "remove", slotIndex: selected })) setSelected(null);
  }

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
          {pitch.map((s) => (
            <Slot key={s.index} slot={s} pitch selected={selected === s.index} swapping={swapFrom === s.index} onClick={() => onSlot(s.index)} />
          ))}
        </div>

        <div className="bench" role="group" aria-label="Yedekler">
          {bench.map((s) => (
            <Slot key={s.index} slot={s} pitch={false} selected={selected === s.index} swapping={swapFrom === s.index} onClick={() => onSlot(s.index)} />
          ))}
        </div>

        <ul className="fit-legend" aria-label="Çerçeve renkleri">
          <li className="fit-exact">Yeşil: doğru pozisyon</li>
          <li className="fit-close">Sarı: yakın pozisyon</li>
          <li className="fit-wrong">Kırmızı: yanlış pozisyon</li>
        </ul>
      </div>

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
