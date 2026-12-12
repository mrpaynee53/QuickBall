# QUICKBALL — UI_DESIGN.md

## 1. Projenin Görsel Kimliği

QUICKBALL, premium futbol kartı toplama ve yönetme oyunu deneyimi sunmalıdır.

Tasarımın temel hedefi:

**Premium Ultimate Team deneyimi + modern futbol oyunu arayüzü + özgün QUICKBALL kimliği.**

Arayüz amatör, basit bir yönetim paneli veya sıradan web sitesi gibi görünmemelidir.

Görsel kalite, tutarlılık ve kullanıcı deneyimi önceliklidir.

ÖNEMLİ:
- EA Sports veya FIFA markalarını, logolarını ve lisanslı görsellerini kopyalama.
- QUICKBALL'a özgü tasarım dili oluştur.
- Hazır ve sıradan HTML bileşenleriyle yetinme.
- Her sayfada aynı tasarım sistemini kullan.

## 2. Renk Paleti

Ana tema koyu ve premium olmalıdır.

| Kullanım | Renk |
|---|---|
| Ana arka plan | #101216 |
| İkincil arka plan | #181C22 |
| Kart ve panel | #202630 |
| Kenarlık | #303844 |
| Ana metin | #F5F6F8 |
| İkincil metin | #9AA4B2 |
| Altın vurgu | #D6B15E |
| Pozitif durum | #55C98A |
| Hata / olumsuz durum | #E45B64 |

Renkler rastgele kullanılmamalıdır. Her rengin belirli bir amacı olmalıdır.

Altın rengi premium içeriklerde, ödüllerde ve özel kartlarda kullanılmalıdır.

Yeşil olumlu işlemleri, kırmızı ise hata ve olumsuz durumları göstermelidir.

## 3. Genel Arayüz Tasarımı

### Masaüstü

- Sol tarafta sabit veya kontrollü açılır navigasyon menüsü.
- Üst bölümde oyuncu profili, coin bakiyesi ve bildirimler.
- Ana içerik alanında düzenli ve dengeli kartlar.
- Gereksiz boşluklardan kaçınılmalı.
- Ekran alanı verimli kullanılmalı.

### Mobil

- Tam responsive tasarım.
- Mobilde kullanılabilir alt navigasyon veya uygun menü sistemi.
- Kartlar ve butonlar dokunmatik kullanıma uygun olmalı.
- Yatay taşma kesinlikle olmamalı.
- Menü ve modal pencereler mobil ekrana uyarlanmalı.
- Masaüstü tasarımını küçültmekle yetinilmemeli; mobil deneyim ayrıca düşünülmeli.

### Tipografi

- Modern, okunaklı sans-serif font kullanılmalı.
- Başlık, açıklama ve sayı hiyerarşisi belirgin olmalı.
- OVR, coin miktarı ve önemli istatistikler kolay okunmalı.
- Gereksiz büyük yazılar kullanılmamalı.

## 4. Navigasyon

Ana menü:

1. Dashboard
2. Team
3. Market
4. Packs
5. Collection
6. Matches

Navigasyon her sayfada tutarlı olmalıdır.

Aktif sayfa belirgin şekilde gösterilmelidir.

## 5. Dashboard

Dashboard, oyuncunun oyuna girdiğinde gördüğü ana ekrandır.

İçermesi gereken bölümler:

- Coin bakiyesi
- Saatlik Claim
- 12 saatlik Bulk Claim
- Günlük görevler
- Son kazanılan kartlar
- Takım özeti
- Son maçlar
- Arkadaş davetleri
- Hızlı erişim alanları

Bütün içerikler tek bir uzun ve karmaşık sütuna yerleştirilmemelidir.

Önemli bilgiler ilk ekranda kolayca görülebilmelidir.

## 6. Futbol Kartı Tasarım Sistemi

Kartlar QUICKBALL'un en önemli görsel unsurudur.

Kart tasarımları yüksek kaliteli, detaylı ve birbirinden ayırt edilebilir olmalıdır.

Kart kategorileri:

- Gold
- Silver
- Bronze
- Icon
- Hero
- TOTY
- TOTS
- Ultimate ve diğer özel promosyon kartları

Her kategori kendine özgü:
- Arka plan
- Çerçeve
- Renk paleti
- Desen
- Işık ve gölge efektleri
- Görsel detaylar

kullanmalıdır.

### Kartların teknik yapısı

Kart sistemi modüler oluşturulmalıdır.

Kartın görsel tasarımı ile oyuncu verileri birbirinden ayrılmalıdır.

Oyuncu bilgileri:
- Oyuncu fotoğrafı
- Oyuncu adı
- OVR
- Pozisyon
- Ülke
- Kulüp
- Lig
- İstatistikler

Kart şablonuna otomatik yerleştirilmelidir.

### Kart görselleri

Kart tasarımları QUICKBALL'a özgü olmalıdır.

Kart şablonları ve özel kart görselleri yapay zekâ desteğiyle üretilebilir.

Ancak her oyuncu kartını sıfırdan ayrı ayrı tasarlamak yerine tekrar kullanılabilir şablonlar oluşturulmalıdır.

Hedef en az 10.000 kart versiyonunu destekleyen bir sistemdir.

Görseller yüksek çözünürlüklü, tutarlı ve profesyonel olmalıdır.

### Kart animasyonları

- Hover durumunda hafif büyüme.
- Premium kartlarda kontrollü parlama.
- Kart seçildiğinde belirgin görsel geri bildirim.
- Paket açılışında özel animasyon.
- Animasyonlar performansı düşürmemeli.

## 7. Collection

Kart koleksiyonu sayfası:

- Düzenli kart grid sistemi.
- Oyuncu arama.
- OVR filtresi.
- Pozisyon filtresi.
- Ülke filtresi.
- Lig filtresi.
- Kulüp filtresi.
- Kart türü filtresi.
- Tekrar eden kartların gösterimi.
- Kart detay penceresi.

10.000'den fazla kartın bulunduğu bir sistemde performans önemlidir.

Gerekirse pagination veya virtualized grid kullanılmalıdır.

Bütün kartlar aynı anda DOM'a yüklenmemelidir.

## 8. Packs

Paket sayfası görsel açıdan etkileyici olmalıdır.

- Her paket türünün kendine özgü görünümü olmalı.
- Paket fiyatı açıkça gösterilmeli.
- Açma butonu belirgin olmalı.
- Paket açılış animasyonu bulunmalı.
- Animasyon atlanabilmeli.
- Kazanılan kart büyük ve etkileyici şekilde gösterilmeli.
- Kartı koleksiyona ekleme veya satma seçenekleri açıkça sunulmalı.

## 9. Market

Market arayüzü:

- Oyuncu arama.
- OVR filtresi.
- Pozisyon filtresi.
- Kart türü filtresi.
- Kulüp, ülke ve lig filtresi.
- Kart fiyatı.
- Satın alma onayı.
- Satış onayı.

Coin miktarı her zaman açıkça görünmelidir.

Satın alma ve satış işlemlerinde kullanıcıya anlaşılır geri bildirim verilmelidir.

## 10. Team

Takım ekranı gerçek bir futbol takımı yönetimi hissi vermelidir.

- Futbol sahası görünümü.
- 11 ilk 11 oyuncusu.
- 5 yedek oyuncu.
- Formasyon seçimi.
- Oyuncu değiştirme.
- Takım rating bilgisi.
- Chemistry bilgisi.
- Oyuncu detayları.

Oyuncular sahadaki pozisyonlarına uygun şekilde yerleştirilmelidir.

Mobil ekranda saha görünümü kullanılabilir kalmalıdır.

## 11. Matches

Maç ekranı canlı futbol yayını hissi vermelidir.

- Takım isimleri ve logoları yerine özgün takım görselleri.
- Skor tablosu.
- Maç dakikası.
- Olay akışı.
- Gol bildirimleri.
- Oyuncu değişiklikleri.
- Kartlar ve sakatlıklar.
- Maç sonucu.

Maç ekranı sade ama heyecan verici olmalıdır.

Önemli olaylar görsel olarak vurgulanmalıdır.

## 12. Ortak UI Bileşenleri

Bütün sayfalarda aynı tasarım diline sahip bileşenler kullanılmalıdır.

- Primary Button
- Secondary Button
- Icon Button
- Modal
- Dropdown
- Search Input
- Filter
- Tabs
- Notification
- Tooltip
- Loading State
- Empty State
- Confirmation Dialog
- Player Card

Aynı işlevi yapan butonlar farklı sayfalarda farklı tasarımlara sahip olmamalıdır.

## 13. Animasyon ve Etkileşim

Animasyonlar modern ve akıcı olmalıdır.

- Hover efektleri
- Geçiş animasyonları
- Modal açılışları
- Kart seçme efektleri
- Paket açılış animasyonları
- Bildirim animasyonları

Gereksiz animasyonlardan kaçınılmalıdır.

Kullanıcı tercihlerine göre hareket azaltma desteği bulunmalıdır.

## 14. Responsive ve Performans

QUICKBALL masaüstü, tablet ve mobil cihazlarda düzgün çalışmalıdır.

Özellikle:
- Kart gridleri ekran boyutuna uyarlanmalı.
- Görseller optimize edilmeli.
- Lazy loading kullanılmalı.
- Gereksiz yeniden render işlemlerinden kaçınılmalı.
- Büyük koleksiyonlarda performans korunmalı.
- Yatay kaydırma hataları olmamalı.

## 15. Kodlama Standartları

- Tekrarlanan UI kodları ortak bileşenlere taşınmalı.
- Tasarım renkleri merkezi değişkenlerde tutulmalı.
- Rastgele inline stiller kullanılmamalı.
- Bütün sayfalarda tutarlı spacing sistemi kullanılmalı.
- Bileşenler yeniden kullanılabilir olmalı.
- Responsive davranışlar en baştan düşünülmeli.
- Mevcut çalışan oyun mekanikleri değiştirilmemeli.

## 16. Claude İçin Uygulama Talimatları

Bu dosya QUICKBALL'un görsel tasarım ve kullanıcı deneyimi standardıdır.

GAME_DESIGN.md oyun mekaniklerini ve kurallarını belirler.

SKILL.md geliştirme çalışma kurallarını belirler.

UI_DESIGN.md ise görsel tasarım ve arayüz standartlarını belirler.

Bu üç dosya birbirinin yerine geçmez.

Geliştirme sırasında:

1. Önce mevcut projeyi ve dosyaları incele.
2. Bu tasarım standartlarını bütün arayüzlerde uygula.
3. Mevcut çalışan özellikleri koru.
4. Oyun mekaniklerini izinsiz değiştirme.
5. Sıfırdan gereksiz proje oluşturma.
6. Ortak tasarım bileşenleri oluştur.
7. Önce Dashboard tasarımını tamamla.
8. Dashboard'u masaüstü ve mobilde kontrol et.
9. Sonra diğer sayfalara aynı tasarım sistemini uygula.

**Son hedef:** QUICKBALL sıradan bir web uygulaması değil, profesyonel ve özgün bir futbol kartı oyunu gibi görünmelidir.
