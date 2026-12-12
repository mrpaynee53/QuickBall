import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { ProfileForm } from "@/components/profile/ProfileForm";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const joined = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "UTC" }).format(user.createdAt);

  return (
    <>
      <div className="page-head">
        <h1>Profil</h1>
        <p>Hesap bilgilerin.</p>
      </div>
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
          <h2>Görünen ad</h2>
        </div>
        <ProfileForm initialDisplayName={user.displayName} />
      </section>
    </>
  );
}
