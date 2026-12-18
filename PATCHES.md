# Mevcut dosyalara yapılacak değişiklikler

Yeni dosyalar bu paketteki yollarla repoya kopyalanır. Aşağıdakiler MEVCUT dosyalardaki küçük eklemelerdir.

## 1. prisma/schema.prisma

`model User` içine, `squad Squad?` satırının altına ekle:

```prisma
  friendshipsSent     Friendship[] @relation("FriendshipRequester")
  friendshipsReceived Friendship[] @relation("FriendshipAddressee")
  matchesHome         Match[]      @relation("MatchHome")
  matchesAway         Match[]      @relation("MatchAway")
```

Dosyanın sonuna ekle:

```prisma
enum FriendshipStatus {
  PENDING
  ACCEPTED
}

/// Arkadaşlık isteği ve arkadaşlık tek satırdır. pairKey = iki kullanıcı id'sinin sıralanıp birleştirilmiş hali,
/// bu yüzden A->B ve B->A aynı satırdır ve ikisi aynı anda oluşamaz.
model Friendship {
  id          String           @id @default(cuid())
  requesterId String
  requester   User             @relation("FriendshipRequester", fields: [requesterId], references: [id], onDelete: Cascade)
  addresseeId String
  addressee   User             @relation("FriendshipAddressee", fields: [addresseeId], references: [id], onDelete: Cascade)
  pairKey     String           @unique
  status      FriendshipStatus @default(PENDING)
  createdAt   DateTime         @default(now())
  respondedAt DateTime?

  @@index([requesterId, status])
  @@index([addresseeId, status])
}

enum MatchStatus {
  INVITED
  DECLINED
  CANCELLED
  PLAYED
}

/// Arkadaş maçı. homeUser daveti gönderen, awayUser kabul eden taraftır. Kabul anında sunucu maçı oynatır;
/// seed + olay günlüğü + kadrolar saklanır, tarayıcı yalnızca günlüğü canlı yayın gibi oynatır.
model Match {
  id         String      @id @default(cuid())
  homeUserId String
  homeUser   User        @relation("MatchHome", fields: [homeUserId], references: [id], onDelete: Cascade)
  awayUserId String
  awayUser   User        @relation("MatchAway", fields: [awayUserId], references: [id], onDelete: Cascade)
  status     MatchStatus @default(INVITED)
  expiresAt  DateTime
  createdAt  DateTime    @default(now())
  playedAt   DateTime?
  seed       String?
  homeScore  Int?
  awayScore  Int?
  /// "home" | "away" | "draw"
  winner     String?
  lineups    Json?
  events     Json?
  stats      Json?

  @@index([homeUserId, status])
  @@index([awayUserId, status])
}
```

Migration dosyası hazır: `prisma/migrations/5_social_matches/migration.sql` (şemayla aynı yapıyı kurar).

## 2. src/components/ui/Icon.tsx

`PATHS` nesnesine ekle:

```ts
  social: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a2.5 2.5 0 100-5M17 14c2.5 0 4 2 4 5",
```

## 3. src/components/shell/nav-items.ts

`matches` satırının altına ekle:

```ts
  { href: "/social", label: "Sosyal", icon: "social" },
```

## 4. src/app/globals.css

`.bottom-nav` kuralında `grid-template-columns: repeat(6, 1fr)` değerini `repeat(7, 1fr)` yap.
Dar telefonda "Koleksiyon" sığmazsa `polish.css` sonuna ekle:

```css
@media (max-width: 400px) { .bottom-nav a { font-size: 0.62rem; } }
```

## 5. Mevcut maç dosyaları

`src/app/(app)/matches/page.tsx` paketteki sürümle DEĞİŞİR (placeholder gidiyor).
Daha önce eklediğin başka bir maç servisi/route/sayfa varsa (ben yalnızca `src/engine/match/*` dosyalarını gördüm),
yollar çakışmasın diye bana göster.
