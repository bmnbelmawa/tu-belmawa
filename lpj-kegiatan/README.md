# Pertanggungjawaban Keuangan Kegiatan — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/lpj-kegiatan/**
Pengganti situs https://sites.google.com/view/keu-belmawa (Register Kegiatan, Dashboard, Format LPJ, Akomodasi, Perencanaan).

```
Pengguna ──► lpj-kegiatan/ (tampilan statis) ── fetch POST {fn, arg, token} ──► Apps Script /exec ──► Google Sheet + Drive privat
```

- **Tidak ada data di repositori ini.** Data kegiatan, akun, kode unit, dan berkas berada di Google Sheet dan Drive.
- **Code.gs tidak disimpan di sini** karena repositori ini publik.
- Tidak perlu build. Ubah `index.html`, `gaya.css`, atau `aplikasi.js`, lalu commit.

## Menyambungkan ke Apps Script

1. Terapkan Code.gs sebagai aplikasi web. **Jalankan sebagai: Saya**, **Yang memiliki akses: Siapa saja**.
2. Salin alamat `/exec` ke `window.LPJ_API` di `config.js`, lalu commit.

## Bila halaman menampilkan galat

| Pesan | Penyebab |
|---|---|
| Alamat server belum diatur | `config.js` masih kosong atau alamatnya salah |
| Respons server tidak valid | Akses deployment bukan "Siapa saja" |
| Tidak dapat terhubung ke server | Koneksi internet, atau alamat /exec salah |
| Sesi berakhir, silakan masuk kembali | Sesi petugas (6 jam) habis |
