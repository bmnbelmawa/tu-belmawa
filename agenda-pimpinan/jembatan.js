/* Jembatan GitHub Pages ↔ Apps Script untuk Agenda Pimpinan (SIAP-DIR).
 * Meniru google.script.run sehingga Index/Tindaklanjut/Layar berjalan tanpa diubah: setiap panggilan
 * dikirim sebagai POST JSON ke /exec (doPost di Api.gs). Alamat /exec diambil dari config.js. */
(function () {
  var API = String(window.AGENDA_API || '').trim();
  // Hanya panggilan baca yang dicoba ulang otomatis bila jaringan putus.
  var BOLEH_ULANG = /^(get[A-Z]\w*|cekBentrok|infoReset)$/;
  // Panggilan yang membawa lampiran atau mengirim email/kalender diberi waktu lebih lama.
  var LAMA = /^(simpanSurat|simpanAgenda|simpanDisposisi|disposisiAgenda|kirimTL|aksiSistem|kirimPengingat|kirimInfoPenerima)$/;

  function kirim(fn, args) {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(API))
      return Promise.reject(new Error('Alamat server belum diatur. Isi AGENDA_API di agenda-pimpinan/config.js.'));
    var ctl = window.AbortController ? new AbortController() : null;
    var batas = ctl ? setTimeout(function () { ctl.abort(); }, LAMA.test(fn) ? 300000 : 90000) : null;
    return fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, args: args }), redirect: 'follow',
        credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error('Server tidak merespons (' + r.status + '). Coba lagi sebentar.');
        return r.text();
      }, function (e) {
        throw new Error(e && e.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi sebentar.'
          : 'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.');
      })
      .then(function (teks) {
        var j;
        try { j = JSON.parse(teks); } catch (e) {
          throw new Error('Respons server tidak valid. Pastikan deployment Apps Script diatur "Siapa saja" dan Api.gs sudah ditambahkan.');
        }
        if (!j || !j.ok) throw new Error((j && j.error) || 'Terjadi kesalahan.');
        return j.data;
      })
      .finally(function () { if (batas) clearTimeout(batas); });
  }
  function panggil(fn, args) {
    var p = kirim(fn, args);
    return BOLEH_ULANG.test(fn) ? p.catch(function (e) {
      if (!/terhubung|merespons|lama/.test(e.message)) throw e;
      return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return kirim(fn, args); });
    }) : p;
  }
  function runner(ok, gagal, obj) {
    return new Proxy({}, {
      get: function (_, nama) {
        if (nama === 'withSuccessHandler') return function (f) { return runner(f, gagal, obj); };
        if (nama === 'withFailureHandler') return function (f) { return runner(ok, f, obj); };
        if (nama === 'withUserObject') return function (o) { return runner(ok, gagal, o); };
        return function () {
          panggil(String(nama), Array.prototype.slice.call(arguments)).then(
            function (d) { if (ok) ok(d, obj); },
            function (e) { if (gagal) gagal(e, obj); else if (window.console) console.error(e); });
        };
      },
    });
  }
  window.google = window.google || {};
  window.google.script = { get run() { return runner(null, null); } };
})();
