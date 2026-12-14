#!/usr/bin/env python3
"""Merakit kuesioner-360/index.html (GitHub Pages) dari Index.html proyek Apps Script Kuesioner 360°.

Pakai:  python3 kuesioner-360/build.py
Sumber: kuesioner-360/sumber/Index.html (salinan persis file Index di Apps Script) + kuesioner-360/jembatan.js
Hasil:  kuesioner-360/index.html

Alamat /exec TIDAK ditanam di sini, melainkan di config.js, supaya bisa diganti tanpa build ulang.
"""
import pathlib, sys

AKAR = pathlib.Path(__file__).resolve().parent


def ganti(teks, lama, baru):
    if lama not in teks:
        sys.exit('Pola tidak ditemukan di sumber/Index.html: ' + lama[:60])
    return teks.replace(lama, baru, 1)


KEPALA = """<meta charset="utf-8">
<title>Kuesioner Penilaian 360° · Subbag TU Belmawa</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Kuesioner penilaian 360° Subbagian Tata Usaha Direktorat Pembelajaran dan Kemahasiswaan: penilaian staf terhadap Kasubbag dan penilaian antarrekan, anonim.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0c2340">
<link rel="preconnect" href="https://script.google.com">
<link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>"""

JEMBATAN = """<script src="config.js"></script>
<script>
%s
</script>
<script>
let MODE"""


def main():
    h = (AKAR / 'sumber' / 'Index.html').read_text(encoding='utf-8')
    h = ganti(h, '<base target="_top">\n', '')
    h = ganti(h, '<meta charset="utf-8">', KEPALA)
    h = ganti(h, '<script>\nlet MODE', JEMBATAN % (AKAR / 'jembatan.js').read_text(encoding='utf-8').strip())
    h = ganti(h, "let MODE = '<?= mode ?>';", "let MODE = new URLSearchParams(location.search).has('admin') ? 'admin' : 'user';")
    if '<?' in h:
        sys.exit('Masih ada tag template Apps Script (<?...?>) di hasil rakitan.')
    (AKAR / 'index.html').write_text(h, encoding='utf-8')
    print('index.html dibuat (%d KB).' % (len(h.encode('utf-8')) // 1024))


if __name__ == '__main__':
    main()
