import { CRESTS } from "@/lib/club";

export function ClubBadge({ logo, size = 48 }: { logo: string | null; size?: number }) {
  const crest = logo?.startsWith("preset:") ? CRESTS[logo.slice(7)] : null;
  if (!crest) {
    // eslint-disable-next-line @next/next/no-img-element
    return logo ? <img className="club-badge" src={logo} alt="" width={size} height={size} /> : null;
  }
  return (
    <svg className="club-badge" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 2l20 6v18c0 11-9 17-20 20C13 43 4 37 4 26V8z" fill={crest.bg} stroke={crest.fg} strokeWidth="2" />
      <path d={crest.d} transform="translate(10 9) scale(1.17)" fill={crest.fg} fillRule="evenodd" />
    </svg>
  );
}
