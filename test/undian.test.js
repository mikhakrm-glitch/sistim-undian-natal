// Uji logika undian: jalankan dengan `npm test`
const test = require('node:test');
const assert = require('node:assert');
const Undian = require('../app/shared/undian.js');

test('angkaAcak selalu dalam rentang', () => {
  for (let i = 0; i < 10000; i++) {
    const x = Undian.angkaAcak(7);
    assert.ok(x >= 0 && x < 7 && Number.isInteger(x));
  }
});

test('setiap nomor punya peluang yang sama (uji chi-kuadrat)', () => {
  const n = 10, percobaan = 200000;
  const hitung = new Array(n).fill(0);
  for (let i = 0; i < percobaan; i++) hitung[Undian.angkaAcak(n)]++;
  const harapan = percobaan / n;
  const chi2 = hitung.reduce((s, h) => s + (h - harapan) ** 2 / harapan, 0);
  // Nilai kritis chi-kuadrat df=9 pada p=0.001 adalah 27.88
  assert.ok(chi2 < 27.88, `chi2 terlalu besar: ${chi2.toFixed(2)} (${hitung.join(', ')})`);
});

test('bacaDaftar memahami rentang dan koma', () => {
  assert.deepStrictEqual([...Undian.bacaDaftar('5, 10-12; 3')].sort((a, b) => a - b), [3, 5, 10, 11, 12]);
  assert.strictEqual(Undian.bacaDaftar('').size, 0);
});

test('nomor yang dikeluarkan tidak pernah terpilih, tidak ada nomor kembar', () => {
  const keluar = new Set([1, 2, 3]);
  const menang = new Set();
  for (let i = 0; i < 7; i++) {
    const kumpulan = Undian.buatKumpulan(1, 10, [...keluar, ...menang]);
    const { nomor } = Undian.undi(kumpulan);
    assert.ok(!keluar.has(nomor) && !menang.has(nomor));
    menang.add(nomor);
  }
  assert.strictEqual(menang.size, 7);
  assert.throws(() => Undian.undi(Undian.buatKumpulan(1, 10, [...keluar, ...menang])));
});

test('format menambahkan nol di depan', () => {
  assert.strictEqual(Undian.format(7, 3), '007');
  assert.strictEqual(Undian.format(1234, 3), '1234');
});
