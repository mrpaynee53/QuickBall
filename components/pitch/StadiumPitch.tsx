// The big angled pitch used by the draft and the opponent team screen. Display only.
import type { ReactNode } from "react";
import { getFormation } from "@/server/modules/squad/formations";
import "./stadium-pitch.css";

/** Flat slot coordinates (0-100) to the angled pitch: the far end is narrower. */
export function onPitch(x: number, y: number): { x: number; y: number } {
  // The rows are pulled in a little so the cards at both ends stay inside the frame.
  return { x: 50 + (x - 50) * (0.82 + (0.18 * y) / 100), y: 6 + y * 0.89 };
}

export function StadiumPitch({ label, formation, lines, children }: {
  label: string;
  formation?: string;
  lines?: { key: string; value: number | null; x1: number; y1: number; x2: number; y2: number }[];
  children: ReactNode;
}) {
  return (
    <div className={`stadium${(getFormation(formation)?.rows.length ?? 0) >= 6 ? " is-compact" : ""}`} role="group" aria-label={label}>
      <svg className="stadium-grass" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="10,3 90,3 100,99 0,99" fill="#14432b" />
        {[1, 3, 5, 7].map((i) => {
          const a = 3 + i * 12;
          const b = a + 12;
          const left = (y: number) => 10 - (10 * (y - 3)) / 96;
          return <polygon key={i} points={`${left(a)},${a} ${100 - left(a)},${a} ${100 - left(b)},${b} ${left(b)},${b}`} fill="#175033" />;
        })}
        <g fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" vectorEffect="non-scaling-stroke">
          {[
            "10,3 90,3 100,99 0,99",
            "31,3 69,3 71,17 29,17",
            "22,99 26,81 74,81 78,99",
          ].map((p) => <polygon key={p} points={p} vectorEffect="non-scaling-stroke" />)}
          <line x1="5" y1="51" x2="95" y2="51" vectorEffect="non-scaling-stroke" />
          <ellipse cx="50" cy="51" rx="12" ry="8" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {lines ? (
        <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map((l) => {
            const a = onPitch(l.x1, l.y1);
            const b = onPitch(l.x2, l.y2);
            return <line key={l.key} className={`chem-${l.value ?? "none"}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
      ) : null}
      {formation ? <span className="stadium-formation" aria-hidden="true">{formation}</span> : null}
      {children}
    </div>
  );
}

/** Face-down placeholder card. */
export function CardBack() {
  return <span className="card-back" aria-hidden="true"><b>QB</b></span>;
}
