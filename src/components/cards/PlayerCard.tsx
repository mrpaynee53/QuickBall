"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./player-card.css";
import portraits86 from "./portraits86.json";
const artById: Record<string, string> = portraits86;
import { ClubEmblem } from "./ClubEmblem";
import { PlayerAvatar } from "./PlayerAvatar";
import { clubEmblem, ICON_EMBLEM } from "./club-emblems";
import { flagUrl } from "./country-flags";
import type { QuickballCardData } from "./card-types";

export type { CardCategory, QuickballCardData } from "./card-types";

function getPrimaryAndAltPos(positionsRaw: string): { primary: string; secondary?: string } {
  const parts = positionsRaw
    .split(/[\s,/]+/)
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);
  return {
    primary: parts[0] || "ST",
    secondary: parts.slice(1).join(" · ") || undefined,
  };
}

/** Presentational only: renders what it is given, decides nothing about the game. */
export function PlayerCard({
  card,
  className = "",
  squad = false,
  onClick,
}: {
  card: QuickballCardData;
  className?: string;
  squad?: boolean;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { primary, secondary } = getPrimaryAndAltPos(
    card.shown_position ? [card.shown_position, ...card.positions_raw.split(" ").filter((p) => p !== card.shown_position)].join(" ") : card.positions_raw,
  );
  const avatar = artById[card.card_key] || card.avatar_url?.replace(/^\/public\//, "/");
  const showImage = Boolean(avatar) && failedUrl !== avatar;

  const flag = flagUrl(card.country);
  const plain = card.card_category === "BRONZE" || card.card_category === "SILVER";
  const isIcon = card.card_category === "ICON";
  const kitClub = isIcon ? ICON_EMBLEM : clubEmblem(card.club);
  const emblem = plain && !squad ? null : kitClub;

  // Tilt and holo light are written straight to CSS variables: no re-render per mouse move.
  function setTilt(rx: number, ry: number, hx: number, hy: number) {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--pc-rx", `${rx}deg`);
    el.style.setProperty("--pc-ry", `${ry}deg`);
    el.style.setProperty("--pc-hx", `${hx}%`);
    el.style.setProperty("--pc-hy", `${hy}%`);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt((0.5 - y) * 14, (x - 0.5) * 14, Math.round(x * 100), Math.round(y * 100));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }

  const badges = (<>
          {flag ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="pc-flag" src={flag} alt={card.country as string} title={card.country as string} loading="lazy" />
          ) : card.country ? (
            <div className="pc-chip" title={card.country}>
              {card.country}
            </div>
          ) : null}
          {squad && card.league && <span className="mini-league" title={card.league} aria-label={card.league}>{leagueCode(card.league)}</span>}
          {emblem ? (
            <ClubEmblem emblem={emblem} title={isIcon ? "Icon" : (card.club as string)} />
          ) : card.club ? (
            <div className="pc-chip" title={card.club}>
              {card.club}
            </div>
          ) : null}
  </>);
  const classes = [
    "pc",
    squad ? "qb-mini" : "",
    `pc--${card.card_category.toLowerCase()}`,
    card.is_holo ? "pc--holo" : "",
    onClick ? "pc--interactive" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={ref}
      className={classes}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerMove={squad ? undefined : onPointerMove}
      onPointerLeave={() => setTilt(0, 0, 50, 50)}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `${card.player_name}, ${card.ovr}` : undefined}
    >
      {card.is_holo && <div className="pc-holo-layer" aria-hidden="true" />}
      <div className="pc-inner-frame" aria-hidden="true" />
      {card.is_holo && <span className="pc-holo-badge">HOLO</span>}

      <div className="pc-top">
        <div className="pc-side">
          <span className="pc-ovr">{card.ovr}</span>
          <span className="pc-pos">{primary}</span>
          {!squad && secondary && <span className="pc-pos-alt">{secondary}</span>}
          {!squad && <div className="pc-divider" />}
          {squad ? <div className="mini-badges">{badges}</div> : badges}
        </div>

        <div className="pc-art">
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="pc-avatar"
              src={avatar as string}
              alt={card.player_name}
              loading="lazy"
              onError={() => setFailedUrl(avatar ?? null)}
            />
          ) : kitClub ? (
            <PlayerAvatar name={card.player_name} club={isIcon ? "ICON" : (card.club as string)} emblem={kitClub} />
          ) : (
            <svg className="pc-silhouette" viewBox="0 0 120 150" fill="currentColor" aria-hidden="true">
              <circle cx="60" cy="36" r="22" opacity="0.55" />
              <path d="M18 145 C20 96, 40 72, 60 72 C80 72, 100 96, 102 145 Z" opacity="0.45" />
            </svg>
          )}
        </div>
      </div>

      {squad ? <div className="mini-name" title={card.player_name}>{card.player_name.trim().split(/\s+/).pop()}</div> : <div className="pc-bottom">
        <div className="pc-name">{card.player_name}</div>
        <div className="pc-meta">
          {card.league ? (
            <span className="pc-league" title={card.league}>
              {card.league}
            </span>
          ) : null}
          <span className="pc-category">{card.card_category}</span>
        </div>
      </div>}
    </div>
  );
}

function leagueCode(league: string) {
  const names: Record<string, string> = {
    "premier league": "PL", "laliga ea sports": "LL", "la liga": "LL",
    "bundesliga": "BL", "serie a": "SA", "ligue 1": "L1", "süper lig": "SL",
    "major league soccer": "MLS", "eredivisie": "ED"
  };
  const words = league.trim().split(/\s+/);
  return names[league.toLowerCase()] ?? (words.length === 1 ? league.slice(0, 3) : words.slice(0, 3).map(w => w[0]).join("")).toUpperCase();
}
