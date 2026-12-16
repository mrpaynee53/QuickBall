import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClubForm } from "@/components/club/ClubForm";
import { getCurrentUser } from "@/server/modules/auth/current-user";

export const metadata: Metadata = { title: "Kulübünü kur" };

export default async function ClubSetupPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.clubName) redirect("/dashboard");
  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-title">
          <h1>Kulübünü kur</h1>
          <p>Takımına bir ad ver ve logosunu seç.</p>
        </div>
        <div className="panel">
          <ClubForm submitLabel="Kulübü kur" next="/dashboard" />
        </div>
      </div>
    </main>
  );
}
