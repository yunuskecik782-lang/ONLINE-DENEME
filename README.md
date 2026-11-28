# Online Deneme

3, 4 ve 5. sınıf öğrencileri için ücretsiz katılımlı, ödüllü online deneme sınavı (deneme sürümü).

- Her sınıfın kendi denemesi vardır; en çok 71 soru, bölüm bölüm (Türkçe, Matematik, Fen Bilimleri, 3. sınıfta Hayat Bilgisi, 4 ve 5. sınıfta Sosyal Bilgiler, İngilizce).
- **Bölüm süreli** modda her bölümün kendi süresi vardır, biten bölüme dönülemez. **Genel süre** modunda tek toplam süre vardır.
- Süreyi sunucu tutar; cevap anahtarı sınav herkes için bitmeden tarayıcıya gönderilmez.
- Sıralama: önce doğru sayısı, eşitlikte harcanan toplam süre. Kura ya da şans unsuru yoktur.

## Yapı

| Yol | Ne |
| --- | --- |
| `public/` | Sayfalar: `index.html` (öğrenci), `kurallar.html`, `yonetim.html` (yönetici) |
| `api/` | Vercel sunucu işlevleri (Node.js) |
| `api/_lib/exam.js` | Bölüm planı (soru sayısı ve süreler), takvim, puanlama |
| `api/_lib/bank.js` | Örnek sorular. Gerçek sorular yönetim panelinden yüklenir ve veri deposunda durur |

Ayarlanmış deneme yoksa her sınıf için her gün 20.00'de (Türkiye saati) bir deneme kurulur.

## Vercel'de çalıştırma

1. vercel.com'a GitHub hesabıyla gir, bu depoyu **Import** et (Framework: Other, ayar değiştirmeye gerek yok).
2. **Environment Variables** bölümüne `ADMIN_KEY` adında bir yönetici şifresi ekle.
3. Proje açılınca **Storage → Upstash for Redis (ücretsiz)** ekleyip projeye bağla, sonra **Redeploy** de. Veri deposu bağlanmazsa site çalışır ama kayıtlar kalıcı olmaz.
4. Yönetim: `https://<proje>.vercel.app/yonetim`

## Yerelde deneme

```
ADMIN_KEY=test node dev-server.js   # http://localhost:3000
```
