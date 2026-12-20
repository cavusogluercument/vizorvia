# VIZORVIA

**Dünyayı kendi kadrajından gör.** — v0.1.0

Fotoğraf ve an paylaşımına odaklanan özgün Türkçe sosyal ağ prototipi. Bağımsız marka kimliği ve responsive arayüz.

[English README](README.md) · [Değişiklikler](CHANGELOG.md) · [Teknik mimari](docs/ARCHITECTURE.md) · [Test raporu](docs/TEST_REPORT.md)

![Ana akış](docs/screenshots/01-feed.jpg)

## Modüller

- Akış ve takip filtresi
- Hikâyeler (Anlar)
- Keşfet ve arama
- Fotoğraf paylaşımı, konum ve kategori
- Beğeniler, yorumlar, koleksiyon
- Profil düzenleme, üretici profili, takip etme/bırakma
- Yerel demo mesajları ve bildirimler
- Açık/koyu tema, yerel tercihler

## Çalıştırma

Node.js 20 veya üzeri yeterlidir. Ek npm bağımlılığı yok.

```bash
npm start
npm test
npm run build
```

Tarayıcıda http://127.0.0.1:4173 adresini aç.

## Gerçek uygulama ekran görüntüleri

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

Bu sürüm tarayıcı içinde yerel olarak çalışan bir MVP'dir. Gerçek kullanıcı kayıt ve giriş sistemi, veritabanı, ortak medya depolama, gerçek zamanlı mesajlaşma, sunucu tarafı erişim denetimi, 24 saatlik hikâye süresi ve moderasyon bulunmaz. Gizlilik ayarı gerçek erişim kontrolü sağlamaz. Gerçek mobil cihazda veya farklı tarayıcılarda doğrulama tamamlanmadı.

- v0.2: API, veritabanı ve kimlik doğrulama
- v0.3: medya depolama ve gerçek gizlilik
- v0.4: gerçek zamanlı iletişim ve bildirimler
- v0.5: moderasyon ve mobil kalite testleri

İsim araştırması: [ön kontrol](docs/NAME_CHECK.md). Kesin marka/alan adı uygunluğu garantisi değildir.
