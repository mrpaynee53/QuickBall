/** Original QuickBall foil packs, drawn in SVG (no image files). Same foil pouch, one colourway and print per pack. */

import { useId } from "react";

type Style = { label: string; foil: string[]; ink: string; trim: [string, string]; print: string; accent: string };

const STYLES: Record<string, Style> = {
  GOLD: { label: "GOLD", foil: ["#7a5412", "#e9c86a", "#fdf0bd", "#c9992f", "#f3da8b", "#8c6218"], ink: "#2e1f03", trim: ["#fff7d1", "#9a6c15"], print: "#fff8da", accent: "#6e4b0a" },
  SPECIAL: { label: "SPECIAL", foil: ["#07060f", "#1d0f3d", "#3b1a6e", "#130a2a", "#24104a", "#05040c"], ink: "#ffffff", trim: ["#ffb26b", "#e0318c"], print: "#8d5cff", accent: "#ff5c9d" },
  ICONS: { label: "ICONS", foil: ["#8d8a84", "#e9e6de", "#ffffff", "#c7c2b6", "#f4f1e9", "#8b867a"], ink: "#14182b", trim: ["#f0d58a", "#8f6a1f"], print: "#ffffff", accent: "#8f6a1f" },
};

// Pinked edges of the two heat seals.
const TOP = Array.from({ length: 27 }, (_, i) => `L${23 + i * 6} 10 L${26 + i * 6} 6`).join(" ");
const BOTTOM = Array.from({ length: 27 }, (_, i) => `L${177 - i * 6} 290 L${174 - i * 6} 294`).join(" ");
// The sides pinch in under each seal, like a filled pouch.
const POUCH = `M20 6 ${TOP} L182 10 L182 30 Q176 40 184 56 Q188 150 184 244 Q176 260 182 270 L182 290 ${BOTTOM} L18 290 L18 270 Q24 260 16 244 Q12 150 16 56 Q24 40 18 30 L18 10 Z`;
// Traced from the QuickBall logo.
const LOGO =
  "M790 177 L798 178 L787 179 L795 189 L791 188 L861 269 L856 293 L870 294 L856 295 L903 293 L911 299 L909 295 L1103 293 L1016 295 L1102 295 L1131 326 L1129 331 L1127 328 L1111 412 L1084 433 L1060 441 L945 441 L957 439 L946 438 L954 389 L802 503 L748 732 L757 748 L832 832 L1058 833 L1086 814 L1179 734 L1216 556 L1162 496 L1225 444 L1262 277 L1172 177 Z M918 552 L1057 552 L1083 582 L1060 684 L1023 718 L879 716 Z M453 178 L356 262 L355 259 L343 278 L342 274 L312 411 L307 417 L296 477 L288 496 L286 518 L240 696 L234 736 L319 832 L581 832 L607 808 L633 833 L782 831 L697 736 L811 276 L721 177 L458 177 L462 178 L449 184 Z M642 295 L670 323 L671 333 L599 622 L557 572 L547 573 L469 642 L526 708 L527 715 L402 717 L370 685 L368 676 L381 636 L387 597 L397 569 L403 529 L454 323 L472 305 L491 295 L486 293 Z M855 295 L903 295 L969 337 L817 455 Z";
const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';

export function PackArt({ pack, className }: { pack: string; className?: string }) {
  const style = STYLES[pack] ?? STYLES.GOLD;
  const key = `pack-${style.label.toLowerCase()}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const url = (name: string) => `url(#${key}-${name})`;
  return (
    <svg className={className} viewBox="0 0 200 300" role="img" aria-label={`QuickBall ${style.label} paketi`}>
      <defs>
        <linearGradient id={`${key}-foil`} x1="0" y1="0" x2="1" y2="0.75">
          {style.foil.map((c, i) => (
            <stop key={i} offset={i / (style.foil.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={`${key}-trim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={style.trim[0]} />
          <stop offset="1" stopColor={style.trim[1]} />
        </linearGradient>
        <linearGradient id={`${key}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.55" />
          <stop offset="0.07" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.18" stopColor="#000" stopOpacity="0" />
          <stop offset="0.82" stopColor="#000" stopOpacity="0" />
          <stop offset="0.94" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`${key}-sheen`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0.28" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="0.46" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.66" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.72" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.78" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* Ribs pressed into the heat seals. */}
        <pattern id={`${key}-ribs`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="2" height="4" fill="#fff" opacity="0.22" />
          <rect x="2" width="2" height="4" fill="#000" opacity="0.28" />
        </pattern>
        <clipPath id={`${key}-clip`}>
          <path d={POUCH} />
        </clipPath>
      </defs>

      <g clipPath={url("clip")}>
        <rect width="200" height="300" fill={url("foil")} />

        {/* Printed background: rows of slanted double chevrons, fading towards the middle. */}
        <g fill={style.print} transform="skewX(-14)">
          {Array.from({ length: 9 }, (_, row) =>
            Array.from({ length: 7 }, (_, col) => (
              <path key={`${row}-${col}`} d={`M${col * 44 + (row % 2) * 22} ${row * 34 + 24} h9 l11 12 l-11 12 h-9 l11 -12 z m14 0 h5 l11 12 l-11 12 h-5 l11 -12 z`} opacity={0.06 + Math.abs(row - 4) * 0.035} />
            )),
          )}
        </g>

        {/* The QuickBall logo, printed in the pack's own colours. */}
        <path d={LOGO} fillRule="evenodd" fill="#000" opacity="0.35" transform="translate(0 4) translate(100 138) scale(0.11) translate(-748.5 -505)" />
        <path d={LOGO} fillRule="evenodd" fill={style.ink} stroke={url("trim")} strokeWidth="14" strokeLinejoin="round" paintOrder="stroke" transform="translate(100 138) scale(0.11) translate(-748.5 -505)" />

        {/* Name plate. */}
        <g textAnchor="middle" fontFamily={FONT} fontStyle="italic" fontWeight="800" fill={style.ink}>
          <text x="100" y="231" fontSize="26" textLength="124" lengthAdjust="spacingAndGlyphs">QUICKBALL</text>
          <path d="M44 240 H156 L150 258 H38 Z" fill={url("trim")} />
          <text x="98" y="254" fontSize="14" letterSpacing="5" fill="#14100a">{style.label}</text>
          {/* Side band. */}
          <text transform="translate(29 150) rotate(-90)" fontSize="9" letterSpacing="4" opacity="0.65">QUICKBALL · {style.label}</text>
        </g>

        <rect width="200" height="300" fill={url("body")} />
        <rect width="200" height="300" fill={url("sheen")} />
        {[6, 264].map((y) => (
          <g key={y}>
            <rect y={y} width="200" height="30" fill={url("ribs")} />
            <path d={`M0 ${y === 6 ? 36 : 264} H200`} stroke="#000" strokeOpacity="0.4" strokeWidth="2" />
            <path d={`M0 ${y === 6 ? 38 : 262} H200`} stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
          </g>
        ))}
      </g>
    </svg>
  );
}
