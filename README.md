# BCA IDX — Monitor Saham BBCA.JK (Live Yahoo Finance)

Aplikasi web untuk memantau pergerakan harga saham **PT Bank Central Asia Tbk (`BBCA.JK`)** serta emiten Bursa Efek Indonesia (IDX) lainnya menggunakan data **100% live** dari Yahoo Finance tanpa data dummy atau hardcoded.

## Fitur Utama

- **Harga Live & Metrik Lengkap (`BBCA.JK`)**: Harga terakhir dalam format Rupiah (`IDR`), perubahan nominal & persentase (hijau untuk naik, merah untuk turun), status pasar (`OPEN` / `CLOSED`), timestamp update zona waktu `WIB`, Open, High, Low, Previous Close, Volume, Market Cap, 52-Week High/Low, dan P/E Ratio.
- **Grafik Interaktif TradingView Lightweight Charts**: Mendukung rentang waktu `1D`, `5D`, `1M`, `3M`, `6M`, `1Y`, dan `5Y` dengan crosshair OHLCV interaktif.
- **Tabel Riwayat 10 Bar Terakhir**: Menampilkan 10 data Open, High, Low, Close, dan Volume terbaru dari grafik aktif.
- **Pencarian Simbol IDX**: Cari emiten IDX lain seperti `BBRI.JK`, `BMRI.JK`, atau `TLKM.JK` melalui endpoint pencarian Yahoo Finance, dengan tombol cepat kembali ke `BBCA.JK`.
- **Auto-Refresh & Fallback Ketahanan Data**:
  - Refresh manual maupun otomatis setiap 60 detik.
  - Jika endpoint `v7/finance/quote` gagal atau diblokir, sistem otomatis melakukan fallback ke endpoint `v8/finance/chart`.
  - Jika API gagal sepenuhnya, UI menampilkan `—` dan pesan error yang jelas beserta tombol **Retry** (tidak pernah menampilkan angka `0` palsu).

## Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Jalankan server pengembangan (Express proxy + Vite pada port `3000`):
   ```bash
   npm run dev
   ```
3. Buka browser di `http://localhost:3000`.

## Build Produksi

```bash
npm run build
npm start
```

## Catatan Tentang CORS & Deployment

- **Server Proxy Internal (`server.ts`)**: Saat dijalankan dengan Node.js + Express, endpoint `/api/yahoo/quote`, `/api/yahoo/chart`, dan `/api/yahoo/search` mengambil data langsung dari Yahoo Finance (termasuk manajemen session cookie & crumb untuk endpoint `v7/finance/quote` serta fallback otomatis ke `v8/finance/chart`), sehingga bebas hambatan CORS browser.
- **Deploy Statis (Vercel / Netlify / Cloudflare Pages)**:
  - Tersedia `api/proxy.js` sebagai serverless function opsional untuk Vercel.
  - Di sisi klien (`src/services/yahooApi.ts`), jika endpoint `/api/yahoo/*` tidak tersedia pada hosting statis murni, aplikasi otomatis mencoba fallback melalui CORS proxy publik (`corsproxy.io` dan `allorigins.win`).
- **Disclaimer**: Data saham Bursa Efek Indonesia dari Yahoo Finance umumnya bersifat *delayed* (~10–15 menit). Aplikasi ini ditujukan untuk keperluan pribadi dan edukasi, bukan untuk transaksi trading real-time.
