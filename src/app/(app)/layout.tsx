import { NewYearGift } from "@/components/dashboard/NewYearGift";
import { giftRows } from "@/server/modules/packs/new-year";
import { prisma } from "@/server/db/client";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { LiveMatchBanner } from "@/components/matches/LiveMatchBanner";
import { LiveMatchWatcher } from "@/components/matches/LiveMatchWatcher";
import { SideDock } from "@/components/dock/SideDock";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.clubName) redirect("/club");

  const sources = giftRows(user.id, Date.now()).map(row => row.source);
  const received = sources.length
    ? await prisma.unopenedPack.count({ where: { userId: user.id, source: { in: sources } } })
    : 0;

  return (
    <div className="shell">
      <Sidebar />
      <div className="shell-main">
        <TopBar displayName={user.displayName} coins={user.coins} />
        <main className="content">
          <LiveMatchBanner />
          {children}
        </main>
      </div>
      <LiveMatchWatcher />
      <SideDock />
      {sources.length > 0 && (
        <NewYearGift key={user.id} userId={user.id} claimed={received === sources.length} />
      )}
    </div>
  );
}
