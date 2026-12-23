import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { GrantCoins } from "@/components/admin/GrantCoins";
import { prisma } from "@/server/db/client";
import { isAdmin } from "@/server/modules/admin/admin-logic";
import { getCurrentUser } from "@/server/modules/auth/current-user";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.username, process.env.ADMIN_USERNAME)) notFound();
  const feedback = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, message: true, createdAt: true, user: { select: { username: true } } },
  });
  const date = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });
  return (
    <>
      <div className="page-head">
        <h1>Admin</h1>
        <p>Coin ver ve geri bildirimleri oku.</p>
      </div>
      <section className="panel panel-narrow">
        <GrantCoins />
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>Geri bildirimler</h2>
          <span className="badge">{feedback.length}</span>
        </div>
        {feedback.length === 0 ? (
          <p>Henüz mesaj yok.</p>
        ) : (
          <ul className="feedback-list">
            {feedback.map((item) => (
              <li key={item.id}>
                <small>@{item.user.username} · {date.format(item.createdAt)}</small>
                <p>{item.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
