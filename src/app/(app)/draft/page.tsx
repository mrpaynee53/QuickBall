import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DraftAction } from "@/components/draft/DraftAction";
import { DRAFT_COINS, DRAFT_ROUNDS } from "@/server/modules/draft/draft-logic";
import { DraftBoard } from "@/components/draft/DraftBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getDraftState } from "@/server/modules/draft/service";

export const metadata: Metadata = { title: "Quick Draft" };
export const dynamic = "force-dynamic";

export default async function DraftPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const state = await getDraftState(user.id);
  if (state.run?.status === "ENDED" && state.lastMatchId) {
    return <section className="panel draft-summary">
      <p>QUICK DRAFT · {state.run.wins}/{DRAFT_ROUNDS} GALİBİYET</p>
      <h1>{state.run.wins === DRAFT_ROUNDS ? "Şampiyonsun!" : "Draft tamamlandı"}</h1>
      <DraftAction matchId={state.lastMatchId} reward={DRAFT_COINS[state.run.wins]} next={0} />
      <Link href={`/draft/match/${state.lastMatchId}`}>Son maçı izle</Link>
      <Link href="/matches">Maçlara dön</Link>
    </section>;
  }
  return (
    <>
      {/* The board has its own title and back link, like the Team screen. */}
      {state.run?.formation ? null : (
        <div className="page-head">
          <h1>Quick Draft</h1>
          <p>Geçici bir kadro kur, 4 eleme maçı oyna.</p>
          <Link className="btn btn-secondary btn-small" href="/matches">‹ Maçlar</Link>
        </div>
      )}
      <DraftBoard state={state} />
    </>
  );
}
