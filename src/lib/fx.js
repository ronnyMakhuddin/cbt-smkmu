// Efek gaya anime (Sakuga VFX) untuk momen penting aplikasi.
// Inti efek dimuat dari /sakuga-core.js (script biasa di index.html). Semua fungsi di sini aman dipanggil
// walau inti belum termuat, dan otomatis tidak menggambar apa pun bila pengguna memilih "kurangi animasi".
// Aturan: kontrol tetap polos saat diam; efek hanya menghias perubahan yang sudah terjadi.

const F = () => window.SakugaFX;

/** Samakan palet efek dengan warna clay dari logo sekolah (oranye, hijau, merah, abu, hitam). */
export function applyTheme() {
  const f = F();
  if (!f) return;
  Object.assign(f.P, {
    fill: '#ffffff',
    shade: '#f9cfa6', // bayangan oranye muda
    line: '#24262a', // garis hitam arang
    accent: '#0fa356', // aksen hijau
    ink: '#24262a',
    sfx: ['#24262a', '#ffffff'],
  });
  const r = document.documentElement.style;
  r.setProperty('--sk-ink', '#24262a');
  r.setProperty('--sk-acc', '#0fa356');
  r.setProperty('--sk-soft', '#f9cfa6');
}

const point = (el, fx = 0.5, fy = 0.5) => (el && F() ? F().at(el, fx, fy) : null);

/* ---------- Tekan tombol: squash saat ditekan, memantul saat dilepas (pegas, bukan easing) ---------- */
const pressing = new WeakMap();
function pressSpring(el) {
  const f = F();
  if (!f || f.calm) return null;
  let st = pressing.get(el);
  if (st) return st;
  st = { y: new f.Spring(1, 560, 15), raf: 0 };
  const run = (t0) => {
    let last = t0;
    const loop = (t) => {
      const dt = Math.min(0.034, (t - last) / 1000); last = t;
      const y = st.y.step(dt);
      const still = Math.abs(y - 1) < 0.002 && Math.abs(st.y.v) < 0.02 && st.y.to === 1;
      // squash menjaga volume: makin pendek, makin lebar
      el.style.transform = still ? '' : `scale(${(1 + (1 - y) * 0.6).toFixed(4)}, ${y.toFixed(4)})`;
      st.raf = still ? 0 : requestAnimationFrame(loop);
    };
    st.raf = requestAnimationFrame(loop);
  };
  st.kick = () => { if (!st.raf) run(performance.now()); };
  pressing.set(el, st);
  return st;
}

/** Pasang sekali di root aplikasi: semua .btn mendapat tekan-pegas + sedikit wedge saat diklik. */
export function installButtonFx() {
  const target = (e) => e.target.closest?.('.btn, .num, .opt, .kat-pick');
  document.addEventListener('pointerdown', (e) => {
    const el = target(e);
    if (!el || el.disabled) return;
    const st = pressSpring(el);
    if (!st) return;
    st.y.to = el.classList.contains('opt') ? 0.96 : 0.84;
    st.kick();
  }, true);
  const release = (e) => {
    const el = target(e);
    const st = el && pressing.get(el);
    if (st) { st.y.to = 1; st.kick(); }
  };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => document.addEventListener(ev, release, true));
  document.addEventListener('click', (e) => {
    const t = e.target;
    // pilihan jawaban ujian: efek kecil pada kotak hurufnya
    const opt = t.closest?.('.opt');
    if (opt) return choose(opt.querySelector('.opt-key') || opt);
    const kat = t.closest?.('.kat-pick');
    if (kat) return choose(kat);
    const el = t.closest?.('.btn, .num');
    if (!el || el.disabled) return;
    // tombol dengan data-fx: momen khusus
    const kind = el.dataset.fx;
    if (kind === 'waver') return waver(el);
    if (kind === 'next' || kind === 'prev') return swish(document.querySelector('.exam-body .clay') || el, kind === 'next' ? 1 : -1);
    if (el.closest('.exam')) return;
    // tombol biasa: tiga wedge kecil di pojok, tenang (seperti varian sekunder)
    const f = F(); const c = point(el, 1, 0);
    if (f && c) f.ticks(c.x - 4, c.y + 4, { n: 3, r: 10, len: 8, dir: -0.8, life: 0.35 });
  }, true); // fase capture: baca data-fx sebelum React merender ulang tombolnya
}

/* ---------- Momen-momen besar ---------- */

/** Login berhasil / ujian dimulai: ledakan di belakang tombol + "ドン". */
export function impact(el, word = 'don') {
  const f = F(); const c = point(el);
  if (!f || !c) return;
  f.burst(c.x, c.y, { r: Math.min(90, c.w * 0.45 + 30), life: 0.36 });
  f.ticks(c.x, c.y - c.h / 2, { dir: -Math.PI / 2, n: 7, r: c.h / 2 + 14, len: 16, fan: 0.55, life: 0.5 });
  f.later(110, () => { f.puff(c.x - c.w / 2 - 6, c.y + 6, { n: 3, size: 9, vx: -18 }); f.puff(c.x + c.w / 2 + 6, c.y + 6, { n: 3, size: 9, vx: 18 }); });
  if (word) f.sfx(word, c.x + Math.min(120, c.w * 0.3), c.y - c.h / 2 - 46, { size: 92 });
}

/** Baru login: dampak di belakang logo pada kartu sapaan, kata di sisi kanan kartu (tidak menutupi nama). */
export function welcome(card) {
  const f = F(); const logo = card?.querySelector('.brand-logo, img') || card; const c = point(logo); const k = point(card, 1, 0.5);
  if (!f || !c || !k) return;
  // ledakan kecil di belakang logo, menyembur ke kiri-atas (menjauhi teks sapaan)
  f.burst(c.x, c.y, { r: c.w * 0.36 + 12, life: 0.32 });
  f.ticks(c.x, c.y, { dir: -2.3, n: 4, r: c.w / 2 + 8, len: 12, fan: 0.5, life: 0.45 });
  f.later(110, () => f.puff(c.x - c.w / 2 - 6, c.y + 12, { n: 3, size: 7, vx: -16 }));
  if (k.x - c.x > 520) f.sfx('don', k.x - 250, k.y, { size: 78 });
}

/** Memilih jawaban: bunyi kecil di kotak huruf opsi, tanpa kata (tidak mengganggu konsentrasi). */
export function choose(el) {
  const f = F(); const c = point(el);
  if (!f || !c) return;
  f.ticks(c.x + c.w / 2 - 2, c.y - c.h / 2 + 2, { n: 3, r: 9, len: 7, dir: -0.8, life: 0.3 });
  f.ring(c.x, c.y, { rx: c.w * 0.7, ry: c.h * 0.7, life: 0.28, w: 3 });
}

/** Ragu-ragu ditandai: tanda goyang. */
export function waver(el) {
  const f = F(); const c = point(el, 1, 0.5);
  if (!f || !c) return;
  f.wob(c.x + 8, c.y, { dir: 1, r: 14, life: 0.45 });
}

/** Pindah soal: garis kecepatan dari arah datangnya soal. */
export function swish(el, dir = 1) {
  // garis menyusul dari tepi kartu soal ke arah datangnya, di pita atas kartu (bukan di atas teks soal)
  const f = F(); const c = point(el, dir > 0 ? 0 : 1, 0);
  if (!f || !c) return;
  f.lines(c.x + dir * 130, c.y + 13, { n: 6, dir: dir > 0 ? Math.PI : 0, len: 64, spread: 6, life: 0.3 });
}

/* Efek yang harus tampil di halaman berikutnya (setelah navigasi): antre lalu dimainkan saat halaman itu siap. */
export function queueFx(name) { try { sessionStorage.setItem('fx-next', name); } catch { /* abaikan */ } }
export function takeFx(name) {
  try { if (sessionStorage.getItem('fx-next') !== name) return false; sessionStorage.removeItem('fx-next'); return true; } catch { return false; }
}

/** Jawaban dikumpulkan: dampak besar + kristal + cincin asap + "ドン", lalu kilau pada nilai. */
export function finale(el, valueEl) {
  const f = F(); const c = point(el);
  if (!f || !c) return;
  // ledakan di belakang ikon centang, kata di kanan atas supaya judul "Ujian Selesai" tetap terbaca
  f.burst(c.x, c.y, { r: Math.max(56, c.w * 0.62), spikes: 13, life: 0.38 });
  f.shards(c.x, c.y, { n: 8, speed: 220, size: 6, life: 0.8 });
  f.sfx('don', Math.min(c.x + c.w / 2 + 96, window.innerWidth - 70), c.y - 20, { size: 104 });
  f.later(160, () => { f.donut(c.x - c.w / 2 - 20, c.y + 16, { r: 16, vx: -30 }); f.donut(c.x + c.w / 2 + 20, c.y + 16, { r: 16, vx: 30 }); });
  const v = point(valueEl);
  if (v) f.later(420, () => { f.kira(v.x + v.w / 2, v.y - v.h / 2, { r: 12 }); f.kira(v.x - v.w / 2, v.y + v.h / 3, { r: 8 }); });
}

/** Peringatan pelanggaran: "ゴゴゴゴ" bergemuruh + garis tegang. */
export function rumble(el) {
  const f = F(); const c = point(el, 0.5, 0);
  if (!f || !c) return;
  f.sfx('gogo', c.x, c.y - 10, { size: 110, ...f.hollow() });
  f.lines(c.x - c.w / 2, c.y + 40, { n: 6, dir: Math.PI, len: 50, spread: 40, life: 0.35 });
  f.lines(c.x + c.w / 2, c.y + 40, { n: 6, dir: 0, len: 50, spread: 40, life: 0.35 });
}

/** Notifikasi sukses: kilau kecil; gagal: goyangan. */
export function toastFx(el, ok) {
  const f = F(); const c = point(el, 0, 0.5);
  if (!f || !c) return;
  if (ok) f.kira(c.x + 10, c.y - c.h / 2, { r: 9 });
  else f.wob(c.x + 4, c.y, { dir: -1, r: 13 });
}

/** Simpan data berhasil: "ポン" kecil + asap. */
export function saved(el) {
  const f = F(); const c = point(el);
  if (!f || !c) return;
  f.puff(c.x + c.w / 2 + 6, c.y - 4, { n: 3, size: 9, vx: 16, vy: -14 });
  f.sfx('pon', c.x + c.w / 2 + 20, c.y - c.h / 2 - 34, { size: 70, ...f.hollow() });
}
