# MagangHub Belmawa — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/maganghub/**

```
Pengguna ──► bmnbelmawa.github.io/tu-belmawa/maganghub/   (pembuka statis)
               │  1. fetch POST {fn:'__halaman'}  → isi file Index (disimpan di perangkat)
               │  2. fetch POST {fn:'api', args:[token, fungsi, argumen]}
               ▼
             Apps Script "MagangApps" /exec (Api.gs → doPost)  ──►  Google Sheets basis data
```

- **Tanpa bilah Google.** Tulisan "Aplikasi ini dibuat oleh pengguna Google Apps Script" tidak muncul.
- **Lebih cepat.** Tampilan disimpan di perangkat, jadi kunjungan berikutnya langsung tampil. Versi tampilan diperiksa di latar belakang.
- **Selalu sama dengan Apps Script.** Halaman ini tidak menyalin Index. Isinya diambil dari Apps Script, jadi perubahan di Index cukup dilakukan di Apps Script. Versi barunya terpakai pada kunjungan berikutnya (paling lambat setelah halaman dibuka dua kali).
- **Keamanan tetap sama.** Hanya `api`, `apiMasuk`, dan `apiInfoMasuk` yang bisa dipanggil. Semua data tetap melewati pemeriksaan token sesi (email + kode masuk). Fungsi pemeliharaan seperti `setup` ditolak.
- **Masuk ulang sekali.** Sesi masuk tersimpan per alamat. Pengguna yang beralih dari tautan /exec ke alamat GitHub perlu masuk sekali lagi dengan email dan kode masuk.
- **Tautan Salin pesan.** Pesan kode masuk yang disalin dari halaman Pengguna otomatis memakai alamat GitHub ini.

## Bagian di Apps Script

Proyek **MagangApps** punya file **Api.gs** berisi `doPost`. File ini hanya menambah pintu API dan tidak mengubah code.gs maupun Index.

Deployment yang dipakai halaman ini:

`https://script.google.com/macros/s/AKfycbwaEGanyghdSpKyQ53W2-2a93kNMhnFlGwyK5pW2UtcbEKHInXxuJ6t0JNjbxt7SeCZ/exec`

- Akses deployment harus **Yang memiliki akses: Siapa saja** dan **Jalankan sebagai: Saya**.
- Setelah mengubah code.gs, Api.gs, atau Index, pilih **Terapkan → Kelola deployment → Edit → Versi baru → Terapkan** pada deployment di atas. Alamat /exec tidak berubah.
- Bila suatu saat memakai *deployment baru* (alamat /exec berganti), ubah `var API` di `maganghub/index.html`, lalu commit.

## Halaman presensi peserta (`presensi/`)

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/maganghub/presensi/**

Cara kerjanya sama: isi file **HalamanPublik** diambil dari proyek Apps Script **MagangHub Publik** lewat `doPost` di **Api.gs**.

- Fungsi yang bisa dipanggil hanya `apiPublik` (daftar nama), `apiRiwayat`, dan `apiKirimPresensi`. Dua yang terakhir tetap memeriksa kode akses peserta. Fungsi seperti `izinkan` ditolak.
- Deployment: `https://script.google.com/macros/s/AKfycbwkcA-1ovMEhkCY4__UhxQqt-EPgTdYKkWcoiOjo4AOAiTSQboUZOREm2AZ8m6UqUuh0g/exec`
- Setelah mengubah Publik.gs, Api.gs, Konfigurasi.gs, atau HalamanPublik, buat **Versi baru** pada deployment di atas.
- Alamat /exec presensi juga menampilkan halaman pengalihan ke alamat GitHub. Tambahkan `?asli=1` untuk membuka versi Apps Script.
- Lokasi GPS untuk presensi bekerja lebih andal di alamat GitHub, karena halaman tidak lagi berada di dalam bingkai Google.

## Alamat /exec lama

Alamat /exec dashboard kini menampilkan halaman singkat yang mengarahkan ke alamat GitHub (fungsi `halamanPindah_` di Api.gs, dipanggil dari `doGet`).
Untuk tetap membuka versi Apps Script, tambahkan `?asli=1` di belakang alamat /exec. Alamat tujuan bisa diganti lewat Properti skrip `URL_FRONTEND`.

## Bila halaman tidak terbuka

Halaman menampilkan tombol **Coba lagi** dan **Buka versi Apps Script** (alamat /exec dengan `?asli=1`). Versi Apps Script tetap bisa dipakai kapan saja.
