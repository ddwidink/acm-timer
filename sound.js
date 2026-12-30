// 소리: 파일 없이 기기에서 직접 만들어 냄
const Sound = {
  ctx: null, out: null, late: 0,
  // iOS는 손가락으로 누른 순간에만 소리를 켤 수 있음
  unlock(s) {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.out = this.ctx.createGain();
        this.out.connect(this.ctx.destination);
      }
      if (navigator.audioSession) navigator.audioSession.type = s.loud ? 'playback' : 'ambient';
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      this.volume(s.vol);
    } catch (e) {}
  },
  volume(v) { if (this.out) this.out.gain.value = v / 100; },
  tone(f, at, len, type = 'square', g = .35, to) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), a = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.linearRampToValueAtTime(to, t + len);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01);
    a.gain.setValueAtTime(g, t + len * .7); a.gain.linearRampToValueAtTime(0, t + len);
    o.connect(a); a.connect(this.out); o.start(t); o.stop(t + len + .02);
  },
  // 시계 소리: "째"(높게)와 "깍"(낮게)을 번갈아. 짧은 잡음 + 나무 울림
  tick(low, delay = 0) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (!this.noise) {
      this.noise = c.createBuffer(1, Math.ceil(c.sampleRate * .05), c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + delay, end = t + .06;
    const fade = (src, g, len) => {
      const a = c.createGain();
      a.gain.value = 0; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + len);
      src.connect(a); a.connect(this.out);
    };
    const n = c.createBufferSource(), f = c.createBiquadFilter(), o = c.createOscillator();
    n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = low ? 2300 : 3400; f.Q.value = 1.5;
    n.connect(f); fade(f, 1.1, .03);
    o.type = 'triangle'; o.frequency.value = low ? 1150 : 1700; fade(o, .4, .05);
    n.start(t); o.start(t); o.stop(end);
  },
  count() { this.tone(880, 0, .13); },
  start(kind) {
    if (kind === 'horn') [[392, 0, .13], [523, .14, .13], [659, .28, .13], [784, .42, .4]].forEach(([f, a, l]) => { this.tone(f, a, l, 'sawtooth', .28); this.tone(f * 1.5, a, l, 'sawtooth', .1); });
    else if (kind === 'whistle') for (let i = 0; i < 9; i++) this.tone(i % 2 ? 2350 : 2100, i * .06, .065, 'sine', .5);
    else if (kind === 'bell') [0, .3].forEach(a => { this.tone(1245, a, .5, 'sine', .4); this.tone(1865, a, .35, 'sine', .2); });
    else this.tone(1320, 0, .55);
  },
  rest() { this.tone(660, 0, .2); this.tone(440, .22, .4); },
  done() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * .17, i === 3 ? .8 : .16, 'sawtooth', .28)); },
  say(text, vol, delay = 0) {
    if (!('speechSynthesis' in window)) return;
    this.hush();
    const go = () => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 1.1; u.volume = vol / 100;
      const v = speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    };
    delay ? this.late = setTimeout(go, delay) : go();
  },
  hush() { clearTimeout(this.late); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
};
