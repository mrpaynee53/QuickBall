import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DraftBoard } from "@/components/draft/DraftBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getDraftState } from "@/server/modules/draft/service";

export const metadata: Metadata = { title: "FUT Draft" };
export const dynamic = "force-dynamic";

export default async function DraftPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const state = await getDraftState(user.id);
  return (
    <>
      {/* The board has its own title and back link, like the Team screen. */}
      {state.run?.formation ? null : (
        <div className="page-head">
          <h1>FUT Draft</h1>
          <p>Geçici bir kadro kur, 4 eleme maçı oyna.</p>
          <Link className="btn btn-secondary btn-small" href="/matches">‹ Maçlar</Link>
        </div>
      )}
      <DraftBoard state={state} />
    </>
  );
}
