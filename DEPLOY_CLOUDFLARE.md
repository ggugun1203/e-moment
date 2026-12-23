# Panduan Deploy e-Moment ke Cloudflare Pages (Gratis & Tanpa Watermark)

Aplikasi **e-Moment** sudah dilengkapi adapter **Cloudflare Pages Functions** (`functions/api/[[path]].ts` & `functions/i/[slug].ts`), sehingga:
- **100% gratis & tanpa watermark / badge** pada paket Free
- **Unlimited bandwidth** untuk seluruh aset statis & gambar undangan
- **Custom domain gratis** (`e-moment.web.id`) langsung satu atap dengan Cloudflare
- Mendukung **rotasi 5 akun Cloudflare Workers AI** + **dynamic OpenGraph** saat link `/i/nama-pasangan` dibagikan ke WhatsApp

---

## 1. Push Kode Terbaru ke GitHub
Pastikan semua file terbaru (termasuk folder `functions/`, `wrangler.toml`, dan `public/_headers`) sudah di-push ke repositori GitHub Anda.

---

## 2. Buat Proyek di Cloudflare Pages
1. Masuk ke [dash.cloudflare.com](https://dash.cloudflare.com).
2. Buka menu **Workers & Pages → Create → Pages → Connect to Git**.
3. Pilih repositori GitHub proyek **e-Moment**.
4. Isi pengaturan build:
   - **Framework preset:** `Vite` (atau `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Klik **Save and Deploy** untuk build pertama.

---

## 3. Tambahkan Environment Variables (Secrets)
Di proyek Cloudflare Pages Anda, buka **Settings → Environment variables**, lalu tambahkan untuk **Production**:
- `CLOUDFLARE_ACCOUNT_ID` = *(Account ID Akun #1)*
- `CLOUDFLARE_API_TOKEN` = *(API Token Workers AI Akun #1 — pilih tipe **Encrypt/Secret**)*
- *(Opsional slot #2–#5 untuk rotasi kuota otomatis)*:
  - `CLOUDFLARE_ACCOUNT_ID_2` & `CLOUDFLARE_API_TOKEN_2`
  - `CLOUDFLARE_ACCOUNT_ID_3` & `CLOUDFLARE_API_TOKEN_3`
  - `CLOUDFLARE_ACCOUNT_ID_4` & `CLOUDFLARE_API_TOKEN_4`
  - `CLOUDFLARE_ACCOUNT_ID_5` & `CLOUDFLARE_API_TOKEN_5`
- `CLOUDFLARE_AI_MODEL` = `@cf/meta/llama-3.1-8b-instruct` *(opsional)*
- `CLOUDFLARE_IMAGE_MODEL` = `@cf/black-forest-labs/flux-1-schnell` *(opsional)*
- *(Opsional jika memakai Firebase pribadi)*: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_DATABASE_ID`

Setelah menyimpan variabel, buka tab **Deployments → titik tiga (⋮) → Retry deployment** agar semua secret terbaca.

---

## 4. Hubungkan Domain Custom (`e-moment.web.id`)
1. Di proyek Cloudflare Pages, buka tab **Custom domains → Set up a custom domain**.
2. Masukkan `e-moment.web.id` (dan `www.e-moment.web.id`).
3. Ikuti petunjuk DNS (otomatis jika DNS domain sudah di Cloudflare).

---

## 5. Pastikan Authorized Domains di Firebase Console
Buka [Firebase Console](https://console.firebase.google.com) → **Authentication → Settings → Authorized domains**, lalu pastikan domain Cloudflare Pages (`*.pages.dev`) serta `e-moment.web.id` sudah terdaftar agar login Google berjalan lancar.
