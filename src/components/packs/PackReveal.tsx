"use client";

import { playSound } from "@/lib/sound";
import { useEffect, useState } from "react";
import { ClubEmblem } from "@/components/cards/ClubEmblem";
import { clubEmblem, ICON_EMBLEM } from "@/components/cards/club-emblems";
import { flagUrl } from "@/components/cards/country-flags";
import { PlayerCard } from "@/components/cards/PlayerCard";
import type { QuickballCardData } from "@/components/cards/card-types";
import { Button } from "@/components/ui/Button";
import { PackArt } from "./PackArt";
import { revealFor } from "./pack-reveal-logic";
import "./pack-reveal.css";

const FINAL = 4;
/** How long each step of a big reveal stays: dark, flag, position, emblem. */
const STEP_MS = [1200, 1200, 1200, 1400];
/** How long the pack takes to tear open before the clues of a big reveal start. */
const TEAR_MS = 1500;

/** The pouch in two pieces: the strip above the tear line and the rest. */
function TearingPack({ pack }: { pack: string }) {
  return (
    <div className="tear-pack" aria-hidden="true">
      <PackArt pack={pack} className="tear-body" />
      <PackArt pack={pack} className="tear-top" />
    </div>
  );
}

export function PackReveal({ pack, card, onDone }: { pack: string; card: QuickballCardData; onDone: () => void }) {
  const { theme, big } = revealFor(card.card_category, card.ovr);
  const [step, setStep] = useState(big ? 0 : FINAL);
  // A big reveal tears the pack first; otherwise the card comes straight out of it.
  const [torn, setTorn] = useState(!big);
  useEffect(() => {
    if (torn) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setTorn(true), reduced ? 0 : TEAR_MS);
    return () => clearTimeout(timer);
  }, [torn]);
  const icon = card.card_category === "ICON";
  const emblem = icon ? ICON_EMBLEM : clubEmblem(card.club);
  const flag = flagUrl(card.country);

  useEffect(() => {
    playSound(step < FINAL ? "suspense" : big ? "fanfare" : "reveal");
  }, [step, big]);

  useEffect(() => {
    if (!torn || step >= FINAL) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setStep(reduced ? FINAL : step + 1), reduced ? 0 : STEP_MS[step]);
    return () => clearTimeout(timer);
  }, [step, torn]);

  return (
    <div className={`reveal reveal-${theme}${big ? " reveal-big" : ""}${step === FINAL ? " reveal-done" : ""}`} role="dialog" aria-modal="true" aria-label="Paket açılışı">
      <div className="reveal-fx" aria-hidden="true">
        {big && theme === "special" ? <div className="reveal-flash" /> : null}
        {big && step === FINAL
          ? Array.from({ length: 36 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)
          : null}
      </div>
      <div className="reveal-stage">
        {!torn ? (
          <div className="tear">
            <TearingPack pack={pack} />
          </div>
        ) : step === FINAL ? (
          big ? (
            <div className="reveal-card">
              <PlayerCard card={card} />
            </div>
          ) : (
            <div className="tear is-emerging">
              <div className="tear-card">
                <PlayerCard card={card} />
              </div>
              <TearingPack pack={pack} />
            </div>
          )
        ) : (
          <div className="reveal-clue" key={step}>
            {step === 1 ? (
              flag ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={flag} alt={card.country ?? ""} />
              ) : (
                <strong>{card.country ?? "?"}</strong>
              )
            ) : null}
            {step === 2 ? <strong>{card.positions_raw?.split(/[\s,·/]+/)[0] ?? "?"}</strong> : null}
            {step === 3 ? emblem ? <ClubEmblem emblem={emblem} title={icon ? "Icon" : (card.club ?? "")} /> : <strong>{card.club ?? "?"}</strong> : null}
          </div>
        )}
      </div>
      <Button variant={step === FINAL ? "primary" : "secondary"} className="reveal-button" autoFocus onClick={() => {
          if (step === FINAL) return onDone();
          setTorn(true);
          setStep(FINAL);
        }}>
        {step === FINAL ? "Devam" : "Geç"}
      </Button>
    </div>
  );
}
