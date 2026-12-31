/* Aplikasi Pertanggungjawaban Keuangan Kegiatan — tampilan. Data: Apps Script (alamat di config.js). */
(function () {
'use strict';
var API = String(window.LPJ_API || '').trim();
var $ = function (s, r) { return r ? r.querySelector(s) : (isi && isi.querySelector(s)) || document.querySelector(s); } /* isi dahulu: banner bisa masih memuat judul lama */, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var isi = $('#isi'), dlg = $('#dlg');
function h(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* ---------- alur ---------- */
var ALUR = { SUSUN: ['Penyusunan LPJ', 'PIC'], PERIKSA: ['Pemeriksaan kelengkapan LPJ', 'STAF'], PERBAIKAN: ['Perbaikan dokumen LPJ', 'PIC'], AJUKAN: ['Pengajuan pembayaran ke BP', 'BPP'],
  BP: ['Pemeriksaan dan pembayaran oleh BP', 'BP'], BERKAS: ['Pemberkasan dokumen LPJ', 'STAF'], SAH: ['Pengesahan LPJ', 'PPK'], SELESAI: ['Selesai', ''], BATAL: ['Dibatalkan', ''],
  BPP: ['Verifikasi LPJ', 'BPP'], OLAH: ['Pengolahan data pembayaran', 'STAF'], CEKBAYAR: ['Verifikasi data pembayaran', 'BPP'], TRANSFER: ['Unggah bukti transfer', 'BPP'], TATA: ['Penatausahaan dokumen LPJ', 'BPP'] };
var URUT = ['SUSUN', 'PERIKSA', 'AJUKAN', 'BP', 'BERKAS', 'SAH'], LAMA = ['BPP', 'OLAH', 'CEKBAYAR', 'TRANSFER', 'TATA']; // LAMA: hanya untuk membaca riwayat sebelum alur 31 Desember 2026
var DOKUMEN = ['Surat Undangan', 'Surat Tugas', 'Proposal Kegiatan', 'Notula (Laporan) Kegiatan', 'Daftar Hadir', 'SK Pembayaran Honorarium', 'Paparan Narasumber', 'Form Biodata Narasumber', 'Rincian Biaya Perjalanan Dinas / SPTJM', 'SPPD', 'Invoice Tiket (Jika Ada)', 'Invoice Hotel (Jika Ada)'];
var PERAN = { ADMIN: 'Administrator', PENGUSUL: 'Pengusul / PJ Kegiatan', KPA: 'KPA / Pimpinan', PPK: 'PPK', BPP: 'BPP', BP: 'Bendahara Pengeluaran', STAF: 'Staf Keuangan (PUMK)', PIC: 'PIC Kegiatan', HOTEL: 'PIC Hotel' };
var SETUJU = { PERIKSA: 'LPJ lengkap, serahkan ke BPP', AJUKAN: 'Ajukan pembayaran ke BP', BP: 'Simpan pembayaran', BERKAS: 'Pemberkasan selesai', SAH: 'Sahkan LPJ' };
var BISA_KEMBALI = { PERIKSA: 'pengusul untuk diperbaiki', AJUKAN: 'PUMK', BP: 'BPP' };
function pemegang(t) { var p = ALUR[t][1]; return PERAN[p === 'PIC' ? 'PENGUSUL' : p] || ''; } // penyusun LPJ adalah akun pengusul/PJ; PIC hanya narahubung

/* ---------- keadaan ---------- */
function gudang(k, v) { try { if (v === undefined) return sessionStorage.getItem('lpj_' + k) || ''; if (v) sessionStorage.setItem('lpj_' + k, v); else sessionStorage.removeItem('lpj_' + k); } catch (e) { ingat[k] = v; } return ingat[k] || ''; }
var ingat = {}, S = { token: gudang('token'), aku: null, data: null, saring: { q: '', substansi: '', status: '', tahap: '', sumber: '' }, hal: 1, pok: null, pokUbah: {}, realUbah: {}, realSaring: { q: '', beban: '', st: null }, pokSaring: { q: '', tim: '', pj: '', st: '' } };
try { localStorage.removeItem('lpj_unit'); } catch (e) {}

/* ---------- server ---------- */
function panggil(fn, arg, tok) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API)) return Promise.reject(new Error('Alamat server belum diatur. Isi LPJ_API di lpj-kegiatan/config.js.'));
  var c = new AbortController(), t = setTimeout(function () { c.abort(); }, fn === 'impor' ? 300000 : 90000);
  return fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, arg: arg || {}, token: tok }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', signal: c.signal })
    .catch(function (e) { throw new Error(e.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'); })
    .then(function (r) { return r.text(); })
    .then(function (x) { var j; try { j = JSON.parse(x); } catch (e) { throw new Error('Respons server tidak valid. Pastikan akses deployment "Siapa saja".'); } if (!j.ok) throw new Error(j.error); return j.data; })
    .finally(function () { clearTimeout(t); });
}
function petugas(fn, arg) {
  return panggil(fn, arg, S.token).catch(function (e) { if (/^Sesi berakhir/.test(e.message)) { lupaSesi(); if (location.hash.indexOf('#/masuk') !== 0) S.tuju = location.hash; location.hash = '#/masuk'; } throw e; });
}
function lupaSesi() { S.realUbah = {}; S.pok = null; S.pokUbah = {}; S.token = ''; S.aku = null; S.data = null; S.form = null; gudang('token', ''); menu(); }
function pesan(t, err) { var d = document.createElement('div'); d.textContent = t; if (err) d.className = 'err'; var w = document.getElementById('pesan'); w.appendChild(d);
  if (w.showPopover) { w.popover = 'manual'; try { w.hidePopover(); } catch (e) { diam(); } try { w.showPopover(); } catch (e) { diam(); } } // tampil di atas dialog
  setTimeout(function () { d.remove(); }, err ? 7000 : 3500); }
function kerja(btn, janji) { // kunci tombol selama proses
  var t = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Memproses…'; }
  return janji().catch(function (e) { pesan(e.message, true); throw e; }).finally(function () { if (btn) { btn.disabled = false; btn.textContent = t; } });
}
function diam() {}

/* ---------- format ---------- */
var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function tgl(s, pendek) { if (!s) return '–'; var b = BLN[+s.slice(5, 7) - 1]; return +s.slice(8, 10) + ' ' + (pendek ? b.slice(0, 3) : b) + ' ' + s.slice(0, 4); }
function rentang(a, b, p) { if (a === b) return tgl(a, p); if (a.slice(0, 7) === b.slice(0, 7)) return +a.slice(8, 10) + '–' + tgl(b, p); return tgl(a, p) + ' – ' + tgl(b, p); }
function rp(n) { return n === '' || n === undefined || n === null ? '–' : 'Rp' + Number(n).toLocaleString('id-ID'); }
function singkat(n) { return n >= 1e9 ? 'Rp' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M' : n >= 1e6 ? 'Rp' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : rp(n); }
function ribu(v) { var n = String(v || '').replace(/\D/g, ''); return n ? Number(n).toLocaleString('id-ID') : ''; }
function hariIni() { var d = new Date(Date.now() + 7 * 36e5); return d.toISOString().slice(0, 10); }
function tagStatus(s) { return '<span class="tag ' + ({ 'TEPAT WAKTU': 'ok', TERLAMBAT: 'err', 'BELUM, LEWAT TENGGAT': 'err', 'TANGGAL BELUM DICATAT': 'warn' }[s] || '') + '">' + h({ 'TEPAT WAKTU': 'Tepat waktu', TERLAMBAT: 'Terlambat', 'BELUM DISAMPAIKAN': 'Belum disampaikan', 'BELUM, LEWAT TENGGAT': 'Belum, lewat tenggat', 'TANGGAL BELUM DICATAT': 'Tanggal terima kosong', BATAL: 'Batal' }[s] || s) + '</span>'; }
function tagTahap(k) { var l = k.batas && k.batas < hariIni() && k.tahap !== 'SELESAI'; return '<span class="tag ' + (k.tahap === 'SELESAI' ? 'ok' : l ? 'err' : k.tahap === 'PERBAIKAN' ? 'warn' : '') + '">' + h(ALUR[k.tahap][0]) + '</span>' + (k.batas && k.tahap !== 'SELESAI' ? '<br><small class="redup">batas ' + tgl(k.batas, 1) + '</small>' : ''); }

function pjRingkas(p) { return String(p || '').replace(/^PJ /, ''); }
function telp(n) { return n ? String(n).replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3') : ''; }
/** Nomor HP dapat langsung dihubungi lewat WhatsApp; nomor kantor lewat telepon. */
function kontakHtml(n) { return n ? '<a href="' + (/^08/.test(n) ? 'https://wa.me/62' + h(n.slice(1)) + '" target="_blank" rel="noopener' : 'tel:' + h(n)) + '">' + h(telp(n)) + '</a>' : '–'; }
function isianPic(F, label) {
  return cariPilih(label, 'pic', F.pic, { wajib: 1, bantu: 'Narahubung kegiatan, biasanya staf di PJ ini.' }) + isian('Nomor telepon PIC (HP/WhatsApp)', 'kontakPic', { tipe: 'tel', wajib: 1, attr: 'inputmode="tel" autocomplete="off" placeholder="0812-3456-7890"' });
}
function pasangPic(f, F) { // nomor yang pernah dipakai PIC terisi otomatis dan tetap bisa diganti
  var k = $('[name=kontakPic]', f), auto = '';
  $('[name=pic]', f).addEventListener('input', function () { var n = telp(F.kontak[this.value.trim()]); if (n && (!k.value || k.value === auto)) { k.value = n; auto = n; } });
}

/* ---------- komponen isian ---------- */
function opsi(d, v, kosong) { return (kosong !== undefined ? '<option value="">' + h(kosong) + '</option>' : '') + d.map(function (x) { var a = Array.isArray(x) ? x : [x, x]; return '<option value="' + h(a[0]) + '"' + (String(a[0]) === String(v || '') ? ' selected' : '') + '>' + h(a[1]) + '</option>'; }).join(''); }
function isian(l, n, o) {
  o = o || {}; var w = o.wajib ? ' required' : '', a = ' name="' + n + '"' + w + (o.attr ? ' ' + o.attr : ''), c;
  if (o.opsi) c = '<select' + a + '>' + opsi(o.opsi, o.v, o.kosong === undefined ? 'Pilih' : o.kosong) + '</select>';
  else if (o.panjang) c = '<textarea' + a + '>' + h(o.v) + '</textarea>';
  else c = '<input type="' + (o.uang ? 'text" inputmode="numeric" data-uang="1' : o.tipe || 'text') + '" value="' + h(o.uang ? ribu(o.v) : o.v) + '"' + a + '>';
  if (o.uang && !o.jumlah) c = '<span class="wuang">' + c + '<output class="terb" aria-live="polite">' + (Number(o.v) ? h(terbilang(o.v)) : '') + '</output><span class="terb pop" aria-hidden="true">' + (Number(o.v) ? h(terbilang(o.v)) : '') + '</span></span>';
  return '<label class="f' + (o.penuh ? ' penuh' : '') + '"><span' + (o.wajib ? ' class="wajib"' : '') + '>' + h(l) + '</span>' + c + (o.bantu ? '<small>' + h(o.bantu) + '</small>' : '') + '</label>';
}
function cariPilih(l, n, d, o) { // daftar panjang: ketik untuk mencari
  return isian(l, n, Object.assign({}, o, { attr: 'list="dl_' + n + '" autocomplete="off" placeholder="Ketik untuk mencari"' })).replace('</label>', '<datalist id="dl_' + n + '">' + d.map(function (x) { return '<option value="' + h(x) + '">'; }).join('') + '</datalist></label>');
}
document.addEventListener('input', function (e) {
  if (!e.target.dataset || !e.target.dataset.uang) return;
  e.target.value = ribu(e.target.value);
  var n = Number(e.target.value.replace(/\D/g, '')); $$('.terb', e.target.parentNode).forEach(function (t) { t.textContent = n ? terbilang(n) : ''; });
});
/** 12500000 menjadi "Dua belas juta lima ratus ribu rupiah". */
function terbilang(n) {
  var S = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function f(x) {
    if (x < 12) return S[x]; if (x < 20) return S[x - 10] + ' belas'; if (x < 100) return S[Math.floor(x / 10)] + ' puluh ' + f(x % 10);
    if (x < 200) return 'seratus ' + f(x - 100); if (x < 1000) return S[Math.floor(x / 100)] + ' ratus ' + f(x % 100); if (x < 2000) return 'seribu ' + f(x - 1000);
    var U = [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']]; for (var i = 0; i < 4; i++) if (x >= U[i][0]) return f(Math.floor(x / U[i][0])) + ' ' + U[i][1] + ' ' + f(x % U[i][0]);
  }
  n = Math.floor(Number(n) || 0); if (n >= 1e15) return 'Angka terlalu besar';
  var t = (n ? f(n) : 'nol').replace(/\s+/g, ' ').trim() + ' rupiah'; return t.charAt(0).toUpperCase() + t.slice(1);
}
/** Output dipilih bertingkat: KRO/RO, lalu komponen/sub komponen, sesuai pemetaan POK. */
function isianOutput(F, label) {
  if (!Object.keys(F.pok).length) return cariPilih(label, 'output', F.output, { wajib: 1 });
  return '<label class="f"><span class="wajib">' + h(label) + ': KRO/RO</span><select name="ro" required></select><small id="oKet"></small></label><label class="f"><span class="wajib">Komponen/sub komponen</span><select name="output" required></select><small id="oKode"></small></label>';
}
function pasangWenang(f, F) {
  var pj = $('[name=pj]', f), sb = $('[name=substansi]', f), ro = $('[name=ro]', f), out = $('[name=output]', f), ml = $('[name=mulai]', f), D = [];
  function substansi() { var d = F.substansiPj[pj.value] || []; sb.innerHTML = opsi(d, d[0], pj.value ? undefined : 'Pilih pengusul dahulu'); }
  function kode() { var x = D.filter(function (q) { return q.k === out.value; })[0]; $('#oKode', f).textContent = x ? x.k + ' · ' + x.kmpNm + (x.milik ? '. Milik ' + pjRingkas(x.milik) + ', izin khusus sampai ' + tgl(x.sampai) + '.' : '') : ''; }
  function komponen(v) {
    var d = D.filter(function (x) { return x.k.split('.')[0] + x.ro === ro.value; }); if (!v && d.length === 1) v = d[0].k;
    out.innerHTML = opsi(d.map(function (x) { return [x.k, x.k.split('.').slice(3).join('.') + ' · ' + x.nama + (x.milik ? ' (izin khusus)' : '')]; }), v, ro.value ? 'Pilih' : 'Pilih RO dahulu'); kode();
  }
  function anggaran() {
    if (!ro) return; var lama = out.value, th = (ml.value || hariIni()).slice(0, 4), y = Object.keys(F.pok).sort().filter(function (t) { return t <= th; }).pop(), g = {}, urut = [], ada;
    D = (F.pok[y] || []).filter(function (x) { return x.pj === pj.value && (y === th || !x.milik); });
    D.forEach(function (x) { var c = x.k.split('.'), k = c[0] + '.' + c[1]; if (!g[k]) { urut.push(k); g[k] = { nm: x.kroNm, ro: {} }; } g[k].ro[c[0] + x.ro] = x.ro + ' · ' + x.roNm; });
    ro.innerHTML = opsi([], '', !pj.value ? 'Pilih pengusul dahulu' : D.length ? 'Pilih' : 'Belum ada output') + urut.map(function (k) { return '<optgroup label="KRO ' + h(k + (g[k].nm ? ' · ' + g[k].nm : '')) + '">' + opsi(Object.keys(g[k].ro).map(function (q) { return [q, g[k].ro[q]]; })) + '</optgroup>'; }).join('');
    ada = D.filter(function (x) { return x.k === lama; })[0]; if (ada) ro.value = ada.k.split('.')[0] + ada.ro; else if (Object.keys(g).length === 1 && ro.options.length === 2) ro.selectedIndex = 1;
    $('#oKet', f).textContent = !pj.value ? '' : !y ? 'POK TA ' + th + ' belum ditarik.' : !D.length ? 'Belum ada output yang ditetapkan untuk ' + pjRingkas(pj.value) + ' pada POK TA ' + y + '. Hubungi admin.' : y === th ? 'Sesuai kewenangan ' + pjRingkas(pj.value) + ' pada POK TA ' + y + '.' : 'POK TA ' + th + ' belum ditarik, memakai POK TA ' + y + '.';
    komponen(ada ? lama : ''); if (lama && !ada) pesan('Pilih ulang output kegiatan karena acuan anggarannya berubah.', true);
  }
  if (pj.tagName === 'SELECT') pj.addEventListener('change', function () { out.value = ''; substansi(); anggaran(); });
  if (ro) { ro.onchange = function () { komponen(''); }; out.onchange = kode; ml.addEventListener('change', anggaran); }
  substansi(); anggaran();
}
function ambil(f) { var o = {}; $$('[name]', f).forEach(function (x) { if (x.type === 'checkbox') return; o[x.name] = x.value.trim(); }); return o; }

/** Kotak unggah: mengelola daftar file di memori, file langsung dikirim ke Drive. */
function kotakFile(wadah, awal, auth, o) {
  var files = (awal || []).slice(), sibuk = 0; o = o || {};
  function gambar() {
    wadah.innerHTML = '<div class="files">' + files.map(function (f, i) { return '<span class="file">' + fileHtml(f) + (o.baca ? '' : '<button type="button" class="x" data-i="' + i + '" aria-label="Hapus ' + h(f.n) + '">×</button>') + '</span>'; }).join('') +
      (o.baca ? (files.length ? '' : '<span class="redup kecil">Belum ada</span>') : '<label class="unggah"><input type="file" multiple accept="' + (o.terima || '.pdf,.jpg,.jpeg,.png,.docx,.xlsx,.pptx') + '"><span class="btn mini">' + (sibuk ? 'Mengunggah…' : files.length ? 'Tambah' : 'Unggah file') + '</span></label>') + '</div>';
    $$('.x', wadah).forEach(function (b) { b.onclick = function () { files.splice(+b.dataset.i, 1); gambar(); if (o.ubah) o.ubah(files); }; });
    pasangFile(wadah, files, o.auth || auth);
    var inp = $('input[type=file]', wadah); if (inp) inp.onchange = function () { Array.prototype.slice.call(inp.files, 0, 5 - files.length).forEach(kirim); };
  }
  function kirim(f) {
    if (f.size > 10 * 1048576) return pesan(f.name + ' melebihi 10 MB.', true);
    sibuk++; gambar();
    var r = new FileReader();
    r.onload = function () { panggil('unggah', Object.assign({ nama: f.name, isi: String(r.result).split(',')[1] || '' }, auth())).then(function (x) { files.push(x); if (o.ubah) o.ubah(files); }).catch(function (e) { pesan(f.name + ': ' + e.message, true); }).finally(function () { sibuk--; gambar(); }); };
    r.onerror = function () { sibuk--; gambar(); pesan('File tidak dapat dibaca.', true); };
    r.readAsDataURL(f);
  }
  gambar();
  return { nilai: function () { if (sibuk) throw new Error('Tunggu sampai unggahan selesai.'); return files; } };
}
function fileHtml(f) { return f.u ? '<a href="' + h(/^https:\/\//.test(f.u) ? f.u : '#') + '" target="_blank" rel="noopener">' + h(f.n) + '</a>' : '<button type="button" class="nm" data-id="' + h(f.id) + '">' + h(f.n) + '</button>'; }
function pasangFile(w, files, auth) { $$('.nm', w).forEach(function (b) { b.onclick = function () { bukaFile(b.dataset.id, auth, files); }; }); }
function bukaFile(id, auth, files) {
  var f = (files || []).filter(function (x) { return x.id === id; })[0] || {};
  if (f.cap) return pesan('File baru dapat dibuka setelah isian disimpan.');
  buka('Memuat berkas…', '<div class="muat">Mengambil berkas dari server…</div>', true);
  panggil('berkas', Object.assign({ id: id }, auth())).then(function (b) {
    var bin = atob(b.isi), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([u], { type: b.mime })), g = /^image\/(png|jpeg)$/.test(b.mime), p = b.mime === 'application/pdf';
    buka(f.n || b.n, '<p style="margin-bottom:12px"><a class="btn" download="' + h(f.n || b.n) + '" href="' + url + '">Unduh</a></p>' + (p ? '<iframe title="Pratinjau" src="' + url + '"></iframe>' : g ? '<img class="lihat" alt="Pratinjau" src="' + url + '">' : '<p class="redup">Jenis file ini tidak memiliki pratinjau. Silakan unduh.</p>'), true);
  }).catch(function (e) { dlg.close(); pesan(e.message, true); });
}
function buka(judul, html, besar) {
  dlg.className = besar ? 'besar' : ''; dlg.innerHTML = '<div class="dk"><h2>' + h(judul) + '</h2><button class="btn mini" type="button" data-tutup>Tutup</button></div><div class="di">' + html + '</div>';
  $('[data-tutup]', dlg).onclick = function () { dlg.close(); }; if (!dlg.open) dlg.showModal(); return $('.di', dlg);
}

/* ---------- menu dan rute ---------- */
var RUTE = {};
function punya() { var a = arguments; return !!S.aku && S.aku.peran.some(function (p) { return Array.prototype.indexOf.call(a, p) >= 0; }); }
function menu() {
  var r = location.hash.split('/')[1] || '', m = [['', 'Beranda'], ['daftar', 'Register kegiatan'], ['kegiatan', 'Lengkapi LPJ'], ['hotel', 'Pesan hotel'], ['format', 'Format LPJ'], ['petunjuk', 'Petunjuk']];
  if (S.aku) {
    var n = S.data ? S.data.baris.filter(function (k) { return k.antre || k.tunjuk; }).length : 0;
    m = [['dashboard', 'Dashboard'], ['antrean', 'Antrean saya', n], ['kegiatan', 'Kegiatan']];
    if (punya('ADMIN', 'BP', 'KPA')) m.push(['realisasi', 'Realisasi']);
    var baruH = S.data && S.data.hotel && punya('HOTEL') ? S.data.hotel.filter(function (x) { return x.status === 'Menunggu'; }).length : 0;
    if (!S.data || S.data.hotel) m.push(['akomodasi', 'Akomodasi', baruH]);
    if (punya('ADMIN', 'KPA', 'BP', 'BPP', 'PPK', 'STAF')) m.push(['beririsan', 'Perjalanan beririsan']);
    if (punya('ADMIN', 'KPA', 'BP', 'BPP', 'PPK', 'STAF', 'PENGUSUL')) m.push(['pok', 'Tarikan POK']);
    m.push(['perencanaan', 'Perencanaan']);
    if (punya('PENGUSUL', 'ADMIN')) m.splice(2, 0, ['daftar', 'Register kegiatan'], ['hotel', 'Pesan hotel']);
    if (punya('ADMIN')) m.push(['atur', 'Pengaturan']);
    m.push(['petunjuk', 'Petunjuk']);
    if (awal() === '#/akomodasi') m = m.filter(function (x) { return x[0] === 'akomodasi' || x[0] === 'petunjuk'; }); // petugas hotel hanya mengurus akomodasi
  }
  var kini = r === 'detail' ? 'kegiatan' : r === 'taut' ? 'akomodasi' : r, G = S.aku ? [['Pengajuan', ['daftar', 'hotel']], ['Anggaran', ['pok', 'perencanaan']]] : [], jadi = {};
  function butir(x) { return '<a href="#/' + x[0] + '"' + (x[0] === kini ? ' class="on" aria-current="page"' : '') + '>' + x[1] + (x[2] ? '<i>' + x[2] + '</i>' : '') + '</a>'; }
  $('#menu').innerHTML = m.map(function (x) { // menu sejenis dikelompokkan seperti SIKEU
    var g = G.filter(function (q) { return q[1].indexOf(x[0]) >= 0; })[0], d = g ? m.filter(function (y) { return g[1].indexOf(y[0]) >= 0; }) : [];
    if (d.length < 2) return butir(x); if (jadi[g[0]]) return ''; jadi[g[0]] = 1;
    return '<div class="dd' + (g[1].indexOf(kini) >= 0 ? ' on' : '') + '"><button type="button" class="nv" aria-haspopup="true">' + g[0] + ' <span aria-hidden="true">▾</span></button><div class="ddm">' + d.map(butir).join('') + '</div></div>';
  }).join('');
  S.namaMenu = (m.filter(function (x) { return x[0] === kini; })[0] || ['', ''])[1];
  $('#akun').innerHTML = S.aku ? '<span class="nm">' + h(S.aku.nama) + (punya('PENGUSUL') ? '' : ' · ' + h(S.aku.peran.map(function (p) { return PERAN[p]; }).join(', '))) + '</span><button type="button" id="bKontak">Kontak saya</button><button type="button" id="bSandi">Ganti sandi</button><button type="button" id="bKeluar">Keluar</button>' : '<a href="#/masuk">Masuk</a>';
  if (S.aku) { $('#bKeluar').onclick = function () { panggil('keluar', {}, S.token).catch(diam); lupaSesi(); location.hash = '#/'; }; $('#bSandi').onclick = function () { gantiSandi(false); }; $('#bKontak').onclick = dlgKontak; }
}
/** Judul halaman (.kepala) selalu ditempatkan di banner biru. */
var hero = $('#hero>div');
new MutationObserver(function () { var k = $$('#isi>.kepala')[0]; if (k) { hero.innerHTML = ''; hero.appendChild(k); } }).observe(isi, { childList: true });
$('#burger').onclick = function () { this.setAttribute('aria-expanded', $('#menu').classList.toggle('buka')); };
var NAV = 0; // hasil muat dari halaman yang sudah ditinggalkan diabaikan
function masih(f) { var n = NAV; return function (x) { if (n === NAV) return f(x); }; }
function jalan() {
  S.jejak = NAV > 0 && !S.dariMasuk; S.dariMasuk = false; NAV++;
  if (dlg.open) dlg.close();
  var p = location.hash.split('/'), r = p[1] || '', f = RUTE[r] || RUTE[''];
  if (f.petugas && !S.token) { S.tuju = location.hash; location.hash = '#/masuk'; return; }
  if (S.aku && r === '') { location.hash = awal(); return; }
  document.body.classList.toggle('layar-masuk', r === 'masuk' && !S.token);
  $('#menu').classList.remove('buka'); $('#burger').setAttribute('aria-expanded', 'false');
  menu(); hero.innerHTML = '<div class="kepala"><div><div class="jd">' + h(S.namaMenu || 'LPJ Kegiatan') + '</div></div></div>'; window.scrollTo(0, 0);
  if (f.petugas && !S.data) { isi.innerHTML = '<div class="muat">Memuat data…</div>'; muat().then(masih(function () { menu(); f(p[2]); ingatKontak(r); if (S.aku.wajibGanti) gantiSandi(true); })).catch(masih(gagalMuat)); return; }
  f(p[2]); ingatKontak(r);
}
function gagalMuat(e) { if (/^Sesi/.test(e.message)) return; isi.innerHTML = '<div class="kotak err">' + h(e.message) + '</div><button class="btn" id="ulang">Coba lagi</button>'; $('#ulang').onclick = jalan; }
function muat(th) {
  return petugas('muat', { tahun: th || (S.data && S.data.tahun) || '' }).then(function (d) {
    var u = function (kol, b) { return b.map(function (r) { var o = {}; kol.forEach(function (c, i) { o[c] = r[i]; }); return o; }); };
    d.baris = u(d.kolom, d.baris).reverse(); if (d.hotel) d.hotel = u(d.kolomHotel, d.hotel).reverse(); S.data = d; S.aku = d.aku; menu(); return d;
  });
}
function pilihTahun() { return '<select id="th" aria-label="Tahun anggaran" style="width:auto">' + opsi(S.data.daftarTahun.map(function (t) { return [t, 'TA ' + t]; }), S.data.tahun) + '</select>'; }
function pasangTahun() { $('#th').onchange = function () { var t = this.value; isi.innerHTML = '<div class="muat">Memuat data TA ' + h(t) + '…</div>'; S.hal = 1; muat(t).then(masih(jalan)).catch(masih(gagalMuat)); }; }

/* ---------- halaman depan ---------- */
RUTE[''] = function () {
  isi.innerHTML = '<div class="kepala"><div><h1>Registrasi dan LPJ kegiatan dalam satu tempat</h1><p>LPJ disampaikan paling lambat <b id="hr">3</b> hari kerja setelah kegiatan selesai.</p></div></div>' +
    '<div class="depan"><div class="panel"><h2>Daftarkan kegiatan</h2><p class="redup" style="margin-top:4px">Setelah surat undangan atau surat tugas terbit dan pagu tersedia. Memerlukan akun pengusul.</p><div class="baris"><a class="btn pri" href="#/daftar">Register kegiatan</a><a class="btn" href="#/hotel">Pesan hotel</a><a class="btn" href="#/format">Format LPJ</a></div></div>' +
    '<div class="panel"><h2>Lengkapi atau pantau LPJ</h2><p class="redup" style="margin-top:4px">Masuk dengan akun PJ, lalu buka kegiatannya. Petugas memakai akun masing-masing.</p><div class="baris"><a class="btn pri" href="#/kegiatan">Buka LPJ</a></div><p class="kecil redup" id="kontak" style="margin-top:14px"></p></div></div>' +
    '<section class="panel" style="margin-top:16px"><h2 style="margin-bottom:16px">Alur pertanggungjawaban</h2><ol class="alur">' +
    [['Pengusul / PJ Kegiatan', 'Mendaftarkan kegiatan beserta PIC dan nomor teleponnya', ''], ['Bendahara Pengeluaran', 'Menunjuk staf keuangan sebagai PUMK', ''], ['Pengusul / PJ Kegiatan', 'Menyusun dan mengunggah LPJ', 'H+3 hari kerja'], ['PUMK', 'Memeriksa kelengkapan LPJ', '2 hari kerja; perbaikan 1 hari'],
     ['BPP', 'Mengajukan pembayaran ke BP', '2 hari kerja'], ['Bendahara Pengeluaran', 'Memeriksa, membayar, dan mengunggah bukti pembayaran', '1 hari kerja'], ['Staf Keuangan', 'Memberkaskan dokumen', ''], ['PPK', 'Mengesahkan LPJ', '']]
      .map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span>' + (x[2] ? '<span class="sla">' + x[2] + '</span>' : '') + '</li>'; }).join('') + '</ol></section>';
  info().then(function (i) { if ($('#kontak')) { $('#kontak').textContent = 'Narahubung: ' + i.kontak; $('#hr').textContent = i.hari; } }).catch(function (e) { if ($('#kontak')) $('#kontak').textContent = e.message; });
};
function info() { return S.info ? Promise.resolve(S.info) : panggil('info').then(function (i) { return (S.info = i); }); }
function daftarTautan(d) { return '<ul class="tautan">' + d.map(function (t) { return '<li><a href="' + h(/^https:\/\//.test(t.url) ? t.url : '#') + '" target="_blank" rel="noopener"><span>' + h(t.judul) + '</span><span aria-hidden="true">↗</span></a></li>'; }).join('') + '</ul>'; }
RUTE.format = function () {
  isi.innerHTML = '<div class="kepala"><div><h1>Format LPJ kegiatan</h1><p>Lembar Verifikasi, Rincian Biaya, SPTJM, dan Daftar Nominatif juga dapat dicetak otomatis dari halaman LPJ setelah data pelaksana diisi.</p></div></div><div class="dua"><div class="panel" id="tt"><div class="muat">Memuat…</div></div><div class="panel"><h3>Kelengkapan yang diperiksa</h3><ol style="margin:0;padding-left:22px">' + DOKUMEN.map(function (d) { return '<li>' + h(d) + '</li>'; }).join('') + '</ol></div></div>';
  info().then(function (i) { $('#tt').innerHTML = i.tautan.length ? daftarTautan(i.tautan) : '<p class="kosong">Belum ada dokumen.</p>'; }).catch(function (e) { $('#tt').innerHTML = '<div class="kotak err">' + h(e.message) + '</div>'; });
};

/* ---------- petunjuk penggunaan: diagram alur per peran ----------
 * Langkah: m mulai, a aksi peran ini (menu = [rute, nama]), l langkah peran lain, t keputusan (tidak = cabang), s selesai.
 * Ubah isi di sini bila ALUR di server berubah. */
var LAINNYA = { BPP: 'BPP', STAF: 'PUMK / Staf Keuangan', BP: 'Bendahara Pengeluaran', PPK: 'PPK', HOTEL: 'Petugas Hotel', PENGUSUL: 'Pengusul / PJ Kegiatan' };
var INGAT_KABAR = ['Email dikirim otomatis saat berkas menunggu Anda, lengkap dengan tautan langsung ke halamannya.', 'Untuk mengabari lewat WhatsApp atau Telegram, buka kegiatannya lalu gunakan Kirim pemberitahuan. Pesan dan tautannya sudah terisi.', 'Isi nomor HP dan email Anda di Kontak saya, di kanan atas, agar rekan dapat menghubungi Anda.'];
var PETUNJUK = {
  PENGUSUL: { nama: 'Pengusul / PJ Kegiatan', ket: 'Satu akun untuk mengajukan kegiatan, memesan hotel, dan menyusun LPJ. PIC dicatat sebagai narahubung setiap kegiatan.', langkah: [
    ['m', 'Surat undangan atau surat tugas terbit dan pagu tersedia'],
    ['a', 'Register kegiatan', 'Pilih output sesuai kewenangan, periksa terbilang jumlah RAB, dan unggah RAB yang sudah ditandatangani.', ['daftar', 'Register kegiatan']],
    ['a', 'Isi nama PIC dan nomor teleponnya', 'Diisi di formulir yang sama. PIC biasanya staf di PJ tersebut, dan boleh berbeda untuk setiap kegiatan.'],
    ['l', 'BP', 'Menunjuk staf keuangan sebagai PUMK', 'BP dan BPP menerima pemberitahuan kegiatan baru. Nama PUMK tampil di halaman kegiatan.'],
    ['t', 'Perlu hotel?', 'Tidak', ['Ya', 'Pesan lewat menu Pesan hotel dan pilih kegiatannya. Jangan mendaftarkan hotel sebagai kegiatan sendiri.', '', '', 1]],
    ['a', 'Lengkapi 12 dokumen LPJ', 'Buka kegiatannya, lalu unggah setiap dokumen atau tandai “Tidak ada” beserta alasannya. Pekerjaan dapat disimpan sementara.', ['kegiatan', 'Kegiatan']],
    ['a', 'Isi pelaksana dan biaya', 'Ketik satu per satu atau tempel dari Excel. Rincian biaya, SPTJM, dan daftar nominatif dapat dicetak otomatis.'],
    ['t', 'Ada peringatan perjalanan beririsan?', 'Tidak', ['Ya', 'Uang harian dan transpor hanya boleh diklaim pada salah satu kegiatan. Perbaiki datanya.', '', 'Kembali ke pelaksana dan biaya']],
    ['a', 'Kirim LPJ', 'Dapat dikirim setelah kegiatan dilaksanakan.', ['kegiatan', 'Kegiatan'], 'H+{hari} hari kerja'],
    ['l', 'STAF', 'Memeriksa kelengkapan LPJ', '', '2 hari kerja'],
    ['t', 'LPJ lengkap?', 'Ya', ['Tidak', 'Perbaiki sesuai catatan PUMK dan kirim ulang.', '1 hari kerja', 'Kembali diperiksa PUMK']],
    ['s', 'Pantau pembayaran sampai LPJ disahkan', ['kegiatan', 'Kegiatan']]],
    ingat: ['PIC adalah narahubung, bukan akun tersendiri.', 'Pengingat, permintaan perbaikan, dan kabar pembayaran dikirim ke email akun PJ dan email PIC, bila diisi.', 'Satu output dipakai satu PJ. Untuk memakai output PJ lain di akhir periode, minta izin khusus kepada admin.', 'LPJ dapat disusun walaupun PUMK belum ditunjuk.'] },
  BP: { nama: 'Bendahara Pengeluaran', ket: 'Menunjuk PUMK, memeriksa pengajuan BPP, memproses pembayaran, dan membebankannya pada GUP, TUP, atau LS.', langkah: [
    ['m', 'Pemberitahuan kegiatan baru diterima'],
    ['a', 'Tunjuk staf keuangan sebagai PUMK', 'Dapat dilakukan untuk beberapa kegiatan sekaligus. PUMK dapat diganti dari halaman kegiatan.', ['antrean', 'Antrean saya']],
    ['l', 'STAF', 'Memeriksa kelengkapan LPJ', '', '2 hari kerja'],
    ['l', 'BPP', 'Mengajukan pembayaran ke BP', '', '2 hari kerja'],
    ['a', 'Periksa pengajuan pembayaran', 'Bandingkan nilainya dengan RAB, rincian pelaksana, dan biaya hotel.', ['antrean', 'Antrean saya'], '1 hari kerja'],
    ['t', 'Pengajuan benar?', 'Ya', ['Tidak', 'Kembalikan ke BPP dengan catatan.', '', 'BPP mengajukan ulang']],
    ['a', 'Proses pembayaran dan unggah buktinya', 'Tetapkan nilai realisasi, pilih beban GUP, TUP, atau LS sampai nomornya, isi tanggal, dan unggah bukti pembayaran. Bila melebihi RAB, tulis alasannya.'],
    ['t', 'Ada hotel exclude?', 'Tidak', ['Ya', 'Tetapkan realisasi dan beban hotel di menu Realisasi setelah tagihannya diisi petugas hotel.', '', '', 1]],
    ['s', 'Berkas diteruskan ke staf keuangan untuk diberkaskan']],
    ingat: ['Realisasi LPJ yang sudah selesai masih dapat dimutakhirkan di menu Realisasi.', 'Setiap perubahan nilai, beban, dan PUMK tercatat di riwayat.', 'Peran BP tidak dapat digabung dengan BPP atau Staf Keuangan dalam satu akun.', 'Nomor GUP, TUP, atau LS baru ditambahkan oleh admin.'] },
  BPP: { nama: 'BPP', ket: 'Menerima LPJ yang lengkap dari PUMK dan mengajukan pembayarannya ke BP, sesuai kewenangan substansinya.', langkah: [
    ['m', 'Pemberitahuan kegiatan baru di substansi Anda diterima'],
    ['a', 'Pantau kegiatan baru', 'Daftarnya ada di bawah antrean, beserta nama PUMK-nya.', ['antrean', 'Antrean saya']],
    ['l', 'STAF', 'Memeriksa kelengkapan LPJ dan menyerahkannya ke BPP', '', '2 hari kerja'],
    ['a', 'Periksa LPJ dan biayanya', 'Cocokkan rincian pelaksana dengan RAB.', ['antrean', 'Antrean saya'], '2 hari kerja'],
    ['t', 'Dapat diajukan?', 'Ya', ['Tidak', 'Kembalikan ke PUMK dengan catatan.', '', 'PUMK memeriksa ulang']],
    ['a', 'Tetapkan akomodasi dan nilai yang diajukan', 'Include: hotel di dalam nilai kegiatan. Exclude: hotel dibebankan sendiri oleh BP. Bila melebihi RAB, tulis alasannya.'],
    ['a', 'Ajukan pembayaran ke BP', 'Bila BP menolak, berkas kembali ke antrean Anda beserta catatannya.'],
    ['s', 'BP memproses pembayaran']],
    ingat: ['Nilai realisasi akhir dan beban GUP/TUP/LS ditetapkan BP.', 'Kegiatan yang terlihat mengikuti substansi akun Anda dan pemetaan output di Tarikan POK.', 'Tanggal terima, akomodasi, dan keterangan dapat diperbaiki dari halaman kegiatan.'] },
  STAF: { nama: 'PUMK / Staf Keuangan', ket: 'Staf keuangan yang ditunjuk BP sebagai PUMK untuk memeriksa kelengkapan LPJ dan memberkaskan dokumen.', langkah: [
    ['m', 'Ditunjuk BP sebagai PUMK'],
    ['l', 'PENGUSUL', 'Menyusun dan mengirim LPJ', '', 'H+{hari} hari kerja'],
    ['a', 'Periksa 12 dokumen dan data pelaksana', 'Perhatikan alasan dokumen yang ditandai “Tidak ada” dan peringatan perjalanan beririsan. Data pelaksana dapat Anda perbaiki.', ['antrean', 'Antrean saya'], '2 hari kerja'],
    ['t', 'LPJ lengkap?', 'Ya', ['Tidak', 'Kembalikan ke pengusul dengan catatan yang jelas. Nomor telepon PIC ada di halaman kegiatan.', 'Perbaikan 1 hari kerja', 'Pengusul mengirim ulang']],
    ['a', 'Serahkan LPJ ke BPP'],
    ['l', 'BPP', 'Mengajukan pembayaran ke BP', '', '2 hari kerja'],
    ['l', 'BP', 'Memproses pembayaran dan mengunggah buktinya', '', '1 hari kerja'],
    ['a', 'Berkaskan dokumen', 'Susun dokumen lengkap, lalu tekan Pemberkasan selesai.', ['antrean', 'Antrean saya']],
    ['s', 'Berkas diteruskan ke PPK untuk disahkan']],
    ingat: ['Antrean hanya berisi kegiatan yang PUMK-nya Anda.', 'Bila berhalangan, minta BP mengganti PUMK dari halaman kegiatan.'] },
  PPK: { nama: 'PPK', ket: 'Mengesahkan LPJ yang sudah dibayar dan diberkaskan.', langkah: [
    ['m', 'LPJ yang sudah diberkaskan masuk ke antrean'],
    ['a', 'Periksa LPJ', 'Buka kegiatan untuk melihat dokumen, realisasi, bukti pembayaran, dan riwayat pemeriksaannya.', ['antrean', 'Antrean saya']],
    ['t', 'LPJ sesuai?', 'Ya', ['Tidak', 'Sampaikan kepada BP atau BPP. Admin memindahkan berkas ke tahap yang perlu diperbaiki.', '', 'Kembali ke antrean setelah diperbaiki']],
    ['a', 'Sahkan LPJ', '', ['antrean', 'Antrean saya']],
    ['s', 'LPJ selesai']],
    ingat: ['LPJ sudah diperiksa PUMK, BPP, dan BP. PPK mengesahkan di tahap akhir.', 'Menu Perjalanan beririsan menampilkan orang yang tercatat di dua kegiatan pada tanggal yang sama.'] },
  HOTEL: { nama: 'Petugas Hotel', ket: 'Memesan hotel serta mencatat tagihan dan pembayarannya.', langkah: [
    ['m', 'Pesanan baru dari pengusul masuk'],
    ['a', 'Periksa pesanan', 'Cek tanggal, jumlah kamar, paket, dan surat undangan.', ['akomodasi', 'Akomodasi']],
    ['t', 'Sudah tertaut ke kegiatan?', 'Ya', ['Belum', 'Tekan Tautkan ke kegiatan. Untuk banyak pesanan, pakai Cocokkan ke kegiatan.', '', 'Lanjut memesan hotel']],
    ['a', 'Pesan ke hotel', 'Ubah status menjadi Dipesan ke hotel.'],
    ['t', 'Hotel mengonfirmasi?', 'Ya', ['Tidak', 'Ganti hotelnya, atau batalkan pesanan dengan alasan.', '', 'Pengusul melihat catatannya']],
    ['a', 'Catat nomor konfirmasi', 'Ubah status menjadi Dikonfirmasi hotel.'],
    ['a', 'Isi tagihan dan unggah buktinya', 'Total tagihan, nomor invoice, dan bukti tagihan. Nilainya langsung tampil di kegiatan.'],
    ['a', 'Unggah bukti pembayaran', 'Tandai Lunas setelah bukti tagihan dan bukti pembayaran lengkap.'],
    ['a', 'Tandai berkas diterima dan pesanan selesai'],
    ['s', 'BP menetapkan realisasi dan beban hotel']],
    ingat: ['Bila biaya hotel sudah didaftarkan sebagai kegiatan “Hotel …”, isi nomor kegiatannya saat menautkan agar tidak dihitung dua kali.', 'Tautan tidak dapat diubah setelah BP menetapkan realisasinya.'] },
  KPA: { nama: 'KPA / Pimpinan', ket: 'Memantau pelaksanaan, penyampaian LPJ, dan realisasi tanpa mengubah data.', langkah: [
    ['m', 'Buka aplikasi untuk memantau'],
    ['a', 'Lihat ringkasan', 'LPJ tepat waktu, realisasi, dan sebaran menurut substansi.', ['dashboard', 'Dashboard']],
    ['t', 'Ada berkas lewat batas?', 'Tidak', ['Ya', 'Buka daftar kegiatan untuk melihat posisi berkas, lalu ingatkan petugas tahap itu.', '', 'Menu Kegiatan']],
    ['a', 'Periksa realisasi dan bebannya', 'Rekap per GUP, TUP, dan LS.', ['realisasi', 'Realisasi']],
    ['a', 'Bandingkan dengan anggaran', 'Pagu, realisasi, dan sisa menurut penanggung jawab.', ['pok', 'Tarikan POK']],
    ['s', 'Tindak lanjut bersama penanggung jawab']],
    ingat: ['Akun ini hanya melihat data. Perubahan dilakukan petugas tahap masing-masing.'] },
  ADMIN: { nama: 'Admin', ket: 'Menyiapkan akun, anggaran, dan pilihan formulir, serta memperbaiki data.', langkah: [
    ['m', 'Awal tahun anggaran atau ada perubahan POK'],
    ['a', 'Tarik POK', 'Unggah FA Detail di dashboard realisasi anggaran dahulu, lalu tarik per tahun anggaran.', ['pok', 'Tarikan POK']],
    ['a', 'Tetapkan penanggung jawab tiap sub komponen', 'Pengusul hanya dapat memilih output yang sudah ditetapkan untuknya.', ['pok', 'Tarikan POK']],
    ['a', 'Siapkan akun', 'Akun pengusul per PJ, BP, BPP beserta kewenangan substansinya, staf keuangan, PPK, dan petugas hotel. Isi emailnya agar pemberitahuan sampai.', ['atur', 'Pengaturan']],
    ['a', 'Lengkapi pilihan formulir', 'Tambahkan nomor GUP, TUP, atau LS baru sebelum dipakai BP.', ['atur', 'Pengaturan']],
    ['t', 'Ada data atau tahap yang keliru?', 'Tidak', ['Ya', 'Buka kegiatannya, lalu pakai Perbaiki data atau Pindahkan tahap dengan alasan.', '', 'Tercatat di riwayat']],
    ['t', 'PJ perlu memakai output PJ lain?', 'Tidak', ['Ya', 'Beri izin khusus dengan alasan dan tanggal berakhir di Tarikan POK.', '', 'Berlaku sampai tanggalnya']],
    ['s', 'Pantau berkas yang lewat batas', ['dashboard', 'Dashboard']]],
    ingat: ['Sandi akun baru hanya ditampilkan sekali saat dibuat. Sampaikan langsung kepada pemiliknya.', 'Admin tidak menggantikan pemeriksaan PUMK, BPP, dan BP.'] }
};
function gambarAlur(P) {
  var n = 0;
  return '<ol class="ptj">' + P.langkah.map(function (x) {
    var j = x[0], menuL = j === 'a' ? x[3] : j === 's' ? x[2] : null, sla = j === 'a' || j === 'l' ? x[4] : '';
    var isiM = menuL ? (S.aku || menuL[0] === 'lpj' ? (S.aku && !bolehRute(menuL[0]) ? '<span class="pm">Menu ' + h(menuL[1]) + '</span>' : '<a class="pm" href="#/' + menuL[0] + '">Menu ' + h(menuL[1]) + '</a>') : '<span class="pm">Menu ' + h(menuL[1]) + '</span>') : '';
    var w = sla ? '<span class="ps">' + h(sla).replace('{hari}', '<span class="hr">3</span>') + '</span>' : '', kaki = isiM || w ? '<div class="pk">' + isiM + w + '</div>' : '';
    if (j === 'm') return '<li class="m"><div class="pn">' + h(x[1]) + '</div></li>';
    if (j === 's') return '<li class="s"><div class="pn">' + h(x[1]) + kaki + '</div></li>';
    if (j === 'l') return '<li class="l"><div class="pn"><span class="pr">' + h(LAINNYA[x[1]]) + '</span><b>' + h(x[2]) + '</b>' + (x[3] ? '<p>' + h(x[3]) + '</p>' : '') + kaki + '</div></li>';
    if (j === 't') return '<li class="t"><div class="pn"><b>' + h(x[1]) + '</b></div><div class="cb' + (x[3][4] ? ' biasa' : '') + '"><span class="ct">' + h(x[3][0]) + '</span><div class="cn">' + h(x[3][1]) + (x[3][2] || x[3][3] ? '<div class="pk">' + (x[3][2] ? '<span class="ps">' + h(x[3][2]) + '</span>' : '') + (x[3][3] ? '<span class="pb">' + h(x[3][3]) + '</span>' : '') + '</div>' : '') + '</div></div><span class="ya">' + h(x[2]) + '</span></li>';
    return '<li class="a"><div class="pn"><i>' + (++n) + '</i><b>' + h(x[1]) + '</b>' + (x[2] ? '<p>' + h(x[2]) + '</p>' : '') + kaki + '</div></li>';
  }).join('') + '</ol>';
}
function bolehRute(r) { return { daftar: ['PENGUSUL', 'ADMIN'], hotel: ['PENGUSUL', 'ADMIN'], realisasi: ['ADMIN', 'BP', 'KPA'], atur: ['ADMIN'], akomodasi: ['ADMIN', 'KPA', 'BP', 'BPP', 'HOTEL', 'STAF', 'PENGUSUL'] }[r] ? punya.apply(null, { daftar: ['PENGUSUL', 'ADMIN'], hotel: ['PENGUSUL', 'ADMIN'], realisasi: ['ADMIN', 'BP', 'KPA'], atur: ['ADMIN'], akomodasi: ['ADMIN', 'KPA', 'BP', 'BPP', 'HOTEL', 'STAF', 'PENGUSUL'] }[r]) : awal() !== '#/akomodasi'; }
/** Diagram jalur (swimlane) seluruh alur. Kotak: [kolom, jalur, baris teks, batas waktu, putus-putus]. */
function gambarJalur(tautan) {
  var J = [['PENGUSUL', 'Pengusul / PJ Kegiatan'], ['BP', 'Bendahara Pengeluaran'], ['BPP', 'BPP'], ['STAF', 'PUMK / Staf Keuangan'], ['PPK', 'PPK'], ['HOTEL', 'Petugas Hotel']], K0 = 128, LK = 139, TJ = 92, B = 114, T = 54, o = '';
  var N = [[0, 0, ['Mengajukan', 'kegiatan']], [1, 0, ['Pesan hotel', '(bila perlu)'], '', 1], [1, 1, ['Menunjuk', 'PUMK']], [2, 0, ['Menyusun dan', 'unggah LPJ'], 'H+{hari} hk'], [3, 3, ['Memeriksa', 'kelengkapan'], '2 hk'], [3, 0, ['Perbaikan', 'dokumen'], '1 hk', 2], [4, 2, ['Mengajukan', 'pembayaran'], '2 hk'], [5, 1, ['Membayar dan', 'unggah bukti'], '1 hk'], [6, 3, ['Memberkaskan', 'dokumen']], [7, 4, ['Mengesahkan', 'LPJ']], [2, 5, ['Pesan, catat', 'tagihan'], '', 1]];
  var x = function (k) { return K0 + k * LK + 6; }, y = function (j) { return j * TJ + 16; }, cx = function (k) { return x(k) + B / 2; }, cy = function (j) { return y(j) + T / 2; }, W = K0 + 8 * LK - 4, H = J.length * TJ, c0 = tautan ? '' : 'c'; // id penanda di cetakan harus berbeda dari yang di layar
  J.forEach(function (q, j) {
    var t = '<rect x="0" y="' + j * TJ + '" width="' + W + '" height="' + TJ + '" fill="' + (j % 2 ? '#fff' : '#f5f9ff') + '"/><rect x="0" y="' + j * TJ + '" width="' + (K0 - 8) + '" height="' + TJ + '" fill="#e4edfb"/><text x="12" y="' + (cy(j) + (q[1].length > 15 ? -3 : 5)) + '" class="jl">' + (q[1].length > 15 ? q[1].replace(/^(PUMK \/|Pengusul \/|Bendahara) (.*)$/, '$1<tspan x="12" dy="17">$2</tspan>') : q[1]) + '</text>';
    o += tautan && (S.aku || !j) ? '<a href="#/petunjuk/' + q[0] + '" aria-label="Petunjuk ' + q[1] + '">' + t + '</a>' : t;
  });
  function g(d, c) { o += '<path d="' + d + '" class="' + (c || 'g') + '" marker-end="url(#' + (c === 'gk' ? 'pk' : 'pg') + (tautan ? '' : 'c') + ')"/>'; }
  // turun atau naik satu kolom ke kanan: keluar dari sisi kanan, masuk dari atas/bawah
  function naik(a, ja, b, jb) { g('M' + (x(a) + B) + ' ' + cy(ja) + 'H' + cx(b) + 'V' + (jb > ja ? y(jb) - 3 : y(jb) + T + 3)); }
  g('M' + (x(0) + B) + ' ' + cy(0) + 'H' + (x(1) - 3), 'gp');
  g('M' + cx(0) + ' ' + (y(0) + T) + 'V' + cy(1) + 'H' + (x(1) - 3)); // pemberitahuan ke BP
  g('M' + (x(1) + B) + ' ' + cy(1) + 'H' + (cx(2) - 22) + 'V' + (y(0) + T + 3));
  g('M' + (cx(2) + 22) + ' ' + (y(0) + T) + 'V' + cy(3) + 'H' + (x(3) - 3));
  g('M' + (cx(3) - 14) + ' ' + y(3) + 'V' + (y(0) + T + 3), 'gk'); g('M' + (cx(3) + 10) + ' ' + (y(0) + T) + 'V' + (y(3) - 3), 'gk');
  naik(3, 3, 4, 2); naik(4, 2, 5, 1); naik(5, 1, 6, 3); naik(6, 3, 7, 4);
  g('M' + x(4) + ' ' + cy(2) + 'H' + (cx(3) + 36) + 'V' + (y(3) - 3), 'gk'); g('M' + x(5) + ' ' + cy(1) + 'H' + cx(4) + 'V' + (y(2) - 3), 'gk');
  g('M' + (x(1) + B) + ' ' + cy(0) + 'h12V' + cy(5) + 'H' + (x(2) - 3), 'gp'); g('M' + (x(2) + B) + ' ' + cy(5) + 'H' + (cx(5) + 28) + 'V' + (y(1) + T + 3), 'gp');
  N.forEach(function (n) {
    var k = n[4], X = x(n[0]), Y = y(n[1]);
    o += '<rect x="' + X + '" y="' + Y + '" width="' + B + '" height="' + T + '" rx="11" class="' + (k === 2 ? 'nk' : k ? 'np' : n[0] === 7 ? 'ns' : 'n') + '"/>' + n[2].map(function (t, i) { return '<text x="' + (X + B / 2) + '" y="' + (Y + (n[3] ? 17 : 24) + i * 14) + '" class="nt' + (n[0] === 7 ? ' pt' : '') + '">' + t + '</text>'; }).join('') + (n[3] ? '<text x="' + (X + B / 2) + '" y="' + (Y + 47) + '" class="nw">' + n[3].replace('{hari}', '<tspan class="hr">3</tspan>') + '</text>' : '');
  });
  return '<svg class="jalurs" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Alur LPJ dari register kegiatan oleh pengusul, penunjukan PUMK oleh BP, pemeriksaan PUMK, pengajuan BPP, pembayaran BP, pemberkasan, sampai pengesahan PPK"><defs><marker id="pg' + c0 + '" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#5d6b85"/></marker><marker id="pk' + c0 + '" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#c9352f"/></marker></defs>' + o + '</svg>';
}
RUTE.petunjuk = function (p) {
  var urut = S.aku ? ['PENGUSUL', 'BP', 'BPP', 'STAF', 'PPK', 'HOTEL', 'KPA', 'ADMIN'] : ['PENGUSUL'], sendiri = S.aku ? urut.filter(function (r) { return S.aku.peran.indexOf(r) >= 0; }) : [];
  if (p !== 'semua' && urut.indexOf(p) < 0) p = sendiri.length && sendiri[0] !== 'ADMIN' ? sendiri[0] : 'semua';
  var P = PETUNJUK[p], tab = [['semua', 'Alur lengkap']].concat(urut.map(function (r) { return [r, PETUNJUK[r].nama]; }));
  isi.innerHTML = '<div class="kepala"><div><h1>Petunjuk penggunaan</h1><p>' + (P ? h(P.ket) : 'Perjalanan LPJ dari pendaftaran sampai pengesahan. Pilih peran untuk melihat langkahnya.') + '</p></div><div class="baris"><button class="btn" id="cP">Cetak</button></div></div>' +
    '<div class="panel"><nav class="ptab" aria-label="Pilih peran">' + tab.map(function (t) { return '<a href="#/petunjuk/' + t[0] + '"' + (t[0] === p ? ' class="on" aria-current="true"' : '') + '>' + h(t[1]) + (sendiri.indexOf(t[0]) >= 0 ? '<small>peran Anda</small>' : '') + '</a>'; }).join('') + '</nav>' +
    (P ? '<div class="pl">' + gambarAlur(P) + '<aside><h3>Yang perlu diingat</h3><ul>' + P.ingat.concat(INGAT_KABAR).map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul><h3>Arti bentuk</h3><ul class="pa"><li><i class="k1"></i>Langkah Anda</li><li><i class="k2"></i>Langkah peran lain</li><li><i class="k3"></i>Keputusan</li><li><i class="k4"></i>Perlu perbaikan atau tindakan</li></ul></aside></div>'
      : '<div class="gulir">' + gambarJalur(true) + '</div><ul class="pa datar"><li><i class="g1"></i>Alur utama</li><li><i class="g2"></i>Dikembalikan untuk diperbaiki</li><li><i class="g3"></i>Hotel, bila ada</li><li>hk = hari kerja</li></ul><p class="redup kecil" style="margin-top:10px">BP dan BPP menerima pemberitahuan saat kegiatan didaftarkan. LPJ dapat disusun sambil menunggu penunjukan PUMK. Setiap perpindahan tercatat di riwayat kegiatan.</p>') + '</div>';
  var on = $('.ptab .on'); if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - 20;
  var hari = function (w) { if (S.info) $$('.hr', w).forEach(function (e) { e.textContent = S.info.hari; }); };
  info().then(function () { hari(isi); }).catch(diam);
  $('#cP').onclick = function () { cetak('<div class="hal ptc' + (P ? '' : ' lans') + '"><h4>PETUNJUK PENGGUNAAN LPJ KEGIATAN<br>' + h(P ? P.nama.toUpperCase() : 'ALUR LENGKAP') + '</h4>' + (P ? '<p style="text-align:center;margin:0 0 12px">' + h(P.ket) + '</p>' + gambarAlur(P) + '<p style="margin:12px 0 2px"><b>Yang perlu diingat</b></p><ul style="margin:0">' + P.ingat.concat(INGAT_KABAR).map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' : gambarJalur(false)) + '</div>'); hari($('#cetak')); };
};

/* ---------- formulir pengusul ---------- */
function denganForm(lanjut) {
  if (!punya('PENGUSUL', 'ADMIN')) { isi.innerHTML = '<div class="kotak warn">Menu ini untuk akun pengusul. Hubungi Subbagian Tata Usaha bila Anda perlu mengusulkan kegiatan.</div>'; return; }
  if (S.form) return lanjut(S.form);
  isi.innerHTML = '<div class="muat">Memuat formulir…</div>';
  petugas('form').then(masih(function (f) { S.form = f; lanjut(f); })).catch(masih(gagalMuat));
}
function authAkun() { return { token: S.token }; }

/* ---------- register kegiatan ---------- */
RUTE.daftar = function () {
  denganForm(function (F) {
    isi.innerHTML = '<div class="kepala"><div><h1>Register kegiatan</h1><p>Pastikan surat undangan atau surat tugas sudah terbit, pagu tersedia, dan RAB sudah ditandatangani semua pihak.</p></div></div><div class="panel"><form class="isian" id="fd">' +
      (F.pjTetap ? isian('Pengusul', 'pj', { v: F.pjTetap, attr: 'readonly', bantu: 'Mengikuti akun yang masuk.' }) : isian('Pengusul', 'pj', { opsi: F.pj, wajib: 1 })) + isian('Subbagian/Substansi', 'substansi', { opsi: [], wajib: 1, bantu: 'Terisi otomatis menurut pengusul.' }) + isianPic(F, 'Nama PIC kegiatan') + isian('Email PIC', 'emailPic', { tipe: 'email', bantu: 'Opsional. Pemberitahuan dikirim ke email akun PJ dan ke email ini.' }) +
      isian('Jumlah RAB (Rp)', 'rab', { uang: 1, wajib: 1 }) + isianOutput(F, 'Output kegiatan') + isian('Nama kegiatan', 'judul', { wajib: 1, penuh: 1, bantu: 'Sesuai surat undangan dan surat tugas.' }) +
      isian('Tanggal mulai', 'mulai', { tipe: 'date', wajib: 1 }) + isian('Tanggal selesai', 'selesai', { tipe: 'date', wajib: 1 }) + isian('Tempat kegiatan', 'tempat', { wajib: 1, penuh: 1 }) +
      '<div class="penuh"><label class="f"><span class="wajib">RAB yang telah ditandatangani</span></label><div id="fRab"></div><small class="bantu">PDF bertanda tangan KPA, PPK, BP, dan penanggung jawab. Maksimal 5 file, 10 MB per file.</small></div>' + isian('Keterangan tambahan', 'ketPic', { panjang: 1, penuh: 1 }) + '<div class="penuh"><button class="btn emas">Daftarkan kegiatan</button></div></form></div>';
    var rab = kotakFile($('#fRab'), [], authAkun, { terima: '.pdf' });
    $('[name=mulai]').onchange = function () { var s = $('[name=selesai]'); s.min = this.value; if (!s.value || s.value < this.value) s.value = this.value; };
    pasangPic($('#fd'), F); pasangWenang($('#fd'), F);
    $('#fd').onsubmit = function (e) {
      e.preventDefault(); var a = ambil(this), nilai = a.rab.replace(/\D/g, '');
      if (!Number(nilai)) return pesan('Jumlah RAB wajib diisi.', true);
      var w = buka('Periksa jumlah RAB', '<p class="redup">Pastikan sama dengan RAB yang telah ditandatangani.</p><div class="nominal"><b>' + rp(nilai) + '</b><span>' + h(terbilang(nilai)) + '</span></div><dl class="data"><dt>Kegiatan</dt><dd>' + h(a.judul) + '</dd><dt>Output</dt><dd>' + h(a.output) + '</dd></dl><div class="baris" style="margin-top:18px"><button class="btn emas" id="yaRab">Benar, daftarkan</button><button class="btn" id="tidakRab">Perbaiki</button></div>');
      $('#tidakRab', w).onclick = function () { dlg.close(); $('#fd [name=rab]').focus(); };
      $('#yaRab', w).onclick = function () { kerja(this, function () { return Promise.resolve().then(function () { a.fileRab = rab.nilai(); return petugas('daftar', a); }); }).then(function (r) {
        dlg.close();
        S.data = null;
        isi.innerHTML = '<div style="max-width:680px;margin:10px auto"><div class="panel"><h1 id="jadi">Kegiatan terdaftar</h1><p class="redup">Nomor ' + h(r.no) + ' / TA ' + h(a.mulai.slice(0, 4)) + '. ' + (r.kabar.some(function (o) { return o.email && (o.peran.indexOf('BP') >= 0 || o.peran.indexOf('BPP') >= 0); }) ? 'BP dan BPP yang emailnya terisi sudah diberi tahu. ' : 'Email BP dan BPP belum terisi, kabari lewat panel di bawah. ') + 'LPJ disusun dengan akun ini, paling lambat <b>' + tgl(r.tenggat) + '</b>.</p><div class="baris" style="margin-top:18px"><a class="btn pri" href="#/detail/' + h(r.id) + '">Buka kegiatan</a></div></div><div class="panel" id="pKabar" style="margin-top:16px"></div></div>';
        panelKabar($('#pKabar'), r.kabar, kabarKegiatan({ id: r.id, judul: a.judul, mulai: a.mulai, selesai: a.selesai, batas: '', tahap: 'SUSUN' }));
      }).catch(diam); };
    };
  });
};

RUTE.daftar.petugas = 1;

/* ---------- LPJ (PIC) ---------- */
RUTE.lpj = function () { location.replace('#/kegiatan'); }; // alamat lama halaman kode registrasi
/* ---------- pemberitahuan lewat WhatsApp, Telegram, dan email ---------- */
function alamat(jalan) { return location.origin + location.pathname + jalan; }
function ajak(x) { return 'https://wa.me/' + (x.no ? '62' + x.no.slice(1) : '') + '?text=' + encodeURIComponent(x.teks); }
function ajakTg(x) { return x.no ? 'https://t.me/+62' + x.no.slice(1) + '?text=' + encodeURIComponent(x.teks) : 'https://t.me/share/url?url=' + encodeURIComponent(x.url) + '&text=' + encodeURIComponent(x.teks.replace(x.url, '').trim()); }
/** Pesan tanpa nilai uang, karena dapat diteruskan ke luar aplikasi. */
function kabarKegiatan(k) {
  var url = alamat('#/detail/' + k.id);
  return { url: url, judul: 'LPJ: ' + k.judul, teks: function (o) {
    return (o ? 'Yth. Bapak/Ibu ' + o.nama + '\n\n' : '') + (o && o.tugas ? 'Mohon tindak lanjut: *' + o.tugas + '*' : 'Informasi LPJ kegiatan') + '\nKegiatan: ' + k.judul + '\nTanggal: ' + rentang(k.mulai, k.selesai) + '\nPosisi: ' + ALUR[k.tahap][0] + (k.batas ? '\nBatas: ' + tgl(k.batas) : '') + '\n\n' + url;
  } };
}
function kabarHotel(x) {
  var url = alamat('#/akomodasi/' + encodeURIComponent(x.id));
  return { url: url, judul: 'Hotel: ' + x.kegiatan, teks: function (o) {
    return (o ? 'Yth. Bapak/Ibu ' + o.nama + '\n\n' : '') + (o && o.tugas ? 'Mohon tindak lanjut: *' + o.tugas + '*' : 'Informasi pesanan hotel') + '\nKegiatan: ' + x.kegiatan + '\nHotel: ' + x.hotel + '\nTanggal: ' + rentang(x.mulai, x.selesai) + '\nStatus: ' + x.status + '\n\n' + url;
  } };
}
function panelKabar(w, d, K) {
  var tb = function (href, nama, kelas, siapa) { return '<a class="btn mini ' + kelas + '" href="' + h(href) + '"' + (/^mailto/.test(href) ? '' : ' target="_blank" rel="noopener"') + ' aria-label="' + nama + ' ke ' + h(siapa) + '">' + nama + '</a>'; }, polos = function (t) { return t.replace(/\*/g, ''); };
  w.innerHTML = '<h3>Kirim pemberitahuan</h3><p class="redup kecil">Pesan dan tautan halaman ini sudah terisi. Periksa, lalu tekan kirim.</p>' + d.map(function (o) {
    var no = /^08/.test(o.hp || '') ? o.hp : '', t = K.teks(o), siapa = o.nama;
    return '<div class="kbr' + (o.tugas ? ' giliran' : '') + '"><div><b>' + h(o.nama) + '</b><small class="redup">' + h(o.peran.map(function (p) { return p === 'PIC' ? 'PIC kegiatan' : PERAN[p]; }).join(', ')) + '</small>' + (o.tugas ? '<span class="tag warn">Menunggu: ' + h(o.tugas) + '</span>' : '') + '</div><div class="baris">' +
      (no ? tb(ajak({ no: no, teks: t }), 'WhatsApp', 'wa', siapa) + tb(ajakTg({ no: no, teks: polos(t) }), 'Telegram', 'tg', siapa) : '') + (o.email ? tb('mailto:' + encodeURIComponent(o.email).replace('%40', '@') + '?subject=' + encodeURIComponent(K.judul) + '&body=' + encodeURIComponent(polos(t)), 'Email', '', siapa) : '') + (no || o.email ? '' : '<small class="redup">Kontak belum diisi</small>') + '</div></div>'; }).join('') +
    '<div class="kbr"><div><b>Kontak atau grup lain</b><small class="redup">Hanya pemilik akun yang berwenang dapat membuka tautannya.</small></div><div class="baris">' + tb(ajak({ teks: K.teks() }), 'WhatsApp', 'wa', 'kontak lain') + tb(ajakTg({ url: K.url, teks: polos(K.teks()) }), 'Telegram', 'tg', 'kontak lain') + '<button type="button" class="btn mini" data-salin>Salin tautan</button></div></div>';
  $('[data-salin]', w).onclick = function () { navigator.clipboard.writeText(K.url).then(function () { pesan('Tautan disalin.'); }, function () { pesan('Tidak dapat menyalin tautan.', true); }); };
}
function dlgKontak() {
  var w = buka('Kontak saya', '<form class="isian"><p class="penuh redup">Dipakai petugas dan pengusul yang terkait untuk mengabari Anda, dan untuk email otomatis.</p>' + isian('Nomor HP (WhatsApp/Telegram)', 'hp', { tipe: 'tel', v: telp(S.aku.hp), attr: 'inputmode="tel" placeholder="0812-3456-7890"' }) + isian('Email', 'email', { tipe: 'email', v: S.aku.email }) + '<div class="penuh"><button class="btn pri">Simpan kontak</button></div></form>');
  $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); kerja($('.pri', this), function () { return petugas('kontakSaya', a); }).then(function (r) { S.aku.hp = r.hp; S.aku.email = r.email; dlg.close(); pesan('Kontak disimpan.'); var g = $('#ingatK'); if (g && r.hp && r.email) g.remove(); }).catch(diam); };
}
/** Ajakan melengkapi kontak, tampil di halaman utama sampai terisi. */
function ingatKontak(r) {
  if (!S.aku || !S.data || S.aku.hp && S.aku.email || ['dashboard', 'antrean', 'akomodasi'].indexOf(r) < 0 || $('#ingatK')) return;
  var e = document.createElement('div'); e.className = 'kotak'; e.id = 'ingatK'; e.innerHTML = '<div class="baris" style="justify-content:space-between"><span>Lengkapi ' + [S.aku.hp ? '' : 'nomor HP', S.aku.email ? '' : 'email'].filter(Boolean).join(' dan ') + ' Anda agar pemberitahuan sampai.</span><button type="button" class="btn mini">Isi kontak</button></div>';
  $('button', e).onclick = dlgKontak; isi.insertBefore(e, isi.firstChild);
}
/* ---------- biaya hotel pada kegiatan ---------- */
/** Biaya hotel di luar realisasi kegiatan: ditetapkan BP (exclude) atau tercatat sebagai kegiatan tersendiri. Dihitung satu kali per kegiatan tersendiri. */
function pisah(k) { var ada = {}; return (k.hotel || []).reduce(function (s, x) { if (x.cara === 'EXCLUDE') return s + (Number(x.realisasi) || 0); if (x.cara !== 'TERCATAT' || ada[x.idTercatat]) return s; ada[x.idTercatat] = 1; return s + (Number(x.nilaiTercatat) || 0); }, 0); }
function termasuk(k) { return (k.hotel || []).reduce(function (s, x) { return s + (x.cara === 'INCLUDE' ? Number(x.tagihan) || 0 : 0); }, 0); }
function sebutCara(x) {
  return x.cara === 'INCLUDE' ? '<span class="tag">Termasuk realisasi kegiatan</span>' : x.cara === 'TERCATAT' ? '<span class="tag ok">Tercatat di kegiatan ' + h(x.idTercatat) + '</span>' : x.cara === 'EXCLUDE' ? (Number(x.realisasi) ? '<span class="tag ok">Dibebankan ke ' + h(x.sumberDana) + '</span>' : Number(x.tagihan) ? '<span class="tag warn">Menunggu penetapan BP</span>' : '<span class="tag">Menunggu tagihan</span>') : '<span class="tag warn">Include/exclude belum ditetapkan BPP</span>';
}
function hotelBeban(x) { return { id: x.id, hotel: 1, no: x.no, judul: 'Hotel ' + String(x.hotel).replace(/^hotel\s+/i, ''), rab: x.tagihan, realisasi: x.realisasi, sumberDana: rapiBeban(x.sumberDana), asliBeban: x.sumberDana }; }
function rapiBeban(s) { var t = String(s || '').replace(/\s+/g, '').replace(',', '.').toUpperCase(); return !s || S.data.ref.sumber.indexOf(t) < 0 ? s || '' : t; }
function panelHotelKeg(k) {
  if (k.hotelUntuk && k.hotelUntuk.length) return '<div class="panel"><h3>Biaya hotel untuk</h3>' + k.hotelUntuk.map(function (x) { return '<p><a href="#/detail/' + h(x.id) + '">' + h(x.judul) + '</a></p>'; }).join('') + '</div>';
  if (!k.hotel || !k.hotel.length) return '';
  return '<div class="panel"><h3>Hotel</h3>' + k.hotel.map(function (x) {
    return '<div class="hk"><b>' + h(x.hotel) + '</b><small class="redup">' + rentang(x.mulai, x.selesai, 1) + ' · ' + h(x.kamar) + '</small><div class="baris"><span>Tagihan <b>' + (Number(x.tagihan) ? rp(x.tagihan) : 'belum ada') + '</b></span>' + (x.cara === 'EXCLUDE' && Number(x.realisasi) ? '<span>Realisasi <b>' + rp(x.realisasi) + '</b></span>' : '') + '</div>' + sebutCara(x) + (x.cara === 'EXCLUDE' && Number(x.tagihan) && punya('BP', 'ADMIN') ? ' <button class="btn mini" data-rh="' + h(x.id) + '">' + (Number(x.realisasi) ? 'Ubah realisasi' : 'Tetapkan realisasi') + '</button>' : '') + '</div>'; }).join('') + '</div>';
}
function kepalaKegiatan(k) {
  var kini = k.tahap === 'PERBAIKAN' ? 1 : URUT.indexOf(k.tahap), sel = k.tahap === 'SELESAI', lewat = k.batas && k.batas < hariIni() && !sel;
  return '<div class="kepala"><div><h1>' + h(k.judul) + '</h1><p>' + rentang(k.mulai, k.selesai) + ' · ' + h(k.tempat) + '</p></div></div>' +
    (k.catatan && k.tahap !== 'SELESAI' ? '<div class="kotak warn"><b>Catatan terakhir:</b> ' + h(k.catatan) + '</div>' : '') +
    (k.tumpang && k.tumpang.length ? '<div class="kotak err"><b>Perjalanan beririsan.</b> Uang harian/uang saku dan transpor hanya dapat diklaim pada salah satu kegiatan.<ul style="margin:6px 0 0;padding-left:20px">' + k.tumpang.map(function (t) { return '<li>' + h(t.nama) + ' juga tercatat di “' + h(t.judul) + '” (' + rentang(t.mulai, t.selesai, 1) + ')</li>'; }).join('') + '</ul></div>' : '') +
    '<div class="panel" style="margin-bottom:16px"><div class="baris" style="justify-content:space-between"><h2>' + h(ALUR[k.tahap][0]) + '</h2>' + tagStatus(k.status) + '</div>' +
    (k.tahap === 'BATAL' ? '' : '<div class="jalur" role="img" aria-label="Tahap ' + (sel ? URUT.length : kini + 1) + ' dari ' + URUT.length + '">' + URUT.map(function (_, i) { return '<i class="' + (sel || i < kini ? 'lewat' : i === kini ? 'kini' : '') + '" title="' + h(ALUR[URUT[i]][0]) + '"></i>'; }).join('') + '</div>') +
    '<p class="kecil redup">' + (sel ? 'Seluruh tahap selesai.' : (k.tahap !== 'BATAL' ? 'Tahap ' + (kini + 1) + ' dari ' + URUT.length + ', di ' + h(pemegang(k.tahap)) + '. ' : '') + (k.batas ? '<span' + (lewat ? ' style="color:var(--err);font-weight:600"' : '') + '>Batas ' + tgl(k.batas) + (lewat ? ', sudah lewat' : '') + '.</span>' : '')) + '</p></div>';
}
function halamanKegiatan(k) {
  var auth = function () { return { token: S.token, untuk: k.id }; }, b = function (x) { return k.boleh.indexOf(x) >= 0; }, dokF = {}, pel = k.pelaksana.map(function (p) { return Object.assign({}, p); });
  var nav = NAV, ulang = function () { if (nav !== NAV) return; return petugas('detail', { id: k.id }).then(function (n) { if (nav === NAV) { halamanKegiatan(n); window.scrollTo(0, 0); } }); };
  isi.innerHTML = '<p style="margin-bottom:10px"><a class="btn mini" href="#/kegiatan" id="bBalik">Kembali</a></p>' + kepalaKegiatan(k) +
    '<div class="dua"><div>' + (b('putus') ? '<div class="panel" id="pPutus"></div>' : '') + '<div class="panel" id="pDok"></div><div class="panel" id="pPel"></div></div><div><div class="panel"><h3>Data kegiatan</h3><dl class="data">' +
    [['Nomor', k.no + ' / TA ' + k.tahun], ['Substansi', k.substansi], ['Pengusul', k.pj], k.pjNama ? ['Penanggung jawab', k.pjNama] : null, ['PIC', k.pic], ['Kontak PIC', null, kontakHtml(k.kontakPic)], ['Output', k.output], ['RAB', rp(k.rab)], ['Realisasi', k.realisasi ? rp(k.realisasi) + (Number(k.rab) ? ' (' + Math.round(k.realisasi / k.rab * 100) + '%)' : '') : '–'], ['Tenggat LPJ', tgl(k.tenggat)], ['LPJ diterima', tgl(k.terima)], ['Dibebankan pada', k.sumberDana || '–'], pisah(k) ? ['Hotel terpisah', rp(pisah(k))] : null, pisah(k) ? ['Total biaya kegiatan', rp(pisah(k) + (Number(k.realisasi) || 0))] : null, ['Akomodasi', { INCLUDE: 'Termasuk (include)', EXCLUDE: 'Tidak termasuk (exclude)' }[k.akomodasi] || '–'], ['PUMK', null, h(k.staf || 'Belum ditunjuk') + (b('tunjuk') ? ' <button class="btn mini" id="bTunjuk">' + (k.staf ? 'Ganti' : 'Tunjuk') + '</button>' : '')], ['Tanggal pembayaran', tgl(k.tglBayar)], k.ketPic ? ['Keterangan PIC', k.ketPic] : null, k.ketBpp ? ['Keterangan BPP', k.ketBpp] : null].filter(Boolean).map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + (x[2] || h(x[1])) + '</dd>'; }).join('') +
    '<dt>File RAB</dt><dd id="dRab"></dd><dt>Bukti pembayaran</dt><dd id="dTrf"></dd></dl>' + (b('realisasi') && !b('putus') ? '<div class="baris" style="margin-top:14px"><button class="btn mini" id="bReal">Mutakhirkan realisasi</button></div>' : '') + (b('ubah') || b('ubahBpp') ? '<div class="baris" style="margin-top:14px"><button class="btn mini" id="bUbah">Perbaiki data</button>' + (b('pindah') ? '<button class="btn mini" id="bPindah">Pindahkan tahap</button>' : '') + '</div>' : '') + '</div>' +
    (k.tahap === 'BATAL' ? '' : '<div class="panel" id="pKabar"></div>') + panelHotelKeg(k) +
    '<div class="panel"><h3>Cetak</h3><div class="baris"><button class="btn mini" id="cV">Lembar verifikasi</button><button class="btn mini" id="cR">Rincian biaya dan SPTJM</button><button class="btn mini" id="cN">Daftar nominatif</button></div></div>' +
    '<div class="panel"><h3>Riwayat</h3>' + (k.riwayat.length ? '<ul class="log">' + k.riwayat.slice().reverse().map(function (r) { return '<li><b>' + h({ daftar: 'Kegiatan didaftarkan', setuju: (ALUR[r.dari] || [r.dari])[0] + ': selesai', kembali: (ALUR[r.dari] || [r.dari])[0] + ': dikembalikan', ubah: 'Data diperbaiki', realisasi: 'Realisasi dimutakhirkan', tunjuk: 'PUMK ditunjuk', pindah: 'Dipindahkan ke ' + (ALUR[r.ke] || [r.ke])[0] }[r.putusan] || r.putusan) + '</b>' + (r.catatan && r.putusan !== 'ubah' ? '<div>' + h(r.catatan) + '</div>' : '') + '<small>' + h(r.oleh) + ' · ' + tgl(r.waktu.slice(0, 10), 1) + ' ' + h(r.waktu.slice(11)) + '</small></li>'; }).join('') + '</ul>' : '<p class="redup kecil">Data hasil impor Rekap 2026, belum ada riwayat di aplikasi.</p>') + '</div></div></div>';
  kotakFile($('#dRab'), k.fileRab, auth, { baca: 1 }); kotakFile($('#dTrf'), k.fileTransfer, auth, { baca: 1 });
  if (S.jejak) $('#bBalik').onclick = function (e) { e.preventDefault(); history.back(); }; // dari tautan pemberitahuan belum ada halaman sebelumnya
  if ($('#pKabar')) panelKabar($('#pKabar'), k.kabar, kabarKegiatan(k));
  $('#cV').onclick = function () { cetak(cVerifikasi(k)); };
  $('#cR').onclick = function () { if (!k.pelaksana.length) return pesan('Isi dan simpan data pelaksana terlebih dahulu.', true); cetak(k.pelaksana.map(function (p) { return cRincian(k, p); }).join('')); };
  $('#cN').onclick = function () { if (!k.pelaksana.length) return pesan('Isi dan simpan data pelaksana terlebih dahulu.', true); cetak(cNominatif(k)); };

  /* dokumen */
  var ed = b('lpj'), D = JSON.parse(JSON.stringify(k.dokumen));
  $('#pDok').innerHTML = '<h2>Dokumen LPJ</h2>' + (ed ? '<p class="redup kecil" style="margin-bottom:8px">Unggah setiap dokumen, atau tandai tidak ada beserta alasannya.</p>' : '') + DOKUMEN.map(function (n, i) {
    var d = D[i + 1] || {}; return '<div class="dok"><span class="redup">' + (i + 1) + '.</span><span>' + h(n) + '</span>' + (d.s === 'ada' ? '<span class="tag ok">Ada</span>' : d.s === 'na' ? '<span class="tag">Tidak ada</span>' : '<span class="tag warn">Belum</span>') + '<div class="isi" id="dk' + (i + 1) + '"></div></div>'; }).join('') +
    (ed ? '<div class="baris" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--line)"><button class="btn" id="sSimpan">Simpan sementara</button><button class="btn emas" id="sKirim">' + (k.tahap === 'PERBAIKAN' ? 'Kirim perbaikan' : 'Kirim LPJ') + '</button></div>' : '');
  DOKUMEN.forEach(function (_, i) {
    var n = String(i + 1), w = $('#dk' + n), d = D[n] || {};
    if (!ed) { if (d.s === 'na') w.innerHTML = '<span class="redup kecil">' + h(d.c || 'Tanpa alasan') + '</span>'; else if (d.s) kotakFile(w, d.f, auth, { baca: 1 }); return; }
    w.innerHTML = '<div></div><label class="kecil" style="display:flex;gap:6px;align-items:center"><input type="checkbox"' + (d.s === 'na' ? ' checked' : '') + '> Tidak ada</label><input type="text" maxlength="200" aria-label="Alasan ' + h(DOKUMEN[i]) + ' tidak ada" placeholder="Alasan, misalnya kegiatan daring" value="' + h(d.c || '') + '">';
    var c = $('input[type=checkbox]', w), al = $('input[type=text]', w), kotak = $('div', w);
    var tanda = function (f) { var t = $('.tag', w.parentNode), a = c.checked ? ['', 'Tidak ada'] : f.length ? ['ok', 'Ada'] : ['warn', 'Belum']; t.className = 'tag ' + a[0]; t.textContent = a[1]; }, kini = d.f || [];
    var kf = kotakFile(kotak, d.f, auth, { ubah: function (f) { kini = f; tanda(f); } }), atur = function () { tanda(kini); al.style.display = c.checked ? '' : 'none'; kotak.style.display = c.checked ? 'none' : ''; }; c.onchange = atur; atur();
    dokF[n] = function () { return c.checked ? { s: 'na', c: al.value.trim() } : { s: 'ada', f: kf.nilai() }; };
  });

  /* pelaksana */
  var edP = b('pelaksana'), TEKS = [['nama', 'Nama lengkap', 's2'], ['nip', 'NIP/NIK/NPWP', 's2'], ['jabatan', 'Jabatan', ''], ['institusi', 'Institusi', ''], ['noSpd', 'Nomor SPD', 's2'], ['tglSpd', 'Tanggal SPD', '']], UANG = [['tiket', 'Tiket'], ['darat', 'Perjalanan darat'], ['harian', 'Uang harian/saku'], ['inap', 'Penginapan'], ['honor', 'Honorarium'], ['pajak', 'Pajak honorarium']];
  var bruto = function (p) { return ['tiket', 'darat', 'harian', 'inap', 'honor'].reduce(function (s, c) { return s + Number(String(p[c] || '').replace(/\D/g, '')); }, 0); };
  function gambarPel() {
    var tot = pel.reduce(function (s, p) { return s + bruto(p); }, 0);
    $('#pPel').innerHTML = '<div class="baris" style="justify-content:space-between;margin-bottom:12px"><h2>Pelaksana dan biaya</h2><b class="angka" id="tot">' + rp(tot) + '</b></div>' + (edP ? pel.map(function (p, i) {
      return '<div class="pel" data-i="' + i + '"><div class="baris" style="justify-content:space-between;margin-bottom:8px"><b>' + (i + 1) + '</b><button type="button" class="btn mini bahaya" data-hapus>Hapus</button></div><div class="g">' + TEKS.map(function (t) { return '<label class="' + t[2] + '">' + t[1] + '<input name="' + t[0] + '" type="' + (t[0] === 'tglSpd' ? 'date' : 'text') + '" value="' + h(p[t[0]]) + '"></label>'; }).join('') + UANG.map(function (t) { return '<label>' + t[1] + '<input name="' + t[0] + '" data-uang="1" inputmode="numeric" value="' + h(ribu(p[t[0]])) + '"></label>'; }).join('') + '</div></div>'; }).join('') +
      '<div class="baris"><button class="btn" id="pTambah">Tambah pelaksana</button><button class="btn" id="pTempel">Tempel dari Excel</button><button class="btn pri" id="pSimpan">Simpan pelaksana</button></div>'
      : pel.length ? '<div class="gulir"><table class="kartu"><thead><tr><th>Nama</th>' + UANG.map(function (t) { return '<th class="angka">' + t[1] + '</th>'; }).join('') + '<th class="angka">Diterima</th></tr></thead><tbody>' + pel.map(function (p) { return '<tr><td><b>' + h(p.nama) + '</b><br><small class="redup">' + h(p.institusi) + '</small></td>' + UANG.map(function (t) { return '<td class="angka" data-l="' + t[1] + '">' + Number(p[t[0]]).toLocaleString('id-ID') + '</td>'; }).join('') + '<td class="angka" data-l="Diterima"><b>' + (bruto(p) - Number(p.pajak)).toLocaleString('id-ID') + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="redup">Belum ada data pelaksana.</p>');
    if (!edP) return;
    $$('.pel', isi).forEach(function (e) { var i = +e.dataset.i; e.oninput = function (v) { pel[i][v.target.name] = v.target.dataset.uang ? v.target.value.replace(/\D/g, '') : v.target.value; $('#tot').textContent = rp(pel.reduce(function (s, p) { return s + bruto(p); }, 0)); }; $('[data-hapus]', e).onclick = function () { pel.splice(i, 1); gambarPel(); }; });
    $('#pTambah').onclick = function () { var l = pel[pel.length - 1] || {}; pel.push({ institusi: l.institusi || '', tglSpd: l.tglSpd || '' }); gambarPel(); $$('.pel [name=nama]').pop().focus(); };
    $('#pTempel').onclick = tempel;
    $('#pSimpan').onclick = function () { kerja(this, function () { return panggil('simpanLpj', Object.assign({ pelaksana: pel }, auth())); }).then(function () { pesan('Data pelaksana tersimpan.'); return simpanDok().then(ulang); }).catch(diam); };
  }
  function tempel() {
    var w = buka('Tempel dari Excel', '<p class="redup" style="margin-bottom:10px">Salin baris dari Excel dengan urutan kolom: Nama, NIP, Jabatan, Institusi, Nomor SPD, Tanggal SPD (tttt-bb-hh), Tiket, Darat, Uang harian, Penginapan, Honorarium, Pajak.</p><textarea id="tx" style="min-height:200px" aria-label="Data dari Excel"></textarea><div class="baris" style="margin-top:12px"><button class="btn pri" id="tok">Masukkan</button></div>');
    $('#tok', w).onclick = function () {
      var kol = TEKS.concat(UANG).map(function (x) { return x[0]; }), n = 0;
      $('#tx', w).value.split(/\r?\n/).forEach(function (l) { var c = l.split('\t'); if (!c[0].trim() || /^nama$/i.test(c[0].trim())) return; var o = {}; kol.forEach(function (x, i) { var v = (c[i] || '').trim(); if (i > 5) v = v.replace(/,\d{1,2}$/, '').replace(/\D/g, ''); if (x === 'tglSpd') { var m = v.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); if (m) v = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); else if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) v = ''; } o[x] = v; }); pel.push(o); n++; });
      if (!n) return pesan('Tidak ada baris yang terbaca.', true); dlg.close(); gambarPel(); pesan(n + ' pelaksana ditambahkan. Periksa lalu simpan.');
    };
  }
  gambarPel();
  function ambilDok() { var o = {}; Object.keys(dokF).forEach(function (n) { o[n] = dokF[n](); }); return o; }
  function simpanDok() { return ed ? Promise.resolve().then(function () { return panggil('simpanLpj', Object.assign({ dokumen: ambilDok() }, auth())); }) : Promise.resolve(); }
  function simpanSemua() { return Promise.resolve().then(function () { return panggil('simpanLpj', Object.assign({ dokumen: ambilDok(), pelaksana: pel }, auth())); }); }
  if (ed) {
    $('#sSimpan').onclick = function () { kerja(this, simpanSemua).then(function () { pesan('LPJ tersimpan.'); return ulang(); }).catch(diam); };
    $('#sKirim').onclick = function () { var t = this; kerja(t, function () { return simpanSemua().then(function () { return panggil('kirimLpj', auth()); }); }).then(function () { pesan('LPJ terkirim.'); return (S.token ? muat() : Promise.resolve()).then(ulang); }).catch(diam); };
  }
  if (b('putus')) panelPutus(k, auth, ulang);
  $$('[data-rh]').forEach(function (t) { t.onclick = function () { var x = k.hotel.filter(function (q) { return q.id === t.dataset.rh; })[0]; dlgRealisasi(hotelBeban(x), ulang); }; });
  if ($('#bTunjuk')) $('#bTunjuk').onclick = function () { dlgTunjuk(k, ulang); };
  if ($('#bReal')) $('#bReal').onclick = function () { dlgRealisasi(k, ulang); };
  if ($('#bUbah')) $('#bUbah').onclick = function () { dlgUbah(k, b('ubah'), ulang); };
  if ($('#bPindah')) $('#bPindah').onclick = function () {
    var w = buka('Pindahkan tahap', '<form class="isian">' + isian('Tahap tujuan', 'ke', { opsi: Object.keys(ALUR).filter(function (t) { return LAMA.indexOf(t) < 0; }).map(function (t) { return [t, ALUR[t][0]]; }), wajib: 1, penuh: 1 }) + isian('Alasan', 'catatan', { panjang: 1, wajib: 1, penuh: 1, bantu: 'Tercatat di riwayat kegiatan.' }) + '<div class="penuh"><button class="btn pri">Pindahkan</button></div></form>');
    $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); a.id = k.id; kerja($('.pri', this), function () { return petugas('pindah', a); }).then(function () { dlg.close(); return muat().then(ulang); }).catch(diam); };
  };
}
/** Pilihan beban dikelompokkan menurut GUP, TUP, dan LS. */
function jenisBeban(s) { return /^GUP/.test(s) ? 'GUP' : /^TUP/.test(s) ? 'TUP' : /^LS/.test(s) ? 'LS' : s ? 'Lainnya' : ''; }
function opsiBeban(v, kosong) {
  var d = S.data.ref.sumber.slice(); if (v && d.indexOf(v) < 0) d.push(v);
  return '<option value="">' + h(kosong) + '</option>' + [['GUP', 'GUP (Ganti Uang Persediaan)'], ['TUP', 'TUP (Tambahan Uang Persediaan)'], ['LS', 'LS (Langsung)'], ['Lainnya', 'Lainnya']].map(function (g) { var x = d.filter(function (q) { return jenisBeban(q) === g[0]; }); return x.length ? '<optgroup label="' + g[1] + '">' + opsi(x.map(function (q) { return [q, q === 'LSB' ? 'LSB (LS Bendahara)' : q]; }), v) + '</optgroup>' : ''; }).join('');
}
function isianBeban(v, wajib) { return '<label class="f"><span' + (wajib ? ' class="wajib"' : '') + '>Dibebankan pada</span><select name="sumberDana"' + (wajib ? ' required' : '') + '>' + opsiBeban(v, wajib ? 'Pilih GUP, TUP, atau LS' : 'Belum dibebankan') + '</select></label>'; }
function dlgRealisasi(k, ulang) {
  var w = buka('Mutakhirkan realisasi', '<p><b>' + h(k.judul) + '</b></p><form class="isian" style="margin-top:12px">' + isian('Nilai realisasi (Rp)', 'realisasi', { uang: 1, wajib: k.hotel !== 1, v: k.realisasi || (k.hotel === 1 ? k.rab : ''), bantu: (k.hotel === 1 ? 'Tagihan ' : 'RAB ') + rp(k.rab) + '.' + (k.hotel !== 1 && termasuk(k) ? ' Termasuk hotel ' + rp(termasuk(k)) + '.' : '') }) + isianBeban(k.sumberDana, k.hotel !== 1) + isian('Catatan', 'catatan', { panjang: 1, penuh: 1, bantu: k.hotel === 1 ? 'Wajib diisi bila realisasi melebihi tagihan atau dikosongkan.' : 'Wajib diisi bila realisasi melebihi RAB.' }) + '<div class="penuh"><button class="btn emas">Simpan</button></div></form>');
  $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); kerja($('.emas', this), function () { return petugas('realisasi', { catatan: a.catatan, isi: [{ id: k.id, realisasi: a.realisasi, sumberDana: a.sumberDana, semula: [k.realisasi, k.hotel === 1 ? k.asliBeban : k.sumberDana] }] }); }).then(function () { dlg.close(); pesan('Realisasi dimutakhirkan.'); return muat().then(ulang); }).catch(diam); };
}
function infoHotel(k) { var t = termasuk(k), l = pisah(k); return (t ? ' Harus sudah memuat hotel ' + rp(t) + ' (include).' : '') + (l || (k.hotel || []).some(function (x) { return x.cara === 'EXCLUDE'; }) ? ' Jangan masukkan hotel, karena dibebankan terpisah (exclude).' : ''); }
function panelPutus(k, auth, ulang) {
  var t = k.tahap, p = $('#pPutus'), tot = k.pelaksana.reduce(function (s, x) { return s + ['tiket', 'darat', 'harian', 'inap', 'honor'].reduce(function (a, c) { return a + Number(x[c]); }, 0); }, 0), R = S.data.ref, tf;
  p.style.borderTop = '4px solid var(--gold)';
  p.innerHTML = '<h2>Tindakan Anda: ' + h(ALUR[t][0]) + '</h2>' + (t === 'PERIKSA' ? '<p class="redup kecil" style="margin-bottom:12px">Periksa ' + DOKUMEN.length + ' dokumen dan data pelaksana di bawah. Data pelaksana masih dapat Anda perbaiki.</p>' : '') + '<form class="isian">' +
    (t === 'AJUKAN' ? isian('Akomodasi', 'akomodasi', { opsi: [['INCLUDE', 'Termasuk (include)'], ['EXCLUDE', 'Tidak termasuk (exclude)']], v: k.akomodasi, wajib: k.hotel && k.hotel.length, kosong: k.hotel && k.hotel.length ? 'Pilih' : 'Tidak ada akomodasi', bantu: k.hotel && k.hotel.length ? k.hotel.length + ' pesanan hotel tertaut. Termasuk berarti biayanya di dalam realisasi kegiatan; tidak termasuk berarti dibebankan sendiri oleh BP.' : '' }) : '') +
    (t === 'AJUKAN' ? isian('Nilai pembayaran yang diajukan (Rp)', 'realisasi', { uang: 1, wajib: 1, v: k.realisasi || tot || '', bantu: 'RAB ' + rp(k.rab) + '. Total biaya pelaksana ' + rp(tot) + '.' + infoHotel(k) + ' Nilai akhirnya ditetapkan BP.' }) : '') +
    (t === 'BP' ? isian('Nilai realisasi (Rp)', 'realisasi', { uang: 1, wajib: 1, v: k.realisasi || tot || '', bantu: 'RAB ' + rp(k.rab) + '. Total biaya pelaksana ' + rp(tot) + '.' + infoHotel(k) }) + isianBeban(k.sumberDana, true) + isian('Tanggal pembayaran', 'tglBayar', { tipe: 'date', wajib: 1, v: k.tglBayar || hariIni() }) + '<div><label class="f"><span class="wajib">Bukti pembayaran</span></label><div id="fT"></div></div>' : '') +
    isian('Catatan', 'catatan', { panjang: 1, penuh: 1, bantu: BISA_KEMBALI[t] ? 'Wajib diisi bila berkas dikembalikan.' : '' }) + '<div class="penuh baris"><button class="btn emas">' + h(SETUJU[t]) + '</button>' + (BISA_KEMBALI[t] ? '<button type="button" class="btn bahaya" id="bTidak">Kembalikan ke ' + h(BISA_KEMBALI[t]) + '</button>' : '') + '</div></form>';
  if (t === 'BP') tf = kotakFile($('#fT'), k.fileTransfer, function () { return { token: S.token }; }, { terima: '.pdf,.jpg,.jpeg,.png', auth: auth });
  function kirim(btn, putusan) {
    var a = ambil($('form', p)); a.id = k.id; a.tahap = t; a.putusan = putusan;
    kerja(btn, function () { return Promise.resolve().then(function () { if (tf) a.fileTransfer = tf.nilai(); return petugas('putus', a); }); }).then(function (r) { pesan(putusan === 'setuju' ? 'Tersimpan. Berkas masuk tahap: ' + ALUR[r.tahap][0] + '.' : 'Berkas dikembalikan.'); return muat().then(ulang); }).catch(diam);
  }
  $('form', p).onsubmit = function (e) { e.preventDefault(); kirim($('.emas', p), 'setuju'); };
  if ($('#bTidak')) $('#bTidak').onclick = function () { var c = $('[name=catatan]', p); if (!c.value.trim()) { c.focus(); return pesan('Tulis alasan pengembalian di catatan.', true); } kirim(this, 'kembali'); };
}
function dlgUbah(k, penuh, ulang) {
  var R = S.data.ref, w = buka('Perbaiki data', '<form class="isian">' + (penuh ? isian('Substansi', 'substansi', { opsi: R.substansi, v: k.substansi, wajib: 1 }) + isian('Pengusul', 'pj', { opsi: R.pj, v: k.pj, wajib: 1 }) + isian('PIC', 'pic', { opsi: R.pic, v: k.pic, wajib: 1 }) + isian('Kontak PIC', 'kontakPic', { tipe: 'tel', v: telp(k.kontakPic) }) + isian('Output', 'output', { opsi: R.output, v: k.output, wajib: 1 }) + isian('Nama kegiatan', 'judul', { v: k.judul, wajib: 1, penuh: 1 }) + isian('Tanggal mulai', 'mulai', { tipe: 'date', v: k.mulai, wajib: 1 }) + isian('Tanggal selesai', 'selesai', { tipe: 'date', v: k.selesai, wajib: 1 }) + isian('Tempat', 'tempat', { v: k.tempat, wajib: 1 }) + isian('RAB (Rp)', 'rab', { uang: 1, v: k.rab, wajib: 1 }) : '') +
    isian('Tanggal LPJ diterima', 'terima', { tipe: 'date', v: k.terima }) + (penuh ? isianBeban(k.sumberDana) : '') + isian('Akomodasi', 'akomodasi', { opsi: ['INCLUDE', 'EXCLUDE'], v: k.akomodasi, kosong: 'Tidak ada akomodasi' }) + (penuh ? isian('Realisasi (Rp)', 'realisasi', { uang: 1, v: k.realisasi }) : '') + isian('Keterangan BPP', 'ketBpp', { v: k.ketBpp, penuh: 1 }) + '<div class="penuh"><button class="btn pri">Simpan perbaikan</button></div></form>');
  $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); a.id = k.id; kerja($('.pri', this), function () { return petugas('ubah', a); }).then(function () { dlg.close(); S.data = null; pesan('Data diperbaiki.'); return muat().then(ulang); }).catch(diam); };
}

/* ---------- petugas ---------- */
RUTE.masuk = function () {
  if (S.token) { location.hash = S.aku ? awal() : '#/dashboard'; return; }
  isi.innerHTML = '<div class="masuk"><span class="kem">KEMDIKTISAINTEK</span><h1>LPJ Kegiatan</h1><p class="redup">Pertanggungjawaban Keuangan Kegiatan<br>Direktorat Pembelajaran dan Kemahasiswaan</p><form id="fm">' + isian('Nama pengguna', 'user', { wajib: 1, attr: 'autocomplete="username" autocapitalize="none"' }) + isian('Sandi', 'sandi', { tipe: 'password', wajib: 1, attr: 'autocomplete="current-password"' }) + '<button class="btn pri">Masuk</button></form><p class="kecil redup" style="margin-top:16px">Akun pengusul dan petugas diberikan oleh Subbagian Tata Usaha.</p></div>';
  $('#fm').onsubmit = function (e) { e.preventDefault(); var a = { user: this.user.value, sandi: this.sandi.value }; kerja($('.pri', this), function () { return panggil('masuk', a); }).then(function (r) { S.token = r.token; S.aku = r.aku; gudang('token', r.token); S.dariMasuk = true; location.hash = S.tuju || awal(); S.tuju = ''; }).catch(diam); };
};
function awal() { return S.aku && !S.aku.peran.some(function (p) { return p !== 'HOTEL'; }) ? '#/akomodasi' : '#/dashboard'; }
function gantiSandi(wajib) {
  var w = buka(wajib ? 'Buat sandi baru' : 'Ganti sandi', '<form class="isian">' + (wajib ? '<p class="penuh redup">Sandi awal harus diganti sebelum memakai aplikasi.</p>' : '') + isian('Sandi sekarang', 'lama', { tipe: 'password', wajib: 1, penuh: 1, attr: 'autocomplete="current-password"' }) + isian('Sandi baru', 'baru', { tipe: 'password', wajib: 1, penuh: 1, attr: 'minlength="8" autocomplete="new-password"', bantu: 'Minimal 8 karakter.' }) + '<div class="penuh"><button class="btn pri">Simpan sandi</button></div></form>');
  $('form', w).onsubmit = function (e) { e.preventDefault(); var a = { lama: this.lama.value, baru: this.baru.value }; kerja($('.pri', this), function () { return petugas('sandi', a); }).then(function () { S.aku.wajibGanti = false; dlg.close(); pesan('Sandi diganti.'); }).catch(diam); };
}
function tabel(d, antre) {
  if (!d.length) return '<p class="kosong">' + (antre ? 'Tidak ada berkas yang menunggu Anda.' : 'Tidak ada kegiatan yang cocok dengan saringan ini.') + '</p>';
  return '<div class="gulir"><table class="kartu"><thead><tr><th>No</th><th>Kegiatan</th><th>Tanggal</th><th class="angka">RAB</th><th class="angka">Realisasi</th><th>Penyampaian LPJ</th><th>Posisi berkas</th></tr></thead><tbody>' + d.map(function (k) { return '<tr class="klik" data-id="' + h(k.id) + '"><td class="redup">' + h(k.no) + '</td><td><button class="judul">' + h(k.judul) + '</button><small class="redup">' + h(k.output) + ' · ' + h(pjRingkas(k.pj)) + ' · PIC ' + h(k.pic) + '</small></td><td data-l="Tanggal" style="white-space:nowrap">' + rentang(k.mulai, k.selesai, 1) + '</td><td class="angka" data-l="RAB">' + rp(k.rab) + '</td><td class="angka" data-l="Realisasi">' + rp(k.realisasi) + (Number(k.realHotel) ? '<br><small class="redup">+ hotel ' + rp(k.realHotel) + '</small>' : '') + '</td><td>' + tagStatus(k.status) + '</td><td>' + tagTahap(k) + '</td></tr>'; }).join('') + '</tbody></table></div>';
}
function pasangBaris(w) { $$('tr.klik', w).forEach(function (r) { r.onclick = function () { location.hash = '#/detail/' + r.dataset.id; }; }); }
/** BP menunjuk staf keuangan sebagai PUMK untuk satu atau beberapa kegiatan. */
function opsiPumk(v) { return opsi(S.data.ref.staf, v, 'Pilih staf keuangan'); }
function dlgTunjuk(k, ulang) {
  var w = buka(k.staf ? 'Ganti PUMK' : 'Tunjuk PUMK', '<p><b>' + h(k.judul) + '</b></p>' + (S.data.ref.staf.length ? '<form class="isian" style="margin-top:12px"><label class="f penuh"><span class="wajib">Staf keuangan</span><select name="staf" required>' + opsiPumk(k.staf) + '</select></label><div class="penuh"><button class="btn emas">Simpan</button></div></form>' : '<div class="kotak warn" style="margin-top:12px">Belum ada akun Staf Keuangan. Minta admin membuatnya di Pengaturan.</div>'));
  if ($('form', w)) $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); kerja($('.emas', this), function () { return petugas('tunjuk', { isi: [k.id], staf: a.staf }); }).then(function () { dlg.close(); pesan(a.staf + ' ditunjuk sebagai PUMK.'); return muat().then(ulang); }).catch(diam); };
}
function panelTunjuk() {
  var d = S.data.baris.filter(function (k) { return k.tunjuk; }).sort(function (a, b) { return (a.tahap === 'SUSUN') - (b.tahap === 'SUSUN') || (a.mulai < b.mulai ? -1 : 1); }); if (!d.length) return;
  var w = document.createElement('div'), ada = S.data.ref.staf.length; w.className = 'panel'; w.style.marginTop = '16px';
  w.innerHTML = '<h2>Tunjuk PUMK</h2><p class="redup kecil" style="margin:4px 0 12px">' + d.length + ' kegiatan belum memiliki PUMK. LPJ baru dapat diperiksa setelah PUMK ditunjuk.</p>' + (ada ? '<div class="massal"><label><input type="checkbox" id="tS"> Pilih semua</label><span class="sp"></span><select id="tP" aria-label="Staf keuangan">' + opsiPumk('') + '</select><button class="btn emas" id="tB">Tunjuk yang dipilih</button></div>' : '<div class="kotak warn">Belum ada akun Staf Keuangan. Minta admin membuatnya di Pengaturan.</div>') +
    '<div class="gulir"><table class="kartu real"><thead><tr>' + (ada ? '<th></th>' : '') + '<th>Kegiatan</th><th>Tanggal</th><th>Substansi</th><th>Posisi berkas</th></tr></thead><tbody>' + d.map(function (k) { return '<tr>' + (ada ? '<td><input type="checkbox" data-t="' + h(k.id) + '" aria-label="Pilih kegiatan nomor ' + h(k.no) + '"></td>' : '') + '<td><a class="jdl" href="#/detail/' + h(k.id) + '">' + h(k.judul) + '</a><small class="redup">No. ' + h(k.no) + ' · ' + h(k.output) + ' · PIC ' + h(k.pic) + (k.staf ? ' · semula ' + h(k.staf) : '') + '</small></td><td data-l="Tanggal" style="white-space:nowrap">' + rentang(k.mulai, k.selesai, 1) + '</td><td data-l="Substansi">' + h(kapital(k.substansi)) + '</td><td>' + tagTahap(k) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  isi.appendChild(w); if (!ada) return;
  $('#tS', w).onchange = function () { var c = this.checked; $$('[data-t]', w).forEach(function (x) { x.checked = c; }); };
  $('#tB', w).onclick = function () {
    var id = $$('[data-t]:checked', w).map(function (x) { return x.dataset.t; }), st = $('#tP', w).value;
    if (!id.length) return pesan('Centang kegiatan yang akan diberi PUMK.', true);
    if (!st) return pesan('Pilih staf keuangannya.', true);
    if (id.length > 200) return pesan('Tunjuk paling banyak 200 kegiatan sekaligus.', true);
    kerja(this, function () { return petugas('tunjuk', { isi: id, staf: st }); }).then(function (r) { pesan(st + ' ditunjuk sebagai PUMK untuk ' + r.n + ' kegiatan.'); return muat().then(masih(RUTE.antrean)); }).catch(diam);
  };
}
/** Pemberitahuan kegiatan baru untuk BPP sesuai substansinya, dan BP. */
function kegiatanBaru() { var b = new Date(S.data.hariIni + 'T00:00:00Z'); b.setUTCDate(b.getUTCDate() - 14); b = b.toISOString().slice(0, 10); return punya('BPP', 'BP') ? S.data.baris.filter(function (k) { return k.asal === 'APLIKASI' && k.tahap !== 'BATAL' && String(k.dibuat).slice(0, 10) >= b; }).sort(function (x, y) { return x.dibuat < y.dibuat ? 1 : -1; }) : []; }
function panelBaru() {
  var d = kegiatanBaru(); if (!punya('BPP', 'BP')) return;
  var w = document.createElement('div'); w.className = 'panel'; w.style.marginTop = '16px';
  w.innerHTML = '<h2>Kegiatan baru didaftarkan</h2><p class="redup kecil" style="margin:4px 0 12px">Dalam 14 hari terakhir, sesuai kewenangan Anda.</p>' + (d.length ? '<div class="gulir"><table class="kartu real"><thead><tr><th>Didaftarkan</th><th>Kegiatan</th><th>Tanggal</th><th class="angka">RAB</th><th>PUMK</th></tr></thead><tbody>' + d.map(function (k) { return '<tr><td data-l="Didaftarkan" style="white-space:nowrap">' + tgl(String(k.dibuat).slice(0, 10), 1) + '</td><td><a class="jdl" href="#/detail/' + h(k.id) + '">' + h(k.judul) + '</a><small class="redup">' + h(kapital(k.substansi)) + ' · ' + h(pjRingkas(k.pj)) + ' · PIC ' + h(k.pic) + '</small></td><td data-l="Tanggal" style="white-space:nowrap">' + rentang(k.mulai, k.selesai, 1) + '</td><td class="angka" data-l="RAB">' + rp(k.rab) + '</td><td data-l="PUMK">' + (k.staf ? h(k.staf) : '<span class="tag warn">Belum ditunjuk</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="kosong">Belum ada kegiatan baru.</p>');
  isi.appendChild(w);
}
RUTE.antrean = function () {
  var d = S.data.baris.filter(function (k) { return k.antre; }).sort(function (a, b) { return (a.batas || '9') < (b.batas || '9') ? -1 : 1; }), l = d.filter(function (k) { return k.batas && k.batas < S.data.hariIni; }).length;
  isi.innerHTML = '<div class="kepala"><div><h1>Antrean saya</h1><p>' + (d.length ? d.length + ' berkas menunggu tindakan Anda' + (l ? ', ' + l + ' sudah lewat batas' : '') + '. Diurutkan dari batas terdekat.' : 'Tidak ada berkas LPJ yang menunggu Anda.') + '</p></div>' + pilihTahun() + '</div><div class="panel" id="t">' + tabel(d, true) + '</div>';
  pasangTahun(); pasangBaris(isi); panelTunjuk(); panelBaru();
  if (!d.length && isi.querySelectorAll('.panel').length > 1) { $('#t').remove(); $('.panel').style.marginTop = 0; } // daftar kosong tidak menutupi yang perlu dikerjakan
}; RUTE.antrean.petugas = 1;
function tersaring() { var f = S.saring, q = f.q.toLowerCase(); return S.data.baris.filter(function (k) { return (!q || (k.judul + ' ' + k.pic + ' ' + k.pj + ' ' + k.output + ' ' + k.tempat + ' ' + k.no).toLowerCase().indexOf(q) >= 0) && (!f.substansi || k.substansi === f.substansi) && (!f.status || k.status === f.status) && (!f.tahap || k.tahap === f.tahap) && (!f.sumber || k.sumberDana === f.sumber); }); }
RUTE.kegiatan = function () {
  var f = S.saring, B = 25;
  isi.innerHTML = '<div class="kepala"><div><h1>Rekapitulasi kegiatan</h1><p id="jml"></p></div><div class="baris">' + pilihTahun() + '<button class="btn" id="csv">Unduh CSV</button></div></div><div class="panel"><div class="saring"><input id="q" type="search" placeholder="Cari kegiatan, PIC, PJ, output, atau tempat" aria-label="Cari" value="' + h(f.q) + '">' +
    [['substansi', 'Semua substansi', S.data.ref.substansi], ['status', 'Semua status LPJ', [['TEPAT WAKTU', 'Tepat waktu'], ['TERLAMBAT', 'Terlambat'], ['BELUM DISAMPAIKAN', 'Belum disampaikan'], ['BELUM, LEWAT TENGGAT', 'Belum, lewat tenggat'], ['TANGGAL BELUM DICATAT', 'Tanggal terima kosong'], ['BATAL', 'Batal']]], ['tahap', 'Semua posisi', Object.keys(ALUR).filter(function (t) { return LAMA.indexOf(t) < 0; }).map(function (t) { return [t, ALUR[t][0]]; })], ['sumber', 'Semua sumber dana', S.data.ref.sumber]].map(function (x) { return '<select data-s="' + x[0] + '" aria-label="' + x[1] + '">' + opsi(x[2], f[x[0]], x[1]) + '</select>'; }).join('') + '</div><div id="t"></div></div>';
  function g() {
    var d = tersaring(), n = Math.max(1, Math.ceil(d.length / B)); S.hal = Math.min(S.hal, n);
    $('#jml').textContent = d.length.toLocaleString('id-ID') + ' kegiatan · RAB ' + rp(jumlah(d, 'rab')) + ' · realisasi ' + rp(jumlah(d, 'realisasi') + jumlah(d, 'realHotel'));
    $('#t').innerHTML = tabel(d.slice((S.hal - 1) * B, S.hal * B)) + (n > 1 ? '<div class="halaman"><span class="redup kecil">Halaman ' + S.hal + ' dari ' + n + '</span><div class="baris"><button class="btn mini" id="hb"' + (S.hal < 2 ? ' disabled' : '') + '>Sebelumnya</button><button class="btn mini" id="hn"' + (S.hal >= n ? ' disabled' : '') + '>Berikutnya</button></div></div>' : '');
    pasangBaris($('#t')); if ($('#hb')) { $('#hb').onclick = function () { S.hal--; g(); }; $('#hn').onclick = function () { S.hal++; g(); }; }
  }
  $('#q').oninput = function () { f.q = this.value; S.hal = 1; g(); }; $$('[data-s]').forEach(function (s) { s.onchange = function () { f[s.dataset.s] = s.value; S.hal = 1; g(); }; });
  $('#csv').onclick = function () { unduhCsv('Rekap Kegiatan TA ' + S.data.tahun, [['No', 'no'], ['Substansi', 'substansi'], ['Pengusul', 'pj'], ['PIC', 'pic'], ['Output', 'output'], ['Judul', 'judul'], ['Mulai', 'mulai'], ['Selesai', 'selesai'], ['Tempat', 'tempat'], ['RAB', 'rab'], ['Diterima', 'terima'], ['Status', 'status'], ['Tenggat', 'tenggat'], ['Akomodasi', 'akomodasi'], ['Sumber dana', 'sumberDana'], ['Realisasi', 'realisasi'], ['Hotel terpisah', 'realHotel'], ['Posisi', 'tahap'], ['Tanggal pembayaran', 'tglBayar']], tersaring()); };
  pasangTahun(); g();
}; RUTE.kegiatan.petugas = 1;
function jumlah(d, c) { return d.reduce(function (s, k) { return s + Number(k[c] || 0); }, 0); }
function unduhCsv(nama, kol, d) {
  var q = function (v) { v = String(v === undefined || v === null ? '' : v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeffsep=;\r\n' + [kol.map(function (k) { return q(k[0]); }).join(';')].concat(d.map(function (r) { return kol.map(function (k) { return q(r[k[1]]); }).join(';'); })).join('\r\n')], { type: 'text/csv' })); a.download = nama + '.csv'; a.click();
}
RUTE.detail = function (id) { isi.innerHTML = '<div class="muat">Memuat kegiatan…</div>'; petugas('detail', { id: id }).then(masih(function (k) { halamanKegiatan(k); })).catch(masih(gagalMuat)); }; RUTE.detail.petugas = 1;

/* Grafik dashboard: animasi hanya dekorasi, angka akhirnya selalu sudah ada di halaman. */
var WARNA_SUB = { 'PEMBELAJARAN': '#1a73e8', 'KEMAHASISWAAN': '#b87d00', 'PENJAMINAN MUTU': '#12a5b4', 'TATA USAHA': '#7a4fd0' };
var GERAK = !window.matchMedia || !matchMedia('(prefers-reduced-motion:reduce)').matches;
function kapital(t) { return t.charAt(0) + t.slice(1).toLowerCase(); }
function persen(a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; }
/** Donat: data [{n: nama, v: nilai, w: warna, t: teks nilai}], tengah [angka, keterangan]. */
function donat(el, data, tengah, judul) {
  var tot = data.reduce(function (x, d) { return x + d.v; }, 0), ada = data.filter(function (d) { return d.v > 0; }), celah = ada.length > 1 ? .7 : 0, lalu = 0, baru = !$('svg', el);
  if (!tot) { el.innerHTML = '<p class="kosong">Belum ada data.</p>'; return; }
  if (baru) el.innerHTML = '<div class="dn"><div class="dn-g"><svg viewBox="0 0 120 120" role="img"><circle class="dasar" cx="60" cy="60" r="46"/><g class="iris">' + data.map(function (d, i) { return '<circle data-i="' + i + '" cx="60" cy="60" r="46" pathLength="100" stroke="' + d.w + '"/>'; }).join('') + '</g></svg><div class="dn-t" aria-hidden="true"><b></b><span></span></div></div><ul class="dn-l">' + data.map(function (d, i) { return '<li data-i="' + i + '" tabindex="0"><i style="background:' + d.w + '"></i><span>' + h(d.n) + '</span><b></b><small></small></li>'; }).join('') + '</ul></div>';
  $('svg', el).setAttribute('aria-label', judul + ': ' + data.map(function (d) { return d.n + ' ' + d.t + ' (' + persen(d.v, tot) + ')'; }).join(', '));
  var C = $$('circle[data-i]', el), L = $$('li', el), T = $('.dn-t', el);
  data.forEach(function (d, i) {
    var p = d.v / tot * 100, lihat = Math.max(p - celah, p ? .4 : 0);
    C[i].style.strokeDasharray = lihat + ' ' + (100 - lihat); C[i].style.strokeDashoffset = -lalu; C[i].style.opacity = p ? '' : 0; lalu += p;
    $('b', L[i]).textContent = d.t; $('small', L[i]).textContent = persen(d.v, tot);
  });
  function isiTengah(x, y) { $('b', T).textContent = x; $('span', T).textContent = y; }
  function sorot(i) { el.classList.toggle('sorot', i !== null); C.concat(L).forEach(function (x) { x.classList.toggle('on', i !== null && +x.dataset.i === i); }); if (i === null) isiTengah(tengah[0], tengah[1]); else isiTengah(persen(data[i].v, tot), data[i].n); }
  C.concat(L).forEach(function (x) { x.onmouseenter = x.onfocus = function () { sorot(+x.dataset.i); }; x.onmouseleave = x.onblur = function () { sorot(null); }; });
  sorot(null);
}
function hitungNaik(el, n, fmt) {
  if (!GERAK || document.hidden || !n) return;
  var t0 = 0, akhir = el.textContent;
  requestAnimationFrame(function f(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 900); if (k < 1 && el.isConnected) { el.textContent = fmt(n * (1 - Math.pow(1 - k, 3))); requestAnimationFrame(f); } else el.textContent = akhir; });
  setTimeout(function () { el.textContent = akhir; }, 1600);
}
/** Panel bergerak saat pertama terlihat di layar. */
function hidupkan(wadah) {
  var d = $$('.anim', wadah), on = function (x) { x.classList.add('hidup'); };
  if (!GERAK || !window.IntersectionObserver) return d.forEach(on);
  var io = new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) { on(x.target); io.unobserve(x.target); } }); }, { threshold: .15 });
  d.forEach(function (x) { io.observe(x); });
}
RUTE.dashboard = function () {
  // hotel exclude ikut dihitung satu kali, dengan nilai yang sama di RAB karena RAB kegiatannya tidak memuat hotel
  var d = S.data.baris.filter(function (k) { return k.tahap !== 'BATAL'; }).map(function (k) { var x = Number(k.realHotel) || 0; return x ? Object.assign({}, k, { rab: Number(k.rab) + x, realisasi: (Number(k.realisasi) || 0) + x }) : k; }), ini = S.data.hariIni, rab = jumlah(d, 'rab'), real = jumlah(d, 'realisasi');
  function cacah(x, st) { return x.filter(function (k) { return k.status === st; }).length; }
  function kel(c) { var o = {}; d.forEach(function (k) { (o[k[c] || 'Belum ditentukan'] = o[k[c] || 'Belum ditentukan'] || []).push(k); }); return o; }
  function telatBatas(x) { return x.filter(function (k) { return k.batas && k.batas < ini && k.tahap !== 'SELESAI'; }).length; }
  var tepat = cacah(d, 'TEPAT WAKTU'), telat = cacah(d, 'TERLAMBAT'), lewat = telatBatas(d), pct = persen;
  var S1 = kel('substansi'), T = kel('tahap'), P = kel('pj'), aktif = URUT.concat('PERBAIKAN').filter(function (t) { return T[t]; }), mx = Math.max.apply(null, [1].concat(aktif.map(function (t) { return T[t].length; })));
  var urutS = Object.keys(WARNA_SUB).filter(function (x) { return S1[x]; }).concat(Object.keys(S1).filter(function (x) { return !WARNA_SUB[x]; }));
  var bln = BLN.map(function (_, i) { var x = d.filter(function (k) { return +k.mulai.slice(5, 7) === i + 1; }); return { n: x.length, a: jumlah(x, 'rab'), b: jumlah(x, 'realisasi') }; }), puncak = Math.max.apply(null, [1].concat(bln.map(function (x) { return Math.max(x.a, x.b); })));
  var dasar = Math.pow(10, Math.floor(Math.log(puncak / 4) / Math.LN10)), langkah = [1, 2, 2.5, 5, 10].map(function (x) { return x * dasar; }).filter(function (x) { return x * 4 >= puncak; })[0] || puncak / 4, mb = langkah * Math.ceil(puncak / langkah), garis = []; for (var g = 0; g <= mb + 1; g += langkah) garis.push(g);
  var antre = S.data.baris.filter(function (k) { return k.antre; }).length, nTunjuk = S.data.baris.filter(function (k) { return k.tunjuk; }).length, nBaru = kegiatanBaru().length, lama = d.filter(function (k) { return k.batas && k.batas < ini && k.tahap !== 'SELESAI'; }).sort(function (a, b) { return a.batas < b.batas ? -1 : 1; }).slice(0, 4);
  isi.innerHTML = '<div class="kepala"><div><h1>Dashboard LPJ kegiatan</h1><p>Posisi per ' + tgl(ini) + ', sesuai kewenangan akun Anda.</p></div>' + pilihTahun() + '</div>' + (antre || nTunjuk || nBaru ? '<div class="kotak info antre"><span>' + [antre ? '<b>' + antre + ' berkas</b> menunggu tindakan Anda' : '', nTunjuk ? '<b>' + nTunjuk + ' kegiatan</b> belum memiliki PUMK' : '', nBaru ? '<b>' + nBaru + ' kegiatan baru</b> didaftarkan dalam 14 hari terakhir' : ''].filter(Boolean).join(', ') + '.</span><a class="btn mini" href="#/antrean">Buka antrean</a></div>' : '') +
    '<div class="ringkas dash"><div><b id="k1">' + d.length.toLocaleString('id-ID') + '</b><span>kegiatan terdaftar</span></div><div><b id="k2">' + pct(tepat, tepat + telat) + '</b><span>LPJ tepat waktu (' + tepat.toLocaleString('id-ID') + ' dari ' + (tepat + telat).toLocaleString('id-ID') + ')</span></div><div><b id="k3">' + singkat(real) + '</b><span>realisasi, ' + pct(real, rab) + ' dari RAB ' + singkat(rab) + '</span></div><div><b id="k4"' + (lewat ? ' style="color:var(--err)"' : '') + '>' + lewat + '</b><span>berkas lewat batas waktu</span></div></div>' +
    '<div class="tiga"><div class="panel anim"><h3>Ketepatan penyampaian LPJ</h3><div id="d1"></div><p class="bantu">Dari ' + (tepat + telat).toLocaleString('id-ID') + ' LPJ yang sudah diterima.' + (d.length - tepat - telat ? ' ' + (d.length - tepat - telat).toLocaleString('id-ID') + ' kegiatan belum menyampaikan atau tanpa tanggal terima.' : '') + '</p></div>' +
    '<div class="panel anim"><div class="baris" style="justify-content:space-between"><h3>Sebaran per substansi</h3><div class="ruas" role="group" aria-label="Ukuran">' + [['rab', 'RAB'], ['realisasi', 'Realisasi'], ['n', 'Kegiatan']].map(function (x, i) { return '<button type="button" data-u="' + x[0] + '" aria-pressed="' + !i + '">' + x[1] + '</button>'; }).join('') + '</div></div><div id="d2"></div></div>' +
    '<div class="panel anim"><h3>Berkas berjalan menurut posisi</h3>' + (aktif.length ? '<div class="leg"><span><i style="background:var(--rab)"></i>Dalam batas waktu</span><span><i class="g-telat"></i>Lewat batas</span></div>' + aktif.map(function (t) { var n = T[t].length, l = telatBatas(T[t]); return '<div class="posisi"><div><span>' + h(ALUR[t][0]) + '</span><b>' + n + '</b></div><span class="t">' + (n - l ? '<i style="width:' + (n - l) / mx * 100 + '%;background:var(--rab)" title="' + (n - l) + ' dalam batas waktu"></i>' : '') + (l ? '<i class="g-telat" style="width:' + l / mx * 100 + '%" title="' + l + ' lewat batas"></i>' : '') + '</span>' + (l ? '<small class="redup">' + l + ' lewat batas</small>' : '') + '</div>'; }).join('') : '<p class="kosong">Tidak ada berkas berjalan.</p>') + (lama.length ? '<h4 class="lamaj">Paling lama lewat batas</h4><ul class="lama">' + lama.map(function (k) { return '<li><a href="#/detail/' + h(k.id) + '"><span>' + h(k.judul) + '</span><b>' + Math.round((Date.parse(ini) - Date.parse(k.batas)) / 864e5) + ' hari</b></a></li>'; }).join('') + '</ul>' : '') + '</div></div>' +
    '<div class="lebih"><div class="panel anim"><h3>RAB dan realisasi menurut bulan pelaksanaan</h3><div class="leg"><span><i style="background:var(--rab)"></i>RAB</span><span><i style="background:var(--real)"></i>Realisasi</span></div>' +
    '<div class="grafik"><div class="sumbu" aria-hidden="true">' + garis.map(function (v) { return '<span style="bottom:' + v / mb * 100 + '%">' + (v ? singkat(v).replace('Rp', '') : '0') + '</span>'; }).join('') + '</div><div class="bidang">' + garis.map(function (v) { return '<hr style="bottom:' + v / mb * 100 + '%">'; }).join('') + '<div class="kol">' + bln.map(function (x, i) { return '<div class="b" tabindex="0" data-i="' + i + '" style="--d:' + i * 45 + 'ms" aria-label="' + BLN[i] + ': ' + x.n + ' kegiatan, RAB ' + rp(x.a) + ', realisasi ' + rp(x.b) + '"><i style="height:' + x.a / mb * 100 + '%;background:var(--rab)"></i><i style="height:' + x.b / mb * 100 + '%;background:var(--real)"></i></div>'; }).join('') + '</div><div class="tip" id="tip" hidden></div></div></div><div class="kolom-l bl">' + BLN.map(function (b) { return '<span>' + b.slice(0, 3) + '</span>'; }).join('') + '</div></div>' +
    '<div class="panel anim"><h3>Ketepatan per substansi</h3><div class="leg"><span><i class="g-tepat"></i>Tepat waktu</span><span><i class="g-telat"></i>Terlambat</span><span><i class="g-belum"></i>Belum diterima</span></div>' + urutS.map(function (s) { var x = S1[s], a = cacah(x, 'TEPAT WAKTU'), b = cacah(x, 'TERLAMBAT'), c = x.length - a - b, w = function (n, g, l) { return n ? '<i class="' + g + '" style="width:' + n / x.length * 100 + '%" title="' + l + ' ' + n + ' (' + pct(n, x.length) + ')"></i>' : ''; }; return '<div class="posisi"><div><span>' + h(kapital(s)) + '</span><b>' + pct(a, a + b) + '</b></div><span class="t">' + w(a, 'g-tepat', 'Tepat waktu') + w(b, 'g-telat', 'Terlambat') + w(c, 'g-belum', 'Belum diterima') + '</span><small class="redup">' + a + ' tepat waktu, ' + b + ' terlambat' + (c ? ', ' + c + ' belum' : '') + '</small></div>'; }).join('') + '<p class="bantu">Persentase dihitung dari LPJ yang sudah diterima.</p></div></div>' +
    '<div class="panel anim"><h3>Rekap per pengusul</h3><div class="gulir"><table><thead><tr><th>Pengusul</th><th class="angka">Kegiatan</th><th class="angka">Tepat waktu</th><th class="angka">Terlambat</th><th class="angka">Belum</th><th class="angka">RAB</th><th class="angka">Realisasi</th><th style="min-width:130px">Serapan</th></tr></thead><tbody>' + Object.keys(P).sort(function (a, b) { return P[b].length - P[a].length; }).map(function (p) { var x = P[p], a = cacah(x, 'TEPAT WAKTU'), b = cacah(x, 'TERLAMBAT'), r = jumlah(x, 'rab'), l = jumlah(x, 'realisasi'); return '<tr><td>' + h(pjRingkas(p)) + '</td><td class="angka">' + x.length + '</td><td class="angka">' + a + '</td><td class="angka">' + b + '</td><td class="angka">' + (x.length - a - b) + '</td><td class="angka">' + rp(r) + '</td><td class="angka">' + rp(l) + '</td><td><div class="serap"><span class="t"><i style="width:' + (r ? Math.min(100, l / r * 100) : 0) + '%"></i></span><span class="angka">' + pct(l, r) + '</span></div></td></tr>'; }).join('') + '</tbody></table></div></div>';
  pasangTahun();
  donat($('#d1'), [{ n: 'Tepat waktu', v: tepat, w: '#12a5b4' }, { n: 'Terlambat', v: telat, w: '#c9352f' }].map(function (x) { x.t = x.v.toLocaleString('id-ID'); return x; }), [pct(tepat, tepat + telat), 'tepat waktu'], 'Ketepatan penyampaian LPJ');
  function sebar(u) {
    var nil = function (x) { return u === 'n' ? x.length : jumlah(x, u); }, f = function (v) { return u === 'n' ? v.toLocaleString('id-ID') : singkat(v); };
    donat($('#d2'), urutS.map(function (s) { var v = nil(S1[s]); return { n: kapital(s), v: v, w: WARNA_SUB[s] || '#8f9db5', t: f(v) }; }), [f(nil(d)), { rab: 'total RAB', realisasi: 'total realisasi', n: 'kegiatan' }[u]], 'Sebaran per substansi');
  }
  sebar('rab'); $$('.ruas [data-u]').forEach(function (b) { b.onclick = function () { $$('.ruas [data-u]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); sebar(b.dataset.u); }; });
  var tip = $('#tip');
  $$('.kol .b').forEach(function (b) {
    b.onmouseenter = b.onfocus = function () { var i = +b.dataset.i, x = bln[i]; tip.innerHTML = '<b>' + BLN[i] + '</b><span>' + x.n + ' kegiatan</span><dl><dt><i style="background:var(--rab)"></i>RAB</dt><dd>' + rp(x.a) + '</dd><dt><i style="background:var(--real)"></i>Realisasi</dt><dd>' + rp(x.b) + '</dd><dt>Serapan</dt><dd>' + pct(x.b, x.a) + '</dd></dl>'; tip.hidden = false; var w = b.parentNode.clientWidth, t = tip.offsetWidth, c = b.offsetLeft + b.offsetWidth / 2; tip.style.left = Math.max(0, Math.min(w - t, c < w / 2 ? c + b.offsetWidth / 2 + 6 : c - b.offsetWidth / 2 - 6 - t)) + 'px'; };
    b.onmouseleave = b.onblur = function () { tip.hidden = true; };
  });
  var id = function (v) { return Math.round(v).toLocaleString('id-ID'); };
  hitungNaik($('#k1'), d.length, id); hitungNaik($('#k2'), tepat + telat ? tepat / (tepat + telat) * 100 : 0, function (v) { return Math.round(v) + '%'; }); hitungNaik($('#k3'), real, singkat); hitungNaik($('#k4'), lewat, id);
  hidupkan(isi);
}; RUTE.dashboard.petugas = 1;
/* ---------- realisasi dan beban (Bendahara Pengeluaran) ---------- */
RUTE.realisasi = function () {
  if (!punya('ADMIN', 'BP', 'KPA')) { location.hash = awal(); return; }
  var ed = punya('ADMIN', 'BP'), U = S.realUbah, f = S.realSaring, hal = 1, pilih = {}, D = S.data.baris.filter(function (k) { return k.tahap !== 'SUSUN' && k.tahap !== 'BATAL'; }), cari = {}, INC = {};
  (S.data.hotel || []).forEach(function (x) {
    if (x.status === 'Batal' || !Number(x.tagihan)) return;
    if (x.cara === 'INCLUDE') INC[x.idKeg] = (INC[x.idKeg] || 0) + Number(x.tagihan);
    if (x.cara === 'EXCLUDE') D.push(Object.assign(hotelBeban(x), { induk: x.idKeg, judulKeg: x.judulKeg, output: x.output, pj: x.pengusul, pic: x.pic, terima: '', akomodasi: 'EXCLUDE', tahap: 'HOTEL' }));
  });
  D.forEach(function (k) { cari[k.id] = k; });
  function nilai(k) { var u = U[k.id]; return { r: u ? u.r : Number(k.realisasi) || 0, s: u ? u.s : k.sumberDana || '' }; }
  function kurang(k) { return !Number(k.realisasi) || !k.sumberDana; }
  function lewat(k) { var n = nilai(k); return n.r > Number(k.rab); }
  var nk = D.filter(kurang).length; if (f.st === null) f.st = nk ? 'kurang' : '';
  isi.innerHTML = '<div class="kepala"><div><h1>Realisasi dan beban</h1><p>' + (ed ? 'Tetapkan nilai realisasi LPJ yang sudah diterima dan bebankan pada GUP, TUP, atau LS.' : 'Nilai realisasi LPJ dan pembebanannya pada GUP, TUP, atau LS.') + '</p></div><div class="baris">' + pilihTahun() + '<button class="btn" id="csv">Unduh CSV</button></div></div>' +
    '<div class="rata"><div class="panel"><h3>Realisasi menurut beban</h3><div id="dB"></div></div><div class="panel"><h3>Rekap per nomor</h3><div id="rN" class="gulir rn"></div></div></div>' +
    '<div class="panel" style="margin-top:16px"><div class="saring real"><input id="q" type="search" placeholder="Cari kegiatan, PIC, pengusul, atau output" aria-label="Cari" value="' + h(f.q) + '"><select data-f="st" aria-label="Kelengkapan">' + opsi([['kurang', 'Perlu dilengkapi (' + nk + ')'], ['lengkap', 'Sudah lengkap'], ['lewat', 'Melebihi RAB'], ['hotel', 'Hotel terpisah'], ['ubah', 'Belum disimpan']], f.st, 'Semua kegiatan') + '</select><select data-f="beban" aria-label="Beban">' + opsi(['GUP', 'TUP', 'LS'].concat(S.data.ref.sumber), f.beban, 'Semua beban') + '</select></div>' + (ed ? '<div class="massal"><label><input type="checkbox" id="cS"> Pilih semua di halaman ini</label><span class="sp"></span><select id="mB" aria-label="Beban untuk yang dipilih">' + opsiBeban('', 'Bebankan yang dipilih ke…') + '</select></div>' : '') + '<div id="t"></div></div>' + (ed ? '<div class="bilahsimpan" id="bs" hidden></div>' : '');
  function saring() { var q = f.q.toLowerCase(); return D.filter(function (k) { var n = nilai(k); return (!q || (k.no + ' ' + k.judul + ' ' + (k.judulKeg || '') + ' ' + k.pic + ' ' + k.pj + ' ' + k.output).toLowerCase().indexOf(q) >= 0) && (!f.beban || n.s === f.beban || jenisBeban(n.s) === f.beban) && (!f.st || (f.st === 'ubah' ? !!U[k.id] : f.st === 'lewat' ? lewat(k) : f.st === 'hotel' ? !!k.hotel : f.st === 'kurang' ? kurang(k) || !!U[k.id] && kurang(k) : !kurang(k))); }); }
  function rekap() {
    var J = { GUP: 0, TUP: 0, LS: 0, '': 0 }, N = {}, tot = 0;
    D.forEach(function (k) { var n = nilai(k), j = jenisBeban(n.s); if (!n.r && (!n.s || k.hotel)) return; tot += n.r; J[j === 'Lainnya' ? '' : j] += n.r; var x = N[n.s || 'Belum dibebankan'] || (N[n.s || 'Belum dibebankan'] = { n: 0, r: 0 }); x.n++; x.r += n.r; });
    donat($('#dB'), [['GUP', 'GUP', '#1a73e8'], ['TUP', 'TUP', '#b87d00'], ['LS', 'LS', '#12a5b4'], ['', 'Belum dibebankan', '#8f9db5']].filter(function (x) { return x[0] || J['']; }).map(function (x) { return { n: x[1], v: J[x[0]], w: x[2], t: singkat(J[x[0]]) }; }), [singkat(tot), 'total realisasi'], 'Realisasi menurut beban');
    var urut = Object.keys(N).sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); });
    $('#rN').innerHTML = urut.length ? '<table><thead><tr><th>Beban</th><th class="angka">Kegiatan</th><th class="angka">Realisasi</th></tr></thead><tbody>' + urut.map(function (s) { return '<tr><td>' + h(s) + '</td><td class="angka">' + N[s].n + '</td><td class="angka">' + rp(N[s].r) + '</td></tr>'; }).join('') + '<tr class="tim jml"><td>Jumlah</td><td class="angka">' + urut.reduce(function (a, s) { return a + N[s].n; }, 0) + '</td><td class="angka">' + rp(tot) + '</td></tr></tbody></table>' : '<p class="kosong">Belum ada realisasi.</p>';
  }
  function ket(k) { var n = nilai(k), u = U[k.id]; return (u ? '<span class="tag warn">Belum disimpan</span>' : kurang(k) ? '<span class="tag err">Belum lengkap</span>' : '') + (n.r ? ' <small class="' + (lewat(k) ? 'galat' : 'redup') + '">' + persen(n.r, Number(k.rab)) + (k.hotel ? ' dari tagihan' : ' dari RAB') + '</small>' : '') + (INC[k.id] ? ' <small class="' + (n.r && n.r < INC[k.id] ? 'galat' : 'redup') + '">Termasuk hotel ' + rp(INC[k.id]) + '</small>' : ''); }
  function g() {
    var d = saring(), jh = Math.max(1, Math.ceil(d.length / 25)); hal = Math.min(hal, jh); var x = d.slice((hal - 1) * 25, hal * 25);
    $('#t').innerHTML = d.length ? '<p class="redup kecil" style="margin:4px 0 8px">' + d.length.toLocaleString('id-ID') + (f.st === 'hotel' ? ' pesanan hotel' : D.some(function (k) { return k.hotel; }) ? ' kegiatan dan hotel' : ' kegiatan') + '</p><div class="gulir"><table class="kartu real"><thead><tr>' + (ed ? '<th></th>' : '') + '<th>Kegiatan</th><th>Diterima</th><th class="angka">RAB/tagihan</th><th>Nilai realisasi</th><th>Dibebankan pada</th></tr></thead><tbody>' + x.map(function (k) { var n = nilai(k); return '<tr data-id="' + h(k.id) + '">' + (ed ? '<td><input type="checkbox" data-c aria-label="Pilih kegiatan nomor ' + h(k.no) + '"' + (pilih[k.id] ? ' checked' : '') + '></td>' : '') + '<td><a class="jdl" href="#/detail/' + h(k.induk || k.id) + '">' + h(k.judul) + '</a><small class="redup">' + (k.hotel ? 'Untuk kegiatan ' + h(k.induk) + ': ' + h(k.judulKeg) : 'No. ' + h(k.no)) + ' · ' + h(k.output) + ' · ' + h(pjRingkas(k.pj)) + '</small></td><td data-l="Diterima" style="white-space:nowrap">' + tgl(k.terima, 1) + '</td><td class="angka" data-l="' + (k.hotel ? 'Tagihan' : 'RAB') + '">' + rp(k.rab) + '</td><td class="nr">' + (ed ? '<input type="text" inputmode="numeric" data-uang="1" data-r aria-label="Nilai realisasi nomor ' + h(k.no) + '" value="' + h(ribu(n.r || '')) + '">' : '<b>' + rp(n.r || '') + '</b>') + '<div data-k>' + ket(k) + '</div></td><td class="nb">' + (ed ? '<select data-s aria-label="Beban nomor ' + h(k.no) + '">' + opsiBeban(n.s, 'Belum dibebankan') + '</select>' : h(n.s || '–')) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (jh > 1 ? '<div class="baris" style="justify-content:center;margin-top:14px"><button class="btn mini" id="pv"' + (hal < 2 ? ' disabled' : '') + '>Sebelumnya</button><span class="redup kecil">Halaman ' + hal + ' dari ' + jh + '</span><button class="btn mini" id="nx"' + (hal >= jh ? ' disabled' : '') + '>Berikutnya</button></div>' : '') : '<p class="kosong">' + (f.st === 'kurang' ? 'Semua LPJ yang diterima sudah punya realisasi dan beban.' : 'Tidak ada kegiatan yang cocok.') + '</p>';
    if ($('#pv')) { $('#pv').onclick = function () { hal--; g(); }; $('#nx').onclick = function () { hal++; g(); }; }
    if (!ed) return;
    if ($('#cS')) $('#cS').checked = x.length > 0 && x.every(function (k) { return pilih[k.id]; });
    $$('#t tr[data-id]').forEach(function (tr) {
      var k = cari[tr.dataset.id], i = $('[data-r]', tr), s = $('[data-s]', tr);
      var up = function () { set(k, Number(i.value.replace(/\D/g, '')) || 0, s.value); $('[data-k]', tr).innerHTML = ket(k); bilah(); };
      i.addEventListener('input', function () { setTimeout(up, 0); }); i.onchange = s.onchange = function () { up(); rekap(); };
      $('[data-c]', tr).onchange = function () { if (this.checked) pilih[k.id] = 1; else delete pilih[k.id]; };
    });
    $('#cS').onchange = function () { var c = this.checked; x.forEach(function (k) { if (c) pilih[k.id] = 1; else delete pilih[k.id]; }); g(); };
  }
  function set(k, r, s) { if (r === (Number(k.realisasi) || 0) && s === (k.sumberDana || '')) delete U[k.id]; else U[k.id] = { r: r, s: s }; }
  function bilah() {
    if (!ed) return; var id = Object.keys(U).filter(function (i) { return cari[i]; }), b = $('#bs'); b.hidden = !id.length; if (!id.length) { b.dataset.id = ''; return; }
    if (b.dataset.id === id.join()) return; b.dataset.id = id.join(); // tombol tidak digambar ulang saat isian ditinggalkan, agar klik pertama tidak hilang
    b.innerHTML = '<span>' + id.length + ' perubahan belum disimpan</span><button class="btn gelap" id="bB">Batalkan</button><button class="btn emas" id="bS">Simpan realisasi</button>';
    $('#bB').onclick = function () { id.forEach(function (i) { delete U[i]; }); g(); rekap(); bilah(); };
    $('#bS').onclick = function () {
      if (id.length > 200) return pesan('Simpan paling banyak 200 kegiatan sekaligus.', true);
      var btn = this, lb = id.filter(function (i) { return (lewat(cari[i]) || cari[i].hotel && !U[i].r) && U[i].r !== (Number(cari[i].realisasi) || 0); });
      if (!lb.length) return simpan(btn, id, '');
      var w = buka('Realisasi melebihi RAB atau tagihan', '<p>' + lb.length + ' baris bernilai lebih besar dari RAB atau tagihannya:</p><ul style="margin:10px 0;padding-left:20px">' + lb.slice(0, 8).map(function (i) { return '<li>' + (cari[i].hotel ? h(cari[i].judul) : 'No. ' + h(cari[i].no)) + ': ' + rp(U[i].r) + ' dari ' + rp(cari[i].rab) + '</li>'; }).join('') + (lb.length > 8 ? '<li>dan ' + (lb.length - 8) + ' lainnya</li>' : '') + '</ul><form class="isian">' + isian('Alasan', 'catatan', { panjang: 1, wajib: 1, penuh: 1, bantu: 'Tercatat di riwayat kegiatan yang diubah.' }) + '<div class="penuh"><button class="btn emas">Simpan realisasi</button></div></form>');
      $('form', w).onsubmit = function (e) { e.preventDefault(); simpan($('.emas', this), id, this.catatan.value); };
    };
  }
  function simpan(btn, id, c) { kerja(btn, function () { return petugas('realisasi', { catatan: c, isi: id.map(function (i) { var k = cari[i]; return { id: i, realisasi: U[i].r || '', sumberDana: U[i].s, semula: [k.realisasi, k.hotel ? k.asliBeban : k.sumberDana] }; }) }); }).then(function (r) { id.forEach(function (i) { delete U[i]; }); if (dlg.open) dlg.close(); pesan('Realisasi ' + r.n + ' baris disimpan.'); return muat().then(masih(RUTE.realisasi)); }).catch(diam); }
  pasangTahun(); g(); rekap(); bilah();
  $('#q').oninput = function () { f.q = this.value; hal = 1; g(); }; $$('[data-f]').forEach(function (s) { s.onchange = function () { f[s.dataset.f] = s.value; hal = 1; g(); }; });
  if (ed) $('#mB').onchange = function () { var s = this.value, id = Object.keys(pilih); this.value = ''; if (!s) return; if (!id.length) return pesan('Centang kegiatan yang akan dibebankan terlebih dahulu.', true); id.forEach(function (i) { var k = cari[i]; if (k) set(k, nilai(k).r, s); }); pilih = {}; g(); rekap(); bilah(); };
  $('#csv').onclick = function () { unduhCsv('Realisasi LPJ TA ' + S.data.tahun, [['No', 'no'], ['Kegiatan', 'judul'], ['Hotel untuk kegiatan', 'judulKeg'], ['Pengusul', 'pj'], ['Output', 'output'], ['Tanggal diterima', 'terima'], ['RAB', 'rab'], ['Realisasi', 'realisasi'], ['Jenis', 'jenis'], ['Beban', 'sumberDana'], ['Akomodasi', 'akomodasi'], ['Posisi', 'tahap']], saring().map(function (k) { return Object.assign({}, k, { jenis: jenisBeban(k.sumberDana) }); })); };
}; RUTE.realisasi.petugas = 1;
RUTE.perencanaan = function () { var t = S.data.tautan.filter(function (x) { return x.kelompok !== 'Format LPJ'; }), f = S.data.tautan.filter(function (x) { return x.kelompok === 'Format LPJ'; }); isi.innerHTML = '<div class="kepala"><h1>Perencanaan dan dokumen</h1></div><div class="rata"><div class="panel"><h2>Perencanaan</h2>' + daftarTautan(t) + '</div><div class="panel"><h2>Format LPJ</h2>' + daftarTautan(f) + '</div></div>'; }; RUTE.perencanaan.petugas = 1;
RUTE.beririsan = function () {
  isi.innerHTML = '<div class="kepala"><div><h1>Perjalanan beririsan</h1><p>Orang yang sama mengklaim uang harian atau transpor pada kegiatan dengan tanggal bertumpuk. Hanya salah satu yang dapat dibayarkan. Pencocokan memakai NIP, atau nama bila NIP kosong, jadi periksa sebelum mengembalikan berkas.</p></div>' + pilihTahun() + '</div><div class="panel" id="t"><div class="muat">Memeriksa…</div></div>'; pasangTahun();
  petugas('tumpang', { tahun: S.data.tahun }).then(masih(function (d) { var s = function (x) { return h(x.judul) + '<br><small class="redup">No. ' + h(x.no) + ' · ' + rentang(x.mulai, x.selesai, 1) + ' · uang harian ' + rp(x.harian) + '</small>'; }; $('#t').innerHTML = d.length ? '<div class="gulir"><table class="kartu"><thead><tr><th>Nama</th><th>Kegiatan pertama</th><th>Kegiatan kedua</th></tr></thead><tbody>' + d.map(function (x) { return '<tr><td><b>' + h(x.nama) + '</b></td><td>' + s(x.a) + '</td><td>' + s(x.b) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="kosong">Tidak ditemukan perjalanan beririsan. Pemeriksaan hanya mencakup kegiatan yang data pelaksananya sudah diisi.</p>'; })).catch(masih(gagalMuat));
}; RUTE.beririsan.petugas = 1;

/* ---------- hotel ---------- */
RUTE.hotel = function () {
  denganForm(function (F) {
    isi.innerHTML = '<div class="kepala"><div><h1>Pesan hotel</h1><p>Isi sesuai surat undangan dan surat tugas yang telah disetujui pimpinan.</p></div></div><div class="panel"><form class="isian" id="fh">' + isian('Untuk kegiatan', 'idKeg', { opsi: F.kegiatan.map(function (k) { return [k.id, 'No. ' + k.no + ' · ' + k.judul + ' (' + rentang(k.mulai, k.selesai, 1) + ')']; }), kosong: 'Kegiatan belum didaftarkan', penuh: 1, bantu: 'Pilih kegiatannya agar biaya hotel tercatat pada kegiatan dan RO/KRO yang sama.' }) + (F.pjTetap ? isian('Pengusul', 'pj', { v: F.pjTetap, attr: 'readonly', bantu: 'Mengikuti akun yang masuk.' }) : isian('Pengusul', 'pj', { opsi: F.pj, wajib: 1 })) + '<fieldset class="lepas" id="mnKeg">' + isian('Substansi', 'substansi', { opsi: [], wajib: 1, bantu: 'Terisi otomatis menurut pengusul.' }) + isianOutput(F, 'Output') + isian('Nama kegiatan', 'kegiatan', { wajib: 1, penuh: 1 }) + '</fieldset><div class="kotak penuh" id="ikKeg" style="margin:0" hidden></div>' + isianPic(F, 'Nama PIC pemesanan') + isian('Jenis paket', 'paket', { opsi: F.paket, wajib: 1 }) + isian('Tanggal mulai', 'mulai', { tipe: 'date', wajib: 1 }) + isian('Tanggal selesai', 'selesai', { tipe: 'date', wajib: 1 }) + isian('Lokasi kegiatan', 'lokasi', { wajib: 1, bantu: 'Perguruan tinggi atau hotel tempat kegiatan.' }) + isian('Nama hotel', 'hotel', { wajib: 1 }) + isian('Jumlah peserta', 'pax', { uang: 1, jumlah: 1, wajib: 1 }) + isian('Jumlah kamar', 'kamar', { wajib: 1, bantu: 'Misalnya 5 twin, 1 single nonsmoking.' }) + isian('Status surat undangan', 'statusSurat', { opsi: ['TTE Pimpinan', 'Draft'], wajib: 1 }) + '<div><label class="f"><span class="wajib">Surat tugas dan/atau undangan</span></label><div id="fS"></div></div>' + isian('Keterangan tambahan', 'ket', { panjang: 1, penuh: 1, bantu: 'Misalnya daftar nama per kamar.' }) + '<div class="penuh"><button class="btn emas">Kirim pesanan</button></div></form></div>' +
      '<div class="panel"><h2>Pemutakhiran pesanan</h2><p class="redup" style="margin-bottom:14px">Untuk finalisasi surat dan bukti presensi setelah kegiatan. Hanya dapat dikirim satu kali per pesanan, jadi pastikan sudah benar.</p>' + (F.pesanan.length ? '<form class="isian" id="fp">' + isian('Pesanan', 'id', { opsi: F.pesanan.map(function (x) { return [x.id, x.id.split('/')[0] + ' · ' + x.t]; }), wajib: 1, penuh: 1 }) + isian('PIC pengirim', 'pic', { opsi: F.pic, wajib: 1, penuh: 1 }) + '<div><label class="f"><span>Surat undangan/tugas final</span></label><div id="uS"></div></div><div><label class="f"><span>Bukti presensi</span></label><div id="uP"></div></div>' + isian('Catatan', 'catatan', { panjang: 1, penuh: 1 }) + '<div class="penuh"><button class="btn pri">Kirim pemutakhiran</button></div></form>' : '<p class="redup">Tidak ada pesanan yang menunggu pemutakhiran.</p>') + '</div>';
    var fs = kotakFile($('#fS'), [], authAkun); pasangPic($('#fh'), F);
    pasangWenang($('#fh'), F);
    $('#fh [name=idKeg]').onchange = function () { // nama, substansi, dan output mengikuti kegiatan; tanggal dan PIC masih bisa disesuaikan
      var f = $('#fh'), v = this.value, k = F.kegiatan.filter(function (x) { return x.id === v; })[0], a = function (n, x) { $('[name=' + n + ']', f).value = x || ''; };
      $('#mnKeg').disabled = $('#mnKeg').hidden = !!k; $('#ikKeg').hidden = !k; if ($('select[name=pj]', f)) $('select[name=pj]', f).disabled = !!k;
      if (!k) return;
      $('#ikKeg').innerHTML = '<b>' + h(k.judul) + '</b><br>' + h(k.output) + ' · ' + h(kapital(k.substansi)) + ' · ' + h(pjRingkas(k.pj));
      a('pj', k.pj); a('mulai', k.mulai); a('selesai', k.selesai); a('lokasi', k.tempat); a('pic', k.pic); a('kontakPic', telp(k.kontakPic));
    };
    $('#fh [name=mulai]').onchange = function () { var s = $('#fh [name=selesai]'); s.min = this.value; if (!s.value || s.value < this.value) s.value = this.value; };
    $('#fh').onsubmit = function (e) { e.preventDefault(); var a = ambil(this); kerja($('.emas', this), function () { return Promise.resolve().then(function () { a.fileSurat = fs.nilai(); return petugas('pesanHotel', a); }); }).then(function (r) { S.form = null; S.data = null; isi.innerHTML = '<div class="panel" style="max-width:620px;margin:10px auto"><h1>Pesanan terkirim</h1><div class="kode-besar" style="letter-spacing:.5px;font-size:21px">' + h(r.id) + '</div><p class="redup">PIC hotel akan memproses pesanan ini. Setelah kegiatan, kirim surat final dan presensi lewat menu Pesan hotel.</p><p style="margin-top:16px"><button class="btn" id="lg">Pesan lagi</button></p></div>'; $('#lg').onclick = RUTE.hotel; }).catch(diam); };
    if ($('#fp')) { var us = kotakFile($('#uS'), [], authAkun), up = kotakFile($('#uP'), [], authAkun); $('#fp').onsubmit = function (e) { e.preventDefault(); var a = ambil(this); kerja($('.pri', this), function () { return Promise.resolve().then(function () { a.surat = us.nilai(); a.presensi = up.nilai(); return petugas('updateHotel', a); }); }).then(function () { S.form = null; S.data = null; pesan('Pemutakhiran terkirim.'); RUTE.hotel(); }).catch(diam); }; }
  });
};
RUTE.hotel.petugas = 1;
/** Kemajuan pesanan: diajukan, dipesan, dikonfirmasi, tagihan, lunas. */
var TAHAP_HOTEL = ['Diajukan', 'Dipesan ke hotel', 'Dikonfirmasi hotel', 'Tagihan diterima', 'Lunas'];
function tahapHotel(x) { return x.bayar === 'Lunas' ? 5 : Number(x.tagihan) || js(x.fileInvoice).length ? 4 : x.status === 'Dikonfirmasi' || x.status === 'Selesai' ? 3 : x.status === 'Dipesan' ? 2 : 1; }
function jalurHotel(x, besar) {
  if (x.status === 'Batal') return '<span class="tag err">Batal</span>';
  var n = tahapHotel(x), t = n === 1 ? 'Menunggu diproses' : TAHAP_HOTEL[n - 1];
  return '<div class="jh"><span class="tag ' + (n === 5 ? 'ok' : 'warn') + '">' + t + '</span><div class="jalur" role="img" aria-label="Tahap ' + n + ' dari 5">' + TAHAP_HOTEL.map(function (_, i) { return '<i class="' + (i < n ? 'lewat' : '') + '"></i>'; }).join('') + '</div>' + (besar ? '<div class="jalur-l">' + TAHAP_HOTEL.map(function (t, i) { return '<span' + (i < n ? ' class="ya"' : '') + '>' + t + '</span>'; }).join('') + '</div>' : '') + '</div>';
}
function js(s) { try { return s ? JSON.parse(s) : []; } catch (e) { return []; } }
RUTE.akomodasi = function (id) {
  if (typeof id === 'string' && id && S.data.hotel) { // tautan langsung ke satu pesanan
    id = decodeURIComponent(id); var th = id.slice(-4);
    if (/^20\d\d$/.test(th) && th !== S.data.tahun) { isi.innerHTML = '<div class="muat">Memuat data TA ' + th + '…</div>'; muat(th).then(masih(function () { RUTE.akomodasi(encodeURIComponent(id)); })).catch(masih(gagalMuat)); return; }
    RUTE.akomodasi(); var ini = S.data.hotel.filter(function (x) { return x.id === id; })[0];
    if (ini) dlgHotel(ini); else pesan('Pesanan hotel tidak ditemukan atau di luar kewenangan akun Anda.', true); return;
  }
  if (!S.data.hotel) { isi.innerHTML = '<div class="kotak warn">Akun Anda tidak memiliki akses ke data akomodasi.</div>'; return; }
  var H = S.data.hotel, hal = 1, q = '', st = '', akt = H.filter(function (x) { return x.status !== 'Batal'; }), lepas = akt.filter(function (x) { return !x.idKeg && !x.idTercatat; }).length;
  isi.innerHTML = '<div class="kepala"><div><h1>Akomodasi kegiatan</h1><p>' + (punya('PENGUSUL') && !punya('ADMIN') ? 'Pantau kemajuan pesanan hotel Anda.' : 'Pemesanan hotel, tagihan, dan pembayaran.') + (S.data.petugasHotel.length ? ' Dikelola oleh ' + h(S.data.petugasHotel.join(', ')) + '.' : '') + '</p></div><div class="baris">' + pilihTahun() + '<button class="btn" id="csv">Unduh CSV</button>' + (punya('ADMIN', 'HOTEL') && lepas ? '<a class="btn emas" href="#/taut">Cocokkan ke kegiatan (' + lepas + ')</a>' : '') + '</div></div><div class="ringkas"><div><b>' + akt.length + '</b><span>pesanan aktif</span></div><div><b>' + singkat(jumlah(akt, 'tagihan')) + '</b><span>total tagihan</span></div><div><b>' + akt.filter(function (x) { return x.bayar !== 'Lunas'; }).length + '</b><span>belum lunas</span></div><div><b>' + akt.filter(function (x) { return x.berkas !== 'Berkas Diterima'; }).length + '</b><span>berkas belum diterima</span></div></div><div class="panel"><div class="saring" style="grid-template-columns:2fr 1fr"><input id="q" type="search" placeholder="Cari kegiatan, hotel, pemesan, atau nomor" aria-label="Cari"><select id="st" aria-label="Status">' + opsi([['blunas', 'Belum lunas'], ['bberkas', 'Berkas belum diterima'], ['btaut', 'Belum ditautkan ke kegiatan'], ['t1', 'Menunggu diproses'], ['t2', 'Dipesan ke hotel'], ['t3', 'Dikonfirmasi hotel'], ['t4', 'Tagihan diterima'], ['t5', 'Lunas'], ['Batal', 'Batal']], '', 'Semua status') + '</select></div><div id="t"></div></div>';
  function saring() { return H.filter(function (x) { return (!q || (x.id + x.kegiatan + x.hotel + x.pic + x.lokasi).toLowerCase().indexOf(q) >= 0) && (!st || (st === 'btaut' ? !x.idKeg && !x.idTercatat && x.status !== 'Batal' : st === 'blunas' ? x.bayar !== 'Lunas' && x.status !== 'Batal' : st === 'bberkas' ? x.berkas !== 'Berkas Diterima' && x.status !== 'Batal' : st === 'Batal' ? x.status === 'Batal' : x.status !== 'Batal' && 't' + tahapHotel(x) === st)); }); }
  function g() {
    var d = saring(), n = Math.max(1, Math.ceil(d.length / 25)); hal = Math.min(hal, n);
    $('#t').innerHTML = d.length ? '<div class="gulir"><table class="kartu"><thead><tr><th>No</th><th>Kegiatan</th><th>Hotel</th><th>Tanggal</th><th class="angka">Tagihan</th><th>Kemajuan</th></tr></thead><tbody>' + d.slice((hal - 1) * 25, hal * 25).map(function (x) { return '<tr class="klik" data-id="' + h(x.id) + '"><td class="redup">' + h(x.no) + '</td><td><button class="judul">' + h(x.kegiatan) + '</button><small class="redup">' + h(x.output) + ' · PIC ' + h(x.pic) + (x.kontakPic ? ' ' + h(telp(x.kontakPic)) : '') + '</small>' + (x.status === 'Batal' ? '' : x.idKeg || x.idTercatat ? '<small class="redup">Kegiatan ' + h(x.idKeg || x.idTercatat) + '</small>' : '<small class="galat">Belum ditautkan ke kegiatan</small>') + '</td><td data-l="Hotel">' + h(x.hotel) + '<br><small class="redup">' + h(x.kamar) + '</small></td><td data-l="Tanggal" style="white-space:nowrap">' + rentang(x.mulai, x.selesai, 1) + '</td><td class="angka" data-l="Tagihan">' + rp(x.tagihan) + '</td><td>' + jalurHotel(x) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (n > 1 ? '<div class="halaman"><span class="redup kecil">Halaman ' + hal + ' dari ' + n + '</span><div class="baris"><button class="btn mini" id="hb"' + (hal < 2 ? ' disabled' : '') + '>Sebelumnya</button><button class="btn mini" id="hn"' + (hal >= n ? ' disabled' : '') + '>Berikutnya</button></div></div>' : '') : '<p class="kosong">Tidak ada pesanan yang cocok.</p>';
    $$('tr.klik', $('#t')).forEach(function (r) { r.onclick = function () { dlgHotel(H.filter(function (x) { return x.id === r.dataset.id; })[0]); }; }); if ($('#hb')) { $('#hb').onclick = function () { hal--; g(); }; $('#hn').onclick = function () { hal++; g(); }; }
  }
  $('#q').oninput = function () { q = this.value.toLowerCase(); hal = 1; g(); }; $('#st').onchange = function () { st = this.value; hal = 1; g(); };
  $('#csv').onclick = function () { unduhCsv('Rekap Hotel TA ' + S.data.tahun, [['ID', 'id'], ['Substansi', 'substansi'], ['Output', 'output'], ['Kegiatan', 'kegiatan'], ['Nomor kegiatan', 'idKeg'], ['Tercatat di kegiatan', 'idTercatat'], ['Akomodasi', 'cara'], ['Mulai', 'mulai'], ['Selesai', 'selesai'], ['Lokasi', 'lokasi'], ['Hotel', 'hotel'], ['Paket', 'paket'], ['Peserta', 'pax'], ['Kamar', 'kamar'], ['Pengusul', 'pengusul'], ['PIC', 'pic'], ['Kontak PIC', 'kontakPic'], ['Berkas', 'berkas'], ['Invoice', 'noInvoice'], ['Tagihan', 'tagihan'], ['Pembayaran', 'bayar'], ['Status', 'status'], ['Nomor konfirmasi', 'noKonfirmasi'], ['Realisasi', 'realisasi'], ['Beban', 'sumberDana'], ['Staf', 'staf'], ['Catatan', 'catatan']], saring()); };
  pasangTahun(); g();
}; RUTE.akomodasi.petugas = 1;
/* ---------- mencocokkan hotel dengan kegiatan ---------- */
function kegTaut(r) { return { id: r[0], no: r[1], judul: r[2], mulai: r[3], selesai: r[4], output: r[5], pj: r[6], akomodasi: r[7], h: r[8] }; }
function simpanTaut(isi) { return petugas('tautHotel', { isi: isi }).then(function (r) { pesan(r.n + ' pesanan hotel disimpan tautannya.'); return r; }); }
function dlgTaut(x, K, ed, idKeg, idTercatat, simpan) {
  var teks = function (k) { return k.id + ' · ' + k.judul + ' (' + rentang(k.mulai, k.selesai, 1) + ')'; }, awal = function (i) { var k = K.filter(function (q) { return q.id === i; })[0]; return k ? teks(k) : ''; }, jarak = function (k) { return Math.abs(new Date(k.mulai) - new Date(x.mulai)); }, urut = K.slice().sort(function (a, b) { return jarak(a) - jarak(b); });
  var w = buka('Tautkan hotel ke kegiatan', '<p><b>' + h(x.kegiatan) + '</b><br><span class="redup">' + h(x.hotel) + ' · ' + rentang(x.mulai, x.selesai, 1) + ' · ' + (Number(x.tagihan) ? rp(x.tagihan) : 'belum ada tagihan') + '</span></p><form class="isian" style="margin-top:14px">' + cariPilih('Kegiatan induk', 'idKeg', urut.filter(function (k) { return !k.h; }).map(teks), { v: awal(idKeg), penuh: 1, bantu: 'RO/KRO hotel mengikuti kegiatan ini.' }) + (ed ? cariPilih('Sudah tercatat sebagai kegiatan tersendiri', 'idTercatat', urut.filter(function (k) { return k.h; }).map(teks), { v: awal(idTercatat), penuh: 1, bantu: 'Isi hanya bila biaya hotel ini sudah didaftarkan sebagai kegiatan “Hotel …”, agar tidak dihitung dua kali.' }) : '') + '<div class="penuh"><button class="btn emas">Simpan tautan</button></div></form>');
  $('form', w).onsubmit = function (e) {
    e.preventDefault(); var a = ambil(this), i = {}, salah = '';
    ['idKeg', 'idTercatat'].forEach(function (n) { var v = a[n] || ''; i[n] = v.split(' · ')[0].trim(); if (v && !K.some(function (k) { return k.id === i[n]; })) salah = v; });
    if (salah) return pesan('Pilih kegiatan dari daftar yang muncul saat mengetik.', true);
    if (!ed && !i.idKeg) return pesan('Pilih kegiatannya terlebih dahulu.', true);
    kerja($('.emas', this), function () { return Promise.resolve(simpan(i.idKeg, i.idTercatat)); }).catch(diam);
  };
}
RUTE.taut = function () {
  if (!punya('ADMIN', 'HOTEL')) { location.hash = awal(); return; }
  isi.innerHTML = '<div class="muat">Mencocokkan pesanan hotel dengan kegiatan…</div>';
  petugas('usulTaut', { tahun: S.data.tahun }).then(masih(function (d) {
    var K = d.kegiatan.map(kegTaut), KM = {}, H = {}, hal = 1, st = 'yakin', q = ''; K.forEach(function (k) { KM[k.id] = k; }); S.data.hotel.forEach(function (x) { H[x.id] = x; });
    var U = d.usul.filter(function (r) { return H[r[0]]; }).map(function (r) { return { x: H[r[0]], i: r[1], t: r[2], yakin: !!r[3], pilih: !!r[3] }; });
    var kl = function (u) { return u.yakin ? 'yakin' : u.i || u.t ? 'cek' : 'nihil'; }, n = function (s) { return U.filter(function (u) { return kl(u) === s; }).length; };
    if (!n('yakin')) st = '';
    isi.innerHTML = '<div class="kepala"><div><h1>Cocokkan hotel dengan kegiatan</h1><p>Periksa usulan pasangannya, lalu simpan yang sudah benar. Nilai realisasi yang sudah ada tidak berubah.</p></div><div class="baris"><a class="btn" href="#/akomodasi">Kembali ke akomodasi</a></div></div><div class="panel"><div class="saring" style="grid-template-columns:2fr 1fr"><input id="q" type="search" placeholder="Cari kegiatan atau hotel" aria-label="Cari"><select id="st" aria-label="Kecocokan">' + opsi([['yakin', 'Sangat mirip (' + n('yakin') + ')'], ['cek', 'Perlu diperiksa (' + n('cek') + ')'], ['nihil', 'Tidak ada yang mirip (' + n('nihil') + ')']], st, 'Semua (' + U.length + ')') + '</select></div><div class="massal"><label><input type="checkbox" id="cS"> Pilih semua di halaman ini</label></div><div id="t"></div></div><div class="bilahsimpan" id="bs" hidden></div>';
    function saring() { return U.filter(function (u) { return (!st || kl(u) === st) && (!q || (u.x.kegiatan + ' ' + u.x.hotel + ' ' + (KM[u.i] || {}).judul).toLowerCase().indexOf(q) >= 0); }); }
    function hlm() { var d = saring(), j = Math.max(1, Math.ceil(d.length / 25)); hal = Math.min(hal, j); return { n: d.length, j: j, x: d.slice((hal - 1) * 25, hal * 25) }; }
    function g() {
      var p = hlm();
      $('#t').innerHTML = p.n ? '<div class="gulir"><table class="kartu real"><thead><tr><th></th><th>Pesanan hotel</th><th class="angka">Tagihan</th><th>Kegiatan induk</th><th>Pencatatan biaya</th><th></th></tr></thead><tbody>' + p.x.map(function (u) { var k = KM[u.i], t = KM[u.t], x = u.x; return '<tr data-id="' + h(x.id) + '"><td><input type="checkbox" data-c aria-label="Pilih hotel nomor ' + h(x.no) + '"' + (u.pilih ? ' checked' : '') + (k || t ? '' : ' disabled') + '></td><td><b>' + h(x.kegiatan) + '</b><small class="redup">' + h(x.hotel) + ' · ' + rentang(x.mulai, x.selesai, 1) + ' · ' + h(x.output) + '</small></td><td class="angka" data-l="Tagihan">' + rp(x.tagihan) + '</td><td data-l="Kegiatan induk">' + (k ? h(k.judul) + '<small class="' + (k.output === x.output ? 'redup' : 'galat') + '">' + h(k.id) + ' · ' + rentang(k.mulai, k.selesai, 1) + ' · ' + h(k.output) + '</small>' : '<span class="redup">Belum ada</span>') + '</td><td data-l="Pencatatan biaya">' + (t ? 'Sudah tercatat di kegiatan ' + h(t.id) + '<small class="redup">' + h(t.judul) + '</small>' : k ? { INCLUDE: 'Termasuk realisasi kegiatan', EXCLUDE: 'Dibebankan sendiri oleh BP' }[k.akomodasi] || 'Menunggu BPP menetapkan include/exclude' : '–') + '</td><td><button class="btn mini" data-g>Ganti</button></td></tr>'; }).join('') + '</tbody></table></div>' + (p.j > 1 ? '<div class="halaman"><span class="redup kecil">Halaman ' + hal + ' dari ' + p.j + '</span><div class="baris"><button class="btn mini" id="hb"' + (hal < 2 ? ' disabled' : '') + '>Sebelumnya</button><button class="btn mini" id="hn"' + (hal >= p.j ? ' disabled' : '') + '>Berikutnya</button></div></div>' : '') : '<p class="kosong">' + (U.length ? 'Tidak ada pesanan yang cocok.' : 'Semua pesanan hotel sudah ditautkan ke kegiatan.') + '</p>';
      if ($('#hb')) { $('#hb').onclick = function () { hal--; g(); }; $('#hn').onclick = function () { hal++; g(); }; }
      $('#cS').checked = p.x.length > 0 && p.x.every(function (u) { return u.pilih; });
      $$('#t tr[data-id]').forEach(function (tr, i) {
        var u = p.x[i]; $('[data-c]', tr).onchange = function () { u.pilih = this.checked; bilah(); };
        $('[data-g]', tr).onclick = function () { dlgTaut(u.x, K, true, u.i, u.t, function (a, b) { u.i = a; u.t = b; u.pilih = !!(a || b); dlg.close(); g(); }); };
      });
      bilah();
    }
    function bilah() {
      var s = U.filter(function (u) { return u.pilih; }), b = $('#bs'), k = s.slice(0, 100); b.hidden = !s.length; if (!s.length) return;
      b.innerHTML = '<span>' + s.length + ' pasangan dipilih</span><button class="btn gelap" id="bB">Kosongkan pilihan</button><button class="btn emas" id="bS">Simpan ' + (s.length > 100 ? '100 pertama' : 'tautan') + '</button>';
      $('#bB').onclick = function () { s.forEach(function (u) { u.pilih = false; }); g(); };
      $('#bS').onclick = function () { kerja(this, function () { return simpanTaut(k.map(function (u) { return { id: u.x.id, idKeg: u.i, idTercatat: u.t, semula: '|' }; })); }).then(function () { return muat().then(masih(RUTE.taut)); }).catch(diam); };
    }
    $('#cS').onchange = function () { var c = this.checked; hlm().x.forEach(function (u) { u.pilih = c && !!(u.i || u.t); }); g(); };
    $('#q').oninput = function () { q = this.value.toLowerCase(); hal = 1; g(); }; $('#st').onchange = function () { st = this.value; hal = 1; g(); };
    g();
  })).catch(masih(gagalMuat));
}; RUTE.taut.petugas = 1;
function dlgHotel(x) {
  var ed = punya('ADMIN', 'HOTEL'), auth = function () { return { token: S.token, hotel: x.id }; }, F = {}, bisaTaut = !Number(x.realisasi) && x.status !== 'Batal' && (ed || punya('PENGUSUL') && !x.idKeg && !x.idTercatat);
  var w = buka(x.id, '<h3>' + h(x.kegiatan) + '</h3><div style="margin:12px 0 4px">' + jalurHotel(x, true) + '</div><dl class="data" style="margin:12px 0 18px">' + [['Nama hotel', x.hotel], ['Jumlah kamar', x.kamar], ['Tanggal', rentang(x.mulai, x.selesai)], ['Lokasi', x.lokasi], ['Paket', x.paket], ['Peserta', x.pax], ['Kegiatan', null, x.idKeg || x.idTercatat ? (x.idKeg ? h(x.idKeg + ' · ' + x.judulKeg) + '<br>' : '') + sebutCara(x) : '<span class="tag warn">Belum ditautkan</span>'], ['Output', x.output], ['Pengusul', x.pengusul || '–'], ['PIC', x.pic], ['Kontak PIC', null, kontakHtml(x.kontakPic)], ['Surat undangan', x.statusSurat], ['Keterangan', x.ket || '–'], ['Pemutakhiran', x.updJenis ? x.updJenis + ' oleh ' + x.updPic + (x.updCatatan ? ': ' + x.updCatatan : '') : 'Belum ada']].map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + (r[2] || h(r[1])) + '</dd>'; }).join('') + '<dt>File surat</dt><dd id="h1"></dd><dt>Surat final</dt><dd id="h2"></dd><dt>Presensi</dt><dd id="h3"></dd></dl>' + (bisaTaut ? '<p style="margin:-6px 0 18px"><button class="btn mini" id="bTaut" type="button">' + (x.idKeg || x.idTercatat ? 'Ubah tautan kegiatan' : 'Tautkan ke kegiatan') + '</button></p>' : '') + (ed ? '<form class="isian"><h3 class="penuh">1. Pemesanan</h3>' +
    isian('Status pesanan', 'status', { opsi: [['Menunggu', 'Menunggu diproses'], ['Dipesan', 'Dipesan ke hotel'], ['Dikonfirmasi', 'Dikonfirmasi hotel'], ['Selesai', 'Selesai digunakan'], ['Batal', 'Batal']], v: x.status, wajib: 1 }) + isian('Nomor konfirmasi hotel', 'noKonfirmasi', { v: x.noKonfirmasi }) + isian('Nama hotel', 'hotel', { v: x.hotel, wajib: 1 }) + isian('Jumlah kamar', 'kamar', { v: x.kamar, wajib: 1 }) + (x.pengusul ? '' : isian('Pengusul', 'pengusul', { opsi: S.data.ref.pj, kosong: 'Belum ditentukan', penuh: 1, bantu: 'Data impor belum mencatat pengusul. Isi agar pengusul dapat memantau.' })) +
    '<h3 class="penuh">2. Tagihan</h3>' + isian('Total tagihan (Rp)', 'tagihan', { uang: 1, v: x.tagihan, bantu: 'Tampil di kegiatan yang ditautkan. Realisasi dan beban GUP/TUP/LS ditetapkan BP.' }) + isian('Nomor invoice', 'noInvoice', { v: x.noInvoice }) + '<div><label class="f"><span>Bukti tagihan (invoice/faktur)</span></label><div id="h4"></div></div><div><label class="f"><span>Bukti potong pajak</span></label><div id="h6"></div></div>' +
    '<h3 class="penuh">3. Pembayaran</h3>' + isian('Status pembayaran', 'bayar', { opsi: ['Belum', 'Lunas'], v: x.bayar, wajib: 1, bantu: 'Lunas memerlukan bukti tagihan dan bukti pembayaran.' }) + '<div><label class="f"><span>Bukti pembayaran</span></label><div id="h5"></div></div>' + isian('Berkas', 'berkas', { opsi: ['Belum Ada Berkas', 'Berkas Diterima'], v: x.berkas, wajib: 1 }) + isian('Staf penanggung jawab', 'staf', { v: x.staf || S.data.petugasHotel[0] || '', penuh: 1 }) +
    isian('Catatan untuk pengusul', 'catatan', { v: x.catatan, panjang: 1, penuh: 1, bantu: 'Terlihat oleh pengusul. Wajib diisi bila pesanan dibatalkan.' }) + '<div class="penuh"><button class="btn pri">Simpan</button></div></form>'
    : '<h3>Tagihan dan pembayaran</h3><dl class="data" style="margin:10px 0 0">' + [['Nomor konfirmasi', x.noKonfirmasi || '–'], ['Total tagihan', Number(x.tagihan) ? rp(x.tagihan) : 'Belum ada'], ['Nomor invoice', x.noInvoice || '–'], ['Pembayaran', x.bayar === 'Lunas' ? 'Lunas' : 'Belum lunas'], ['Berkas', x.berkas], ['Catatan petugas', x.catatan || '–']].map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + h(r[1]) + '</dd>'; }).join('') + '<dt>Bukti tagihan</dt><dd id="h4"></dd><dt>Bukti pembayaran</dt><dd id="h5"></dd><dt>Bukti potong</dt><dd id="h6"></dd></dl>') + '<div id="kbH" style="margin-top:20px"></div><div id="rh" style="margin-top:20px"></div>', true);
  kotakFile($('#h1'), js(x.fileSurat), auth, { baca: 1 }); kotakFile($('#h2'), js(x.updSurat), auth, { baca: 1 }); kotakFile($('#h3'), js(x.updPresensi), auth, { baca: 1 });
  [['h4', 'fileInvoice'], ['h5', 'fileBayar'], ['h6', 'fileBupot']].forEach(function (c) { F[c[1]] = kotakFile($('#' + c[0]), js(x[c[1]]), function () { return { token: S.token }; }, { baca: !ed, auth: auth }); });
  petugas('riwayatHotel', { id: x.id }).then(function (d) {
    var e = $('#rh', w); if (!e || !dlg.open) return; panelKabar($('#kbH', w), d.kabar, kabarHotel(x)); d = d.log;
    e.innerHTML = '<h3 style="margin-bottom:8px">Riwayat</h3>' + (d.length ? '<ul class="log">' + d.reverse().map(function (r) { return '<li>' + h(r.catatan) + '<small>' + h(r.oleh) + ' · ' + tgl(r.waktu.slice(0, 10), 1) + ' ' + h(r.waktu.slice(11)) + '</small></li>'; }).join('') + '</ul>' : '<p class="redup kecil">Belum ada perubahan yang tercatat di aplikasi.</p>');
  }).catch(diam);
  if ($('#bTaut', w)) $('#bTaut', w).onclick = function () { kerja(this, function () { return ed ? petugas('usulTaut', { tahun: x.mulai.slice(0, 4) }) : Promise.resolve(null); }).then(function (d) { var K = d ? d.kegiatan.map(kegTaut) : S.data.baris.filter(function (k) { return k.tahap !== 'BATAL'; }); dlgTaut(x, K, ed, x.idKeg, x.idTercatat, function (i, t) { return simpanTaut([{ id: x.id, idKeg: i, idTercatat: t, semula: x.idKeg + '|' + x.idTercatat }]).then(function () { dlg.close(); return muat().then(masih(RUTE.akomodasi)); }); }); }).catch(diam); };
  if (!ed) return;
  $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); a.id = x.id; kerja($('.pri', this), function () { return Promise.resolve().then(function () { for (var c in F) a[c] = F[c].nilai(); return petugas('hotel', a); }); }).then(function () { dlg.close(); pesan('Pesanan disimpan.'); return muat().then(masih(RUTE.akomodasi)); }).catch(diam); };
}

/* ---------- tarikan POK dan pemetaan ---------- */
function muatPok(th) { return petugas('pok', { tahun: th || '' }).then(function (d) { d.baris = d.baris.map(function (r) { var o = {}; d.kolom.forEach(function (c, i) { o[c] = r[i]; }); ['pagu', 'blokir', 'real'].forEach(function (c) { o[c] = Number(o[c]) || 0; }); return o; }); return (S.pok = d); }); }
RUTE.pok = function (th) {
  if (S.pok && (!th || S.pok.tahun === th)) return halamanPok();
  isi.innerHTML = '<div class="muat">Memuat POK' + (th ? ' TA ' + h(th) : '') + '…</div>';
  muatPok(/^20\d\d$/.test(th || '') ? th : '').then(masih(halamanPok)).catch(masih(gagalMuat));
}; RUTE.pok.petugas = 1;
function halamanPok() {
  var D = S.pok, th = D.tahun, U = S.pokUbah[th] || (S.pokUbah[th] = {}), f = S.pokSaring, peta = {}, tim = {}, sub = [], cari = {}, akhir = D.tarikan[0], semua = punya('ADMIN', 'KPA', 'BP', 'BPP', 'PPK', 'STAF'), buka1 = {};
  D.peta.forEach(function (m) { peta[m.kode] = m; }); D.pj.forEach(function (p) { tim[p.nama] = p.tim; });
  D.baris.forEach(function (b) {
    var o = cari[b.kode]; if (!o) { sub.push(o = cari[b.kode] = { kode: b.kode, keg: b.keg, kegNm: b.kegNm, ro: b.ro, roNm: b.roNm, kmpNm: b.kmpNm, nama: b.skmpNm && !/^tanpa sub/i.test(b.skmpNm) ? b.skmpNm : b.kmpNm, pagu: 0, real: 0, blokir: 0, item: [] }); }
    o.pagu += b.pagu; o.real += b.real; o.blokir += b.blokir; o.item.push(b);
  });
  function pjDari(o) { return U[o.kode] !== undefined ? U[o.kode] : (peta[o.kode] || {}).pj || ''; }
  function stDari(o) { return U[o.kode] !== undefined ? 'UBAH' : !(peta[o.kode] || {}).pj ? 'BELUM' : peta[o.kode].status; }
  function timDari(pj) { return pj ? tim[pj] || 'Tim kerja belum ditentukan' : ''; }
  function pct(a, b) { return b ? (Math.floor(a / b * 10000) / 100).toLocaleString('id-ID') + '%' : '–'; }
  function tot(d, c) { return d.reduce(function (s, x) { return s + x[c]; }, 0); }
  var kepala = '<div class="kepala"><div><h1>Tarikan POK TA ' + h(th) + '</h1><p>' + (akhir ? 'Posisi ' + tgl(akhir.posisi) + ' dari dashboard realisasi anggaran, ditarik ' + tgl(akhir.waktu.slice(0, 10)) + ' oleh ' + h(akhir.oleh) + '.' : 'Belum ada tarikan untuk tahun anggaran ini.') + '</p></div><div class="baris">' + (sub.length ? '<button class="btn" id="csv">Unduh CSV</button>' : '') + (D.ubah ? '<button class="btn emas" id="tarik">Tarik POK</button>' : '') + '</div></div>' +
    '<div class="tahun" role="group" aria-label="Tahun anggaran">' + D.daftarTahun.map(function (t) { return '<button type="button" data-th="' + h(t.t) + '"' + (t.t === th ? ' aria-pressed="true"' : ' aria-pressed="false"') + '><b>TA ' + h(t.t) + '</b><span>' + (t.posisi ? 'Posisi ' + tgl(t.posisi, 1) : 'Belum ditarik') + '</span></button>'; }).join('') + '</div>';
  if (!sub.length) {
    isi.innerHTML = kepala + '<div class="panel"><p class="kosong">' + (!akhir ? (D.ubah ? 'Unggah FA Detail TA ' + h(th) + ' di dashboard realisasi anggaran, lalu tekan Tarik POK.' : 'POK TA ' + h(th) + ' belum ditarik oleh admin.') : semua ? 'Tidak ada anggaran dalam lingkup akun Anda.' : 'Belum ada anggaran yang ditetapkan untuk ' + h(S.aku.nama) + ' pada TA ' + h(th) + '.') + '</p></div>';
    return pasangKepala();
  }
  isi.innerHTML = kepala + '<div class="ringkas" id="rk"></div>' + (semua ? '<div class="panel" id="rt"></div>' : '') +
    '<div class="panel"><h2>' + (D.ubah ? 'Pemetaan per sub komponen' : 'Anggaran per sub komponen') + '</h2>' + (D.ubah ? '<p class="redup kecil" style="margin:-6px 0 14px;max-width:80ch">Pilih penanggung jawab substansi; tim kerja mengikuti. Usulan sistem baru terlihat oleh pengusul setelah ditetapkan.</p>' : '') +
    '<div class="saring pokf"><input id="q" type="search" placeholder="Cari kode, komponen, akun, atau item" aria-label="Cari" value="' + h(f.q) + '">' + (semua ? '<select data-f="tim" aria-label="Tim kerja">' + opsi(D.pj.map(function (p) { return p.tim; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), f.tim, 'Semua tim kerja') + '</select><select data-f="pj" aria-label="Penanggung jawab">' + opsi(D.pj.map(function (p) { return [p.nama, pjRingkas(p.nama)]; }), f.pj, 'Semua penanggung jawab') + '</select><select data-f="st" aria-label="Status pemetaan">' + opsi([['BELUM', 'Belum dipetakan'], ['USULAN', 'Usulan'], ['TETAP', 'Ditetapkan'], ['UBAH', 'Belum disimpan']], f.st, 'Semua status') + '</select>' : '') + '</div><div id="t"></div></div>' +
    (D.ubah || D.izin.length ? '<div class="panel" id="iz"></div>' : '') + (D.tarikan.length && semua ? '<div class="panel"><h2>Riwayat tarikan TA ' + h(th) + '</h2><ul class="log">' + D.tarikan.map(function (t) { return '<li>Posisi ' + tgl(t.posisi) + (t.pagu ? ', pagu ' + rp(t.pagu) + ', realisasi ' + rp(t.real) + ', ' + h(t.item) + ' item' : '') + '<small>Ditarik ' + h(t.waktu) + ' oleh ' + h(t.oleh) + '</small>' + daftarUbah(t.perubahan) + '</li>'; }).join('') + '</ul></div>' : '') + (D.ubah ? '<div class="bilahsimpan" id="bs" hidden></div>' : '');
  function daftarUbah(u) { return u && u.length ? '<details><summary>' + u.length + ' sub komponen berubah pagunya</summary><div class="gulir"><table><thead><tr><th>Sub komponen</th><th class="angka">Semula</th><th class="angka">Menjadi</th><th class="angka">Selisih</th></tr></thead><tbody>' + u.map(function (x) { return '<tr><td>' + h(x.k) + '<br><small class="redup">' + h(x.n) + '</small></td><td class="angka">' + (x.a === null ? 'Baru' : rp(x.a)) + '</td><td class="angka">' + (x.b === null ? 'Dihapus' : rp(x.b)) + '</td><td class="angka">' + ((x.b || 0) - (x.a || 0)).toLocaleString('id-ID') + '</td></tr>'; }).join('') + '</tbody></table></div></details>' : ''; }
  function ringkasan() {
    var p = tot(sub, 'pagu'), r = tot(sub, 'real'), n = { BELUM: 0, USULAN: 0, TETAP: 0, UBAH: 0 }; sub.forEach(function (o) { n[stDari(o)]++; });
    $('#rk').innerHTML = '<div><b>' + singkat(p) + '</b><span>pagu, ' + D.baris.length + ' item</span></div><div><b>' + singkat(r) + '</b><span>realisasi, ' + pct(r, p) + '</span></div><div><b>' + singkat(p - r) + '</b><span>sisa anggaran</span></div>' +
      (semua ? '<div><b' + (n.BELUM ? ' style="color:var(--err)"' : '') + '>' + n.TETAP + ' dari ' + sub.length + '</b><span>sub komponen ditetapkan' + (n.USULAN ? ', ' + n.USULAN + ' usulan' : '') + (n.BELUM ? ', ' + n.BELUM + ' belum dipetakan' : '') + '</span></div>' : '<div><b>' + sub.length + '</b><span>sub komponen</span></div>');
    if (semua) {
      var g = {}, urut = []; D.pj.forEach(function (x) { if (urut.indexOf(x.tim) < 0) urut.push(x.tim); });
      sub.forEach(function (o) { var pj = pjDari(o), t = timDari(pj) || 'Belum dipetakan'; if (urut.indexOf(t) < 0) urut.push(t); var a = g[t] || (g[t] = { semua: [], pj: {} }); a.semua.push(o); if (pj) (a.pj[pj] = a.pj[pj] || []).push(o); });
      var sel = function (d) { var a = tot(d, 'pagu'), b = tot(d, 'real'); return '<td class="angka" data-l="Sub komponen">' + d.length + '</td><td class="angka" data-l="Pagu">' + rp(a) + '</td><td class="angka" data-l="Realisasi">' + rp(b) + '</td><td class="angka" data-l="Sisa">' + rp(a - b) + '</td><td class="angka" data-l="Serapan">' + pct(b, a) + '</td>'; };
      $('#rt').innerHTML = '<h2>Rekap per tim kerja dan penanggung jawab</h2>' + (n.USULAN || n.UBAH ? '<p class="redup kecil" style="margin:-6px 0 10px">Sudah menghitung usulan dan perubahan yang belum ditetapkan.</p>' : '') + '<div class="gulir"><table class="kartu"><thead><tr><th>Tim kerja / penanggung jawab</th><th class="angka">Sub komponen</th><th class="angka">Pagu</th><th class="angka">Realisasi</th><th class="angka">Sisa</th><th class="angka">Serapan</th></tr></thead><tbody>' +
        urut.filter(function (t) { return g[t]; }).map(function (t) { var a = g[t], k = Object.keys(a.pj); return '<tr class="tim"><td>' + h(t) + '</td>' + sel(a.semua) + '</tr>' + (t === 'Subbagian Tata Usaha' ? '' : k.map(function (x) { return '<tr><td class="anak">' + h(pjRingkas(x)) + '</td>' + sel(a.pj[x]) + '</tr>'; }).join('')); }).join('') + '<tr class="tim jml"><td>Jumlah</td>' + sel(sub) + '</tr></tbody></table></div>';
    }
  }
  function saring() { var q = f.q.toLowerCase(); return sub.filter(function (o) { var pj = pjDari(o); return (!semua || ((!f.tim || timDari(pj) === f.tim) && (!f.pj || pj === f.pj) && (!f.st || stDari(o) === f.st))) && (!q || (o.kode + ' ' + o.roNm + ' ' + o.kmpNm + ' ' + o.nama + ' ' + o.item.map(function (b) { return b.akun + ' ' + b.akunNm + ' ' + b.item; }).join(' ')).toLowerCase().indexOf(q) >= 0); }); }
  function tagPeta(o) { var s = stDari(o), m = peta[o.kode] || {}; return s === 'UBAH' ? '<span class="tag warn">Belum disimpan</span>' : s === 'BELUM' ? '<span class="tag err">Belum dipetakan</span>' : s === 'USULAN' ? '<span class="tag warn">Usulan</span><br><small class="redup">' + h(m.dasar) + '</small>' : '<span class="tag ok" title="' + h((m.oleh || '') + ' ' + (m.waktu || '')) + '">Ditetapkan</span>'; }
  function selPeta(o) { var pj = pjDari(o); return (D.ubah ? '<select data-k="' + h(o.kode) + '" aria-label="Penanggung jawab ' + h(o.kode) + '">' + opsi(D.pj.map(function (p) { return [p.nama, pjRingkas(p.nama)]; }), pj, 'Pilih penanggung jawab') + '</select>' : h(pj ? pjRingkas(pj) : '–')) + (pj ? '<small class="redup tk">' + h(timDari(pj)) + '</small>' : ''); }
  function rinci(o) { var a = {}; o.item.forEach(function (b) { (a[b.akun] = a[b.akun] || []).push(b); }); return '<tr class="rinci"><td colspan="' + (semua ? 6 : 4) + '"><table><thead><tr><th>Akun dan item</th><th class="angka">Pagu</th><th class="angka">Realisasi</th><th class="angka">Sisa</th></tr></thead><tbody>' + Object.keys(a).sort().map(function (k) { var d = a[k]; return '<tr class="tim"><td>' + h(k) + ' ' + h(d[0].akunNm) + '</td><td class="angka">' + rp(tot(d, 'pagu')) + '</td><td class="angka">' + rp(tot(d, 'real')) + '</td><td class="angka">' + rp(tot(d, 'pagu') - tot(d, 'real')) + '</td></tr>' + d.map(function (b) { return '<tr><td class="anak">' + h(String(b.item).replace(/^\d+\.\s*/, '')) + (b.blokir ? ' <span class="tag warn">Blokir ' + rp(b.blokir) + '</span>' : '') + '</td><td class="angka">' + rp(b.pagu) + '</td><td class="angka">' + rp(b.real) + '</td><td class="angka">' + rp(b.pagu - b.real) + '</td></tr>'; }).join(''); }).join('') + '</tbody></table></td></tr>'; }
  function g() {
    var d = saring(), ro = '';
    $('#t').innerHTML = d.length ? '<p class="redup kecil" style="margin-bottom:8px">' + d.length + ' sub komponen, pagu ' + rp(tot(d, 'pagu')) + '</p><div class="gulir"><table class="kartu pok"><thead><tr><th>Sub komponen</th><th class="angka">Pagu</th><th class="angka">Realisasi</th><th class="angka">Sisa</th>' + (semua ? '<th>Penanggung jawab dan tim kerja</th><th>Status</th>' : '') + '</tr></thead><tbody>' + d.map(function (o) {
      var kr = o.keg + o.ro, k = '';
      if (kr !== ro) { ro = kr; k = '<tr class="ro"><td colspan="' + (D.ubah ? 4 : semua ? 6 : 4) + '"><b>' + h(o.keg.split('.').pop() + '.' + o.ro) + '</b> ' + h(o.roNm) + '</td>' + (D.ubah ? '<td colspan="2"><select data-ro="' + h(kr) + '" aria-label="Petakan seluruh ' + h(o.ro) + '">' + opsi(D.pj.map(function (p) { return [p.nama, pjRingkas(p.nama)]; }), '', 'Isi semua di RO ini…') + '</select></td>' : '') + '</tr>'; }
      return k + '<tr><td><button class="judul" data-b="' + h(o.kode) + '" aria-expanded="' + !!buka1[o.kode] + '">' + h(o.nama) + '</button><small class="redup">' + h(o.kode) + (o.nama !== o.kmpNm ? ' · ' + h(o.kmpNm) : '') + '</small></td><td class="angka" data-l="Pagu">' + rp(o.pagu) + '</td><td class="angka" data-l="Realisasi">' + rp(o.real) + '</td><td class="angka" data-l="Sisa">' + rp(o.pagu - o.real) + '</td>' + (semua ? '<td class="petak">' + selPeta(o) + '</td><td>' + tagPeta(o) + '</td>' : '') + '</tr>' + (buka1[o.kode] ? rinci(o) : '');
    }).join('') + '</tbody></table></div>' : '<p class="kosong">Tidak ada sub komponen yang cocok.</p>';
    $$('[data-b]', $('#t')).forEach(function (b) { b.onclick = function () { buka1[b.dataset.b] = !buka1[b.dataset.b]; g(); var x = $$('[data-b]', $('#t')).filter(function (y) { return y.dataset.b === b.dataset.b; })[0]; if (x) x.focus(); }; });
    $$('[data-k]', $('#t')).forEach(function (s) { s.onchange = function () { set(cari[s.dataset.k], s.value); var y = window.scrollY; segar(); window.scrollTo(0, y); }; });
    $$('[data-ro]', $('#t')).forEach(function (s) { s.onchange = function () { if (!s.value) return; d.forEach(function (o) { if (o.keg + o.ro === s.dataset.ro) set(o, s.value); }); segar(); }; });
  }
  function set(o, v) { var m = peta[o.kode] || {}; if (v === (m.pj || '') && (m.status === 'TETAP' || !v)) delete U[o.kode]; else U[o.kode] = v; }
  function segar() { ringkasan(); g(); bilah(); }
  function bilah() {
    if (!D.ubah) return; var n = Object.keys(U).length, us = sub.filter(function (o) { return stDari(o) === 'USULAN'; }), b = $('#bs'); b.hidden = !n && !us.length;
    b.innerHTML = '<span>' + (n ? n + ' perubahan belum disimpan' : us.length + ' usulan menunggu penetapan') + '</span>' + (n ? '<button class="btn gelap" id="bB">Batalkan</button><button class="btn emas" id="bS">Simpan pemetaan</button>' : '<button class="btn emas" id="bU">Tetapkan semua usulan</button>');
    if (n) { $('#bB').onclick = function () { S.pokUbah[th] = U = {}; segar(); }; $('#bS').onclick = function () { simpan(this, Object.keys(U).filter(function (k) { return cari[k]; }).map(function (k) { return { kode: k, pj: U[k] }; })); }; }
    else if (us.length) $('#bU').onclick = function () { simpan(this, us.map(function (o) { return { kode: o.kode, pj: peta[o.kode].pj }; })); };
  }
  function simpan(btn, arr) { kerja(btn, function () { return petugas('petaPok', { tahun: th, isi: arr }); }).then(function (x) { S.pokUbah[th] = {}; S.form = null; pesan(x.n + ' sub komponen TA ' + th + ' ditetapkan.'); return muatPok(th).then(masih(halamanPok)); }).catch(diam); }
  function izin() {
    var w = $('#iz'); if (!w) return;
    w.innerHTML = '<div class="baris" style="justify-content:space-between"><h2>Izin khusus lintas PJ</h2>' + (D.ubah ? '<button class="btn" id="izT">Beri izin</button>' : '') + '</div><p class="redup kecil" style="margin:2px 0 12px;max-width:80ch">Membuka output untuk PJ lain sampai tanggal tertentu, misalnya di akhir tahun anggaran. Pemilik output dan rekap pagu tidak berubah.</p>' +
      (D.izin.length ? '<div class="gulir"><table class="kartu"><thead><tr><th>Output</th><th>Diberikan kepada</th><th>Alasan</th><th>Berlaku sampai</th><th>Status</th><th></th></tr></thead><tbody>' + D.izin.map(function (z) { var o = cari[z.kode], m = peta[z.kode] || {}; return '<tr><td>' + h(z.kode) + '<br><small class="redup">' + h(o ? o.nama : 'Tidak ada lagi di POK') + (m.pj ? ' · milik ' + h(pjRingkas(m.pj)) : '') + '</small></td><td data-l="Untuk">' + h(pjRingkas(z.pj)) + '</td><td data-l="Alasan">' + h(z.alasan) + '<br><small class="redup">' + h(z.oleh) + ', ' + tgl(z.waktu.slice(0, 10), 1) + '</small></td><td data-l="Sampai" style="white-space:nowrap">' + tgl(z.sampai, 1) + '</td><td><span class="tag' + (z.status === 'Berlaku' ? ' ok' : '') + '">' + z.status + '</span></td><td>' + (D.ubah && z.status === 'Berlaku' ? '<button class="btn mini bahaya" data-iz="' + h(z.id) + '">Cabut</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="redup">Belum ada izin khusus pada TA ' + h(th) + '.</p>');
    function selesai(t) { return function () { S.form = null; if (dlg.open) dlg.close(); pesan(t); return muatPok(th).then(masih(halamanPok)); }; }
    $$('[data-iz]', w).forEach(function (b) { b.onclick = function () { kerja(b, function () { return petugas('cabutIzin', { id: b.dataset.iz }); }).then(selesai('Izin khusus dicabut.')).catch(diam); }; });
    if ($('#izT')) $('#izT').onclick = function () {
      var bisa = sub.filter(function (o) { return (peta[o.kode] || {}).status === 'TETAP'; }), ak = th + '-12-31', v = ak >= hariIni() ? ak : hariIni();
      var d = buka('Beri izin khusus TA ' + th, '<form class="isian">' + isian('Output', 'kode', { opsi: bisa.map(function (o) { return [o.kode, o.kode + ' · ' + o.nama]; }), wajib: 1, penuh: 1, bantu: ' ' }) + isian('Diberikan kepada', 'pj', { opsi: D.pj.map(function (p) { return [p.nama, pjRingkas(p.nama)]; }), wajib: 1 }) + isian('Berlaku sampai', 'sampai', { tipe: 'date', v: v, wajib: 1, attr: 'min="' + hariIni() + '"', bantu: 'Batas tanggal mendaftarkan kegiatan.' }) + isian('Alasan', 'alasan', { panjang: 1, wajib: 1, penuh: 1, bantu: 'Tercatat di riwayat kegiatan yang memakai izin ini.' }) + '<div class="penuh"><button class="btn emas">Beri izin</button></div></form>');
      var k = $('[name=kode]', d), pp = $('[name=pj]', d); k.onchange = function () { var m = (peta[k.value] || {}).pj || ''; $('small', k.parentNode).textContent = m ? 'Milik ' + pjRingkas(m) + '.' : ' '; $$('option', pp).forEach(function (o) { o.disabled = !!m && o.value === m; }); if (m && pp.value === m) pp.value = ''; };
      $('form', d).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); a.tahun = th; kerja($('.emas', this), function () { return petugas('izinPok', a); }).then(selesai('Izin khusus diberikan.')).catch(diam); };
    };
  }
  function pasangKepala() {
    $$('[data-th]').forEach(function (b) { b.onclick = function () { if (b.dataset.th === th) return; if (location.hash === '#/pok/' + b.dataset.th) RUTE.pok(b.dataset.th); else location.hash = '#/pok/' + b.dataset.th; }; });
    if ($('#tarik')) $('#tarik').onclick = function () { dlgTarik(th); };
  }
  pasangKepala(); segar(); izin();
  $('#q').oninput = function () { f.q = this.value; g(); }; $$('[data-f]').forEach(function (s) { s.onchange = function () { f[s.dataset.f] = s.value; g(); }; });
  $('#csv').onclick = function () { unduhCsv('POK TA ' + th + ' posisi ' + akhir.posisi, [['Tahun anggaran', 'tahun'], ['Kode', 'kode'], ['RO', 'roNm'], ['Komponen', 'kmpNm'], ['Sub komponen', 'skmpNm'], ['Akun', 'akun'], ['Nama akun', 'akunNm'], ['Item', 'item'], ['Pagu', 'pagu'], ['Blokir', 'blokir'], ['Realisasi', 'real'], ['Sisa', 'sisa'], ['Tim kerja', 'tim'], ['Penanggung jawab', 'pj'], ['Status pemetaan', 'st']], [].concat.apply([], saring().map(function (o) { var pj = pjDari(o), st = { BELUM: 'Belum dipetakan', USULAN: 'Usulan', TETAP: 'Ditetapkan', UBAH: 'Belum disimpan' }[stDari(o)]; return o.item.map(function (b) { return Object.assign({}, b, { tahun: th, sisa: b.pagu - b.real, pj: pj, tim: timDari(pj), st: st }); }); }))); };
}
function dlgTarik(th) {
  var w = buka('Tarik POK', '<div class="muat">Membaca dashboard realisasi anggaran…</div>');
  petugas('pokSumber').then(function (r) {
    var ini = +hariIni().slice(0, 4), T = {}; [ini, ini + 1, +th].forEach(function (t) { T[t] = []; }); r.periode.forEach(function (p) { (T[p.tahun] = T[p.tahun] || []).push(p); });
    w.innerHTML = '<form style="display:grid;gap:16px">' + isian('Tahun anggaran', 'tahun', { opsi: Object.keys(T).sort().map(function (t) { return [t, 'TA ' + t + (T[t].length ? '' : ' (belum ada data)')]; }), v: th, wajib: 1 }) + '<div id="pr"></div></form>';
    var s = $('[name=tahun]', w), gp = function () {
      var t = s.value, a = r.tarikan[t];
      $('#pr', w).innerHTML = !T[t] || !T[t].length ? '<div class="kotak warn" style="margin:0">FA Detail TA ' + h(t) + ' belum diunggah di <a href="https://bmnbelmawa.github.io/tu-belmawa/realisasi-anggaran/" target="_blank" rel="noopener">dashboard realisasi anggaran</a>. Unggah di sana dahulu, lalu tarik di sini.</div>' :
        isian('Posisi data', 'periode', { opsi: T[t].map(function (p) { return [p.id, tgl(p.posisi) + ' · pagu ' + singkat(p.pagu) + ' · ' + p.item + ' item']; }), v: T[t][0].id, wajib: 1 }) + '<p class="redup kecil" style="margin:12px 0">' + (a ? 'Tarikan TA ' + h(t) + ' yang ada (posisi ' + tgl(a.posisi) + ') akan diganti. Pemetaannya dipertahankan.' : 'Tarikan pertama untuk TA ' + h(t) + '.') + ' Data tahun anggaran lain tidak berubah.</p><button class="btn emas">Tarik POK TA ' + h(t) + '</button>';
    }; s.onchange = gp; gp();
    $('form', w).onsubmit = function (e) { e.preventDefault(); var a = ambil(this); if (!a.periode) return; kerja($('.emas', this), function () { return petugas('tarikPok', a); }).then(function (x) {
      dlg.close(); S.pok = null; S.form = null; pesan('POK TA ' + x.tahun + ' ditarik: ' + x.item + ' item, ' + x.sub + ' sub komponen.' + (x.pernah ? ' ' + (x.ubah.length ? x.ubah.length + ' sub komponen berubah pagunya.' : 'Pagu tidak berubah.') : ''));
      if (location.hash === '#/pok/' + x.tahun) RUTE.pok(x.tahun); else location.hash = '#/pok/' + x.tahun;
    }).catch(diam); };
  }).catch(function (e) { w.innerHTML = '<div class="kotak err">' + h(e.message) + '</div>'; });
}

/* ---------- pengaturan ---------- */
RUTE.atur = function () {
  if (!punya('ADMIN')) { location.hash = awal(); return; }
  isi.innerHTML = '<div class="kepala"><h1>Pengaturan</h1></div><div class="muat">Memuat pengaturan…</div>';
  Promise.all([petugas('atur'), petugas('pengguna')]).then(masih(function (r) {
    S.lingkup = r[0].lingkup;
    var A = r[0], U = r[1], NAMA = { KONTAK: 'Narahubung', HARI_TENGGAT: 'Tenggat LPJ (hari kerja)', EMAIL_PENGINGAT: 'Email pengingat pagi', PPK_NAMA: 'Nama PPK pada cetakan', PPK_NIP: 'NIP PPK pada cetakan' }, JR = { PJ: 'Pengusul (PJ)', PIC: 'PIC', OUTPUT: 'Output', SUMBER: 'Sumber dana', PAKET: 'Paket hotel' };
    isi.innerHTML = '<div class="kepala"><h1>Pengaturan</h1><a class="btn" target="_blank" rel="noopener" href="' + h(A.db) + '">Buka spreadsheet</a></div>' +
      '<div class="panel"><div class="baris" style="justify-content:space-between;margin-bottom:10px"><h2>Pengguna</h2><div class="baris"><button class="btn" id="uP">Buat akun pengusul</button>' + (U.some(function (u) { return u.aktif !== 'TIDAK' && u.peran.split(',').indexOf('HOTEL') >= 0; }) ? '' : '<button class="btn" id="uH">Buat akun petugas hotel</button>') + '<button class="btn pri" id="uB">Tambah pengguna</button></div></div><div class="gulir"><table class="kartu"><thead><tr><th>Nama</th><th>Peran</th><th>Lingkup</th><th>Terakhir masuk</th><th></th></tr></thead><tbody>' + U.map(function (u, i) { return '<tr><td><b>' + h(u.pejabat || u.nama) + '</b><br><small class="redup">' + h(u.user) + (u.nip ? ' · NIP ' + h(u.nip) : '') + (u.email ? ' · ' + h(u.email) : '') + (u.hp ? ' · ' + h(telp(u.hp)) : '') + '</small></td><td>' + h(u.peran.split(',').map(function (p) { return PERAN[p] || p; }).join(', ')) + '</td><td>' + h([u.pj, String(u.substansi || '').split(',').filter(Boolean).map(kapital).join(', ')].filter(Boolean).join('; ') || 'Semua') + '</td><td>' + (u.aktif === 'TIDAK' ? '<span class="tag err">Nonaktif</span>' : h(u.terakhir || 'Belum pernah')) + '</td><td><button class="btn mini" data-u="' + i + '">Ubah</button></td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="rata" style="margin-top:16px"><div class="panel"><h2>Umum</h2><form id="fA" style="display:grid;gap:12px">' + A.pengaturan.map(function (p) { return isian(NAMA[p.kunci] || p.kunci, p.kunci, p.kunci === 'EMAIL_PENGINGAT' ? { opsi: ['YA', 'TIDAK'], v: p.nilai, wajib: 1, bantu: p.ket } : { v: p.nilai, bantu: p.ket }); }).join('') + '<div><button class="btn pri">Simpan</button></div></form></div>' +
      '<div class="panel"><h2>Hari libur dan cuti bersama</h2><p class="redup kecil" style="margin-bottom:8px">Satu tanggal per baris: tttt-bb-hh lalu keterangan. Semua tenggat dihitung ulang saat disimpan.</p><textarea id="lb" aria-label="Hari libur" style="min-height:330px;font-size:13.5px">' + h(A.libur.map(function (l) { return l.tanggal + ' ' + l.ket; }).join('\n')) + '</textarea><button class="btn pri" id="bL" style="margin-top:10px">Simpan hari libur</button></div>' +
      '<div class="panel"><h2>Daftar pilihan formulir</h2><select id="jr" aria-label="Jenis daftar">' + opsi(Object.keys(JR).map(function (j) { return [j, JR[j]]; }), 'PJ') + '</select><textarea id="rf" aria-label="Isi daftar" style="min-height:240px;margin-top:10px;font-size:13.5px"></textarea><button class="btn pri" id="bR" style="margin-top:10px">Simpan daftar</button><p class="bantu">Satu nilai per baris. Perbarui output bila struktur anggaran tahun baru berubah.</p></div>' +
      '<div class="panel"><h2>Tautan dokumen</h2><p class="redup kecil" style="margin-bottom:8px">Kelompok | Judul | Alamat | YA bila tampil untuk umum</p><textarea id="tl" aria-label="Tautan" style="min-height:240px;font-size:13px">' + h(A.tautan.map(function (t) { return [t.kelompok, t.judul, t.url, t.publik].join(' | '); }).join('\n')) + '</textarea><button class="btn pri" id="bT" style="margin-top:10px">Simpan tautan</button></div></div>' +
      '<div class="panel" style="margin-top:16px"><h2>Impor data 2026</h2><p class="redup" style="max-width:75ch">Mengambil data dari Rekap Data Kegiatan dan RSVP Hotel. Berkas lama hanya dibaca. Impor boleh diulang selama masa peralihan: kegiatan yang belum disentuh di aplikasi akan disegarkan dan yang sudah diproses dibiarkan.</p><div class="baris" style="margin-top:14px"><button class="btn" data-imp="rekap">Impor kegiatan</button><button class="btn" data-imp="hotel">Impor hotel</button></div><p id="hi" style="margin-top:12px"></p></div>';
    var sim = function (b, a) { kerja(b, function () { return petugas('simpanAtur', a); }).then(function () { pesan('Pengaturan disimpan.'); S.info = S.form = S.data = null; return muat(); }).then(masih(RUTE.atur)).catch(diam); };
    $('#fA').onsubmit = function (e) { e.preventDefault(); sim($('.pri', this), { jenis: 'pengaturan', isi: ambil(this) }); };
    $('#bL').onclick = function () { sim(this, { jenis: 'libur', isi: $('#lb').value.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return { tanggal: l.trim().slice(0, 10), ket: l.trim().slice(10).trim() }; }) }); };
    var gr = function () { $('#rf').value = A.ref.filter(function (x) { return x.jenis === $('#jr').value; }).map(function (x) { return x.nilai; }).join('\n'); }; $('#jr').onchange = gr; gr();
    $('#bR').onclick = function () { sim(this, { jenis: 'ref', nama: $('#jr').value, isi: $('#rf').value.split('\n') }); };
    $('#bT').onclick = function () { sim(this, { jenis: 'tautan', isi: $('#tl').value.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { var c = l.split('|').map(function (x) { return x.trim(); }); return { kelompok: c[0], judul: c[1], url: c[2] || '', publik: (c[3] || '').toUpperCase() }; }) }); };
    $$('[data-imp]').forEach(function (b) { b.onclick = function () { kerja(b, function () { return petugas('impor', { jenis: b.dataset.imp }); }).then(function (x) { $('#hi').textContent = x.baru + ' data baru, ' + x.segar + ' disegarkan, ' + x.lewati + ' dibiarkan.' + (x.dilewatiTanggal.length ? ' Tidak diimpor karena tanggal tidak terbaca: ' + x.dilewatiTanggal.join(', ') + '.' : ''); return muat(); }).catch(diam); }; });
    $('#uP').onclick = function () { kerja(this, function () { return petugas('buatPengusul'); }).then(function (r) {
      if (!r.akun.length) pesan(r.ditambah ? r.ditambah + ' akun perorangan diubah menjadi akun PJ. Sandinya tetap.' : 'Semua PJ dan TU sudah memiliki akun pengusul.');
      else {
        var teks = r.akun.map(function (x) { return x.nama + '\t' + x.user + '\t' + x.sandi; }).join('\n');
        var w = buka('Akun pengusul', '<p style="margin-bottom:12px">Salin sekarang. Sandi hanya ditampilkan sekali dan perlu diganti saat pertama masuk. Kirim kepada masing-masing PJ secara pribadi.</p><div class="gulir"><table><thead><tr><th>Pengusul</th><th>Nama pengguna</th><th>Sandi awal</th></tr></thead><tbody>' + r.akun.map(function (x) { return '<tr><td>' + h(x.nama) + '</td><td>' + h(x.user) + '</td><td style="font-weight:700;letter-spacing:1px">' + h(x.sandi) + '</td></tr>'; }).join('') + '</tbody></table></div><button class="btn pri" id="sA" style="margin-top:14px">Salin daftar</button>');
        $('#sA', w).onclick = function () { navigator.clipboard.writeText('Pengusul\tNama pengguna\tSandi awal\n' + teks).then(function () { pesan('Daftar disalin. Bisa ditempel ke Excel.'); }, function () { pesan('Tidak dapat menyalin. Blok tabel lalu salin manual.', true); }); };
      }
      return muat().then(masih(RUTE.atur));
    }).catch(diam); };
    if ($('#uH')) $('#uH').onclick = function () { kerja(this, function () { return petugas('buatHotel'); }).then(function (r) {
      var x = r.akun[0]; if (x) buka('Akun petugas hotel', '<p>Sampaikan secara pribadi kepada petugas. Sandi hanya ditampilkan sekali dan wajib diganti saat pertama masuk.</p><div class="kode-besar">' + h(x.sandi) + '</div><p class="redup">Nama pengguna: ' + h(x.user) + '</p>');
      return muat().then(masih(RUTE.atur));
    }).catch(diam); };
    $('#uB').onclick = function () { dlgPengguna(null); }; $$('[data-u]').forEach(function (b) { b.onclick = function () { dlgPengguna(U[+b.dataset.u]); }; });
  })).catch(masih(gagalMuat));
}; RUTE.atur.petugas = 1;
function dlgPengguna(u) {
  var x = u || { peran: '', aktif: 'YA' }, pr = x.peran.split(','), w = buka(u ? 'Ubah pengguna' : 'Tambah pengguna', '<form class="isian">' + isian('Nama lengkap', 'nama', { v: x.pejabat || (pr.indexOf('PENGUSUL') >= 0 ? '' : x.nama), wajib: 1, attr: 'autocomplete="off"', bantu: 'Beserta gelar, karena tercetak di lembar verifikasi.' }) + isian('NIP', 'nip', { v: x.nip, attr: 'inputmode="numeric" autocomplete="off"' }) + isian('Nama pengguna', 'user', { v: x.user, wajib: 1, attr: u ? 'readonly' : 'autocapitalize="none" autocomplete="off"', bantu: u ? 'Dipakai untuk masuk dan tidak dapat diganti.' : 'Dipakai untuk masuk. Terisi otomatis dari nama, boleh diganti.' }) + isian('Nomor HP (WhatsApp/Telegram)', 'hp', { v: telp(x.hp), tipe: 'tel', attr: 'inputmode="tel" autocomplete="off"', bantu: 'Boleh diisi sendiri oleh pemilik akun di Kontak saya.' }) + isian('Email', 'email', { v: x.email, tipe: 'email', bantu: 'Untuk pemberitahuan dan ringkasan antrean tiap pagi.' }) +
    '<div class="penuh"><label class="f"><span class="wajib">Peran</span></label><div class="cek" id="cPer">' + Object.keys(PERAN).filter(function (p) { return p !== 'PIC' || pr.indexOf(p) >= 0; }).map(function (p) { return '<label><input type="checkbox" value="' + p + '"' + (pr.indexOf(p) >= 0 ? ' checked' : '') + '> ' + PERAN[p] + '</label>'; }).join('') + '</div></div>' + '<div data-un="PENGUSUL">' + isian('Penanggung jawab (PJ)', 'pj', { opsi: S.data.ref.pj, v: x.pj, bantu: 'Akun tampil dengan nama PJ ini. Bila orangnya berganti, cukup ubah nama dan NIP-nya.' }) + '</div>' + isian('Status', 'aktif', { opsi: [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']], v: x.aktif, wajib: 1 }) + '<div class="penuh" data-un="BPP,PPK"><label class="f"><span>Kewenangan substansi</span></label><div class="cek" id="cSub">' + S.data.ref.substansi.filter(function (p) { return p !== 'PIMPINAN'; }).map(function (p) { return '<label><input type="checkbox" value="' + h(p) + '"' + (String(x.substansi || '').split(',').indexOf(p) >= 0 ? ' checked' : '') + '> ' + h(kapital(p)) + '</label>'; }).join('') + '</div><small class="bantu" id="lkO"></small></div>' + '<div class="penuh baris"><button class="btn pri">Simpan</button>' + (u ? '<button type="button" class="btn" id="rs">Reset sandi</button>' : '') + '</div></form>');
  var N = $('[name=nama]', w), P = $('[name=user]', w), sendiri = !!u;
  function rapiUser(t) { return t.toLowerCase().normalize('NFD').replace(/[^a-z0-9._\s-]/g, '').trim().replace(/\s+/g, '.').replace(/\.{2,}/g, '.').slice(0, 30); }
  function peranW() { return $$('#cPer input:checked', w).map(function (c) { return c.value; }); }
  function sesuai() { var r = peranW(); $$('[data-un]', w).forEach(function (d) { d.hidden = !d.dataset.un.split(',').some(function (p) { return r.indexOf(p) >= 0; }); }); $('[name=pj]', w).required = r.indexOf('PENGUSUL') >= 0; }
  function lingkup() { // output mengikuti pemetaan POK, jadi tidak perlu diketik
    var q = $$('#cSub input:checked', w).map(function (c) { return c.value; }), L = S.lingkup || {}, k = [].concat.apply([], q.map(function (x) { return L[x] || []; })), kro = {};
    k.forEach(function (x) { var y = x.split('.').slice(0, 2).join('.'); kro[y] = (kro[y] || 0) + 1; });
    $('#lkO', w).innerHTML = !q.length ? 'Tidak dicentang berarti semua substansi.' : k.length ? 'Lingkup output otomatis dari pemetaan POK: <b>' + k.length + ' sub komponen</b> di ' + h(Object.keys(kro).join(', ')) + '.' : 'Belum ada output yang dipetakan untuk substansi ini. Sementara mengikuti substansi kegiatannya.';
  }
  $$('#cSub input', w).forEach(function (c) { c.addEventListener('change', lingkup); }); lingkup();
  $$('#cPer input', w).forEach(function (c) { c.addEventListener('change', sesuai); }); sesuai();
  if (!u) { // dua kata pertama dari nama, tanpa gelar
    N.addEventListener('input', function () { if (!sendiri) P.value = rapiUser(N.value.split(',')[0].split(/\s+/).filter(function (k) { return k && !/\.$/.test(k); }).slice(0, 2).join(' ')); });
    P.addEventListener('input', function () { sendiri = P.value !== ''; }); P.addEventListener('change', function () { P.value = rapiUser(P.value); });
  }
  function kirim(b, reset) { var a = ambil($('form', w)), pu = peranW().indexOf('PENGUSUL') >= 0; a.pejabat = pu ? a.nama : ''; if (pu) a.nama = a.pj; else a.pj = ''; // akun pengusul memakai nama PJ, akun lain memakai nama orangnya
    a.peran = $$('#cPer input:checked', w).map(function (c) { return c.value; }).join(','); a.substansi = $$('#cSub input:checked', w).map(function (c) { return c.value; }).join(','); if (peranW().indexOf('BPP') < 0 && peranW().indexOf('PPK') < 0) a.substansi = ''; a.baru = !u; a.reset = reset; kerja(b, function () { return petugas('simpanPengguna', a); }).then(function (r) { if (r.sandi) { buka('Sandi sementara', '<p>Sampaikan kepada <b>' + h(a.pejabat || a.nama) + '</b>. Sandi ini hanya ditampilkan sekali dan wajib diganti saat pertama masuk.</p><div class="kode-besar">' + h(r.sandi) + '</div><p class="redup">Nama pengguna: ' + h(a.user) + '</p>'); } else { dlg.close(); pesan('Pengguna disimpan.'); } muat().then(masih(RUTE.atur)).catch(diam); }).catch(diam); }
  $('form', w).onsubmit = function (e) { e.preventDefault(); kirim($('.pri', w), false); }; if (u) $('#rs').onclick = function () { kirim(this, true); };
}

/* ---------- cetak (mengikuti format 2026) ---------- */
function cetak(html) { $('#cetak').innerHTML = html; var im = $$('#cetak img'); Promise.all(im.map(function (i) { return i.decode ? i.decode().catch(diam) : 0; })).then(function () { window.print(); }); }
function cVerifikasi(k) {
  var V = [['STAF', 'Staf Keuangan (PUMK)'], ['BPP', 'Bendahara Pengeluaran Pembantu (BPP)'], ['BP', 'Bendahara Pengeluaran (BP)']];
  return '<div class="hal"><div class="kopc"><img src="logo.png" alt=""><div><span style="font-size:14pt">KEMENTERIAN PENDIDIKAN TINGGI, SAINS,<br>DAN TEKNOLOGI</span><br><b style="font-size:12pt">DIREKTORAT JENDERAL PENDIDIKAN TINGGI</b><br>Jalan Jenderal Sudirman, Senayan, Jakarta 10270<br>Telepon (021) 57946104, Pusat Panggilan ULT DIKTI 126<br>Laman www.kemdiktisaintek.go.id</div></div><h4>LEMBAR VERIFIKASI PEMBAYARAN PERJALANAN DINAS</h4><table class="polos" style="margin-bottom:14px">' + [['Nama Kegiatan', k.judul], ['Tanggal Kegiatan', rentang(k.mulai, k.selesai)], ['Tempat Kegiatan', k.tempat], ['Kode Output', k.output]].map(function (r) { return '<tr><td style="width:130px">' + r[0] + '</td><td style="width:10px">:</td><td>' + h(r[1]) + '</td></tr>'; }).join('') + '</table><table><tr><th style="width:36px">NO</th><th>URAIAN</th><th style="width:110px">CHECKLIST</th></tr>' + DOKUMEN.map(function (d, i) { var x = k.dokumen[i + 1] || {}; return '<tr><td style="text-align:center">' + (i + 1) + '.</td><td>' + h(d) + '</td><td style="text-align:center">' + (x.s === 'ada' ? '☑' : x.s === 'na' ? 'Tidak ada' : '☐') + '</td></tr>'; }).join('') + '</table><p style="margin:14px 0 6px">Telah diperiksa dan disetujui:</p><table><tr><th style="width:30px">NO</th><th style="width:24%">VERIFIKATOR</th><th style="width:20%">NAMA LENGKAP</th><th style="width:13%">TTD</th><th style="width:14%">TANGGAL</th><th>CATATAN</th></tr>' + V.map(function (v, i) { var x = k.verif[v[0]] || {}; return '<tr style="height:44px"><td>' + (i + 1) + '.</td><td>' + v[1] + '</td><td>' + h(x.nama) + '</td><td></td><td>' + (x.tgl ? tgl(x.tgl, 1) : '') + '</td><td>' + h(x.catatan) + '</td></tr>'; }).join('') + '</table></div>';
}
function n0(v) { return Number(v || 0).toLocaleString('id-ID'); }
function cRincian(k, p) {
  var t = Number(p.tiket), d = Number(p.darat), jml = t + d + Number(p.harian) + Number(p.inap), id = function (r) { return '<table class="polos">' + r.map(function (x) { return '<tr><td style="width:24px"></td><td style="width:190px">' + x[0] + '</td><td style="width:8px">:</td><td>' + h(x[1]) + '</td></tr>'; }).join('') + '</table>'; };
  return '<div class="hal kls"><div style="display:flex;gap:12px;font-size:8.5pt;font-weight:700"><img src="logo.png" alt="" style="width:46px;height:46px"><div style="flex:1.1">KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI<br>DIREKTORAT JENDERAL PENDIDIKAN TINGGI<br>DIREKTORAT PEMBELAJARAN DAN KEMAHASISWAAN</div><div style="flex:1;font-size:7.5pt">PERATURAN MENTERI KEUANGAN REPUBLIK INDONESIA NOMOR 113/PMK.05/2012 TENTANG PERJALANAN DINAS JABATAN DALAM NEGERI BAGI PEJABAT NEGARA, PEGAWAI NEGERI DAN PEGAWAI TIDAK TETAP</div></div><h4>RINCIAN BIAYA PERJALANAN DINAS</h4>Yang bertanda tangan di bawah ini :' + id([['Nama', p.nama], ['NIP / NPWP', p.nip], ['Jabatan', p.jabatan]]) + '<p>Berdasarkan Surat Perjalanan Dinas (SPD) Nomor ' + h(p.noSpd || '........................') + ' Tanggal ' + (p.tglSpd ? tgl(p.tglSpd) : '........................') + '<br>dengan ini saya menyatakan dengan sesungguhnya bahwa :</p><p>1. Biaya perjalanan dinas di bawah ini meliputi :</p><table style="margin:6px 0"><tr><th style="width:36px;background:none!important">No</th><th style="background:none!important">Uraian</th><th style="width:150px;background:none!important">Jumlah</th></tr>' + [['Tiket', t], ['Perjalanan Darat', d], ['Uang Harian / Uang Saku', p.harian], ['Penginapan', p.inap]].map(function (r, i) { return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>' + r[0] + '</td><td class="angka">Rp. ' + n0(r[1]) + '</td></tr>'; }).join('') + '<tr><td colspan="2" style="text-align:center"><b>Jumlah</b></td><td class="angka"><b>Rp. ' + n0(jml) + '</b></td></tr></table><p>2. Jumlah uang tersebut pada angka 1 di atas benar-benar dikeluarkan untuk pelaksanaan perjalanan dinas dimaksud dan apabila di kemudian hari terdapat kelebihan atas pembayaran, saya bersedia untuk menyetorkan kelebihan tersebut ke Kas Negara.</p><p>Demikian pernyataan ini saya buat dengan sebenarnya, untuk dipergunakan sebagaimana mestinya.</p><div class="ttd"><div>Mengetahui / Menyetujui :<br>Pejabat Pembuat Komitmen<br><br><br>' + h(k.ppk.nama || '') + '<br>NIP ' + h(k.ppk.nip || '') + '</div><div>Jakarta,<br>Pelaksana SPD,<br><br><br>' + h(p.nama) + '</div></div><div style="border-top:4px double #000;margin-top:10px"></div><h4>SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK</h4>Yang bertanda tangan di bawah ini :' + id([['Nama', p.nama], ['NIP / NIK / NPWP', p.nip], ['Jabatan', p.jabatan], ['Institusi / Lembaga', p.institusi]]) + '<p>Menyatakan dengan sesungguhnya bahwa :<br>1. Biaya transportasi yang digunakan untuk menghadiri kegiatan Direktorat Pembelajaran dan Kemahasiswaan, pada:</p>' + id([['Tanggal', rentang(k.mulai, k.selesai)], ['di', k.tempat], ['Tiket Rp.', n0(t)], ['Perjalanan Darat Rp.', n0(d)], ['Sejumlah Rp.', n0(t + d)]]) + '<p style="padding-left:28px">adalah yang sah dan benar.</p><p>2. Jika di kemudian hari ternyata biaya tersebut tidak benar, saya bersedia mengembalikan secara pribadi dan menyetorkan ke Kas Negara sebesar nilai yang dinyatakan tidak sah dan tidak berlaku.</p><p>Demikian pernyataan ini saya buat dengan sebenar-benarnya.</p><div class="ttd"><div></div><div>Jakarta,<br>Yang menyatakan<br><br><br>' + h(p.nama) + '</div></div></div>';
}
function cNominatif(k) {
  var U = ['tiket', 'darat', 'harian', 'inap', 'honor', 'pajak'], tot = {}, net = function (p) { return Number(p.tiket) + Number(p.darat) + Number(p.harian) + Number(p.inap) + Number(p.honor) - Number(p.pajak); }; U.forEach(function (c) { tot[c] = k.pelaksana.reduce(function (s, p) { return s + Number(p[c]); }, 0); });
  return '<div class="hal rapat"><h4>DAFTAR NOMINATIF PEMBAYARAN KEGIATAN</h4><table class="polos" style="margin-bottom:10px">' + [['Nama Kegiatan', k.judul], ['Tanggal', rentang(k.mulai, k.selesai)], ['Tempat', k.tempat], ['Kode Output', k.output], ['Sumber Dana', k.sumberDana]].map(function (r) { return '<tr><td style="width:100px">' + r[0] + '</td><td style="width:8px">:</td><td>' + h(r[1]) + '</td></tr>'; }).join('') + '</table><table><tr><th>No</th><th>Nama / NIP</th><th>Institusi</th><th>Tiket</th><th>Darat</th><th>Uang harian</th><th>Penginapan</th><th>Honor</th><th>Pajak</th><th>Diterima</th><th style="width:60px">TTD</th></tr>' + k.pelaksana.map(function (p, i) { return '<tr><td>' + (i + 1) + '</td><td>' + h(p.nama) + '<br>' + h(p.nip) + '</td><td>' + h(p.institusi) + '</td>' + U.map(function (c) { return '<td class="angka">' + n0(p[c]) + '</td>'; }).join('') + '<td class="angka"><b>' + n0(net(p)) + '</b></td><td></td></tr>'; }).join('') + '<tr><td colspan="3"><b>Jumlah</b></td>' + U.map(function (c) { return '<td class="angka"><b>' + n0(tot[c]) + '</b></td>'; }).join('') + '<td class="angka"><b>' + n0(k.pelaksana.reduce(function (s, p) { return s + net(p); }, 0)) + '</b></td><td></td></tr></table><div class="ttd" style="margin-top:20px"><div>Mengetahui,<br>Pejabat Pembuat Komitmen<br><br><br><br>' + h(k.ppk.nama || '') + '<br>NIP ' + h(k.ppk.nip || '') + '</div><div>Jakarta,<br>Bendahara Pengeluaran Pembantu<br><br><br><br>' + h((k.verif.BPP || {}).nama || '') + '<br>NIP ' + h((k.verif.BPP || {}).nip || '') + '</div></div></div>';
}

window.addEventListener('hashchange', jalan);
if (S.token) { isi.innerHTML = '<div class="muat">Memuat data…</div>'; muat().then(jalan).catch(function (e) { if (S.token) gagalMuat(e); else jalan(); }); } else jalan();
})();
