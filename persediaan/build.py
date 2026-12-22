#!/usr/bin/env python3
"""Merakit persediaan/index.html (GitHub Pages) dari file Index proyek Apps Script Persediaan.

Pakai:  python3 persediaan/build.py
Sumber: persediaan/sumber/Index.html (salinan persis file Index di Apps Script) + jembatan.js
Hasil:  persediaan/index.html

Alamat /exec TIDAK ditanam di sini, melainkan di config.js, supaya bisa diganti tanpa build ulang.
"""
import pathlib, sys

AKAR = pathlib.Path(__file__).resolve().parent


def ganti(teks, lama, baru):
    if teks.count(lama) != 1:
        sys.exit('Pola tidak ditemukan tepat satu kali di sumber/Index.html: ' + lama[:60])
    return teks.replace(lama, baru, 1)


KEPALA = """<meta charset="utf-8">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="../kak/logo.png">
<link rel="preconnect" href="https://script.google.com">
<link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>"""

JEMBATAN = """<script src="config.js"></script>
<script>
%s
</script>
</head>"""

# Di Apps Script nomor lacak disisipkan lewat template (?lacak=); di GitHub dibaca dari alamat halaman.
LACAK_LAMA = 'var INIT_LACAK = <?!= JSON.stringify(lacak) ?>;'
LACAK_BARU = ("var INIT_LACAK = (function () { try { return (new URLSearchParams(location.search).get('lacak') || '')"
              ".replace(/[^A-Za-z0-9-]/g, '').slice(0, 30); } catch (e) { return ''; } })();")


def main():
    h = (AKAR / 'sumber' / 'Index.html').read_text(encoding='utf-8')
    h = ganti(h, '<base target="_top">\n', '')
    h = ganti(h, '<meta charset="utf-8">', KEPALA)
    h = ganti(h, LACAK_LAMA, LACAK_BARU)
    h = ganti(h, '</head>', JEMBATAN % (AKAR / 'jembatan.js').read_text(encoding='utf-8').strip())
    if '<?' in h:
        sys.exit('Masih ada tag template Apps Script (<?...?>) di hasil rakitan.')
    (AKAR / 'index.html').write_text(h, encoding='utf-8')
    print('index.html dibuat (%d KB).' % (len(h.encode('utf-8')) // 1024))


if __name__ == '__main__':
    main()
