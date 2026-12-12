# TikTok Ads Library by DG

Dashboard profesional për të shfletuar reklamat e TikTok me më shumë detaje, filtra dhe shkarkim të videove në HD.

## Nisja (2 minuta)

Duhet vetëm **Node.js 18+** (https://nodejs.org). Nuk ka paketa për të instaluar.

```bash
cd tiktok-ads-library
cp .env.example .env      # plotëso çelësat që ke (opsionale)
node server.js
```

Hape **http://localhost:5173** në browser. Pa asnjë çelës punon me të dhëna **Demo**, që ta provosh ndërfaqen.

## Burimet e të dhënave

| Burimi | Çfarë jep | Si e merr aksesin | Kosto |
|---|---|---|---|
| **TikTok Commercial Content API** (zyrtare) | Të gjitha reklamat e shfaqura në BE/EEA, Zvicër, MB (deri 1 vit). Reklamuesi, datat, reach, statusi, video, targetimi, CTA, landing page. | Apliko te https://developers.tiktok.com/products/commercial-content-api. Pas aprovimit merr `client key` dhe `client secret` te developers.tiktok.com/research. | Falas |
| **Creative Center Top Ads** (përmes Apify) | Reklamat më të mira globalisht: pëlqime, CTR, industri, objektiv, kohëzgjatje, video 720p. | Krijo llogari te https://apify.com dhe kopjo tokenin te Settings → Integrations. | ~2–4 USD për 1000 reklama |
| **Demo** | Të dhëna shembull | – | Falas |

Vendos çelësat te `.env` dhe rinis serverin. Te paneli majtas zgjidh burimin.

## Funksionet

- **Filtra në burim:** shteti, periudha (7/30/180 ditë) ose data, industria, objektivi, statusi, lloji i reklamës, reach, mosha, gjinia, kërkim exact/fuzzy, renditja e Creative Center (pëlqime, CTR, 6s view rate…).
- **Filtra mbi rezultatet:** pëlqime minimale, CTR minimal, kohëzgjatja, vetëm me video.
- **Pamje Grid / Tabelë**, renditje sipas çdo kolone, KPI (reklama, pëlqime, CTR mesatar, reach, reklamuesi më aktiv).
- **Detajet e reklamës:** player video, metrikat, të gjitha fushat, targetimi (API zyrtare) dhe JSON i plotë.
- **Shkarkim HD:** cilësia më e lartë që jep burimi (download_url / 720p), një nga një ose në grup për të zgjedhurat.
- **Të ruajtura** (ruhen në browser) dhe **eksport CSV**.

## Shënime

- Linket e videove nga TikTok skadojnë pas disa orësh. Nëse shkarkimi dështon, rifresko kërkimin.
- Serveri shkarkon video vetëm nga CDN-të e TikTok (mbrojtje që të mos përdoret si proxy i hapur). Serveri dëgjon vetëm në `127.0.0.1`.
- Respekto kushtet e TikTok dhe të drejtat e autorit: videot e shkarkuara janë pronë e reklamuesve, përdori për analizë dhe frymëzim, jo për ripublikim.
- Commercial Content API ka limit ditor kërkesash, prandaj aplikacioni merr 30 reklama për çdo klikim ("Ngarko më shumë" merr të tjerat).
