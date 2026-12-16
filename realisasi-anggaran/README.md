# Pemantauan Realisasi Anggaran — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/realisasi-anggaran/**

```
Pengguna ──► bmnbelmawa.github.io/tu-belmawa/realisasi-anggaran/   (tampilan statis, cepat)
               │  fetch POST {fn, args}   (alamat dari config.js)
               ▼
             Apps Script "PemantauanAnggaran" /exec (doPost di Code.gs) ──► Google Sheet privat
```

- **Lebih cepat dibuka, tanpa bilah Google.** Halaman disajikan GitHub Pages. Fiturnya sama persis dengan versi Apps Script: login, menu Tahun Anggaran, ringkasan, rincian RO/komponen, per akun, tren, impor FA Detail, serta pengguna & log.
- **Tidak ada data anggaran di repositori ini.** Isinya hanya kode tampilan. Data pagu dan realisasi tersimpan di Google Sheet privat dan baru bisa dibaca setelah login aplikasi. Code.gs sengaja tidak disimpan di sini karena repositori ini publik.
- **File Excel FA Detail dibaca di browser.** Hanya baris hasil olahan yang dikirim ke Apps Script.
- **Keamanan tetap di server.** `doPost` hanya menerima fungsi dalam daftar `API_FUNCS` (login, logout, changePassword, getInit, getData, saveImport, deletePeriode, listUsers, saveUser, deleteUser, getLog). Token sesi dan peran (admin/operator/pimpinan) diperiksa di Apps Script. `setup` dan fungsi internal ditolak.

## Deployment yang dipakai

Proyek Apps Script **PemantauanAnggaran**:

`https://script.google.com/macros/s/AKfycbytp6myaR5uFoIYZJXrw7NoIiJ5q1Cos1emCKQXXNbuC9XeEVMnA8UQmRrsEybm_Gpm/exec`

Akses deployment harus **Jalankan sebagai: Saya** dan **Yang memiliki akses: Siapa saja**. Jika pilihannya "Siapa saja yang memiliki akun Google", halaman ini tidak bisa mengambil data.
Jika suatu saat memakai deployment baru (alamat /exec berganti), ubah `window.REALISASI_API` di `realisasi-anggaran/config.js`, lalu commit.

Alamat /exec lama tetap bisa dibuka seperti biasa.

## Memperbarui tampilan

1. Salin isi file **Index** dari Apps Script ke `realisasi-anggaran/sumber/Index.html`.
2. Jalankan `python3 realisasi-anggaran/build.py`. Hasilnya `realisasi-anggaran/index.html`.
3. Commit `sumber/Index.html` dan `index.html`. GitHub Pages memperbarui situs dalam 1–2 menit.

Perubahan data (impor FA Detail, pengguna) tidak perlu langkah ini karena dibaca langsung dari Apps Script.

## Bila halaman menampilkan galat

| Pesan | Penyebab |
|---|---|
| Alamat server belum diatur | `config.js` kosong atau alamatnya salah |
| Respons server tidak valid | Akses deployment bukan "Siapa saja", atau Code.gs belum memakai versi dengan `doPost` |
| Tidak dapat terhubung ke server | Koneksi internet, atau alamat /exec salah |
| Sesi berakhir, silakan masuk kembali | Sesi login (6 jam) habis. Masuk lagi |
