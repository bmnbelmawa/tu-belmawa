# Kuesioner Penilaian 360° Subbag TU — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/kuesioner-360/**
Admin/Kasubbag: tombol **Masuk sebagai admin** di layar token, atau **https://bmnbelmawa.github.io/tu-belmawa/kuesioner-360/?admin**

```
Staf / admin ──► bmnbelmawa.github.io/tu-belmawa/kuesioner-360/   (tampilan statis)
                   │  fetch POST {fn, args}   (alamat dari config.js)
                   ▼
                 Apps Script "Kuesioner 360" /exec (doPost di Code.gs) ──► Google Sheet basis data
```

- **Tanpa bilah Google** dan lebih cepat dibuka. Fitur sama persis dengan versi Apps Script: token, formulir, dashboard hasil staf, halaman admin (Pengaturan, Pegawai & Token).
- **Petunjuk pengisian** bisa dibuka dari tombol di layar token, tombol **Petunjuk** di header, atau langsung lewat **https://bmnbelmawa.github.io/tu-belmawa/kuesioner-360/?petunjuk** (cocok untuk dibagikan saat sosialisasi).
- **Kirim token via WhatsApp**: isi kolom **No. HP** di tab *Pegawai & Token* (boleh saat kuesioner dibuka; tombol *Simpan No. HP saja* tidak mengubah token). Tombol **Kirim WA** membuka `wa.me/<nomor>` berisi pesan token, tinggal tekan kirim. Nomor hanya dikirim ke halaman admin (perlu sandi), tidak pernah ke staf.
- **Ingatkan via WA**: di tab *Progres pengisian*, staf yang belum selesai mendapat tombol **Ingatkan** berisi sisa penilaian, tautan, dan tokennya (hanya saat kuesioner dibuka).
- **Hasil bergrafik** (setelah kuesioner ditutup): gauge nilai, radar per aspek, sebaran jawaban 1–5 per pernyataan, kekuatan/area pengembangan, komentar; untuk antarrekan juga peta nilai staf × aspek (bisa diurutkan), sebaran nilai antarstaf per aspek, sebaran kategori, dan laporan per staf (opsi tampilkan semua untuk dicetak). Grafik dibuat dengan SVG murni tanpa pustaka luar. Staf melihat versi yang sama untuk dirinya sendiri, dengan pembanding rata-rata TU.
- **Keamanan tetap di server.** Hanya `apiInfo`, `apiMasuk`, `apiKirim`, `apiAdmin`, dan `apiAdminAksi` yang dapat dipanggil. Token dan sandi admin diperiksa di Apps Script. Fungsi seperti `setupAwal` ditolak.
- **Tidak ada data di repositori ini.** Nama pegawai, token, jawaban, dan sandi hanya ada di Google Sheet/Apps Script. Code.gs sengaja tidak disimpan di sini karena repositori ini publik.

## Deployment yang dipakai

Proyek Apps Script **Penilaian 360 Pegawai**:

`https://script.google.com/macros/s/AKfycbwKrbtLg5Fjlmt1U0UQC0NH1mG5o2jyqql7rywIR53drZdWu8TbyephXWCfa9DmXrtmug/exec`

Bila suatu saat memakai *deployment baru* (alamat /exec berganti), ubah `window.KUESIONER_API` di `kuesioner-360/config.js`, lalu commit.

## Pemasangan

1. Di proyek Apps Script kuesioner, ganti **Code.gs** dengan versi yang berisi `doPost` dan `URL_FRONTEND`.
2. Pilih **Terapkan → Kelola deployment → Edit → Versi baru → Terapkan**.
   Pastikan **Jalankan sebagai: Saya** dan **Yang memiliki akses: Siapa saja**. Bila pilihannya "Siapa saja yang memiliki akun Google", halaman ini tidak bisa mengambil data.
3. Salin **URL aplikasi web** (berakhiran `/exec`) ke `kuesioner-360/config.js`:
   ```js
   window.KUESIONER_API = 'https://script.google.com/macros/s/AKfy.../exec';
   ```
   Commit. GitHub Pages memperbarui situs dalam 1–2 menit.

Setelah itu alamat /exec lama otomatis mengalihkan ke alamat GitHub (tambahkan `?asli=1` untuk tetap membuka versi Apps Script), dan tombol **Salin pesan** di halaman admin memakai alamat GitHub.

## Memperbarui tampilan

1. Salin isi file **Index** dari Apps Script ke `kuesioner-360/sumber/Index.html`.
2. Jalankan `python3 kuesioner-360/build.py`. Hasilnya `kuesioner-360/index.html`.
3. Commit `sumber/Index.html` dan `index.html`.

Perubahan data atau pengaturan (pegawai, pertanyaan, periode) tidak perlu langkah ini karena dibaca langsung dari Apps Script.

## Bila halaman menampilkan galat

| Pesan | Penyebab |
|---|---|
| Alamat server kuesioner belum diatur | `config.js` masih kosong |
| Respons server tidak valid | Akses deployment bukan "Siapa saja", atau Code.gs belum memakai versi dengan `doPost` |
| Tidak dapat terhubung ke server kuesioner | Koneksi internet, atau alamat /exec salah |
