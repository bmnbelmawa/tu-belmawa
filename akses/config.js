/*
 * DAFTAR LAYANAN — satu-satunya file yang perlu diubah untuk menambah,
 * menghapus, atau mengganti alamat layanan. Simpan, commit, selesai.
 *
 * File ini HANYA berisi alamat. Jangan pernah menulis sandi, token,
 * atau API key di sini: repositori ini publik.
 *
 * Kolom:
 *   id        : kode unik singkat (huruf kecil, tanpa spasi)
 *   nama      : judul kartu
 *   ket       : penjelasan singkat
 *   kategori  : pengelompokan (Keuangan, Kepegawaian, Layanan TU, Dokumen, ...)
 *   ikon      : salah satu dari: anggaran, pegawai, dompet, gedung, dokumen, kamera, grafik, kunci,
 *               kotak, kalender, toga
 *   (url kosong = kartu tampil dengan tanda "Alamat belum diisi")
 *   url       : alamat tampilan utama (GitHub Pages)
 *   cadangan  : (opsional) alamat /exec Apps Script, dipakai bila tampilan GitHub bermasalah
 *   login     : petunjuk akun yang dipakai untuk masuk (tanpa sandi!)
 *   tingkat   : 'rahasia' | 'internal' | 'publik'
 */
window.AKSES_LAYANAN = [
  {
    id: 'anggaran',
    nama: 'Pemantauan Realisasi Anggaran',
    ket: 'Capaian dan sisa anggaran per program, RO, komponen, dan akun dari Laporan FA Detail SAKTI. Data dipisah per Tahun Anggaran.',
    kategori: 'Keuangan',
    ikon: 'anggaran',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/realisasi-anggaran/',
    cadangan: 'https://script.google.com/macros/s/AKfycbytp6myaR5uFoIYZJXrw7NoIiJ5q1Cos1emCKQXXNbuC9XeEVMnA8UQmRrsEybm_Gpm/exec',
    login: 'Akun aplikasi Realisasi Anggaran',
    tingkat: 'rahasia'
  },
  {
    id: 'kepegawaian',
    nama: 'Dashboard Kepegawaian',
    ket: 'Masa kerja, golongan, pendidikan, dan demografi pegawai dari Database Pegawai Dit. Belmawa.',
    kategori: 'Kepegawaian',
    ikon: 'pegawai',
    url: 'https://bmnbelmawa.github.io/dashboard-kepegawaian/',
    cadangan: 'https://script.google.com/macros/s/AKfycby2i1puTKXaWh4_hLib239ncCn-rzAYsuaC12vKH9vo8OyvDmZDYeSLHQeMBKGYYQgM3Q/exec',
    login: 'Akun aplikasi Dashboard Kepegawaian',
    tingkat: 'rahasia'
  },
  {
    id: 'sikeu',
    nama: 'SIKEU Belmawa',
    ket: 'Keuangan satker: RAB dan LPJ perjalanan dinas, hotel, SBM, UP/TUP/KKP, pengeluaran operasional, pajak, dan rekonsiliasi bank.',
    kategori: 'Keuangan',
    ikon: 'dompet',
    url: 'https://bmnbelmawa.github.io/sikeu-belmawa/',
    cadangan: '',     // isi alamat /exec Apps Script "App Keuangan" bila ingin tautan cadangan
    login: 'Akun SIKEU sesuai peran (pengusul, PPK, BPP, BP, KPA, staf keuangan)',
    tingkat: 'rahasia'
  },
  {
    id: 'lpj',
    nama: 'Pertanggungjawaban Keuangan Kegiatan',
    ket: 'Register kegiatan, dashboard, format LPJ, akomodasi, dan perencanaan kegiatan (pengganti situs keu-belmawa).',
    kategori: 'Keuangan',
    ikon: 'dokumen',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/lpj-kegiatan/',
    cadangan: 'https://script.google.com/macros/s/AKfycbyKZyyIo96zgMkNg0mmGF5NARKO2Lfyf6JunvQ7_ou8XuwQBnQOPje9DRSlgXP5D7oF/exec',
    login: 'Akun pengusul / pengelola keuangan',
    tingkat: 'rahasia'
  },
  {
    id: 'bapomi',
    nama: 'SIKEU BAPOMI',
    ket: 'Keuangan BAPOMI: iuran anggota dan pengurus, pengeluaran, laporan periode, dan rekonsiliasi bank.',
    kategori: 'Keuangan',
    ikon: 'dompet',
    url: 'https://bmnbelmawa.github.io/sikeu-bapomi/',
    cadangan: 'https://script.google.com/macros/s/AKfycbwHUQJfafXj7LBVGEq6OYe_Xa-77GpNq18DOz0-9vkLtVYBqi1xnn2gmXIwbAX_h-TP/exec',
    login: 'Akun pengurus / admin SIKEU BAPOMI',
    tingkat: 'rahasia'
  },
  {
    id: 'tu',
    nama: 'Layanan TU Belmawa',
    ket: 'Portal TU: ruang rapat, kendaraan dinas, buku tamu, pemantauan, CCTV, survei, dan panel admin.',
    kategori: 'Layanan TU',
    ikon: 'gedung',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/',
    cadangan: 'https://script.google.com/macros/s/AKfycbzkvtq2_su3-6YIY3JrB0gjPazLU1F7nbEqGGRq_l1FoEgYSKWcdVbbYZzkENRm28T_/exec',
    login: 'Publik; panel admin memakai nama pengguna & sandi admin',
    tingkat: 'internal'
  },
  {
    id: 'kak',
    nama: 'Generator Proposal (KAK)',
    ket: 'Draf Proposal Kegiatan, Surat Tugas, dan Undangan dalam format Word, dibantu AI.',
    kategori: 'Dokumen',
    ikon: 'dokumen',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/kak/',
    cadangan: 'https://script.google.com/macros/s/AKfycbw8ZiNLHvArW2GKUqkVvonCaL7nH8M68wAGKN9rGe6imdZLnT-2DvDNmihWy6OQ3lULAw/exec',
    login: 'Akun aplikasi KAK Generator',
    tingkat: 'internal'
  },
  {
    id: 'persediaan',
    nama: 'Pengelolaan Persediaan',
    ket: 'Stok ATK, permintaan barang, barang masuk/keluar, stok opname, dan laporan sesuai SAKTI Modul Persediaan.',
    kategori: 'BMN & Persediaan',
    ikon: 'kotak',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/persediaan/',
    cadangan: 'https://script.google.com/macros/s/AKfycbydqwHfHtI20uHJ6-4l6tk7ivzZ3pFpy06tWlFfkQmyQ_T1MlXhKZcTUR7RxopIzc1j9Q/exec',
    login: 'Dashboard stok publik; admin, operator, dan validator persediaan login',
    tingkat: 'internal'
  },
  {
    id: 'bmn',
    nama: 'BMN Belmawa - Pemantauan',
    ket: 'Kondisi Barang Milik Negara (baik, rusak ringan, rusak berat), daftar aset, dan perubahan per periode dari Listing BMN SAKTI.',
    kategori: 'BMN & Persediaan',
    ikon: 'grafik',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/bmn/',
    cadangan: 'https://script.google.com/macros/s/AKfycbzV2dzGQKDAeoyo8jT-lCgNuStSS_68B5O5fivm5ii0hKFbhuhJIHlK7CFYuu6mGHHMHg/exec',
    login: 'Dashboard publik; impor dan ubah data memerlukan login admin',
    tingkat: 'internal'
  },
  {
    id: 'magang',
    nama: 'Pemantauan Magang (MagangHub)',
    ket: 'Dashboard Monev MagangHub: data peserta, presensi, log harian, dan penilaian peserta magang.',
    kategori: 'Kepegawaian',
    ikon: 'toga',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/maganghub/',
    cadangan: 'https://script.google.com/macros/s/AKfycbwaEGanyghdSpKyQ53W2-2a93kNMhnFlGwyK5pW2UtcbEKHInXxuJ6t0JNjbxt7SeCZ/exec',
    login: 'Email terdaftar + kode masuk',
    tingkat: 'rahasia'
  },
  {
    id: 'agenda',
    nama: 'Agenda Pimpinan (SIAP-DIR)',
    ket: 'Agenda Direktur (Google Calendar), buku agenda surat masuk, disposisi, dan pemantauan tindak lanjut.',
    kategori: 'Persuratan',
    ikon: 'kalender',
    url: 'https://bmnbelmawa.github.io/tu-belmawa/agenda-pimpinan/',
    cadangan: 'https://script.google.com/macros/s/AKfycbw_gzKQfv9h9j9lFue9F3xKF1F8yVeorH_UxI2eHBFT8QyQl6kgFFiTO82KzTt_P_hh/exec?asli=1',
    login: 'Akun SIAP-DIR (super admin, sekretaris, pimpinan); penerima disposisi cukup lewat tautan email/WA',
    tingkat: 'rahasia'
  }
];
