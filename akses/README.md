# Akses Layanan Internal — TU Belmawa

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/akses/**

Satu halaman berisi tautan ke aplikasi yang memerlukan login:

| Layanan | Kategori | Tampilan utama |
|---|---|---|
| Pemantauan Realisasi Anggaran | Keuangan | `/tu-belmawa/realisasi-anggaran/` |
| Dashboard Kepegawaian | Kepegawaian | `/dashboard-kepegawaian/` |
| SIKEU Belmawa | Keuangan | `/sikeu-belmawa/` |
| Pertanggungjawaban Keuangan Kegiatan | Keuangan | `/tu-belmawa/lpj-kegiatan/` |
| SIKEU BAPOMI | Keuangan | `/sikeu-bapomi/` |
| Layanan TU Belmawa | Layanan TU | `/tu-belmawa/` |
| Generator Proposal (KAK) | Dokumen | `/tu-belmawa/kak/` |
| Pengelolaan Persediaan | BMN & Persediaan | `/tu-belmawa/persediaan/` |
| BMN Belmawa - Pemantauan | BMN & Persediaan | `/tu-belmawa/bmn/` |
| Pemantauan Magang (MagangHub) | Kepegawaian | `/tu-belmawa/maganghub/` |
| Agenda Pimpinan (SIAP-DIR) | Persuratan | `/tu-belmawa/agenda-pimpinan/` |

## Cara kerja dan keamanan

```
Pengguna ──► /tu-belmawa/akses/  (daftar tautan, statis)
                 │ klik
                 ▼
             Aplikasi tujuan ──► login aplikasi ──► Apps Script ──► Google Sheet privat
```

- Halaman ini **tidak** memeriksa sandi dan **tidak** menyimpan data. Keamanan tetap di login masing-masing aplikasi (Apps Script memeriksa token sesi).
- Karena repositori publik, **jangan** menaruh sandi, token, atau API key di `config.js` maupun di halaman ini. Kata sandi berbasis JavaScript di halaman statis bisa dibaca siapa pun lewat "View source", jadi sengaja tidak dipakai.
- Halaman diberi `noindex` agar tidak muncul di mesin pencari, dan `no-referrer` agar alamat asal tidak terkirim ke aplikasi tujuan.
- Yang disimpan di browser hanya daftar "Terakhir dibuka" dan pilihan "Buka di tab baru".

## Pemasangan

1. Di repositori `tu-belmawa`, pilih **Add file → Upload files**.
2. Unggah folder `akses/` (berisi `index.html`, `config.js`, `README.md`), lalu **Commit changes**.
3. Tunggu 1–2 menit, lalu buka alamat di atas. Tidak perlu mengubah Apps Script.
4. (Opsional) Tambahkan menu/tautan "Akses Internal" di panel admin portal TU, atau buat short link di `link.kemdiktisaintek.go.id`.

## Menambah atau mengubah layanan

Sunting `akses/config.js` saja: tambahkan satu blok `{ ... }` dengan kolom `id`, `nama`, `ket`, `kategori`, `ikon`, `url`, `cadangan` (opsional), `login`, `tingkat`. Commit, dan halaman langsung terbarui.

Ikon yang tersedia: `anggaran`, `grafik`, `pegawai`, `dompet`, `gedung`, `dokumen`, `kamera`, `kunci`, `kotak`, `kalender`, `toga`.

Bila `url` dikosongkan, kartu tetap tampil dengan tanda **Alamat belum diisi**.

## Pintasan papan ketik

- `/` — ke kotak pencarian
- `1`–`9` — buka layanan sesuai nomor kartu
- `Enter` di kotak pencarian — buka hasil pertama
- `Esc` — kosongkan pencarian

## Catatan tautan Cadangan

Tautan *Cadangan* membuka alamat `/exec` Apps Script langsung. Untuk Realisasi Anggaran yang aksesnya masih "Hanya saya sendiri", tautan ini hanya bisa dibuka saat masuk dengan akun Google pemilik.
