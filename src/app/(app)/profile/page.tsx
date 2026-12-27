import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { ClubBadge } from "@/components/club/ClubBadge";
import { ClubForm } from "@/components/club/ClubForm";
import { KitForm } from "@/components/club/KitForm";
import { matchKits } from "@/lib/kit";
import { prisma } from "@/server/db/client";
import { ProfileForm } from "@/components/profile/ProfileForm";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const kit = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { homeKit: true, awayKit: true } });
  const colours = { home: matchKits(kit.homeKit, null).home, away: kit.awayKit ?? matchKits(null, null).away };

  const joined = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "UTC" }).format(user.createdAt);

  return (
    <>
      <div className="page-head">
        <h1>Profil</h1>
        <p>Hesap bilgilerin.</p>
      </div>
      <div className="club-settings">
      <section className="panel">
        <dl className="profile-list">
          <div>
            <dt>Kullanıcı adı</dt>
            <dd>{user.username}</dd>
          </div>
          <div>
            <dt>Katılma tarihi</dt>
            <dd>{joined}</dd>
          </div>
        </dl>
      </section>
      <section className="panel panel-narrow">
        <div className="panel-head">
          <h2>Kulübüm</h2>
          <ClubBadge logo={user.clubLogo} />
        </div>
        <ClubForm initialName={user.clubName ?? ""} initialLogo={user.clubLogo} submitLabel="Kulübü kaydet" />
      </section>
      <section className="panel panel-narrow">
        <div className="panel-head">
          <h2>Formalar</h2>
        </div>
        <KitForm homeKit={colours.home} awayKit={colours.away} />
      </section>
      <section className="panel panel-narrow">
        <div className="panel-head">
          <h2>Görünen ad</h2>
        </div>
        <ProfileForm initialDisplayName={user.displayName} />
      </section>
      </div>
    </>
  );
}
