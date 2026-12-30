"use client";

import { useEffect, useRef } from "react";
import { PlayerCard } from "./PlayerCard";
import type { QuickballCardData } from "./card-types";

/** Width the card is laid out at; player-card.css uses fixed pixel sizes, so small cards are scaled. */
const BASE_WIDTH = 220;

/** The collection card, shrunk to fit its container. */
export function CardThumb({ card, attributes }: { card: QuickballCardData; attributes?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => el.style.setProperty("--thumb-scale", String(el.clientWidth / BASE_WIDTH)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span className="card-thumb" ref={ref} aria-hidden="true">
      <span className="card-thumb-inner">
        <PlayerCard card={card} attributes={attributes} />
      </span>
    </span>
  );
}
