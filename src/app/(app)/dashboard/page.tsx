import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/modules/auth/current-user";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const cards = user ? await prisma.userCard.count({ where: { ownerId: user.id } }) : 0;
  const tiles = [
    { href: "/packs", title: "Paket aç", text: "Gold, özel ve Icon paketleri" },
    { href: "/collection", title: "Koleksiyon", text: `${cards} kart` },
    { href: "/team", title: "Takımım", text: "İlk 11'ini kur" },
  ];

  return (
    <>
      <section className="hero">
        <h1>Hoş geldin, {user?.displayName}</h1>
        <p>Paket aç, yeni kartlar kazan, takımını güçlendir.</p>
        <Link href="/packs" className="btn btn-primary">
          Paketlere git
        </Link>
      </section>
      <div className="grid">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="panel tile">
            <h2>{t.title}</h2>
            <p>{t.text}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
