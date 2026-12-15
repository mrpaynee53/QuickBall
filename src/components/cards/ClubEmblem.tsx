import { SYMBOLS, type Emblem } from "./club-emblems";

export function ClubEmblem({ emblem, title }: { emblem: Emblem; title: string }) {
  return (
    <svg className="pc-emblem" viewBox="0 0 48 52" role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M4 4h40v24c0 12-10 18-20 22C14 46 4 40 4 28z" fill={emblem.bg} stroke={emblem.fg} strokeWidth="2.5" />
      {emblem.symbol ? (
        <path d={SYMBOLS[emblem.symbol]} fill={emblem.fg} fillRule="evenodd" />
      ) : (
        <text x="24" y="30" textAnchor="middle" fontSize="13" fontWeight="800" fill={emblem.fg}>
          {emblem.initials}
        </text>
      )}
    </svg>
  );
}
