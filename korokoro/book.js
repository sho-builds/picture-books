// 絵本の本体。1枚のcanvasに、絵・ボール・動物・文字を重ねて描く
// 絵は scenes.json の順。t=たて長（スマホ・たてのiPad）、w=よこ長。
{
const K = s => ({ k: s }), BR = { br: 1 };      // K: ころがる言葉
// text: ひらいたとき / hit: 動物を見つけたとき / sfx: 動物の声
const PAGES = [
  { bg: '#9fd6e0' },
  { ink: '#4a2f22', acc: '#d0202a', halo: '#ffffff9c', w: [['あかい ボールが ', K('ころころ ころころ。')], ['どこ いくの？']], t: [['あかい ボールが'], [K('ころころ ころころ。')], ['どこ いくの？']], hit: 'うさぎさん、みーつけた！', sfx: 'ぴょーん！', voice: 'rabbit', roll: 'koro' },
  { ink: '#fff6df', acc: '#ffd9a0', halo: '#0f3324a0', w: [['もりの なかを ', K('ころころ ころころ。')], ['どこ いくの？']], t: [['もりの なかを'], [K('ころころ ころころ。')], ['どこ いくの？']], hit: 'くまさん、みーつけた！', sfx: 'ばあ！', voice: 'bear', roll: 'koro' },
  { ink: '#234a5c', acc: '#1c7fb4', halo: '#ffffff9c', w: [['かわを ', K('ぷかぷか ぷかぷか。')], ['どこ いくの？']], t: [['かわを'], [K('ぷかぷか ぷかぷか。')], ['どこ いくの？']], hit: 'かえるさん、みーつけた！', sfx: 'けろ けろ！', voice: 'frog', roll: 'puka' },
  { ink: '#4a2f22', acc: '#d0202a', halo: '#ffffff9c', w: [['トマトばたけを ', K('ころころ ころころ。')], ['どこ いくの？']], t: [['トマトばたけを'], [K('ころころ ころころ。')], ['どこ いくの？']], hit: 'ひよこさん、みーつけた！', sfx: 'ぴよ ぴよ！', voice: 'chick', roll: 'koro' },
  { ink: '#5a3320', acc: '#d0202a', halo: '#fff6e0a0', w: [['きいろい のはらを ', K('ころころ ころころ。')], ['どこ いくの？']], t: [['きいろい のはらを'], [K('ころころ ころころ。')], ['どこ いくの？']], hit: 'ぞうさん、みーつけた！', sfx: 'ぱおーん！', voice: 'elephant', roll: 'koro' },
  { ink: '#5b2745', acc: '#c4152a', halo: '#fff0dc90', w: [[K('ころころ ころころ'), ' ころん。'], ['みんな ここに いたね！']], t: [[K('ころころ ころころ')], ['ころん。'], ['みんな ここに いたね！']], hit: 'みんなで いっしょに', sfx: 'ぽーん！', voice: 'pon', roll: 'koro', jump: true },
  { ink: '#fff3d2', halo: '#1b2550a0', w: [['ボールも おやすみ。']], t: [['ボールも'], ['おやすみ。']], fin: 'おしまい', voice: 'night' },
];
const $ = i => document.getElementById(i), cv = $('c'), cx = cv.getContext('2d'), book = $('book'), N = PAGES.length;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => 1 - (1 - t) ** 3, back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
let META, vw = 0, vh = 0, dpr = 1, ori = 't', cur = 0, st = null, flip = null, puffs = [], dirty = true, ready = false;

// ---------- 読みこみ ----------
const store = new Map();
function load(p, o) {
  if (p < 0 || p >= N) return null;
  const key = p + o; if (store.has(key)) return store.get(key);
  const m = META[key], e = { key, m, ok: false, sheet: [], last: {} };
  const part = i => (e.sheet[i] = { im: null, ok: false, busy: false }, mend(e, i));
  e.p = Promise.all([pic(`art/${key}.webp`, i => draws(i, 0, 0, m.size[0], m.size[1])), ...Array.from({ length: m.sheet || 0 }, (_, i) => part(i))]).then(([a]) => { e.img = a; e.ok = true; dirty = true; return e; }, err => { store.delete(key); console.warn('load', err.message); throw err; });
  e.p.catch(() => {}); store.set(key, e); return e;
}
// 絵を1枚読む。読めない・描けないときは、少し待ってやり直す
async function pic(src, good, n = 4) {
  for (let k = 0; ; k++) {
    try {
      const i = new Image(); i.decoding = 'sync'; await new Promise((res, rej) => { i.onload = res; i.onerror = () => rej(new Error(src)); i.src = src; });
      if (i.decode) await i.decode().catch(() => {}); if (good(i)) return i; throw new Error('draw ' + src);
    } catch (err) { if (k + 1 >= n) throw err; await new Promise(r => setTimeout(r, 400 * 2 ** k)); }
  }
}
// ほんとうに描けるか、小さく描いて確かめる（端末のメモリが足りないと、エラーなしで何も描かれないことがある）
const tiny = document.createElement('canvas'); tiny.width = tiny.height = 8; const tg = tiny.getContext('2d', { willReadFrequently: true });
function draws(im, x, y, w, h) { if (!tg) return true; try { tg.clearRect(0, 0, 8, 8); tg.drawImage(im, x, y, w, h, 0, 0, 8, 8); const d = tg.getImageData(0, 0, 8, 8).data; for (let i = 3; i < 256; i += 4) if (d[i] > 8) return true; return false; } catch (err) { return err.name === 'SecurityError'; } }
const usable = (e, f, im) => draws(im, f[4], f[5], f[6], f[7]);
// コマの一覧 i を読む（描けなくなったときの読み直しにも使う）
function mend(e, i) {
  const q = e.sheet[i], f = [...e.m.b, ...e.m.a].find(f => f && f[8] === i); if (q.busy) return null; q.busy = true; q.ok = false;
  return pic(`art/${e.key}s${i}.webp`, im => usable(e, f, im)).then(im => { q.im = im; q.ok = true; dirty = true; }, err => { console.warn('sheet', err.message); setTimeout(() => { q.busy = false; if (store.get(e.key) === e) mend(e, i); }, 4000); return 'later'; }).then(v => { if (v !== 'later') q.busy = false; });
}
function keep() { for (const [k] of store) { const p = parseInt(k), o = k.slice(-1); if (o !== ori || Math.abs(p - cur) > 1) store.delete(k); } load(cur + 1, ori)?.p.then(ahead, () => {}); load(cur - 1, ori); }
// もう1つ先のページは、受けとっておくだけ（まだ広げない）
let far = {}; function ahead() { const k = cur + 2 + ori, m = META[k]; if (m && far.k !== k) far = { k, l: ['', ...Array.from({ length: m.sheet || 0 }, (_, i) => 's' + i)].map(x => { const i = new Image(); i.src = `art/${k}${x}.webp`; return i; }) }; }

// ---------- 画面の大きさと絵の置き方 ----------
function size() {
  const r = book.getBoundingClientRect(); vw = Math.max(1, r.width); vh = Math.max(1, r.height); dpr = Math.min(2.5, window.devicePixelRatio || 1); if (vw * vh * dpr * dpr > 5.2e6) dpr = Math.sqrt(5.2e6 / (vw * vh));
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); const o = vw / vh < 1.05 ? 't' : 'w'; const ch = o !== ori; ori = o; dirty = true; return ch;
}
function fit(m) { const [W, H] = m.size, s = Math.max(vw / W, vh / H); return { s, x: (vw - W * s) * .5, y: (vh - H * s) * (!m.top0 ? (ori === 't' ? .62 : .55) : .15) }; }

// ---------- 1ページの状態 ----------
function enter(p, quiet) {
  const e = load(p, ori); e.last = {}; st = { p, e, t: 0, b: quiet ? 1e9 : -.15, a: -1, found: false, want: false, hint: 0, idle: 0, k: 0, tx: quiet ? 1e9 : 0, hx: 0 };
  $('prev').hidden = p === 0; const end = p === N - 1; shelfButton(p === 0, end); $('fw').toggleAttribute('hidden', end); $('re').toggleAttribute('hidden', !end); $('next').setAttribute('aria-label', end ? 'さいしょから よむ' : 'つぎの ページ'); $('dots').firstElementChild.style.left = p / (N - 1) * 100 + '%'; $('dots').firstElementChild.style.transform = `rotate(${p * 200}deg)`;
  $('say').textContent = p ? PAGES[p].w.map(l => l.map(s => s.k || s).join('')).join(' ') + (PAGES[p].fin ? ' ' + PAGES[p].fin : '') : 'ころころ どこいくの？'; if (PAGES[p].voice === 'night' && !quiet) Snd.play('night'); dirty = true;
}
const FPS = 20, bFrames = m => m.b ? m.b.length : 0, bDone = (s, m) => !bFrames(m) || s.b * FPS >= bFrames(m) - 1;
function aIndex(s, m) {   // 動物のコマ番号（-1: かくれている）
  if (!m.a) return -1; const n = m.a.length;
  if (s.a >= 0) {
    if (PAGES[s.p].jump) { const L = [[.72, n], [.56, Math.round(n * .62)], [.40, Math.round(n * .3)]]; let t = s.a; for (const [d, h] of L) { if (t < d) { const u = t / d, q = 4 * u * (1 - u), i = Math.round(Math.asin(clamp(q * m.top(h, n))) / (Math.PI / 2) * n) - 1; return i; } t -= d; } return -1; }
    return Math.min(n - 1, Math.floor(s.a * 16));
  }
  if (s.found) return PAGES[s.p].jump ? -1 : n - 1;
  if (s.hint > 0) return [-1, 0, 1, 1, 0, -1, 0, 1, 1, 0][Math.floor((1 - s.hint) * 9.99)]; return -1;
}
function blit(g, e, t, i, F) {
  const L = e.m[t], can = j => { const f = L[j], q = f && e.sheet[f[8]]; if (!q || !q.ok) return null; if (e.last[t] !== f[8]) { e.last[t] = f[8]; if (!usable(e, f, q.im)) { mend(e, f[8]); return null; } } return f; };
  let f = can(i); for (let d = 1; !f && d < L.length; d++) f = can(i + d) || can(i - d);
  if (f) { const [x, y, w, h, sx, sy, sw, sh, c] = f; try { g.drawImage(e.sheet[c].im, sx, sy, sw, sh, F.x + x * F.s, F.y + y * F.s, w * F.s, h * F.s); } catch (err) { console.warn(err); mend(e, c); } }
}
function paint(g, s, o = {}) {
  const P = PAGES[s.p], e = s.e; if (!e || !e.ok) { g.fillStyle = '#cfe9ea'; g.fillRect(0, 0, vw, vh); return; }
  const m = e.m, F = fit(m); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(e.img, F.x, F.y, m.size[0] * F.s, m.size[1] * F.s);
  if (o.bare) return;
  if (m.b) { const i = Math.min(m.b.length - 1, Math.floor(s.b * FPS)); if (i >= 0 && m.b[i]) blit(g, e, 'b', i, F); }
  const ai = aIndex(s, m); if (ai >= 0) blit(g, e, 'a', ai, F);
  if (s.p) words(g, s, P, F);
}

// ---------- 文字 ----------
function words(g, s, P, F) {
  const t = ori === 't', fs = t ? Math.min(vw / 10.6, vh / 17.5) : Math.min(vw / 24, vh / 12.5), lh = fs * 1.62; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const put = (ch, x, y, z, rot, al, dy = 0, col = P.ink) => { g.save(); g.globalAlpha = al; g.translate(x, y + dy); g.rotate(rot); g.font = `900 ${z}px Maru,"Hiragino Maru Gothic ProN",sans-serif`; g.strokeStyle = P.halo; g.lineWidth = z * .22; g.strokeText(ch, 0, 0); g.fillStyle = col; g.fillText(ch, 0, 0); g.restore(); };
  const line = (L, y, t0, out) => {     // 1字ずつ置く
    const it = []; let W = 0;
    for (const q of L) { const roll = !!q.k, z = fs * (roll ? 1.16 : 1); g.font = `900 ${z}px Maru,"Hiragino Maru Gothic ProN",sans-serif`; for (const ch of q.k || q) { const f = g.measureText(ch).width, w = ch === ' ' ? z * .42 : f * (/[。、！？]/.test(ch) ? .74 : 1); it.push({ ch, w, z, roll, off: /[。、]/.test(ch) ? (f - w) / 2 : 0 }); W += w; } }
    const mx = vw - (t ? 28 : 150), k = W > mx ? mx / W : 1; let x = (vw - W * k) / 2, i = 0; g.textAlign = 'center';
    for (const c of it) { const w = c.w * k; if (c.ch !== ' ') { const u = clamp((s.tx - t0 - i * .045) / .45), a = u * (1 - out); if (a > 0) { const wob = c.roll ? (i % 2 ? .16 : -.16) : 0, r = c.roll && !calm ? wob - (1 - ease(u)) * 4.2 : wob; put(c.ch, x + w / 2 + c.off * k - (c.roll && !calm ? (1 - ease(u)) * fs * 1.6 : 0), y + (c.roll ? (i % 2 ? -.05 : .05) * fs : 0), c.z * k, r, a, (1 - ease(u)) * (c.roll ? 0 : fs * .35), c.roll ? P.acc : P.ink); } i++; } x += w; }
    return i * .045;
  };
  const L = P[ori], out = P.hit ? clamp(s.hx * 4) : 0; let y = t ? Math.max(vh * .085, 46) + fs * .6 : Math.max(vh * .05, 20) + fs * .7, t0 = .1; const y0 = y;
  if (out < 1) for (const l of L) { t0 += line(l, y, t0, out) + .12; y += lh; }
  if (P.fin) { const v = clamp((s.tx - 1.3) / 1.2), z = fs * 1.15; g.textAlign = 'center'; if (v > 0) [...P.fin].forEach((c, i) => put(c, vw / 2 + (i - (P.fin.length - 1) / 2) * z * 1.12, vh * (t ? .775 : .80), z, 0, ease(clamp(v * 1.6 - i * .15)))); }
  if (P.hit && s.hx > 0) {
    const u = s.hx - .15; g.textAlign = 'center'; const T = P.hit, z = fs * 1.06; g.font = `900 ${z}px Maru,"Hiragino Maru Gothic ProN",sans-serif`; const rows = t ? T.replace('、', '、\n').replace(/ (?=いっしょ)/, '\n').split('\n') : [T]; let yy = y0 + (t ? lh * .15 : lh * .3), j = 0;
    for (const r of rows) { const ws = [...r].map(c => c === ' ' ? z * .4 : g.measureText(c).width * (/[。、！？]/.test(c) ? .74 : 1)); let W = ws.reduce((a, b) => a + b, 0), x = (vw - W) / 2; [...r].forEach((c, i) => { const v = clamp((u - j * .035) / .4); if (v > 0 && c !== ' ') put(c, x + ws[i] / 2 + (c === '、' ? ws[i] * .17 : 0), yy, z * Math.max(.01, calm ? 1 : back(v)), 0, clamp(v * 3)); x += ws[i]; j++; }); yy += lh; }
    // 動物の声: 動物の上に、弓なりに大きく
    const m = s.e.m, q = m.say || [0, 0]; const v = clamp((s.hx - .30) / .5); if (v > 0) { const Z = fs * (t ? 1.45 : 1.7), X = F.x + q[0] * F.s, Y = F.y + q[1] * F.s; g.font = `900 ${Z}px Maru,"Hiragino Maru Gothic ProN",sans-serif`; const cs = [...P.sfx], ws = cs.map(c => c === ' ' ? Z * .3 : g.measureText(c).width * (/[！]/.test(c) ? .7 : .95)), W = ws.reduce((a, b) => a + b, 0); let x = clamp(X - W / 2, 14, vw - W - 14); const mid = x + W / 2;
      cs.forEach((c, i) => { const xc = x + ws[i] / 2, d = (xc - mid) / W; x += ws[i]; if (c === ' ') return; const vv = clamp((s.hx - .30 - i * .06) / .4); if (vv <= 0) return; const zz = Z * Math.max(.01, calm ? 1 : back(vv)); g.save(); g.translate(xc, Y + d * d * Z * 1.5 + (calm ? 0 : Math.sin(s.hx * 5 + i * .9) * Z * .05 * clamp((8 - s.hx) / 3))); g.rotate(d * .5); g.font = `900 ${zz}px Maru,"Hiragino Maru Gothic ProN",sans-serif`; g.globalAlpha = clamp(vv * 3); g.strokeStyle = '#fffaf0'; g.lineWidth = zz * .3; g.strokeText(c, 0, 0); g.fillStyle = m.ink || '#e0602c'; g.fillText(c, 0, 0); g.restore(); }); }
  }
}

// ---------- ページをめくる ----------
const copy = [0, 1].map(() => document.createElement('canvas'));
function snap(n, s, bare) { const c = copy[n]; c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); paint(g, s, { bare }); return c; }
function startFlip(dir, to = cur + dir) {
  if (flip || to < 0 || to >= N) return false; const e = load(to, ori); if (!e.ok) { e.p.then(() => { dirty = true; }, () => {}); return false; }
  const other = { p: to, e, b: -1, a: -1, found: false, hint: 0, tx: -1, hx: 0 }; let A, B;
  try { A = dir > 0 ? snap(0, st) : snap(0, other, true); B = dir > 0 ? snap(1, other, true) : snap(1, st); } catch (err) { console.warn(err); pt = null; land({ to }); return false; }   // 写せなければ、めくる動きなしで進む
  flip = { dir, to, A, B, q: dir > 0 ? 0 : 1, drag: true }; return true;
}
function land(f) { cur = f.to; enter(cur, false); keep(); }
function endFlip(go) { if (!flip) return; flip.drag = false; flip.go = go; flip.v = 0; if (go) Snd.play('page'); }
function drawFlip(g) {
  const { A, B, q } = flip, r = Math.min(vw, vh) * .11, phi = -.22 * (1 - q) , nx = Math.cos(phi), ny = Math.sin(phi), D = vw + vh, img = (im, a = 1) => { g.globalAlpha = a; g.drawImage(im, 0, 0, vw, vh); g.globalAlpha = 1; };
  const umax = vw * nx + Math.max(0, vh * ny), umin = Math.min(0, vh * ny), c = umax + r * .1 - q * (umax - umin + r * 1.2) * 1.02 - q * vw * .06, half = (u0, u1) => { g.beginPath(); const p = (u, v) => [u * nx - v * ny, u * ny + v * nx]; g.moveTo(...p(u0, -D)); g.lineTo(...p(u1, -D)); g.lineTo(...p(u1, D)); g.lineTo(...p(u0, D)); g.closePath(); g.clip(); }, grad = (u0, u1, st) => { const G = g.createLinearGradient(u0 * nx, u0 * ny, u1 * nx, u1 * ny); st.forEach(([o, c]) => G.addColorStop(o, c)); return G; }, page = () => { g.beginPath(); g.rect(0, 0, vw, vh); };
  img(B); g.save(); half(c, c + r * 4.2); g.fillStyle = grad(c, c + r * 4.2, [[0, '#2a180c70'], [.25, '#2a180c48'], [1, '#2a180c00']]); g.fillRect(0, 0, vw, vh); g.restore();
  g.save(); half(-D, c); img(A); g.fillStyle = grad(c - r * .6, c, [[0, '#2a180c00'], [1, '#2a180c18']]); g.fillRect(0, 0, vw, vh); g.restore();
  // 裏がえった平らなところ
  const refl = u0 => g.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * u0 * nx, 2 * u0 * ny);
  g.save(); half(-D, c + .5); g.save(); refl(c + Math.PI * r / 2); page(); g.shadowColor = '#2a180c60'; g.shadowBlur = 34 * dpr; g.fillStyle = '#fffaf0'; g.fill(); g.shadowColor = 'transparent'; g.clip(); img(A, .13); g.restore(); g.save(); g.beginPath(); refl(c + Math.PI * r / 2); g.rect(0, 0, vw, vh); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clip(); g.fillStyle = grad(c - r * 3.4, c, [[0, '#4a2f2200'], [.55, '#4a2f2214'], [1, '#4a2f2226']]); g.fillRect(0, 0, vw, vh); g.restore(); g.restore();
  // まるまったところ
  const M = 22; for (let i = 0; i < M; i++) { const a0 = i / M * Math.PI / 2, a1 = (i + 1) / M * Math.PI / 2, u0 = c + r * Math.sin(a0), u1 = c + r * Math.sin(a1), am = (a0 + a1) / 2, um = c + r * Math.sin(am), s = c + r * (Math.PI - am); g.save(); half(u0 - .4, u1 + .4); refl((um + s) / 2); page(); g.clip(); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, vw, vh); img(A, .13); const sh = .15 + .10 * Math.sin(am * 2.2) - .34 * Math.max(0, Math.sin((am - .25) * 1.6)) ; g.fillStyle = sh > 0 ? `rgba(74,47,34,${sh})` : `rgba(255,255,255,${Math.min(.8, -sh * 2)})`; if (am > 1.2) g.fillStyle = `rgba(74,47,34,${(am - 1.2) * .7})`; g.fillRect(0, 0, vw, vh); g.restore(); }
}

// ---------- うごき ----------
let last = 0;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!ready) return;
  if (flip && !flip.drag) { const fw = (flip.dir > 0) === flip.go, k = calm ? 9 : 1.55; flip.v = Math.min(1, flip.v + dt * 5); flip.q = clamp(flip.q + (fw ? 1 : -1) * dt * k * (.45 + 1.1 * Math.sin(Math.PI * clamp(flip.q, .08, .92))) * (.4 + .6 * flip.v)); dirty = true; if (flip.q === (fw ? 1 : 0)) { const f = flip; flip = null; for (const c of copy) c.width = c.height = 1; if (f.go) land(f); } }
  const s = st, e = s.e;
  if (!flip && e && e.ok) {
    const m = e.m, P = PAGES[s.p]; s.t += dt;
    if (s.p && s.tx < 4) { s.tx += dt; dirty = true; }
    if (m.b && !bDone(s, m)) { const i0 = Math.floor(s.b * FPS); s.b += calm ? 9 : s.want ? Math.max(dt * 4, 1 / FPS) : dt; const i1 = Math.floor(s.b * FPS); dirty = true; if (i1 !== i0 && m.tick && m.tick.some(k => k > i0 && k <= i1)) Snd.play(P.roll, 1 - i1 / m.b.length, s.k++); }
    if (s.want && bDone(s, m)) { s.want = false; s.a = 0; s.hint = 0; if (!s.found) { s.found = true; s.hx = .001; Snd.play('found'); $('say').textContent = P.hit + ' ' + P.sfx; } else s.hx = Math.min(s.hx, 5); Snd.play(P.voice); }
    if (s.a >= 0) { s.a += dt; dirty = true; if (s.a > (P.jump ? 1.70 : m.a.length / 16)) s.a = -1; }
    if (s.found && s.hx < 8) { s.hx += dt; dirty = true; }
    if (m.a && !s.found && !P.jump && bDone(s, m) && !calm) { s.idle += dt; if (s.hint > 0) { s.hint -= dt / 1.0; dirty = true; } else if (s.idle > 4.5) { s.idle = 0; s.hint = 1; } }
  }
  if (puffs.length) { puffs = puffs.filter(p => (p.t += dt) < .8); dirty = true; }
  if (!dirty) return; dirty = false; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (flip) drawFlip(cx); else { paint(cx, s); for (const p of puffs) dots(cx, p); }
}
function dots(g, p) { const u = p.t / .8; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + p.r, d = (18 + 40 * ease(u)) * (i % 2 ? 1 : .8); g.globalAlpha = (1 - u) * .95; g.fillStyle = ['#fff6e2', '#ffd35a', '#f9b4cc', '#9fd8e8'][i % 4]; g.beginPath(); g.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 6.5 * (1 - u * .5), 0, 7); g.fill(); } g.globalAlpha = 1; }

// ---------- さわる ----------
let pt = null;
function inBox(x, y, b, pad) { const F = fit(st.e.m); return x > F.x + b[0] * F.s - pad && x < F.x + b[2] * F.s + pad && y > F.y + b[1] * F.s - pad && y < F.y + b[3] * F.s + pad; }
function tap(x, y) {
  const m = st.e && st.e.ok && st.e.m; if (!m) return; st.e.last = {}; const P = PAGES[st.p];
  if (!st.p) { const F = fit(m), [W, H] = m.size, bx = F.x + W * F.s * .5, by = F.y + H * F.s * (ori === 't' ? .667 : .70); if (Math.hypot(x - bx, y - by) < W * F.s * (ori === 't' ? .17 : .10)) { turn(1); return; } }   // 表紙のボールをさわると始まる
  if (P.jump) { if (st.a < 0) st.want = true; return; }
  if (m.b) { const f = m.b[m.b.length - 1]; if (bDone(st, m) && inBox(x, y, [f[0] + f[2] * .08, f[1] + f[3] * .12, f[0] + f[2] * .84, f[1] + f[3] * .95], 0)) { st.b = -.05; st.k = 0; return; } }
  if (m.who && inBox(x, y, m.who, 18)) { if (st.a < 0) st.want = true; return; }
  puffs.push({ x, y, t: 0, r: Math.random() * 6 }); Snd.play('puff', Math.floor(Math.random() * 5));
}
book.addEventListener('pointerdown', ev => { Snd.start(); if (!ready || (pt && !ev.isPrimary) || (flip && !flip.drag)) return; if (flip) endFlip(false); if (flip) return; pt = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), on: false }; try { book.setPointerCapture(ev.pointerId); } catch {} });
book.addEventListener('pointermove', ev => {
  if (!pt || pt.id !== ev.pointerId) return; const dx = ev.clientX - pt.x, dy = ev.clientY - pt.y;
  if (!pt.on && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) { pt.on = startFlip(dx < 0 ? 1 : -1); if (!pt.on) return; pt.x0 = ev.clientX; pt.lx = ev.clientX; pt.v = 0; }
  if (pt.on && flip) { pt.v = pt.v * .6 + (ev.clientX - pt.lx) * .4; pt.lx = ev.clientX; const d = (ev.clientX - pt.x0) / vw; flip.q = clamp(flip.dir > 0 ? -d * 1.15 : 1 - d * 1.15, .001, .999); dirty = true; }
});
function up(ev) { if (!pt || pt.id !== ev.pointerId) return; const p = pt; pt = null; if (p.on && flip) { const done = flip.dir > 0 ? flip.q : 1 - flip.q, fast = done > .08 && (flip.dir > 0 ? p.v < -7 : p.v > 7); endFlip(ev.type !== 'pointercancel' && (done > .28 || fast)); } else if (ev.type === 'pointerup' && !flip) { const dx = ev.clientX - p.x, dy = ev.clientY - p.y; if (Math.hypot(dx, dy) < 22) tap(ev.clientX, ev.clientY); else if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) turn(dx < 0 ? 1 : -1); } }
book.addEventListener('pointerup', up); book.addEventListener('pointercancel', up);
function turn(d, to = cur + d) { Snd.start(); if (to < 0 || to >= N) return; if (startFlip(d, to)) endFlip(true); else { const e = store.get(to + ori), from = cur; if (e && !e.ok && !flip) e.p.then(() => { if (!flip && cur === from && startFlip(d, to)) endFlip(true); }, () => {}); } }
$('next').onclick = () => cur === N - 1 ? turn(-1, 0) : turn(1); $('prev').onclick = () => turn(-1);
addEventListener('keydown', ev => { if (ev.key === 'ArrowRight') turn(1); else if (ev.key === 'ArrowLeft') turn(-1); else if ((ev.key === ' ' || ev.key === 'Enter') && ev.target === book) { Snd.start(); if (st.e.ok && st.e.m.a && st.a < 0) st.want = true; ev.preventDefault(); } });
$('snd').onclick = () => { const on = Snd.toggle(); $('snd').setAttribute('aria-pressed', on); $('snd').setAttribute('aria-label', on ? 'おとを けす' : 'おとを だす'); $('on').toggleAttribute('hidden', !on); $('off').toggleAttribute('hidden', on); };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const ch = size(); if (!ready) return; if (ch && flip) { const g = flip; flip = null; pt = null; if (g.go) cur = g.to; } const o = st, f = o && o.p === cur && o.found; if (ch) { const e = load(cur, ori); e.p.then(() => { const q = o.p === cur; enter(cur, q); if (q) { st.b = o.b; st.tx = o.tx; } st.found = f; if (f) st.hx = 9; keep(); }, () => {}); } dirty = true; }, 80); });

const again = () => { if (!document.hidden && ready) { cv.width = cv.width; dirty = true; } };
document.addEventListener('visibilitychange', again); addEventListener('pageshow', again); cv.addEventListener('contextrestored', again);

// ---------- はじめる ----------
(async () => {
  size(); META = await (await fetch('scenes.json', { cache: 'no-cache' })).json(); const top = (h, n) => Math.sin(h / n * Math.PI / 2); for (const k in META) { META[k].top = top; META[k].top0 = k[0] === '0'; }
  await Promise.all([load(0, ori).p, document.fonts.load('900 40px Maru', 'ころ').catch(() => {})]); enter(0, true); ready = true; keep(); $('wait').classList.add('off'); requestAnimationFrame(tick);
  window.__book = { get s() { return st; }, get cur() { return cur; }, get flip() { return flip; }, turn, tap, META, fit, set(q) { flip.q = q; flip.drag = true; dirty = true; }, startFlip };
})().catch(e => { console.error(e); $('wait').querySelector('span').textContent = 'もういちど ひらいてね'; });
}
