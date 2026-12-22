#!/usr/bin/env python3
"""Merakit tampilan GitHub Pages Agenda Pimpinan (SIAP-DIR) dari file HTML proyek Apps Script.

Pakai:  python3 agenda-pimpinan/build.py
Sumber: agenda-pimpinan/sumber/Index.html, Tindaklanjut.html, Layar.html
        (salinan persis file di Apps Script) + jembatan.js
Hasil:  agenda-pimpinan/index.html        dashboard sekretaris/pimpinan (login)
        agenda-pimpinan/tindaklanjut.html halaman penerima disposisi (?t= / ?u=)
        agenda-pimpinan/layar.html        layar TV (?tv=)

Alamat /exec TIDAK ditanam di sini, melainkan di config.js, supaya bisa diganti tanpa build ulang.
"""
import pathlib, sys

AKAR = pathlib.Path(__file__).resolve().parent
SRC = AKAR / 'sumber'


def ganti(teks, lama, baru, nama, pertama=False):
    if teks.count(lama) < 1 or (not pertama and teks.count(lama) != 1):
        sys.exit('Pola tidak ditemukan tepat satu kali di sumber/%s: %s' % (nama, lama[:60]))
    return teks.replace(lama, baru, 1)


KEPALA = """<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>%s</title>
<link rel="preconnect" href="https://script.google.com">
<link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>"""

# Tautan lama di email/WhatsApp mengarah ke .../agenda-pimpinan/?t=… ; arahkan ke halaman yang sesuai.
RUTE = """<script>
(function () {
  var q = new URLSearchParams(location.search);
  if (q.get('tv')) location.replace('layar.html' + location.search);
  else if (q.get('t') || q.get('u')) location.replace('tindaklanjut.html' + location.search);
})();
</script>"""

JEMBATAN = """<script src="config.js"></script>
<script>
%s
</script>
</head>"""

PARAM = "new URLSearchParams(location.search).get('%s') || ''"


def rakit(nama_sumber, nama_hasil, judul, ganti_tag, rute=False):
    h = (SRC / nama_sumber).read_text(encoding='utf-8')
    h = ganti(h, '<base target="_top">\n', '', nama_sumber)
    # Hanya kemunculan pertama (bagian <head> halaman); kemunculan berikutnya ada di templat cetak lembar disposisi.
    h = ganti(h, '<head>\n<meta charset="utf-8">', '<head>\n' + KEPALA % judul + ('\n' + RUTE if rute else ''), nama_sumber, True)
    h = ganti(h, '</head>', JEMBATAN % (AKAR / 'jembatan.js').read_text(encoding='utf-8').strip(), nama_sumber, True)
    for lama, baru in ganti_tag:
        h = ganti(h, lama, baru, nama_sumber)
    if '<?' in h:
        sys.exit('Masih ada tag template Apps Script (<?...?>) di %s.' % nama_hasil)
    (AKAR / nama_hasil).write_text(h, encoding='utf-8')
    print('%s dibuat (%d KB).' % (nama_hasil, len(h.encode('utf-8')) // 1024))


def main():
    rakit('Index.html', 'index.html', 'SIAP-DIR · Agenda & Disposisi Pimpinan', [
        ("RESET = '<?= reset ?>'", "RESET = (function () { var r = (" + PARAM % 'r' + ").replace(/[^a-zA-Z0-9]/g, '');"
         " if (r && history.replaceState) history.replaceState(null, '', location.pathname); return r; })()"),
    ], rute=True)
    rakit('Tindaklanjut.html', 'tindaklanjut.html', 'Disposisi · SIAP-DIR', [
        ("TOKEN = '<?= token ?>', UNIT = '<?= unit ?>'",
         "TOKEN = (" + PARAM % 't' + ").replace(/[^a-zA-Z0-9]/g, ''), UNIT = (" + PARAM % 'u' + ").replace(/[^a-zA-Z0-9]/g, '')"),
    ])
    rakit('Layar.html', 'layar.html', 'Layar Agenda Pimpinan · SIAP-DIR', [
        ("TV = '<?= tv ?>'", "TV = (" + PARAM % 'tv' + ").replace(/[^a-zA-Z0-9]/g, '')"),
    ])


if __name__ == '__main__':
    main()
