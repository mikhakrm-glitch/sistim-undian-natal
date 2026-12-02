/* efek.js — salju, confetti, dan suara (tanpa file eksternal, jalan offline). */
(function () {
  'use strict';

  function kanvasPenuh(canvas) {
    var ctx = canvas.getContext('2d');
    function ukur() {
      var dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ukur();
    window.addEventListener('resize', ukur);
    return ctx;
  }

  function salju(canvas, jumlah) {
    var ctx = kanvasPenuh(canvas);
    var w = function () { return canvas.clientWidth; };
    var h = function () { return canvas.clientHeight; };
    var butir = [];
    for (var i = 0; i < (jumlah || 140); i++) {
      butir.push({ x: Math.random() * w(), y: Math.random() * h(), r: 1 + Math.random() * 3.2,
        v: 0.4 + Math.random() * 1.1, a: Math.random() * Math.PI * 2, o: 0.35 + Math.random() * 0.6 });
    }
    (function loop() {
      ctx.clearRect(0, 0, w(), h());
      for (var i = 0; i < butir.length; i++) {
        var b = butir[i];
        b.y += b.v; b.a += 0.01; b.x += Math.sin(b.a) * 0.5;
        if (b.y > h() + 5) { b.y = -5; b.x = Math.random() * w(); }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + b.o + ')';
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(loop);
    })();
  }

  var confettiCtx = null, confettiCanvas = null, potongan = [], berjalan = false;
  var WARNA = ['#ffd54a', '#e53935', '#43a047', '#ffffff', '#ff8a65', '#81d4fa'];
  function confetti(canvas) {
    if (!confettiCtx) { confettiCanvas = canvas; confettiCtx = kanvasPenuh(canvas); }
    var W = canvas.clientWidth, H = canvas.clientHeight;
    for (var i = 0; i < 260; i++) {
      var kiri = i % 2 === 0;
      potongan.push({ x: kiri ? 0 : W, y: H * 0.75, vx: (kiri ? 1 : -1) * (4 + Math.random() * 10),
        vy: -(8 + Math.random() * 14), w: 6 + Math.random() * 8, h: 8 + Math.random() * 10,
        rot: Math.random() * 6, vr: -0.2 + Math.random() * 0.4, c: WARNA[i % WARNA.length], t: 0 });
    }
    if (!berjalan) { berjalan = true; requestAnimationFrame(langkah); }
  }
  function langkah() {
    var ctx = confettiCtx, W = confettiCanvas.clientWidth, H = confettiCanvas.clientHeight;
    ctx.clearRect(0, 0, W, H);
    potongan = potongan.filter(function (p) { return p.y < H + 40 && p.t < 600; });
    potongan.forEach(function (p) {
      p.t++; p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.t / 8)));
      ctx.restore();
    });
    if (potongan.length) requestAnimationFrame(langkah); else berjalan = false;
  }

  var audio = null, suaraAktif = true;
  function ac() {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }
  function nada(frek, mulai, lama, tipe, vol) {
    var a = ac(); if (!a || !suaraAktif) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = tipe || 'square'; o.frequency.value = frek;
    var t = a.currentTime + (mulai || 0);
    g.gain.setValueAtTime(vol || 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + lama + 0.02);
  }
  var Suara = {
    tik: function () { nada(1200 + Math.random() * 300, 0, 0.04, 'square', 0.03); },
    stop: function () { nada(660, 0, 0.15, 'triangle', 0.12); },
    fanfare: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { nada(f, i * 0.12, 0.35, 'triangle', 0.14); });
      [784, 1047].forEach(function (f) { nada(f, 0.55, 0.9, 'triangle', 0.12); });
    },
    set aktif(v) { suaraAktif = !!v; },
    get aktif() { return suaraAktif; },
    bangunkan: ac
  };

  window.Efek = { salju: salju, confetti: confetti, Suara: Suara };
})();
