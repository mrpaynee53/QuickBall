import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { LiveMatchWatcher } from "@/components/matches/LiveMatchWatcher";
import { SideDock } from "@/components/dock/SideDock";
import { BottomNav } from "@/components/shell/BottomNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.clubName) redirect("/club");

  return (
    <div className="shell">
      <Sidebar />
      <div className="shell-main">
        <TopBar displayName={user.displayName} coins={user.coins} />
        <main className="content">{children}</main>
      </div>
      <BottomNav />
      <LiveMatchWatcher />
      <SideDock />
    </div>
  );
}
