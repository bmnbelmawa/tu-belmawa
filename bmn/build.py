#!/usr/bin/env python3
"""Merakit tampilan BMN Belmawa - Pemantauan.

Pakai:
  python3 bmn/build.py                 -> bmn/index.html (GitHub Pages)
  python3 bmn/build.py --apps-script   -> bmn/apps-script/Index.html (untuk ditempel ke file Index di Apps Script)

Sumber: bmn/sumber/Index.html (kode tampilan yang bisa dibaca) + jembatan.js.
Alamat /exec TIDAK ditanam di sini, melainkan di config.js, supaya bisa diganti tanpa build ulang.

Versi Apps Script dikemas base64: HtmlService mengubah sebagian JavaScript saat menyisipkannya ke halaman
(galat "Invalid or unexpected token"), jadi skrip utama dikirim sebagai teks terkode lalu dibuka di browser.
"""
import base64, pathlib, re, sys

AKAR = pathlib.Path(__file__).resolve().parent


def ganti(teks, lama, baru):
    if teks.count(lama) != 1:
        sys.exit('Pola tidak ditemukan tepat satu kali di sumber/Index.html: ' + lama[:60])
    return teks.replace(lama, baru, 1)


KEPALA = """<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<link rel="preconnect" href="https://script.google.com">
<link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>
<link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>"""

JEMBATAN = """<script src="config.js"></script>
<script>
%s
</script>
</head>"""


def github(h):
    h = ganti(h, '<base target="_top">\n', '')
    h = ganti(h, '<meta charset="utf-8">', KEPALA)
    h = ganti(h, '</head>', JEMBATAN % (AKAR / 'jembatan.js').read_text(encoding='utf-8').strip())
    return h


def apps_script(h):
    utama = list(re.finditer(r'<script>(.*?)</script>', h, re.S))[-1]
    b64 = base64.b64encode(utama.group(1).encode('utf-8')).decode()
    baris = '\n'.join(b64[i:i + 100] for i in range(0, len(b64), 100))
    pemuat = ('<script id="appCode" type="text/plain">\n' + baris + '\n</script>\n<script>\n'
              '(function(){try{var t=document.getElementById("appCode").textContent.replace(/\\s+/g,"");'
              'var b=atob(t),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);'
              'var s=document.createElement("script");s.text=new TextDecoder("utf-8").decode(u);document.body.appendChild(s);}'
              'catch(e){window.__BMN_ERR&&window.__BMN_ERR.push("Loader: "+e.message);}})();\n</script>')
    return h[:utama.start()] + pemuat + h[utama.end():]


def main():
    h = (AKAR / 'sumber' / 'Index.html').read_text(encoding='utf-8')
    if '--apps-script' in sys.argv:
        out = AKAR / 'apps-script' / 'Index.html'
        out.parent.mkdir(exist_ok=True)
        out.write_text(apps_script(h), encoding='utf-8')
    else:
        out = AKAR / 'index.html'
        out.write_text(github(h), encoding='utf-8')
    print('%s dibuat (%d KB).' % (out.relative_to(AKAR.parent), out.stat().st_size // 1024))


if __name__ == '__main__':
    main()
