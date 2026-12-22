# Portal TU Belmawa — frontend GitHub Pages

Tampilan portal (HTML/CSS/JS) dilayani GitHub Pages sehingga halaman langsung terbuka. Data tetap di Google Sheet melalui Apps Script (`doPost` di Code.gs).

```
Pengunjung ──► https://bmnbelmawa.github.io/tu-belmawa/   (tampilan, statis, cepat)
                 │  fetch POST JSON
                 ▼
               Apps Script /exec  ──►  Google Sheet (data, email, Telegram)
```

- **Lebih cepat:** halaman tidak lagi dirender ulang oleh Apps Script. Bootstrap (ruang, kendaraan, pengaturan) disimpan di perangkat selama 15 menit, jadi kunjungan berikutnya langsung tampil, lalu data diperbarui di latar belakang.
- **Tanpa bingkai Google:** banner "Aplikasi ini dibuat oleh pengguna Google Apps Script" tidak muncul lagi.
- **Fitur tetap sama:** pengajuan ruang dan kendaraan, kode registrasi, jadwal, pemantauan, CCTV, survei (`?page=survei&s=KODE`), dan panel admin (login nama pengguna dan sandi) memanggil fungsi yang sama di Apps Script.
- **Layar TV dan buku tamu** (`?page=layar`, `?tamu=`) tetap dirender Apps Script. Bila dibuka dengan alamat GitHub, otomatis dialihkan ke `/exec`.

## Pemasangan pertama

1. **Perbarui Apps Script** dengan Code.gs, Index, Styles, dan Script versi 2026.12.12-1. Code.gs kini berisi `doPost`.
   Setelah itu pilih **Terapkan → Kelola deployment → Edit → Versi baru**. Alamat /exec tidak berubah.
   Akses deployment harus **"Siapa saja"**, bukan "Siapa saja yang memiliki akun Google".
2. **Buat repositori** di github.com: **New repository**, nama `tu-belmawa`, jenis **Public**, lalu **Create**.
3. Pilih **Add file → Upload files**, seret seluruh isi folder ini (`index.html`, `README.md`, `build.py`, folder `sumber/`), lalu **Commit changes**.
4. Buka **Settings → Pages**. Di bagian Source pilih **Deploy from a branch**, Branch **main**, folder **/(root)**, lalu **Save**.
   Dalam 1–2 menit portal aktif di `https://bmnbelmawa.github.io/tu-belmawa/`.
5. Di sheet **Pengaturan**, isi kunci **URL_FRONTEND** dengan alamat tersebut.
   Setelah itu tautan di email, Telegram, dan QR survei mengarah ke GitHub.
   Bila baris URL_FRONTEND belum ada, tambahkan baris baru: Kunci `URL_FRONTEND`, Nilai alamat GitHub.
6. (Opsional) Arahkan short link `link.kemdiktisaintek.go.id/tu-belmawa` dan sematan Blogspot ke alamat GitHub.

## Memperbarui tampilan

Setiap kali Index, Styles, Script, atau QR di Apps Script diubah:

1. Salin keempat file tersebut ke folder `sumber/` dengan nama yang sama (`.html`).
2. Jalankan `python3 build.py`. Hasilnya `index.html` yang baru.
3. Unggah `index.html` (dan file `sumber/` yang berubah) ke repositori. GitHub Pages memperbarui situs dalam 1–2 menit.

Perubahan yang hanya menyangkut data atau pengaturan (ruang, halaman profil, tema) tidak perlu langkah ini, karena dibaca langsung dari Apps Script.

## Catatan

- Bila alamat /exec berganti (deployment baru, bukan versi baru), ubah `API_URL` di `build.py`, lalu build ulang.
- Hanya fungsi yang ada di daftar `API_FUNGSI` (Code.gs) yang bisa dipanggil dari luar. Fungsi admin tetap memeriksa token sesi.
  Fungsi pemeliharaan (setup, hapus sheet, kunci CCTV) tidak bisa dipanggil.
- Repositori ini hanya berisi tampilan. Code.gs, isi spreadsheet, token Telegram, dan kata sandi admin tidak ikut diunggah.

## Aplikasi lain di repositori ini

- **Proposal & Surat Kegiatan (KAK Generator)** — folder `kak/`, alamat `https://bmnbelmawa.github.io/tu-belmawa/kak/`.
  Backend: proyek Apps Script "KAK Generator" (`doPost`). Lihat `kak/README.md`.
- **MagangHub Belmawa (monitoring & evaluasi magang)** — folder `maganghub/`, alamat `https://bmnbelmawa.github.io/tu-belmawa/maganghub/`.
  Backend: proyek Apps Script "MagangApps" (`doPost` di Api.gs). Lihat `maganghub/README.md`.
- **Aplikasi Pengelolaan Persediaan - Belmawa** — folder `persediaan/`, alamat `https://bmnbelmawa.github.io/tu-belmawa/persediaan/`.
  Backend: proyek Apps Script Persediaan (`doPost` di Code.gs). Lihat `persediaan/README.md`.
  Agar muncul di portal TU, isi kunci **PERSEDIAAN_URL** di sheet Pengaturan portal TU dengan alamat tersebut.
- **BMN Belmawa - Pemantauan (kondisi Barang Milik Negara)** — folder `bmn/`, alamat `https://bmnbelmawa.github.io/tu-belmawa/bmn/`.
  Backend: proyek Apps Script "BMN Belmawa - Pemantauan" (`doPost` di Code.gs). Lihat `bmn/README.md`.
- **Presensi MagangHub (halaman peserta)** — folder `maganghub/presensi/`, alamat `https://bmnbelmawa.github.io/tu-belmawa/maganghub/presensi/`.
  Backend: proyek Apps Script "MagangHub Publik" (`doPost` di Api.gs).

## Aplikasi lain di repositori ini

- **Kuesioner Penilaian 360° Subbag TU**: `kuesioner-360/` → https://bmnbelmawa.github.io/tu-belmawa/kuesioner-360/ (lihat `kuesioner-360/README.md`)
- **Agenda Pimpinan (SIAP-DIR)**: `agenda-pimpinan/` → https://bmnbelmawa.github.io/tu-belmawa/agenda-pimpinan/ (lihat `agenda-pimpinan/README.md`)
