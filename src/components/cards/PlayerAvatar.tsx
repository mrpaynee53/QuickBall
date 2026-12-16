import { useId } from "react";
import { kitPattern } from "./club-kits";
import type { Emblem } from "./club-emblems";

const BODY = "M10 150C12 108 24 92 42 86L50 82Q60 92 70 82L78 86C96 92 108 108 110 150Z";

/** Faceless figure in the club colours. Original artwork: no likeness of any real person. */
export function PlayerAvatar({ name, club, emblem }: { name: string; club: string; emblem: Emblem }) {
  const clip = useId();
  const { bg, fg } = emblem;
  const kit = emblem.kit ?? kitPattern(club);
  const words = name.split(/\s+/).filter(Boolean);
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : ""]
    .map((w) => Array.from(w ?? "")[0] ?? "")
    .join("")
    .toLocaleUpperCase("tr");

  return (
    <svg className="pc-silhouette" viewBox="0 0 120 150" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
      </defs>
      <path d="M50 62h20v26H50z" fill="#8d93a3" />
      <circle cx="60" cy="44" r="25" fill="#a7adbb" />
      <g clipPath={`url(#${clip})`}>
        <rect width="120" height="150" fill={bg} />
        {kit === "stripes" && [24, 48, 72, 96].map((x) => <rect key={x} x={x - 6} y="70" width="12" height="80" fill={fg} />)}
        {kit === "halves" && <rect x="60" y="70" width="60" height="80" fill={fg} />}
        {kit === "hoops" && [100, 124].map((y) => <rect key={y} y={y} width="120" height="11" fill={fg} />)}
        {kit === "sash" && <path d="M0 95L120 130V150L0 115Z" fill={fg} />}
      </g>
      <path d={BODY} fill="none" stroke="var(--pc-border)" strokeWidth="1.5" />
      <path d="M49 83Q60 94 71 83" fill="none" stroke={fg} strokeWidth="4" />
      <circle cx="60" cy="122" r="17" fill="#171a22" />
      <text x="60" y="127" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">
        {initials}
      </text>
    </svg>
  );
}
