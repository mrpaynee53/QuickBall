import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { GrantCoins } from "@/components/admin/GrantCoins";
import { isAdmin } from "@/server/modules/admin/admin-logic";
import { getCurrentUser } from "@/server/modules/auth/current-user";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.username, process.env.ADMIN_USERNAME)) notFound();
  return (
    <>
      <div className="page-head">
        <h1>Admin</h1>
        <p>Oyunculara coin ver.</p>
      </div>
      <section className="panel panel-narrow">
        <GrantCoins />
      </section>
    </>
  );
}
