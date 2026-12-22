# Aplikasi Pengelolaan Persediaan - Belmawa — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/persediaan/**

```
Pengunjung ──► bmnbelmawa.github.io/tu-belmawa/persediaan/   (tampilan statis, cepat, tanpa bilah Google)
                 │  fetch POST {fn, args}   (alamat dari config.js)
                 ▼
               Apps Script Persediaan /exec (doPost di Code.gs) ──► Google Sheet (stok, permintaan, email, Telegram)
```

- **Halaman publik** (stok ATK, ajukan permintaan, lacak nomor registrasi) dan **aplikasi petugas** (login admin, operator, validator) sama persis dengan versi Apps Script.
- **Tautan lacak di email** (`?lacak=PB2611-XXXXX`) langsung membuka status permintaan di alamat GitHub.
- **Cetak laporan dan unduh CSV** berjalan normal karena halaman tidak lagi berada di dalam bingkai Apps Script.
- **Tidak ada data di repositori ini.** Isinya hanya kode tampilan. Data persediaan, akun petugas, token Telegram, dan kata sandi tetap di Google Sheet dan Script Properties.
- **Keamanan tetap di server.** `doPost` hanya menerima `login`, `api`, `pubInfo`, `pubAjukan`, `pubLacak`. Semua aksi petugas lewat `api` memeriksa token sesi dan peran. `setup` dan fungsi internal ditolak.

## Pemasangan pertama

1. **Perbarui Apps Script Persediaan** dengan `Code.gs` dan `Index` versi terbaru (Code.gs kini berisi `doPost`).
   Pilih **Terapkan → Kelola deployment → Edit → Versi baru**. Alamat /exec tidak berubah.
   Akses deployment harus **Jalankan sebagai: Saya** dan **Yang memiliki akses: Siapa saja**.
2. Alamat /exec sudah diisi di `persediaan/config.js`:
   `https://script.google.com/macros/s/AKfycbydqwHfHtI20uHJ6-4l6tk7ivzZ3pFpy06tWlFfkQmyQ_T1MlXhKZcTUR7RxopIzc1j9Q/exec`
   Bila suatu saat memakai deployment baru (alamat berganti), ubah baris itu lalu commit. Tidak perlu build ulang.
3. Di aplikasi Persediaan, buka **Pengaturan → Layanan permintaan → Alamat tampilan GitHub**, isi `https://bmnbelmawa.github.io/tu-belmawa/persediaan/`, lalu simpan.
   Setelah itu tombol di email dan Telegram mengarah ke GitHub.
4. **Sambungkan ke portal TU:** di sheet **Pengaturan** portal TU, isi kunci **PERSEDIAAN_URL** dengan alamat GitHub di atas.
   Kartu *Aplikasi Persediaan* muncul di Beranda dan menu Layanan portal TU.
5. Portal **Akses Layanan Internal** (`/tu-belmawa/akses/`) sudah menautkan ke alamat ini, dengan alamat /exec sebagai tautan cadangan.

## Memperbarui tampilan

1. Salin isi file **Index** dari Apps Script ke `persediaan/sumber/Index.html`.
2. Jalankan `python3 persediaan/build.py`. Hasilnya `persediaan/index.html`.
3. Commit `sumber/Index.html` dan `index.html`. GitHub Pages memperbarui situs dalam 1–2 menit.

Perubahan data (barang, transaksi, permintaan, pengaturan) tidak perlu langkah ini karena dibaca langsung dari Apps Script.

## Bila halaman menampilkan galat

| Pesan | Penyebab |
|---|---|
| Alamat server belum diatur | `config.js` kosong atau alamatnya salah |
| Respons server tidak valid | Akses deployment bukan "Siapa saja", atau Code.gs belum memakai versi dengan `doPost` |
| Tidak dapat terhubung ke server | Koneksi internet, atau alamat /exec salah |
| Sesi berakhir, silakan masuk kembali | Sesi login petugas (6 jam) habis. Masuk lagi |
