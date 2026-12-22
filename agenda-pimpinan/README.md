# Agenda Pimpinan (SIAP-DIR) — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/agenda-pimpinan/**

```
Sekretaris/Pimpinan ──► /agenda-pimpinan/                 (login, dashboard, buku agenda, agenda, monitoring)
Penerima disposisi  ──► /agenda-pimpinan/tindaklanjut.html (?t=… satu disposisi, ?u=… kotak disposisi unit)
Layar TV            ──► /agenda-pimpinan/layar.html        (?tv=…)
                          │  fetch POST {fn, args}   (alamat dari config.js)
                          ▼
                        Apps Script "Aplikasi Pengelolaan Agenda Pimpinan" /exec (doPost di Kode.gs)
                          ──► Google Sheet privat, Google Calendar, Drive, Gmail
```

- **Fitur sama persis** dengan versi Apps Script: login dan peran (super admin, sekretaris, pimpinan), buku agenda, Disposisi Pimpinan, agenda dan Google Calendar, monitoring, lembar disposisi, resume harian WhatsApp, pengaturan, layar TV.
- **Tidak ada data di repositori ini.** Isinya hanya kode tampilan. Kode.gs, isi spreadsheet, dan kata sandi tidak diunggah karena repositori publik.
- **Keamanan tetap di server.** `doPost` hanya menerima fungsi dalam daftar `API_FUNGSI`. Token sesi (login) dan token disposisi diperiksa di Apps Script. `setup`, fungsi menu, pemicu harian, dan fungsi internal ditolak.
- **Tautan di email, WhatsApp, dan layar TV** mengarah ke GitHub bila kunci `URL_FRONTEND` di sheet Pengaturan diisi alamat di atas. Alamat /exec lama otomatis dialihkan ke GitHub.
  Tautan cadangan (tampilan Apps Script asli): tambahkan `?asli=1` pada alamat /exec.

## Deployment yang dipakai

`https://script.google.com/macros/s/AKfycbw_gzKQfv9h9j9lFue9F3xKF1F8yVeorH_UxI2eHBFT8QyQl6kgFFiTO82KzTt_P_hh/exec`

Akses deployment: **Jalankan sebagai: Saya (bmn.belmawa)** dan **Yang memiliki akses: Siapa saja**.
Bila memakai deployment baru (alamat /exec berganti), ubah `window.AGENDA_API` di `config.js`, lalu commit.
Untuk perubahan Kode.gs biasa, cukup **Kelola deployment → Edit → Versi baru**; alamat tidak berubah.

## Memperbarui tampilan

Setiap kali Index, Tindaklanjut, atau Layar di Apps Script diubah:

1. Salin isinya ke `agenda-pimpinan/sumber/` dengan nama yang sama (`Index.html`, `Tindaklanjut.html`, `Layar.html`).
2. Jalankan `python3 agenda-pimpinan/build.py`. Hasilnya `index.html`, `tindaklanjut.html`, `layar.html`.
3. Commit file sumber dan hasil. GitHub Pages memperbarui situs dalam 1–2 menit.

Perubahan data (surat, agenda, pengguna, pengaturan) tidak perlu langkah ini karena dibaca langsung dari Apps Script.

## Bila halaman menampilkan galat

| Pesan | Penyebab |
|---|---|
| Alamat server belum diatur | `config.js` kosong atau alamatnya salah |
| Respons server tidak valid | Akses deployment bukan "Siapa saja", atau Kode.gs belum memakai versi dengan `doPost` |
| Tidak dapat terhubung ke server | Koneksi internet, atau alamat /exec salah |
| Sesi berakhir, silakan masuk kembali | Sesi login habis. Masuk lagi |
