"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { CardThumb } from "@/components/cards/CardThumb";
import { PlayerCard } from "@/components/cards/PlayerCard";
import type { QuickballCardData } from "@/components/cards/card-types";
import { MatchTurf, projectX } from "@/components/pitch/MatchTurf";
import { onPitch } from "@/components/pitch/StadiumPitch";
import { Button } from "@/components/ui/Button";
import { squadPower } from "@/lib/squad-power";
import { teamChemistry } from "@/lib/chemistry";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { playDraftSweep, playSound, unlockSound } from "@/lib/sound";
import { DRAFT_BENCH, DRAFT_COINS, DRAFT_ENTRY, DRAFT_ROUNDS, draftFits, draftPositions } from "@/server/modules/draft/draft-logic";
import type { DraftState } from "@/server/modules/draft/service";
import { formationLayout, getFormation } from "@/server/modules/squad/formations";
import { positionFit } from "@/server/modules/squad/position-fit";
import "@/components/team/team-board.css";
import "./draft.css";
import "@/components/dashboard/dashboard.css";

type Slot = NonNullable<DraftState["run"]>["squad"][number];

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
        <div className="squad is-board draft-preview-board">
          <DraftPitch label={`${on} dizilişi`} positions={formationLayout(getFormation(on)!)}>
            {formationLayout(getFormation(on)!).map((l) => (
              <div key={l.index} className="slot slot-pitch" style={onTurf(l)}>
                <span className="slot-empty draft-empty"><b>QB</b><small>{l.position}</small></span>
              </div>
            ))}
          </DraftPitch>
        </div>
      </div>
    </div>
  );
}

/** Seconds before the first offered card opens, and between two cards. */
function powerLabel(card: QuickballCardData) {
  const estimated = card.estimated && !card.attributes?.startsWith("K") && card.positions_raw.split(" ")[0] !== "GK";
  return `Güç ${card.power}${estimated ? " (tahmini)" : ""}`;
}

const OPEN_DELAY = 0.14;
const OPEN_STEP = 0.34;

function DraftLogo() {
  return (
    <svg className="club-badge" width="44" height="44" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 2l20 6v18c0 11-9 17-20 20C13 43 4 37 4 26V8z" fill="#0d1a33" stroke="#d6b15e" strokeWidth="2.5" />
      <path d="M24 7l2 4 4.400 .600-3.200 3 .800 4.400-4-2.100-4 2.100 .800-4.400-3.200-3 4.400-.600z" fill="#d6b15e" />
      <text x="24" y="37" textAnchor="middle" fontSize="18" fontWeight="900" fontStyle="italic" fill="#fff" fontFamily="sans-serif">D</text>
    </svg>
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
  const { power, bench } = squadPower(starters.map(s => s.card?.power ?? 0),
    squad.filter(s => !s.position).slice(0, DRAFT_BENCH).map(s => s.card?.power ?? 0), chemistry.total);
  return { chemistry, rating, bench, power };
}

export function DraftBoard({ state }: { state: DraftState }) {
  const router = useRouter();
  const [sending, setBusy] = useState(false);
  const [refreshing, refresh] = useTransition();
  const busy = sending || refreshing;
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = state.run;
  const [preview, setPreview] = useState<Slot["card"]>(null);
  const [swapFrom, setSwapFrom] = useState<number | null>(null);

  // Offered cards open one by one, left to right; one cue per set.
  const offerKey = run?.options.map((c) => c.card_key).join() ?? "";
  const [seen, setSeen] = useState(""); // an offer already watched does not replay
  useEffect(() => setPreview(null), [offerKey]);
  useEffect(() => {
    if (!run || !offerKey || seen === offerKey) return;
    const best = Math.max(...run.options.map(c => c.ovr));
    const timer = setTimeout(() => playDraftSweep(best), OPEN_DELAY * 1000 - 100);
    return () => clearTimeout(timer);
  }, [offerKey, seen]); // eslint-disable-line react-hooks/exhaustive-deps

  // A swap is shown at once; the server's answer replaces it.
  const [moving, setMoving] = useState<[number, number] | null>(null);
  useEffect(() => setMoving(null), [state]);

  // Drag and drop, as on the Team screen; a press without movement is a normal tap.
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ x: number; y: number; card: QuickballCardData } | null>(null);
  const stop = () => { start.current = null; setDrag(null); };
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  function release() {
    if (hold.current !== null) clearTimeout(hold.current);
    hold.current = null;
    setPreview(null);
  }
  useEffect(() => {
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("blur", release);
      if (hold.current !== null) clearTimeout(hold.current);
    };
  }, []);
  const [focus, setFocus] = useState<number | null>(null);

  async function send(action: string, value?: string) {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<{ matchId?: string }>("/api/draft", { action, value });
    setAsking(false);
    if (!res.ok) setError(res.error);
    else if (res.body.matchId) return window.location.replace(`/draft/match/${res.body.matchId}`);
    refresh(() => router.refresh());
    setBusy(false);
  }

  // Where the offered card would sit: the open place, or for the captain the first place he fits.
  const target = !run || run.options.length === 0 ? null
    : run.openSlot ?? (preview ? Math.max(0, run.squad.findIndex((s) => s.position && draftFits(preview.positions_raw.split(" "), s.position))) : null);
  const current = run?.squad.map((s) => (moving && moving.includes(s.index) ? { ...s, card: run.squad[s.index === moving[0] ? moving[1] : moving[0]].card } : s)) ?? [];
  const squad = current.map((s) => (preview && s.index === target ? { ...s, card: preview } : s));
  const numbers = teamNumbers(squad);
  const before = teamNumbers(current);
  const total = before.chemistry.total;
  const prev = useRef(total);
  const [change, setChange] = useState({ delta: 0, tick: 0 });
  useEffect(() => {
    const delta = total - prev.current;
    prev.current = total;
    if (delta) setChange(c => ({ delta, tick: c.tick + 1 }));
  }, [total]);
  const diff = (a: number, b: number) => (preview && Math.round(a - b) !== 0 ? ` (${a > b ? "+" : ""}${Math.round(a - b)})` : "");
  const canMove = !!run?.canSwap && !preview && !busy;

  function swap(a: number, b: number) {
    setSwapFrom(null);
    if (a === b) return;
    setMoving([a, b]);
    playSound("place");
    void send("swap", `${a},${b}`);
  }

  function tap(s: Slot) {
    if (busy || !run || preview) return;
    unlockSound();
    setFocus(s.index);
    if (swapFrom !== null) return swap(swapFrom, s.index);
    if (!s.card) {
      if (run.status === "PICKING" && !run.captain) void send("open", String(s.index));
    } else if (run.canSwap) {
      playSound("pick");
      setSwapFrom(s.index);
    }
  }

  const slotProps = (s: Slot) => ({
    "data-slot": s.index,
    role: "button",
    tabIndex: 0,
    "aria-label": s.card ? `${s.label}: ${s.card.player_name}, ${s.card.ovr}` : `${s.label} seç`,
    onMouseEnter: () => { if (!drag) setFocus(s.index); },
    onClick: () => {
      if (dragged.current) { dragged.current = false; return; }
      tap(s);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(s); }
    },
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (!canMove || e.button !== 0 || !s.card) return;
      start.current = { x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const from = start.current;
      if (!from || !s.card || (!from.moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8)) return;
      if (!from.moved) { unlockSound(); playSound("pick"); setSwapFrom(null); }
      from.moved = true;
      setDrag({ x: e.clientX, y: e.clientY, card: s.card });
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const moved = start.current?.moved;
      stop();
      if (!moved) return;
      dragged.current = true;
      const to = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-slot]");
      if (to) swap(s.index, Number(to.dataset.slot));
    },
    onPointerCancel: stop,
  });

  const state_ = (s: Slot) => `${swapFrom === s.index ? " is-swap-from" : ""}${preview && s.index === target ? " is-preview" : ""}`;
  const captainMark = (s: Slot) => (run?.captainSlot === s.index ? <span className="draft-captain">C</span> : null);
  const fitOf = (s: Slot) => {
    const printed = s.card?.positions_raw.split(" ") ?? [];
    return s.card && s.position ? positionFit(printed, draftPositions(printed, s.position), s.position) : null;
  };
  const cardIn = (s: Slot) =>
    s.card ? (
      <span className="slot-card"><PlayerCard squad card={fitOf(s) === "exact" ? { ...s.card, shown_position: s.position! } : s.card} /></span>
    ) : (
      <span className="slot-empty draft-empty"><b>QB</b><small>{s.label}</small></span>
    );

  const starterSlots = squad.filter((s) => s.position);
  const subs = squad.filter((s) => !s.position);
  const focused = squad.find((s) => s.index === focus && s.card) ?? [...starterSlots].filter((s) => s.card).sort((a, b) => b.card!.ovr - a.card!.ovr)[0];

  const overlay = (
    <>
      {run && run.options.length > 0 ? (
        <div className={preview ? "draft-overlay peeking" : "draft-overlay"} role="dialog" aria-label="Kart seçimi">
          <h2>{run.captain ? "Kaptanını seç" : `${run.squad[run.openSlot ?? 0]?.label} seç`}</h2>
          <p>Seçmek için dokun · Takımda görmek için basılı tut</p>
          {error ? <div className="form-error" role="alert">{error}</div> : null}
          <div key={offerKey} className="draft-offers">
            {/* Server order is random, so the best card can be anywhere. */}
            {run.options.map((card, i) => (
              <div key={card.card_key} className="draft-offer" style={seen === offerKey ? { animation: "none" } : { animationDelay: `${OPEN_DELAY + i * OPEN_STEP}s` }}>
                <button type="button" className="draft-offer-card" aria-label={`${card.player_name}, ${card.ovr}`} disabled={busy}
                  onContextMenu={e => e.preventDefault()}
                  onPointerDown={e => {
                    if (!e.isPrimary || e.button !== 0) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    held.current = false;
                    hold.current = setTimeout(() => {
                      held.current = true;
                      setSeen(offerKey);
                      setPreview(card);
                    }, 350);
                  }}
                  onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
                  onKeyDown={e => { if (e.key === " ") { e.preventDefault(); setSeen(offerKey); setPreview(card); } }}
                  onKeyUp={e => { if (e.key === " ") { e.preventDefault(); release(); } }}
                  onBlur={release}
                  onClick={e => {
                    if (!busy && (e.detail === 0 || !held.current)) void send("pick", card.card_key);
                  }}>
                  <CardThumb card={card} attributes={card.attributes} />
                  <strong style={{color:"var(--accent, #bcfc42)"}}>{powerLabel(card)}</strong>
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="draft-bar">
          <strong>{preview.player_name} · Kimya {numbers.chemistry.total}{diff(numbers.chemistry.total, before.chemistry.total)}</strong>
        </div>
      ) : null}
    </>
  );

  if (run?.formation) {
    const rows = [
      ...subs.slice(0, DRAFT_BENCH).map((s, i) => ({ s, name: `Yedek ${i + 1}`, last: i === DRAFT_BENCH - 1 && subs.length > DRAFT_BENCH })),
      ...subs.slice(DRAFT_BENCH).map((s, i) => ({ s, name: `Rezerv ${i + 1}`, last: false })),
    ];
    return (
      <>
        <div className="squad is-board">
          <aside className="squad-side">
            <div className="board-club">
              <DraftLogo />
              <div><small>Quick Draft</small><h1>Draft Takımı</h1></div>
            </div>
            <dl className="side-stats">
              <div><dt>Rating{diff(numbers.rating, before.rating)}</dt><dd>{numbers.rating ? numbers.rating.toFixed(1) : "–"}</dd></div>
              <div><dt>Kimya{diff(numbers.chemistry.total, before.chemistry.total)}</dt><dd style={{position:"relative"}}>{numbers.chemistry.total}
              {change.delta !== 0 && <span key={change.tick} aria-hidden="true" className={change.delta > 0 ? "chem-pop plus" : "chem-pop"}>{change.delta > 0 ? "+" : ""}{change.delta}</span>}<small>/100</small></dd></div>
              <div><dt>Takım gücü{diff(numbers.power, before.power)}</dt><dd>{numbers.power ? numbers.power.toFixed(1) : "–"}</dd><small>Yedek bonusu +{numbers.bench}</small></div>
              <div><dt>Kadro</dt><dd>{starterSlots.filter((s) => s.card).length}<small>/11</small></dd></div>
            </dl>
            <progress max={100} value={numbers.chemistry.total} aria-label="Kimya" />
            <p className="draft-info">{run.formation} · {run.picked}/{run.squad.length} seçildi · {run.wins}/{DRAFT_ROUNDS} galibiyet</p>
            {run.status === "PLAYING" ? (
              <Button variant="primary" disabled={busy} onClick={() => void send("play")}>{run.wins + 1}. maçı oyna</Button>
            ) : null}
            {run.status === "ENDED" ? (
              <Button variant="primary" disabled={busy} onClick={() => void send("claim")}>
                Ödülünü al: {formatCoins(DRAFT_COINS[run.wins])} coin{run.wins === DRAFT_ROUNDS ? " + Gold Pack" : ""}
              </Button>
            ) : null}
            {state.lastMatchId ? <Link className="btn btn-secondary btn-small" href={`/draft/match/${state.lastMatchId}`}>Son maçı izle</Link> : null}
            <Link className="btn btn-secondary btn-small" href="/matches">‹ Maçlar</Link>
            {error ? <div className="form-error" role="alert">{error}</div> : null}
          </aside>

          <DraftPitch
            label="Draft kadrosu"
            positions={starterSlots}
            lines={numbers.chemistry.links.map((l) => ({ key: `${l.a.index}-${l.b.index}`, value: l.value, x1: l.a.x, y1: l.a.y, x2: l.b.x, y2: l.b.y }))}
          >
            {starterSlots.map((s) => {
              const fit = fitOf(s);
              return (
                <div key={s.index} className={`slot slot-pitch${fit ? ` fit-${fit}` : ""}${state_(s)}`} style={onTurf(s)} {...slotProps(s)}>
                  {cardIn(s)}
                  <span className="slot-foot" aria-hidden="true">
                    <b>{s.position}</b>
                    {[2, 5, 8].map((min) => <i key={min} className={(numbers.chemistry.players[s.index] ?? 0) >= min ? "on" : ""} />)}
                  </span>
                  {captainMark(s)}
                </div>
              );
            })}
          </DraftPitch>

          <aside className="board-focus" aria-label="Seçili oyuncu">
            <h2>Seçili oyuncu</h2>
            {focused?.card ? (
              <>
                <div className="board-focus-card"><CardThumb card={focused.card} attributes={focused.card.attributes} /></div>
                <strong>{focused.card.player_name}</strong>
                <p>{focused.card.positions_raw.split(" ")[0]} · {focused.card.ovr} OVR · {focused.card.card_category} · {powerLabel(focused.card)}</p>
                <dl>
                  {focused.position ? (
                    <>
                      <div><dt>Kimya</dt><dd><progress max={10} value={numbers.chemistry.players[focused.index] ?? 0} />{numbers.chemistry.players[focused.index] ?? 0}/10</dd></div>
                      <div><dt>Mevki</dt><dd>{fitOf(focused) === "exact" ? "Tam uyum" : fitOf(focused) === "close" ? "Yakın mevki" : "Yanlış mevki"}</dd></div>
                    </>
                  ) : null}
                  <div><dt>Kulüp</dt><dd>{focused.card.club || "–"}</dd></div>
                  <div><dt>Lig</dt><dd>{focused.card.league || "–"}</dd></div>
                  <div><dt>Ülke</dt><dd>{focused.card.country ?? "–"}</dd></div>
                </dl>
              </>
            ) : (
              <p>Sahaya oyuncu koyunca bilgileri burada görünür.</p>
            )}
          </aside>

          <section className="qb-bench draft-bench-all" aria-label="Yedekler ve rezervler">
            {swapFrom !== null && <Button variant="secondary" className="btn-small" onClick={() => setSwapFrom(null)}>Vazgeç</Button>}
            <div className="qb-bench-row">
              <div className="qb-strip draft-ten">
                {rows.map(({ s, name, last }) => (
                  <div key={s.index} className={`qb-card${last ? " is-last" : ""}${state_(s)}`} {...slotProps(s)}>
                    {cardIn(s)}
                    <em>{name}</em>
                    {captainMark(s)}
                  </div>
                ))}
              </div>

            </div>
          </section>

          {drag ? <span className="drag-ghost" style={{ left: drag.x, top: drag.y, width: 90 }}><PlayerCard squad card={drag.card} /></span> : null}
        </div>
        {overlay}
      </>
    );
  }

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

      {state.lastMatchId ? <p><Link href={`/draft/match/${state.lastMatchId}`}>Son draft maçını izle</Link></p> : null}
      {overlay}
    </section>
  );
}
