"use client";

import React, { useState } from "react";

export type CardCategory =
  | "BRONZE"
  | "SILVER"
  | "GOLD"
  | "TOTW"
  | "THUNDERSTRUCK"
  | "UCL"
  | "ICON";

export interface QuickballCardData {
  card_key: string;
  player_name: string;
  card_category: CardCategory;
  is_holo: boolean;
  ovr: number;
  positions_raw: string;
  country: string;
  club: string;
  league: string;
  avatar_url?: string | null;
}

interface ThemeConfig {
  bg: string;
  border: string;
  accent: string;
  text: string;
  subtext: string;
  badgeBg: string;
  glow: string;
}

const CATEGORY_THEMES: Record<CardCategory, ThemeConfig> = {
  BRONZE: {
    bg: "linear-gradient(155deg, #3a2112 0%, #8c583a 52%, #2c170b 100%)",
    border: "#b87333",
    accent: "#d99b66",
    text: "#fff3e6",
    subtext: "#e6c5a8",
    badgeBg: "rgba(58, 33, 18, 0.85)",
    glow: "rgba(184, 115, 51, 0.25)",
  },
  SILVER: {
    bg: "linear-gradient(155deg, #273038 0%, #8e9eab 52%, #2c353d 100%)",
    border: "#cfd8dc",
    accent: "#eceff1",
    text: "#ffffff",
    subtext: "#cfd8dc",
    badgeBg: "rgba(39, 48, 56, 0.85)",
    glow: "rgba(207, 216, 220, 0.25)",
  },
  GOLD: {
    bg: "linear-gradient(155deg, #4d3605 0%, #d4af37 50%, #634607 100%)",
    border: "#ffd700",
    accent: "#ffe57f",
    text: "#fffbeb",
    subtext: "#fce588",
    badgeBg: "rgba(77, 54, 5, 0.85)",
    glow: "rgba(255, 215, 0, 0.32)",
  },
  TOTW: {
    bg: "linear-gradient(160deg, #0d0f14 0%, #1d212b 55%, #3b2b08 100%)",
    border: "#f5b041",
    accent: "#ffd54f",
    text: "#ffd54f",
    subtext: "#e0e0e0",
    badgeBg: "rgba(13, 15, 20, 0.9)",
    glow: "rgba(245, 176, 65, 0.35)",
  },
  THUNDERSTRUCK: {
    bg: "linear-gradient(155deg, #0c0524 0%, #2b135c 52%, #081e38 100%)",
    border: "#00e5ff",
    accent: "#b388ff",
    text: "#e0f7fa",
    subtext: "#b388ff",
    badgeBg: "rgba(12, 5, 36, 0.88)",
    glow: "rgba(0, 229, 255, 0.38)",
  },
  UCL: {
    bg: "linear-gradient(155deg, #040b24 0%, #0d2b6b 52%, #06143a 100%)",
    border: "#4fc3f7",
    accent: "#81d4fa",
    text: "#ffffff",
    subtext: "#90caf9",
    badgeBg: "rgba(4, 11, 36, 0.88)",
    glow: "rgba(79, 195, 247, 0.35)",
  },
  ICON: {
    bg: "linear-gradient(155deg, #faf6ee 0%, #e5d8be 52%, #c9b58e 100%)",
    border: "#c59b27",
    accent: "#9e7716",
    text: "#241b09",
    subtext: "#5c4619",
    badgeBg: "rgba(250, 246, 238, 0.9)",
    glow: "rgba(197, 155, 39, 0.38)",
  },
};

function getPrimaryAndAltPos(positionsRaw: string): {
  primary: string;
  secondary?: string;
} {
  const parts = positionsRaw
    .split(/[\s,/]+/)
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);

  return {
    primary: parts[0] || "ST",
    secondary: parts.slice(1).join(" · ") || undefined,
  };
}

export function PlayerCard({
  card,
  className = "",
  onClick,
}: {
  card: QuickballCardData;
  className?: string;
  onClick?: () => void;
}) {
  const theme = CATEGORY_THEMES[card.card_category] ?? CATEGORY_THEMES.BRONZE;
  const { primary, secondary } = getPrimaryAndAltPos(card.positions_raw);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hx: 50, hy: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 14,
      hx: Math.round(x * 100),
      hy: Math.round(y * 100),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, hx: 50, hy: 50 });
  };

  return (
    <div
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      style={{
        background: theme.bg,
        borderColor: theme.border,
        color: theme.text,
        boxShadow: card.is_holo
          ? `0 12px 28px ${theme.glow}, 0 0 16px rgba(255, 255, 255, 0.22)`
          : `0 10px 22px ${theme.glow}`,
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className={`group relative aspect-[3/4.2] w-full max-w-[260px] select-none overflow-hidden rounded-2xl border-2 transition-transform duration-150 ease-out ${
        onClick ? "cursor-pointer" : ""
      } ${className}`}
    >
      {/* Holo Prizmatik Katman */}
      {card.is_holo && (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${tilt.hx}% ${tilt.hy}%, rgba(255,255,255,0.42), rgba(0,229,255,0.18) 28%, rgba(255,64,129,0.16) 52%, transparent 75%)`,
          }}
          className="pointer-events-none absolute inset-0 z-20 mix-blend-screen transition-opacity duration-200"
        />
      )}

      {/* İç Çerçeve Çizgisi */}
      <div
        style={{ borderColor: `${theme.border}66` }}
        className="pointer-events-none absolute inset-1.5 z-10 rounded-xl border"
      />

      {/* HOLO Rozeti */}
      {card.is_holo && (
        <span className="absolute right-2.5 top-2.5 z-30 rounded-full border border-white/50 bg-black/60 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-cyan-200 backdrop-blur-sm">
          HOLO
        </span>
      )}

      {/* Üst Kısım: Sol OVR & Pozisyon + Sağ Oyuncu Alanı */}
      <div className="relative z-10 flex h-[68%] px-3.5 pt-3.5">
        {/* Sol Bilgi Sütunu */}
        <div className="flex w-[32%] flex-col items-center pt-0.5">
          <span className="text-3xl font-black leading-none tracking-tight">
            {card.ovr}
          </span>
          <span className="mt-1 text-xs font-extrabold tracking-wide">
            {primary}
          </span>
          {secondary && (
            <span
              style={{ color: theme.subtext }}
              className="mt-0.5 text-center text-[9px] font-semibold leading-tight"
            >
              {secondary}
            </span>
          )}

          <div
            style={{ backgroundColor: `${theme.border}55` }}
            className="my-2 h-[1px] w-7"
          />

          <div
            style={{ backgroundColor: theme.badgeBg, borderColor: `${theme.border}55` }}
            className="w-full truncate rounded border px-1.5 py-0.5 text-center text-[9px] font-bold uppercase"
            title={card.country}
          >
            {card.country}
          </div>

          <div
            style={{ backgroundColor: theme.badgeBg, borderColor: `${theme.border}55` }}
            className="mt-1.5 w-full truncate rounded border px-1.5 py-0.5 text-center text-[9px] font-bold uppercase"
            title={card.club}
          >
            {card.club}
          </div>
        </div>

        {/* Sağ Oyuncu Görseli / Silüet */}
        <div className="relative flex w-[68%] items-end justify-center overflow-hidden">
          {card.avatar_url ? (
            <img
              src={card.avatar_url}
              alt={card.player_name}
              loading="lazy"
              className="h-[94%] w-full object-contain object-bottom drop-shadow-md transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <svg
              viewBox="0 0 120 150"
              className="h-[86%] w-auto opacity-85"
              fill="currentColor"
              aria-hidden="true"
            >
              <circle cx="60" cy="36" r="22" opacity="0.55" />
              <path
                d="M18 145 C20 96, 40 72, 60 72 C80 72, 100 96, 102 145 Z"
                opacity="0.45"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Alt İsim Plakası ve Kategori/Lig Şeridi */}
      <div
        style={{
          backgroundColor: theme.badgeBg,
          borderTopColor: `${theme.border}88`,
        }}
        className="relative z-10 flex h-[32%] flex-col justify-center border-t px-3 text-center backdrop-blur-[2px]"
      >
        <div className="truncate text-sm font-black uppercase tracking-wide">
          {card.player_name}
        </div>

        <div
          style={{ color: theme.subtext }}
          className="mt-1 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider"
        >
          <span className="truncate" title={card.league}>
            {card.league}
          </span>
          <span
            style={{ color: theme.accent }}
            className="shrink-0 font-extrabold"
          >
            {card.card_category}
          </span>
        </div>
      </div>
    </div>
  );
}
