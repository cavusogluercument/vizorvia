# VIZORVIA

**Dünyayı kendi kadrajından gör.** — v0.2.0

Fotoğraf ve an paylaşımına odaklanan özgün Türkçe sosyal ağ prototipi. Bağımsız marka kimliği ve responsive arayüz.

[English README](README.md) · [Değişiklikler](CHANGELOG.md) · [Teknik mimari](docs/ARCHITECTURE.md) · [Test raporu](docs/TEST_REPORT.md)

![Sunucu hesabı akışı](docs/screenshots/18-server-feed.jpg)

## Modüller

- Gerçek kayıt, giriş, çıkış ve kalıcı SQLite veritabanı
- Akış ve takip filtresi
- Hikâyeler (Anlar), 24 saat süre
- Keşfet ve arama
- Fotoğraf paylaşımı, konum ve kategori
- Beğeniler, yorumlar, koleksiyon
- Profil düzenleme, üretici profili, takip etme/bırakma
- Hesaplar arası kalıcı mesajlaşma ve etkileşim bildirimleri
- Açık/koyu tema, takipçi görünürlüğü, ayrı çevrimdışı demo modu

## Çalıştırma

Node.js 22.13+ (24 önerilir) yeterlidir. Ek npm bağımlılığı yok.

```bash
npm start
npm test
npm run build
```

Tarayıcıda http://127.0.0.1:4173 adresini aç.

## Gerçek uygulama ekran görüntüleri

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

v0.2.0 geliştirme aşamasındaki çok hesaplı bir uygulamadır. Sunuculu modda kayıt, giriş ve veri saklama çalışır; `npm run build` yalnızca statik demo üretir. Veritabanı varsayılan olarak `data/vizorvia.sqlite` dosyasındadır ve repoya eklenmez. 10 otomatik test geçti; tarayıcıda kayıt, paylaşım, yenileme, çıkış ve tekrar giriş doğrulandı. HTTPS ve üretim güvenlik denetimi olmadan internet erişimine açılması önerilmez.

Henüz e-posta doğrulama, parola kurtarma, takip isteği onayı, canlı mesajlaşma/push, moderasyon, uçtan uca mesaj şifreleme ve ayrı medya depolama yoktur. Gizli profilde içerik takipçilere sınırlanır; takip onayı henüz bulunmaz. Örnek hesaplar kurgusaldır ve cevap vermez. Mobil ve üretim yük testi tamamlanmadı.

- v0.3: takip onayı, hesap kurtarma, medya depolama ve sayfalama
- v0.4: gerçek zamanlı iletişim ve bildirimler
- v0.5: moderasyon, mobil kalite ve üretim güvenliği

İsim araştırması: [ön kontrol](docs/NAME_CHECK.md). Kesin marka/alan adı uygunluğu garantisi değildir.
