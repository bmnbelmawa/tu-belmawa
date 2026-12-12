# Proposal & Surat Kegiatan (KAK Generator) — frontend GitHub Pages

Alamat: **https://bmnbelmawa.github.io/tu-belmawa/kak/**

```
Pengguna ──► bmnbelmawa.github.io/tu-belmawa/kak/   (tampilan statis)
               │  fetch POST {fn, args}
               ▼
             Apps Script "KAK Generator" /exec  ──► AI (Gemini/Claude/ChatGPT), Google Docs → Word, Sheet
```

- Semua logika (login, AI, pembuatan Proposal/Surat Tugas/Undangan .docx, riwayat, pengguna) tetap di Code.gs.
- Halaman ini hanya memanggil fungsi yang terdaftar di `doPost` (Code.gs). Fungsi yang butuh login tetap memeriksa token sesi.
- API key AI, data pegawai, dan dokumen tidak ada di repositori ini.

## Syarat di Apps Script
1. Code.gs berisi fungsi `doPost` (bagian "API UNTUK FRONTEND GITHUB").
2. **Terapkan → Kelola deployment → Edit → Versi baru → Terapkan** setiap kali Code.gs diubah.
3. Akses deployment: **Yang memiliki akses: Siapa saja**.

## Bila alamat /exec berubah
Hanya terjadi bila membuat *deployment baru* (bukan versi baru). Ubah `window.KAK_API` di `kak/index.html`.

## Mengubah tampilan
Sunting `kak/index.html` langsung lalu commit; GitHub Pages memperbarui dalam 1–2 menit.
