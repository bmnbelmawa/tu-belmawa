# BMN Belmawa - Pemantauan — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/bmn/**

```
Pengunjung ──► bmnbelmawa.github.io/tu-belmawa/bmn/   (tampilan statis, cepat)
                 │  fetch POST {fn, args}   (alamat dari config.js)
                 ▼
               Apps Script "BMN Belmawa - Pemantauan" /exec (doPost di Code.gs) ──► Google Sheet
```

- **Lebih cepat dan tanpa bilah Google.** Fiturnya sama dengan versi Apps Script: ringkasan kondisi, daftar aset (unduh Excel), perubahan periode, riwayat impor, serta impor Listing BMN (PDF/Excel) dan kelola data untuk admin.
- **Dashboard terbuka untuk umum.** Impor, hapus periode, dan kosongkan data wajib login admin (akun di sheet PENGGUNA). Token sesi diperiksa di Apps Script.
- **PDF Listing BMN dibaca di browser.** Hanya baris hasil olahan yang dikirim ke Apps Script, bertahap 1.500 baris per kiriman.
- **Keamanan di server.** `doPost` hanya menerima fungsi dalam `API_FUNGSI`: getData, login, checkSession, logout, beginImport, appendChunk, finishImport, deletePeriode, clearAllData. `setup` dan fungsi internal ditolak.
- Repositori ini publik, jadi Code.gs dan isi spreadsheet tidak disimpan di sini.

## Pemasangan pertama

1. **Perbarui Code.gs** di proyek Apps Script BMN dengan versi `2026.12.22-1` (berisi `doPost`).
2. Ganti isi file **Index** di Apps Script dengan `bmn/apps-script/Index.html` (versi terkode, aman dari galat "Invalid or unexpected token").
3. **Terapkan → Kelola deployment → ikon pensil → Versi baru → Terapkan.** Alamat /exec tidak berubah.
   Akses harus **Jalankan sebagai: Saya** dan **Yang memiliki akses: Siapa saja**.
4. Pastikan `window.BMN_API` di `bmn/config.js` sama dengan "URL aplikasi web" deployment tersebut.
5. Buka alamat GitHub di atas.

## Tautan dari portal

- **Portal Layanan TU:** di spreadsheet portal, sheet **Pengaturan**, isi kunci `BMN_URL` dengan `https://bmnbelmawa.github.io/tu-belmawa/bmn/`. Kartu "Barang Milik Negara ↗" lalu muncul di daftar Layanan dan menu Perkantoran.
- **Akses Layanan Internal** (`akses/config.js`): entri `bmn` sudah diisi alamat ini.
- Di dalam aplikasi BMN, sidebar dan jejak menu memuat tautan balik ke Portal Layanan TU.

## Memperbarui tampilan

1. Ubah `bmn/sumber/Index.html` (kode yang bisa dibaca).
2. Jalankan `python3 bmn/build.py` → `bmn/index.html` (GitHub).
3. Jalankan `python3 bmn/build.py --apps-script` → `bmn/apps-script/Index.html` (tempel ke file Index di Apps Script).
4. Commit. GitHub Pages memperbarui situs dalam 1–2 menit.

Impor data baru tidak perlu langkah ini karena data dibaca langsung dari Apps Script.

## Bila halaman menampilkan galat

| Pesan | Penyebab |
|---|---|
| Alamat server belum diatur | `config.js` kosong atau alamatnya salah |
| Respons server tidak valid | Akses deployment bukan "Siapa saja", atau Code.gs belum memakai versi dengan `doPost` |
| Tidak dapat terhubung ke server | Koneksi internet, atau alamat /exec salah |
| Sesi login berakhir | Sesi (6 jam) habis. Masuk lagi |
