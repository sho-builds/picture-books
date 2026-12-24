// 音はすべてその場で作る。小さめで、立ち上がりはやわらかく
const Snd = (() => {
  let ac, out, on = true;
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); build(ac);
  }
  function build(c) {
    ac = c; out = c.createGain(); out.gain.value = .95;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    const cp = c.createDynamicsCompressor(); cp.threshold.value = -20; cp.ratio.value = 6;
    out.connect(lp).connect(cp).connect(c.destination);
  }
  // 1音: 種類, 音程（途中で動かせる）, 長さ, 大きさ, 立ち上がり
  function tone(t, f, dur, vol, { type = 'sine', to, mid, a = .012, trem = 0, depth = .5 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, T);
    if (mid) o.frequency.linearRampToValueAtTime(mid, T + dur * .45);
    if (to) o.frequency.exponentialRampToValueAtTime(to, T + dur);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(.0008, T + dur);
    if (trem) {
      const m = ac.createOscillator(), mg = ac.createGain(), v = ac.createGain();
      m.frequency.value = trem; mg.gain.value = depth * .5; v.gain.value = 1 - depth * .5;
      m.connect(mg).connect(v.gain); o.connect(v).connect(g); m.start(T); m.stop(T + dur + .05);
    } else o.connect(g);
    g.connect(out); o.start(T); o.stop(T + dur + .05);
  }
  function air(t, dur, vol, f0, f1) {
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), T = ac.currentTime + t;
    s.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(f1, T + dur); g.gain.value = vol;
    s.connect(f).connect(g).connect(out); s.start(T);
  }
  const wood = (t, f, v) => { tone(t, f, .16, v, { a: .004 }); tone(t, f * 2.76, .06, v * .25, { a: .003 }); };
  const bell = (t, f, v = .16) => { tone(t, f, .9, v, { a: .008 }); tone(t, f * 2, .5, v * .22, { a: .008 }); tone(t, f * 3.01, .3, v * .08); };
  const S = {
    koro: (v, k) => wood(0, [392, 330][k & 1], (.22 + .16 * v)),
    puka: (v, k) => tone(0, [300, 250][k & 1], .24, .19 + .08 * v, { to: [430, 360][k & 1], a: .03 }),
    page: () => air(0, .42, .20, 900, 2600),
    puff: k => bell(0, [523, 587, 659, 784, 880][k % 5 | 0], .09),
    found: () => [523, 659, 784, 1047].forEach((f, i) => bell(.28 + i * .10, f, .12)),
    rabbit: () => { tone(0, 330, .30, .24, { to: 880, a: .03 }); tone(.62, 392, .22, .15, { to: 720, a: .03 }); },
    bear: () => { tone(.05, 196, .22, .20, { type: 'triangle', a: .03 }); tone(.27, 262, .42, .22, { type: 'triangle', a: .03, to: 247 }); },
    frog: () => [0, .34].forEach(t => { tone(t, 250, .13, .20, { type: 'triangle', trem: 38, a: .02 }); tone(t + .13, 330, .17, .22, { type: 'triangle', trem: 38, a: .02 }); }),
    chick: () => [0, .30].forEach(t => { tone(t, 1900, .11, .10, { mid: 2500, to: 2100, a: .02 }); tone(t + .12, 2000, .13, .10, { mid: 2700, to: 1900, a: .02 }); }),
    elephant: () => { tone(.12, 233, .85, .17, { type: 'triangle', mid: 415, to: 311, a: .09, trem: 7, depth: .3 }); tone(.12, 466, .85, .055, { mid: 830, to: 622, a: .09 }); },
    pon: () => { tone(0, 220, .42, .20, { to: 660, a: .02 }); [523, 659, 784, 1047, 1319].forEach((f, i) => bell(.12 + i * .08, f, .10)); },
    night: () => [784, 659, 523, 587, 523].forEach((f, i) => bell(i * .46, f, .09)),
  };
  return { start, build, get on() { return on; }, toggle() { on = !on; if (on) start(); return on; }, play(n, ...a) { if (on && ac && ac.state !== 'closed') try { S[n]?.(...a); } catch (e) { console.warn(e); } }, names: Object.keys(S) };
})();
