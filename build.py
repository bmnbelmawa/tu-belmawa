#!/usr/bin/env python3
"""Merakit index.html statis untuk GitHub Pages dari file portal Apps Script.

Pakai:  python3 build.py
Sumber: sumber/Index.html, Styles.html, Script.html, QR.html (salinan persis dari proyek Apps Script) + sumber/jembatan.js
Hasil:  index.html di akar repositori.

Setiap kali Index/Styles/Script/QR di Apps Script diperbarui, salin ke folder sumber/ lalu jalankan ulang skrip ini.
"""
import pathlib, re, sys

# Alamat /exec portal Apps Script (backend data). Ganti bila deployment berubah.
API_URL = 'https://script.google.com/macros/s/AKfycbzkvtq2_su3-6YIY3JrB0gjPazLU1F7nbEqGGRq_l1FoEgYSKWcdVbbYZzkENRm28T_/exec'
GAYA_BAWAAN = 'gaya-direktorat gaya-modern gaya-kemdikti'

AKAR = pathlib.Path(__file__).resolve().parent
SRC = AKAR / 'sumber'


def baca(nama):
    return (SRC / nama).read_text(encoding='utf-8')


def ganti(teks, lama, baru):
    if lama not in teks:
        sys.exit('Pola tidak ditemukan di Index.html: ' + lama[:60])
    return teks.replace(lama, baru, 1)


AWAL = """<title>Tata Usaha · Direktorat Belmawa</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Portal layanan Tata Usaha Direktorat Pembelajaran dan Kemahasiswaan — peminjaman ruang rapat dan kendaraan dinas, jadwal, pemantauan, dan aplikasi perkantoran.">
  <meta name="theme-color" content="#00162F">
  <link rel="preconnect" href="https://script.google.com">
  <link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>
  <script>
  // Halaman yang dirender Apps Script (layar TV, buku tamu) dialihkan ke /exec dengan parameter yang sama.
  window.TU_API = %(api)s;
  (function () {
    var q = new URLSearchParams(location.search), p = (q.get('page') || '').toLowerCase();
    if (p === 'layar' || p === 'kiosk' || q.has('tamu')) location.replace(window.TU_API + location.search);
  })();
  </script>
"""

TEMA_AWAL = """<script>
  // Tampilan pertama memakai tema yang tersimpan dari kunjungan sebelumnya (diperbarui otomatis setelah data dimuat).
  (function () {
    try {
      var t = JSON.parse(localStorage.getItem('tuTema') || 'null'); if (!t) return;
      var g = t.gaya, b = document.body, r = document.documentElement.style, hex = /^#[0-9a-f]{6}$/i;
      if (['klasik', 'direktorat', 'modern', 'kemdikti'].indexOf(g) > -1) {
        b.className = g === 'kemdikti' ? '%(gaya)s' : g === 'modern' ? 'gaya-direktorat gaya-modern' : 'gaya-' + g;
      }
      if (hex.test(t.utama)) r.setProperty('--utama', t.utama);
      var bn = hex.test(t.banner) ? t.banner : t.utama; if (hex.test(bn)) r.setProperty('--hero', bn);
      if (hex.test(t.aksen)) r.setProperty('--gold', t.aksen);
      if (hex.test(t.latar)) r.setProperty('--bg', t.latar);
    } catch (e) { /* abaikan */ }
  })();
  </script>
"""

PARAM = """<script>
  (function () {
    var q = new URLSearchParams(location.search);
    var p = (q.get('page') || '').toLowerCase(), k = q.get('kode') || '', s = q.get('s') || '';
    window.INITIAL_PAGE = /^[a-z0-9-]{1,60}$/.test(p) ? p : 'home';
    window.KODE_AWAL = /^[A-Za-z0-9-]{4,40}$/.test(k) ? k : '';
    window.KODE_SURVEI = /^[A-Za-z0-9]{4,40}$/.test(s) ? s : '';
  })();
  </script>
  <script>
%(jembatan)s
  </script>"""


def main():
    h = baca('Index.html')
    h = ganti(h, '<base target="_top">\n', '')
    h = ganti(h, '<meta charset="utf-8">\n', '<meta charset="utf-8">\n  ' + AWAL % {'api': repr(API_URL).replace("'", '"')})
    h = ganti(h, "<?!= include('Styles'); ?>", baca('Styles.html'))
    h = ganti(h, '<style id="temaAwal"><?!= temaCss ?></style>', '<style id="temaAwal"></style>')
    h = ganti(h, 'class="<?= gayaCls ?>">', 'class="%s">\n  %s' % (GAYA_BAWAAN, TEMA_AWAL % {'gaya': GAYA_BAWAAN}))
    h = ganti(h, 'class="site-header <?= heroCls ?>"', 'class="site-header"')
    h = re.sub(r'<script>var INITIAL_PAGE = .*?</script>', lambda m: PARAM % {'jembatan': baca('jembatan.js')}, h, count=1)
    h = ganti(h, "<?!= include('QR'); ?>", baca('QR.html'))
    h = ganti(h, "<?!= include('Script'); ?>", baca('Script.html'))
    sisa = re.findall(r'<\?[=!]?.{0,40}', h)
    if sisa:
        sys.exit('Masih ada scriptlet Apps Script: %s' % sisa[:3])
    (AKAR / 'index.html').write_text(h, encoding='utf-8')
    versi = re.search(r'data-versi="([^"]+)"', h)
    print('index.html dibuat (%d KB), versi %s' % (len(h.encode()) // 1024, versi.group(1) if versi else '?'))


if __name__ == '__main__':
    main()
