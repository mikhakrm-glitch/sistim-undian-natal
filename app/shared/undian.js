/*
 * undian.js — SELURUH logika pengacakan ada di file ini.
 *
 * File yang sama persis dipakai oleh:
 *   - aplikasi di laptop panitia (Electron), dan
 *   - halaman demo jemaat di GitHub Pages.
 *
 * Prinsip keadilan:
 *   1. Angka acak diambil dari crypto.getRandomValues() — generator acak
 *      kriptografis bawaan sistem operasi, BUKAN Math.random().
 *   2. "Rejection sampling" dipakai agar setiap nomor punya peluang yang
 *      PERSIS sama (tanpa bias modulo).
 *   3. Nomor yang sudah menang / dikecualikan dikeluarkan dari kumpulan,
 *      sehingga tidak mungkin terpilih dua kali.
 *   4. Tidak ada daftar pemenang yang disiapkan sebelumnya; nomor baru
 *      ditentukan pada saat tombol "Undi" ditekan.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Undian = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var cryptoObj = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Perangkat ini tidak mendukung crypto.getRandomValues');
  }

  var BATAS = 4294967296; // 2^32

  /** Angka bulat acak seragam dalam rentang 0 .. n-1. */
  function angkaAcak(n) {
    if (!Number.isInteger(n) || n < 1 || n > BATAS) {
      throw new Error('Ukuran kumpulan tidak valid: ' + n);
    }
    // Buang nilai di atas kelipatan n terbesar agar tidak ada nomor yang lebih sering keluar.
    var batasTerima = BATAS - (BATAS % n);
    var buf = new Uint32Array(1);
    var x;
    do {
      cryptoObj.getRandomValues(buf);
      x = buf[0];
    } while (x >= batasTerima);
    return x % n;
  }

  /** Ubah teks "5, 10-15, 20" menjadi Set angka {5,10,11,12,13,14,15,20}. */
  function bacaDaftar(teks) {
    var hasil = new Set();
    String(teks || '')
      .split(/[\s,;]+/)
      .filter(Boolean)
      .forEach(function (bagian) {
        var m = bagian.match(/^(\d+)(?:-(\d+))?$/);
        if (!m) return;
        var a = parseInt(m[1], 10);
        var b = m[2] ? parseInt(m[2], 10) : a;
        if (b < a) { var t = a; a = b; b = t; }
        if (b - a > 100000) return;
        for (var i = a; i <= b; i++) hasil.add(i);
      });
    return hasil;
  }

  /**
   * Susun kumpulan nomor yang masih boleh diundi.
   * @param {number} mulai   nomor kupon pertama
   * @param {number} akhir   nomor kupon terakhir
   * @param {Iterable<number>} keluarkan  nomor yang tidak boleh ikut (sudah menang, dikecualikan, dll.)
   */
  function buatKumpulan(mulai, akhir, keluarkan) {
    mulai = parseInt(mulai, 10);
    akhir = parseInt(akhir, 10);
    if (!Number.isInteger(mulai) || !Number.isInteger(akhir) || akhir < mulai) return [];
    if (akhir - mulai > 1000000) throw new Error('Rentang nomor terlalu besar');
    var buang = new Set(keluarkan || []);
    var kumpulan = [];
    for (var i = mulai; i <= akhir; i++) if (!buang.has(i)) kumpulan.push(i);
    return kumpulan;
  }

  /** Ambil satu nomor pemenang secara acak dari kumpulan. */
  function undi(kumpulan) {
    if (!kumpulan || kumpulan.length === 0) throw new Error('Tidak ada nomor tersisa untuk diundi');
    var indeks = angkaAcak(kumpulan.length);
    return { nomor: kumpulan[indeks], indeks: indeks, ukuranKumpulan: kumpulan.length };
  }

  /** Tampilkan nomor dengan nol di depan, misal 7 -> "007". */
  function format(nomor, digit) {
    var s = String(nomor);
    while (s.length < (digit || 0)) s = '0' + s;
    return s;
  }

  return {
    angkaAcak: angkaAcak,
    bacaDaftar: bacaDaftar,
    buatKumpulan: buatKumpulan,
    undi: undi,
    format: format
  };
});
