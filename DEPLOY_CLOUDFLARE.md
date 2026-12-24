# Panduan Deploy e-Moment ke Cloudflare Workers (Gratis & Tanpa Watermark)

Aplikasi **e-Moment** sudah dikonfigurasi untuk **Cloudflare Workers + Static Assets** (`wrangler.toml` & `worker/index.ts`), langsung kompatibel dengan tombol **Workers & Pages → Create application → Connect to Git** (`npx wrangler deploy`):
- **Gratis & tanpa watermark / badge**
- **Bandwidth aset statis unlimited** (gambar, CSS, JS, halaman tidak memakan kuota Worker)
- **Custom domain gratis** (`e-moment.web.id`)
- Mendukung **rotasi 5 akun Cloudflare Workers AI** + **dynamic OpenGraph** saat link `/i/nama-pasangan` dibagikan

---

## 1. Sync Kode Terbaru ke GitHub
Klik tombol **GitHub** di AI Studio agar `wrangler.toml`, `worker/index.ts`, dan `bun.lock` terbaru terkirim ke `ggugun1203/e-moment`.

---

## 2. Pengaturan Build di Cloudflare (Cukup Pakai Proyek `e-moment` yang Sudah Ada)
Di proyek **e-moment → Settings → Build**:
- **Build command:** `npm install --no-audit --no-fund && npm run build`
- **Deploy command:** `npx wrangler deploy`
- **Root directory:** `/`
- Di bagian **Build variables** (atau Environment variables), tambahkan:
  - `SKIP_DEPENDENCY_INSTALL` = `true` *(mencegah error install `bun.lock`)*

---

## 3. Tambahkan Secrets / Environment Variables (Runtime)
Di **Settings → Variables and Secrets** *(bukan Build variables)*, tambahkan sebagai **Secret** *(nilai terenkripsi; `wrangler.toml` juga sudah memakai `keep_vars = true` agar variabel tidak terhapus saat deploy)*:
- `CLOUDFLARE_ACCOUNT_ID` & `CLOUDFLARE_API_TOKEN` *(Slot #1 — izin **Workers AI → Read**)*
- *(Opsional slot #2–#5)*: `CLOUDFLARE_ACCOUNT_ID_2` / `CLOUDFLARE_API_TOKEN_2` s.d. `_5`
- *(Opsional)* `CLOUDFLARE_AI_MODEL` = `@cf/meta/llama-3.1-8b-instruct`
- *(Opsional)* `CLOUDFLARE_IMAGE_MODEL` = `@cf/black-forest-labs/flux-1-schnell`
- **Cloudflare R2 (Unggah Musik MP3 hingga 10 MB)**: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` *(diawali `https://`, tanpa `/` di akhir)*

Lalu klik **Deploy / Save** atau **Retry build**.

---

## 4. Domain & Firebase Authorized Domains
1. Di proyek **e-moment → Settings → Domains & Routes → Add → Custom domain**, masukkan `e-moment.web.id`.
2. Di **Firebase Console → Authentication → Settings → Authorized domains**, pastikan domain `*.workers.dev` dan `e-moment.web.id` sudah terdaftar.
