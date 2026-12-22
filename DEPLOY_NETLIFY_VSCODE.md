# Panduan Deploy e-Moment ke Netlify + Cloudflare Workers AI + VS Code

Aplikasi **e-Moment** sudah siap berjalan di **Netlify** (domain `e-moment.web.id`) dengan:
- **Cloudflare Workers AI** sebagai penyedia AI utama (gratis hingga 10.000 neuron/hari) melalui **Netlify Functions**
- **Firebase** (Firestore & Auth) untuk database & akun pengguna
- **GitHub + Visual Studio Code** untuk update kode kapan saja (auto-deploy otomatis ke Netlify setiap kali `git push`)

---

## 1. Ambil API Cloudflare Workers AI (Gratis)
1. Masuk ke [dash.cloudflare.com](https://dash.cloudflare.com).
2. Salin **Account ID** Anda (terlihat di sidebar kanan halaman utama akun atau di menu **Workers & Pages**).
3. Buka **My Profile → API Tokens → Create Token** → pilih template **Workers AI** (atau custom token dengan izin `Account → Workers AI → Read`), lalu salin tokennya sebagai `CLOUDFLARE_API_TOKEN`.

---

## 2. Hubungkan Proyek ke GitHub & Visual Studio Code
1. Sinkronkan proyek ini ke repositori **GitHub** Anda.
2. Di **Visual Studio Code**, buka terminal lalu jalankan:

```bash
git clone https://github.com/USERNAME_ANDA/NAMA_REPO.git
cd NAMA_REPO
npm install
```

3. Buat file `.env` di folder root proyek (sudah otomatis diabaikan Git) dengan menyalin isi `.env.example`, lalu isi:
   - `CLOUDFLARE_ACCOUNT_ID=...`
   - `CLOUDFLARE_API_TOKEN=...`
   - *(Opsional)* `CLOUDFLARE_AI_MODEL=@cf/meta/llama-3.1-8b-instruct`
   - *(Opsional)* `VITE_FIREBASE_*` jika Anda ingin memakai proyek Firebase pribadi Anda sendiri.

4. Jalankan lokal di VS Code:
```bash
npm run dev
```
5. Setiap kali selesai mengedit di VS Code dan ingin update live ke `e-moment.web.id`:
```bash
git add .
git commit -m "Update e-Moment"
git push origin main
```

---

## 3. Pengaturan di Dashboard Netlify (Gratis)
1. Masuk ke [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project** → pilih repositori GitHub proyek ini.
2. Pengaturan build otomatis terbaca dari `netlify.toml` (`npm run build`, folder `dist`, functions `netlify/functions`).
3. Buka **Site configuration → Environment variables**, lalu tambahkan:
   - `CLOUDFLARE_ACCOUNT_ID` = *(Account ID Cloudflare Akun #1)*
   - `CLOUDFLARE_API_TOKEN` = *(API Token Workers AI Akun #1 — tetap aman di sisi server)*
   - *(Opsional — untuk rotasi kuota & failover otomatis hingga 5 akun Cloudflare)*:
     - `CLOUDFLARE_ACCOUNT_ID_2` & `CLOUDFLARE_API_TOKEN_2`
     - `CLOUDFLARE_ACCOUNT_ID_3` & `CLOUDFLARE_API_TOKEN_3`
     - `CLOUDFLARE_ACCOUNT_ID_4` & `CLOUDFLARE_API_TOKEN_4`
     - `CLOUDFLARE_ACCOUNT_ID_5` & `CLOUDFLARE_API_TOKEN_5`
   - `CLOUDFLARE_AI_MODEL` = `@cf/meta/llama-3.1-8b-instruct` *(opsional)*
   - `CLOUDFLARE_IMAGE_MODEL` = `@cf/black-forest-labs/flux-1-schnell` *(opsional, untuk latar gambar baru Fresh AI)*
   - *(Opsional jika pakai Firebase pribadi)*: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_DATABASE_ID`
4. Buka **Domain management → Add a domain** → tambahkan `e-moment.web.id` dan arahkan DNS dari AnymHost sesuai petunjuk Netlify.

---

## 4. Wajib di Firebase Console
1. Buka [Firebase Console](https://console.firebase.google.com) → **Authentication → Settings → Authorized domains**.
2. Tambahkan **`e-moment.web.id`** dan **`www.e-moment.web.id`** agar login pengguna berjalan lancar.
