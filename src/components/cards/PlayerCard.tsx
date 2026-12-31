"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./player-card.css";
import portraits86 from "./portraits86.json";
import promoPortraits from "./promo-portraits.json";
const artById: Record<string, string> = { ...portraits86, ...promoPortraits };
import { ClubEmblem, LeagueEmblem } from "./ClubEmblem";
import { PlayerAvatar } from "./PlayerAvatar";
import { isIconCard } from "../../lib/icon-card.ts";
import { clubEmblem, ICON_EMBLEM } from "./club-emblems";
import { flagUrl } from "./country-flags";
import type { QuickballCardData } from "./card-types";

export type { CardCategory, QuickballCardData } from "./card-types";

const promoLabels: Partial<Record<QuickballCardData["card_category"], string>> = {
  WINTER: "Winter", SCREAM: "Scream", HALL: "Hall", UNLEASHED: "Unleashed",
};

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
  attributes = !squad && card.card_category === "GOLD" ? card.attributes : undefined,
  onClick,
}: {
  card: QuickballCardData;
  className?: string;
  squad?: boolean;
  attributes?: string;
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
  const isIcon = isIconCard(card);
  const series = promoLabels[card.card_category];
  const emblem = isIcon ? ICON_EMBLEM : clubEmblem(card.club);
  const kitClub = emblem ?? (series ? { ...ICON_EMBLEM, bg: "var(--pc-bg-kit)", fg: "var(--rim)", kit: "sash" as const } : null);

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
          {card.league && <LeagueEmblem title={card.league} />}
          {emblem ? (
            <ClubEmblem emblem={emblem} title={isIcon ? "Icon" : (card.club as string)} />
          ) : card.club ? (
            <div className="pc-chip" title={card.club}>
              {card.club}
            </div>
          ) : null}
  </>);
  const showStats = !squad && !!attributes;
  const keeper = attributes?.startsWith("K");
  const values = attributes?.replace(/^K/, "").match(/\d\d/g) ?? [];
  const labels = keeper ? ["DIV","HAN","KIC","REF","SPD","POS"] : ["PAC","SHO","PAS","DRI","DEF","PHY"];
  const fullName = card.player_name.replace(/arrow_drop_(up|down)/g, "").trim();
  const parts = fullName.split(/\s+/);
  const last = parts.at(-1) ?? fullName;
  const name = squad ? last : fullName.length <= 16 ? fullName : parts.slice(-2).join(" ").length <= 15 ? parts.slice(-2).join(" ") : last;
  const size = Math.max(6, Math.min(squad ? 13.5 : 14.5, (series || isIcon || card.card_category === "HERO" ? 119 : 154) / Math.max(1,name.length)));
  const classes = [
    "pc classic",
    showStats ? "classic-stats" : "",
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
      <svg className="classic-rim" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
        <path d="M1 14L10 4Q50 -2 90 4L99 14V123Q99 129 93 130L50 139L7 130Q1 129 1 123Z" fill="none" stroke="var(--rim)" strokeWidth="2"/>
        <path d="M3 15L11 6Q50 0 89 6L97 15V122Q97 126 92 128L50 136.5L8 128Q3 126 3 122Z" fill="none" stroke="currentColor" opacity=".38" strokeWidth=".5"/>
      </svg>
      <div className="classic-top">
        <div className="classic-id">
          <span>{card.ovr}</span>
          <b>{primary}</b>
          {!squad && <small>{series ?? (card.card_category === "THUNDERSTRUCK" ? "THUNDER" : card.card_category)}</small>}
          {secondary && !squad && <em title={secondary}>{secondary}</em>}
        </div>
        <div className="classic-face">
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
            <PlayerAvatar name={card.player_name} club={isIcon ? "ICON" : (card.club ?? card.card_category)} emblem={kitClub} />
          ) : (
            <svg className="pc-silhouette" viewBox="0 0 120 150" fill="currentColor" aria-hidden="true">
              <circle cx="60" cy="36" r="22" opacity="0.55" />
              <path d="M18 145 C20 96, 40 72, 60 72 C80 72, 100 96, 102 145 Z" opacity="0.45" />
            </svg>
          )}
        </div>
      </div>

      <div className="classic-base">
        <div className="classic-name" style={{fontSize: size + "cqw"}} title={fullName}>{name}</div>
        {showStats && <div className="classic-six">
          {labels.map((label,i) => <span key={label}>{label}<b>{Number(values[i])}</b></span>)}
        </div>}
        {showStats && card.power != null && <span style={{font:"700 6.2cqw/1 var(--font-head)"}}>GÜÇ {card.power}{card.estimated ? " · TAHMİNİ" : ""}</span>}
        <div className="classic-marks">{badges}</div>
      </div>
      {card.is_holo && <><div className="pc-holo-layer" aria-hidden="true" /><b className="classic-holo">HOLO</b></>}
    </div>
  );
}
