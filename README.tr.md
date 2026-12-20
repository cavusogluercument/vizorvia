# VIZORVIA

**Dünyayı kendi kadrajından gör.** — v0.4.0

Fotoğraf, kısa video ve an paylaşımına odaklanan özgün Türkçe sosyal ağ prototipi. Bağımsız marka kimliği ve responsive arayüz.

[English README](README.md) · [Değişiklikler](CHANGELOG.md) · [Teknik mimari](docs/ARCHITECTURE.md) · [Test raporu](docs/TEST_REPORT.md)

![Sunucu hesabı akışı](docs/screenshots/18-server-feed.jpg)

## Modüller

- Gerçek kayıt, giriş, çıkış ve kalıcı SQLite veritabanı
- Akış ve takip filtresi
- Hikâyeler (Anlar), 24 saat süre
- Keşfet ve arama
- Fotoğraf paylaşımı, konum ve kategori
- Kısa video yükleme, önizleme, video akışı ve oturum kontrollü oynatma
- İki yönlü hesap engelleme ve engellenen hesaplar listesi
- Gönderi şikâyeti, moderatör kuyruğu ve içerik kaldırma
- Beğeniler, yorumlar, koleksiyon
- Profil düzenleme, gizli profil, takip isteği gönderme/onaylama/reddetme/iptal ve takipçi çıkarma
- Parola değiştirme ve önceden oluşturulan kurtarma kodlarıyla parola sıfırlama
- Hesaplar arası kalıcı mesajlaşma ve etkileşim bildirimleri; SSE üzerinden canlı değişiklik sinyalleri ve bağlantı kesilirse 8 saniyelik yenileme
- Açık/koyu tema, takipçi görünürlüğü, ayrı çevrimdışı demo modu

## Çalıştırma

Node.js 22.13+ (24 önerilir) yeterlidir. Ek npm bağımlılığı yok.

```bash
npm start
npm test
npm run build
```

Tarayıcıda http://127.0.0.1:4173 adresini aç.

## Hesap güvenliği

Ayarlar bölümünden mevcut parolayı girerek altı kurtarma kodu oluştur. Kodlar yalnızca oluşturulduğu sırada görüntülenir; güvenli yerde sakla. Yeni kod üretildiğinde veya parola değiştirildiğinde eski kodlar geçersiz olur. Kurtarma kodlarından biriyle parola sıfırlanınca bütün eski kodlar ve oturumlar iptal edilir. E-posta gönderimi/doğrulama hizmeti henüz bağlı değildir.

Gizli profili açınca yeni takipçiler onay bekler; eski takipçiler erişimlerini korur. Bağlantılar ekranından takipçileri çıkarabilirsin. Hesap bilgileri ve doğrudan mesajlaşma, gizli galeri onayına bağlı değildir.

## Kısa videolar ve topluluk güvenliği

MP4 videolar 1–60 saniye ve en fazla 10 MiB olabilir. Video önce yerel olarak önizlenir, ardından SQLite BLOB olarak saklanır. Oynatma adresi oturum ve gönderi görünürlüğü kontrolü yapar; HTTP byte-range ile video konumu değiştirilebilir. MP4 yapısı kontrol edilir ancak tam içerik taraması ve dönüştürme yapılmaz.

Engelleme karşılıklı içerik erişimini, takip ve mesajlaşmayı engeller. Takipler ve bekleyen istekler kaldırılır, geçmiş mesajlar gizlenir. Engel kaldırıldığında geçmiş mesajlar tekrar görünür; takip ilişkileri otomatik geri gelmez.

Şikâyetler yetkili moderatörün kuyruğuna düşer. Moderatör şikâyeti reddedebilir veya bildirilen gönderiyi kaldırabilir. Rol yalnızca yerel yetkili operatör tarafından mevcut kayıtlı hesap için atanır:

```bash
node scripts/grant-moderator.mjs <kullanıcı-adı>
```

Canlı olaylarda WebSocket değil, SSE kullanıldı. Bağlantı kopunca mesaj, bildirim ve bağlantı ekranları sekiz saniyede bir güncellenir; yazı yazma, video oynatma, açık pencere ve arka plan sekmelerinde yenileme duraklar.

## Gerçek uygulama ekran görüntüleri

v0.4.0 — kurgusal test hesaplarıyla alınan 11 yeni görüntü (toplam 44).

| Kısa video yükleme | Video önizleme |
| --- | --- |
| ![Kısa video yükleme](docs/screenshots/34-clip-upload.jpg) | ![Video önizleme](docs/screenshots/35-clip-preview.jpg) |
| **Yayınlanan video** | **Canlı mesajlaşma** |
| ![Yayınlanan video](docs/screenshots/36-clips-feed.jpg) | ![Canlı mesajlaşma](docs/screenshots/37-live-messaging.jpg) |
| **Gönderilen mesaj** | **Alınan mesaj** |
| ![Gönderilen mesaj](docs/screenshots/38-message-sent.jpg) | ![Alınan mesaj](docs/screenshots/44-received-message.jpg) |
| **Şikâyet formu** | **Engelleme onayı** |
| ![Şikâyet formu](docs/screenshots/39-report-form.jpg) | ![Engelleme onayı](docs/screenshots/40-block-confirm.jpg) |
| **Engellenen hesaplar** | **Moderasyon kuyruğu** |
| ![Engellenen hesaplar](docs/screenshots/41-blocked-list.jpg) | ![Moderasyon kuyruğu](docs/screenshots/42-moderation-queue.jpg) |
| **Sonuçlandırılan şikâyet** |  |
| ![Sonuçlandırılan şikâyet](docs/screenshots/43-moderation-reviewed.jpg) |  |

v0.3.0 — iki kurgusal test hesabıyla alınmıştır; giriş bilgileri ve kurtarma kodları yayınlanmamıştır.

| Güvenlik ayarları | Parola değiştirme |
| --- | --- |
| ![Güvenlik](docs/screenshots/24-account-security.jpg) | ![Parola](docs/screenshots/25-password-change.jpg) |
| **Kurtarma kodu oluşturma** | **Hesap kurtarma** |
| ![Kod](docs/screenshots/26-recovery-setup.jpg) | ![Kurtarma](docs/screenshots/27-account-recovery.jpg) |
| **Gizli profil** | **Gönderilen istek** |
| ![Gizli profil](docs/screenshots/28-private-profile.jpg) | ![İstek](docs/screenshots/29-outgoing-request.jpg) |
| **Gelen istek** | **Onaylanan takipçi** |
| ![Gelen](docs/screenshots/30-incoming-request.jpg) | ![Takipçi](docs/screenshots/31-approved-follower.jpg) |
| **Onay bildirimi** | **Onay sonrası galeri** |
| ![Bildirim](docs/screenshots/32-follow-notification.jpg) | ![Galeri](docs/screenshots/33-approved-private-gallery.jpg) |

v0.2.0 ekranları:

| Giriş | Kayıt |
| --- | --- |
| ![Giriş](docs/screenshots/16-auth-login.jpg) | ![Kayıt](docs/screenshots/17-auth-register.jpg) |
| **Sunucu akışı** | **Paylaşım** |
| ![Akış](docs/screenshots/18-server-feed.jpg) | ![Paylaşım](docs/screenshots/19-server-create.jpg) |
| **Kalıcı profil** | **Mesajlar** |
| ![Profil](docs/screenshots/20-server-profile.jpg) | ![Mesajlar](docs/screenshots/21-server-messages.jpg) |
| **Ayarlar** | **Bildirimler** |
| ![Ayarlar](docs/screenshots/22-server-settings.jpg) | ![Bildirimler](docs/screenshots/23-server-notifications.jpg) |

Önceki v0.1 demo ekranları:

| Ekran | Görüntü |
| --- | --- |
| Akış | [Akış](docs/screenshots/01-feed.jpg) |
| Keşfet | [Keşfet](docs/screenshots/02-explore.jpg) |
| Kategori | [Filtre](docs/screenshots/03-category.jpg) |
| Anlar | [Hikâye](docs/screenshots/04-story.jpg) |
| Gönderi oluşturma | [Paylaşım](docs/screenshots/05-create.jpg) |
| Profil | [Profil](docs/screenshots/06-profile.jpg) |
| Profil düzenleme | [Düzenle](docs/screenshots/07-edit-profile.jpg) |
| Mesajlar | [Mesajlar](docs/screenshots/08-messages.jpg) |
| Bildirimler | [Bildirimler](docs/screenshots/09-notifications.jpg) |
| Ayarlar | [Ayarlar](docs/screenshots/10-settings.jpg) |
| Koyu tema | [Koyu tema](docs/screenshots/11-dark-mode.jpg) |
| Etkileşimler | [Yorum ve beğeni](docs/screenshots/12-post-comments.jpg) |
| Koleksiyon | [Kayıtlar](docs/screenshots/13-collection.jpg) |
| Arama | [Arama](docs/screenshots/14-search.jpg) |
| Üretici profili | [Üretici](docs/screenshots/15-other-profile.jpg) |

## Kısıtlar ve yol haritası

v0.4.0 geliştirme aşamasındaki çok hesaplı bir uygulamadır. Sunuculu modda kayıt, giriş ve veri saklama çalışır; `npm run build` yalnızca statik demo üretir. Veritabanı varsayılan olarak `data/vizorvia.sqlite` dosyasındadır ve repoya eklenmez. 16 otomatik test geçti ve statik derleme başarılı. Tarayıcıda gerçek MP4 önizleme, yükleme ve oynatma; iki hesapta mesaj gönderimi/alımı; şikâyet, engelleme ve moderatör incelemesi doğrulandı. HTTPS ve üretim güvenlik denetimi olmadan internet erişimine açılması önerilmez.

Henüz e-posta doğrulama ve e-posta ile kurtarma, WebSocket/push, otomatik moderasyon, profil/mesaj şikâyeti, uçtan uca mesaj şifreleme, sayfalama, ayrı medya depolama/CDN ve video dönüştürme yoktur. Kurtarma için kodları önceden saklamak gerekir. Örnek hesaplar kurgusaldır ve cevap vermez. Mobil ve üretim yük testi tamamlanmadı.

- Sonraki adımlar: sayfalama, ayrı medya depolama, CDN/video dönüştürme
- Ek moderasyon önlemleri, mobil kalite, push bildirimleri ve üretim güvenliği

Örnek test videosu, proje için üretilen bir fotoğrafın hareketlendirilmiş hâlidir; gerçek konumda çekilmiş görüntü iddiası taşımaz. Public GitHub deposu, canlı yayınlanan bir sosyal ağ değildir.

İsim araştırması: [ön kontrol](docs/NAME_CHECK.md). Kesin marka/alan adı uygunluğu garantisi değildir.
