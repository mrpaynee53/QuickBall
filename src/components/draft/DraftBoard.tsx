"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { CardThumb } from "@/components/cards/CardThumb";
import { PlayerCard } from "@/components/cards/PlayerCard";
import type { QuickballCardData } from "@/components/cards/card-types";
import { MatchTurf, projectX } from "@/components/pitch/MatchTurf";
import { onPitch } from "@/components/pitch/StadiumPitch";
import { Button } from "@/components/ui/Button";
import { benchBonus } from "@/lib/bench-bonus";
import { teamChemistry } from "@/lib/chemistry";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { playSound, unlockSound } from "@/lib/sound";
import { DRAFT_BENCH, DRAFT_COINS, DRAFT_ENTRY, DRAFT_ROUNDS, draftFits, draftPositions } from "@/server/modules/draft/draft-logic";
import type { DraftState } from "@/server/modules/draft/service";
import { formationLayout, getFormation } from "@/server/modules/squad/formations";
import { positionFit } from "@/server/modules/squad/position-fit";
import "@/components/team/team-board.css";
import "./draft.css";

type Slot = NonNullable<DraftState["run"]>["squad"][number];
const tier = (ovr: number) => (ovr >= 88 ? "high" : ovr >= 84 ? "mid" : "low");

function MiniPitch({ id }: { id: string }) {
  const formation = getFormation(id);
  return (
    <svg className="draft-mini" viewBox="0 0 100 100" aria-hidden="true">
      <polygon points="12,2 88,2 100,98 0,98" fill="#175033" />
      {formation ? formationLayout(formation).map((s) => {
        const p = onPitch(s.x, s.y);
        return <circle key={s.index} cx={p.x} cy={p.y} r="5.5" fill="#fff" />;
      }) : null}
    </svg>
  );
}

/** The same tilted pitch as the Team screen. */
function DraftPitch({ label, positions, lines, children }: {
  label: string;
  positions: { x: number; y: number }[];
  lines?: { key: string; value: number | null; x1: number; y1: number; x2: number; y2: number }[];
  children: ReactNode;
}) {
  const rows = new Set(positions.map((s) => s.y)).size;
  const safeWidth = Math.min(22, ...positions.flatMap((a) => positions
    .filter((b) => b.y === a.y && b.x > a.x)
    .map((b) => (projectX(b.x, b.y) - projectX(a.x, a.y)) * 0.94)));
  return (
    <div className="pitch" role="group" aria-label={label} style={{ "--rows": rows, "--safe-width": `${safeWidth}cqw` } as CSSProperties}>
      <MatchTurf />
      {lines ? (
        <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map((l) => <line key={l.key} className={`chem-${l.value ?? "none"}`} x1={projectX(l.x1, l.y1)} y1={l.y1} x2={projectX(l.x2, l.y2)} y2={l.y2} vectorEffect="non-scaling-stroke" />)}
        </svg>
      ) : null}
      {children}
    </div>
  );
}

const onTurf = (s: { x: number; y: number }) => ({ left: `${projectX(s.x, s.y)}%`, "--y": s.y }) as CSSProperties;

/** Pick one of the offered formations, with a big preview. */
function FormationPicker({ formations, busy, onPick }: { formations: string[]; busy: boolean; onPick: (id: string) => void }) {
  const [on, setOn] = useState(formations[0]);
  return (
    <div className="draft-formations">
      <div className="draft-formation-list">
        <h2>Diziliş seç</h2>
        {formations.map((f) => (
          <button type="button" key={f} className={`draft-formation${f === on ? " is-on" : ""}`} aria-pressed={f === on} onClick={() => setOn(f)}>
            <MiniPitch id={f} />
            {f}
          </button>
        ))}
      </div>
      <div className="draft-preview">
        <h2>Diziliş: {on}</h2>
        <p>Dizilişi seçtikten sonra değiştiremezsin.</p>
        <Button variant="primary" disabled={busy} onClick={() => onPick(on)}>Bu dizilişi seç</Button>
        <div className="squad is-board draft-board">
          <DraftPitch label={`${on} dizilişi`} positions={formationLayout(getFormation(on)!)}>
            {formationLayout(getFormation(on)!).map((l) => (
              <div key={l.index} className="slot slot-pitch" style={onTurf(l)}>
                <span className="slot-empty"><b>+</b><small>{l.position}</small></span>
              </div>
            ))}
          </DraftPitch>
        </div>
      </div>
    </div>
  );
}

/** Team numbers of a squad, the same way the Team screen and the match count them. */
function teamNumbers(squad: Slot[]) {
  const starters = squad.filter((s) => s.position);
  const chemistry = teamChemistry(
    starters.map((s) => ({
      index: s.index, x: s.x, y: s.y,
      entry: s.card ? { card: s.card, fit: positionFit(s.card.positions_raw.split(" "), draftPositions(s.card.positions_raw.split(" "), s.position), s.position!) } : null,
    })),
  );
  const ovrs = starters.flatMap((s) => (s.card ? [s.card.ovr] : []));
  const rating = ovrs.length ? ovrs.reduce((a, b) => a + b, 0) / ovrs.length : 0;
  const others = squad.flatMap((s) => (!s.position && s.card ? [s.card.ovr] : [])).sort((a, b) => b - a);
  const bench = benchBonus(others.slice(0, DRAFT_BENCH));
  return { chemistry, rating, bench, power: rating + chemistry.total / 10 + bench };
}

export function DraftBoard({ state }: { state: DraftState }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = state.run;
  const [preview, setPreview] = useState<QuickballCardData | null>(null);
  const [swapFrom, setSwapFrom] = useState<number | null>(null);

  // A new offer: play its sound. The best card decides which one.
  const offerKey = run?.options.map((c) => c.card_key).join() ?? "";
  const best = Math.max(0, ...(run?.options.map((c) => c.ovr) ?? []));
  useEffect(() => {
    setPreview(null);
    if (!offerKey) return;
    if (tier(best) !== "high") return playSound(tier(best) === "mid" ? "reveal" : "place");
    playSound("suspense");
    const timer = setTimeout(() => playSound("fanfare"), 800);
    return () => clearTimeout(timer);
  }, [offerKey, best]);

  async function send(action: string, value?: string) {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<{ matchId?: string }>("/api/draft", { action, value });
    setAsking(false);
    if (!res.ok) setError(res.error);
    else if (res.body.matchId) return router.push(`/draft/match/${res.body.matchId}`);
    router.refresh();
    setBusy(false);
  }

  // Where the offered card would sit: the open place, or for the captain the first place he fits.
  const target = !run || run.options.length === 0 ? null
    : run.openSlot ?? (preview ? Math.max(0, run.squad.findIndex((s) => s.position && draftFits(preview.positions_raw.split(" "), s.position))) : null);
  const squad = run?.squad.map((s) => (preview && s.index === target ? { ...s, card: preview } : s)) ?? [];
  const numbers = teamNumbers(squad);
  const before = teamNumbers(run?.squad ?? []);
  const diff = (a: number, b: number) => (preview && Math.round(a - b) !== 0 ? ` (${a > b ? "+" : ""}${Math.round(a - b)})` : "");

  function tap(s: Slot) {
    if (busy || !run || preview) return;
    unlockSound();
    if (swapFrom !== null) {
      if (swapFrom !== s.index) void send("swap", `${swapFrom},${s.index}`);
      return setSwapFrom(null);
    }
    if (!s.card) {
      if (run.status === "PICKING" && !run.captain) void send("open", String(s.index));
    } else if (run.canSwap) {
      playSound("pick");
      setSwapFrom(s.index);
    }
  }

  const slotProps = (s: Slot) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": s.card ? `${s.label}: ${s.card.player_name}, ${s.card.ovr}` : `${s.label} seç`,
    onClick: () => tap(s),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(s); }
    },
  });
  const state_ = (s: Slot) => `${swapFrom === s.index ? " is-swap-from" : ""}${preview && s.index === target ? " is-preview" : ""}`;
  const captainMark = (s: Slot) => (run?.captainSlot === s.index ? <span className="draft-captain">C</span> : null);
  const emptySlot = (s: Slot) => <span className="slot-empty"><b>+</b><small>{s.label}</small></span>;

  const starterSlot = (s: Slot) => {
    const printed = s.card?.positions_raw.split(" ") ?? [];
    const fit = s.card ? positionFit(printed, draftPositions(printed, s.position), s.position!) : null;
    return (
      <div key={s.index} className={`slot slot-pitch${fit ? ` fit-${fit}` : ""}${state_(s)}`} style={onTurf(s)} {...slotProps(s)}>
        {s.card ? (
          <span className="slot-card"><PlayerCard squad card={fit === "exact" ? { ...s.card, shown_position: s.position! } : s.card} /></span>
        ) : emptySlot(s)}
        <span className="slot-foot" aria-hidden="true">
          <b>{s.position}</b>
          {[2, 5, 8].map((min) => <i key={min} className={(numbers.chemistry.players[s.index] ?? 0) >= min ? "on" : ""} />)}
        </span>
        {captainMark(s)}
      </div>
    );
  };

  const subRow = (title: string, note: string, list: Slot[]) => (
    <div className="qb-bench">
      <div className="qb-bench-bar"><strong>{title}</strong><span>{note}</span></div>
      <div className="qb-bench-row">
        <div className="qb-strip">
          {list.map((s) => (
            <div key={s.index} className={`qb-card slot${state_(s)}`} {...slotProps(s)}>
              {s.card ? <PlayerCard squad card={s.card} /> : emptySlot(s)}
              <em>{s.card ? s.card.positions_raw.split(" ")[0] : s.label}</em>
              {captainMark(s)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
  const starterSlots = squad.filter((s) => s.position);
  const subs = squad.filter((s) => !s.position);
  const reserves = subs.slice(DRAFT_BENCH);

  return (
    <section className={run ? "panel" : "panel draft-entry"}>
      {error ? <div className="form-error" role="alert">{error}</div> : null}

      {!run ? (
        <>
          <div className="draft-fee"><h2>Ödül yolu</h2><span>Giriş ücreti <b>{formatCoins(DRAFT_ENTRY)} coin</b></span></div>
          <ol className="draft-track">
            {DRAFT_COINS.map((c, wins) => (
              <li key={wins}>
                <span>{wins} galibiyet</span>
                <strong>{c ? `${formatCoins(c)} coin` : "Ödül yok"}</strong>
                {wins === DRAFT_ROUNDS && <b>+ Gold Pack</b>}
              </li>
            ))}
          </ol>
          <p>Ödülün Draft bitince verilir.</p>
          {state.waitMs > 0 ? (
            <p>Yeni draft {Math.ceil(state.waitMs / 60000)} dakika sonra açılacak. Sayfayı yenile.</p>
          ) : asking ? (
            <>
              <p>{formatCoins(DRAFT_ENTRY)} coin ödenecek. Emin misin?</p>
              <Button variant="primary" disabled={busy} onClick={() => void send("start")}>Evet, başla</Button>{" "}
              <Button variant="secondary" disabled={busy} onClick={() => setAsking(false)}>Vazgeç</Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => setAsking(true)}>Draft’a gir</Button>
          )}
        </>
      ) : null}

      {run?.status === "FORMATION" ? (
        <FormationPicker formations={run.formations} busy={busy} onPick={(f) => void send("formation", f)} />
      ) : null}

      {run?.status === "PLAYING" ? (
        <Button variant="primary" block disabled={busy} onClick={() => void send("play")}>{run.wins + 1}. maçı oyna</Button>
      ) : null}

      {run?.status === "ENDED" ? (
        <>
          <h2>Draft bitti: {run.wins} galibiyet</h2>
          <Button variant="primary" block disabled={busy} onClick={() => void send("claim")}>
            Ödülünü al: {formatCoins(DRAFT_COINS[run.wins])} coin{run.wins === DRAFT_ROUNDS ? " + Gold Pack" : ""}
          </Button>
        </>
      ) : null}

      {state.lastMatchId ? <p><Link href={`/draft/match/${state.lastMatchId}`}>Son draft maçını izle</Link></p> : null}

      {run?.formation ? (
        <>
          <div className="draft-head">
            <div>
              <h2>Draft Kadrosu</h2>
              <small>{run.formation} · {run.picked}/{run.squad.length} seçildi · {run.wins}/{DRAFT_ROUNDS} galibiyet</small>
            </div>
            <div className="draft-numbers">
              <div><b>{numbers.rating ? numbers.rating.toFixed(1) : "–"}</b><small>Rating{diff(numbers.rating, before.rating)}</small></div>
              <div><b>{numbers.chemistry.total}</b><small>Kimya{diff(numbers.chemistry.total, before.chemistry.total)}</small></div>
              <div><b>{numbers.power ? numbers.power.toFixed(1) : "–"}</b><small>Takım gücü{diff(numbers.power, before.power)}</small></div>
            </div>
          </div>
          {run.canSwap && run.picked > 1 ? <p>Yer değiştirmek için önce karta, sonra hedefe dokun.</p> : null}
          {run.squad.length > 16 ? <p>21 kart seçilince en yüksek ratingli 5 oyuncu otomatik olarak yedeğe geçer.</p> : null}
          <div className="squad is-board draft-board">
            <DraftPitch
              label="Draft kadrosu"
              positions={starterSlots}
              lines={numbers.chemistry.links.map((l) => ({ key: `${l.a.index}-${l.b.index}`, value: l.value, x1: l.a.x, y1: l.a.y, x2: l.b.x, y2: l.b.y }))}
            >
              {starterSlots.map(starterSlot)}
            </DraftPitch>
            {subRow("Yedekler", `Yedek bonusu +${numbers.bench}`, subs.slice(0, DRAFT_BENCH))}
            {reserves.length > 0 ? subRow("Rezervler", "Maça etkisi yok", reserves) : null}
          </div>
        </>
      ) : null}

      {run && run.options.length > 0 && !preview ? (
        <div className="draft-overlay" role="dialog" aria-label="Kart seçimi">
          {tier(best) === "high" ? <div key={offerKey} className="draft-flash" aria-hidden="true" /> : null}
          <h2>{run.captain ? "Kaptanını seç" : `${run.squad[run.openSlot ?? 0]?.label} seç`}</h2>
          {error ? <div className="form-error" role="alert">{error}</div> : null}
          <div className="draft-offers">
            {/* The best card is shown last, so it lands as the surprise. */}
            {[...run.options].sort((a, b) => a.ovr - b.ovr).map((card, i) => (
              <div key={card.card_key} className={`draft-offer is-${tier(card.ovr)}`} style={{ animationDelay: `${i * 0.18}s` }}>
                <button type="button" className="draft-offer-card" aria-label={`${card.player_name}, ${card.ovr}`} onClick={() => { if (!busy) void send("pick", card.card_key); }}>
                  <CardThumb card={card} />
                </button>
                <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void send("pick", card.card_key)}>Seç</Button>
                <Button variant="secondary" className="btn-small" onClick={() => setPreview(card)}>Takımda gör</Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="draft-bar">
          <strong>{preview.player_name} · Kimya {numbers.chemistry.total}{diff(numbers.chemistry.total, before.chemistry.total)}</strong>
          <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void send("pick", preview.card_key)}>Bunu seç</Button>
          <Button variant="secondary" className="btn-small" onClick={() => setPreview(null)}>Kartlara dön</Button>
        </div>
      ) : null}
    </section>
  );
}
