import { ClubEmblem } from "@/components/cards/ClubEmblem";
import { clubEmblem, ICON_EMBLEM } from "@/components/cards/club-emblems";
import "./campaign.css";

/** The original QUICKBALL emblem of a bot team. */
export function BotEmblem({ club, big = false }: { club: string; big?: boolean }) {
  const emblem = club === "ICON" ? ICON_EMBLEM : clubEmblem(club);
  return <span className={`campaign-emblem${big ? " is-big" : ""}`}>{emblem ? <ClubEmblem emblem={emblem} title={club === "ICON" ? "Icon" : club} /> : null}</span>;
}
