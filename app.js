{
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ICON = {
  x: '<path d="M5 5l14 14M19 5L5 19"/>', back: '<path d="M15 5l-7 7 7 7"/>', up: '<path d="M6 15l6-6 6 6"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9q2 3 0 6M19 6q4 6 0 12"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M3.500 6h.01M3.500 12h.01M3.500 18h.01"/>',
  again: '<path d="M6 6a8.500 8.500 0 1 0 6-2.500M12 1v5l-4-2.500z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="5"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  prev: '<path d="M11 5l-7 7 7 7M19 5l-7 7 7 7"/>', next: '<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- 저장 ---------- */
const KEY = 'acm-timer-1', EX = ['스쿼트', '푸시업', '마운틴 클라이머', '버피'];
const base = { prep: 10, work: 20, rest: 10, rounds: 8, sets: 1, setRest: 60, teams: 4, ex: EX };
const SOUND = { vol: 80, voice: true, names: true, count3: true, tick: true, beat: 4, interval: true, start: 'horn', loud: false };
const copy = o => JSON.parse(JSON.stringify(o));
const fresh = () => ({
  mode: 'solo', solo: copy(base), group: copy({ ...base, rest: 15 }), sound: { ...SOUND }, log: [],
  routines: [
    { name: '하체 집중', mode: 'solo', c: copy({ ...base, ex: ['스쿼트', '런지', '점프 스쿼트', '힙 브릿지'] }) },
    { name: '점심 전신', mode: 'solo', c: copy({ ...base, work: 30, rest: 15 }) },
    { name: '단체 수업', mode: 'group', c: copy({ ...base, rest: 15 }) }
  ]
});
let S = fresh();
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o) S = { ...S, ...o, solo: { ...S.solo, ...o.solo }, group: { ...S.group, ...o.group }, sound: { ...SOUND, ...o.sound } };
  if (o && !o.clock) S.sound.tick = true; // 시계 소리가 생기기 전 저장본은 한 번 켜 줌
} catch (e) {}
S.clock = 1;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const cfg = () => S[S.mode];
const total = c => Engine.clock(Engine.build(c).total);

let tt;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4000); };
let onYes, onNo;
function ask(text, yes, y, n = () => {}, no = '취소') {
  $('#askText').textContent = text; $('#askYes').textContent = yes; $('#askNo').textContent = no;
  onYes = y; onNo = n; $('#ask').showModal();
}
$('#askYes').onclick = () => { onNo = null; $('#ask').close(); onYes(); };
$('#askNo').onclick = () => $('#ask').close();
$('#ask').onclose = () => { const f = onNo; onNo = null; if (f) f(); };

/* ---------- 첫 화면 ---------- */
const PRESET = [['클래식', 20, 10, 8], ['입문', 15, 15, 6], ['강화', 30, 15, 8]];
const LIMIT = { prep: [0, 60], work: [1, 300], rest: [0, 300], rounds: [1, 30], sets: [1, 10], setRest: [0, 300], teams: [2, 6] };
const step = (k, label, color, unit = '') => `<div class="row"><span style="color:${color}">${label}</span><span class="stp"><button data-step="${k}" data-by="-1" aria-label="${label} 줄이기">−</button><span class="n" id="v-${k}">${cfg()[k]}</span><button data-step="${k}" data-by="1" aria-label="${label} 늘리기">+</button></span></div>`;

function home() {
  const c = cfg(), g = S.mode === 'group';
  if (g) while (c.ex.length < c.teams) c.ex.push([...EX, '런지', '플랭크'][c.ex.length] || '');
  const rows = g ? c.ex.slice(0, c.teams) : c.ex;
  app.innerHTML = `<div class="page"><div class="head"><h1>ACM타이머</h1><button class="ib" data-go="routines" aria-label="내 루틴">${ic('list')}</button><button class="ib" data-go="sound" aria-label="사운드 설정">${ic('sound')}</button></div>
  <div class="body"><div class="cols"><div>
    <div class="chips"><button data-mode="solo" class="${g ? '' : 'on'}">개인 운동</button><button data-mode="group" class="${g ? 'on' : ''}">단체 운동</button></div>
    ${g ? '' : `<div class="chips">${PRESET.map((p, i) => `<button data-preset="${i}" class="${c.work === p[1] && c.rest === p[2] && c.rounds === p[3] ? 'on' : ''}">${p[0]}<small>${p[1]} / ${p[2]}초</small></button>`).join('')}</div>`}
    ${g ? step('teams', '조', '#fff') : ''}${step('prep', '준비 (초)', '#ffff3c')}${step('work', '운동 (초)', '#98ff42')}${step('rest', g ? '이동 (초)' : '휴식 (초)', '#ff7a6f')}${step('rounds', '라운드', '#5aaeff')}${step('sets', '세트', '#fff')}${c.sets > 1 ? step('setRest', '세트 사이 휴식 (초)', '#ff7a6f') : ''}
  </div><div>
    <p class="cap">${g ? '자리별 운동 (라운드마다 다음 자리로 이동)' : '운동 순서 (라운드마다 차례로)'}</p>
    ${rows.map((e, i) => `<div class="row"><label for="ex${i}">${g ? i + 1 + '번 자리' : i + 1}</label><input type="text" id="ex${i}" data-ex="${i}" value="${esc(e)}" placeholder="운동 이름" maxlength="20" autocomplete="off" enterkeyhint="done">${i ? `<button class="mini" data-up="${i}" aria-label="위로 옮기기">${ic('up')}</button>` : ''}${g ? '' : `<button class="mini" data-del="${i}" aria-label="삭제">${ic('x')}</button>`}</div>`).join('')}
    ${g || c.ex.length >= 30 ? '' : '<button class="row dash" data-add>+ 운동 추가</button>'}
  </div></div></div>
  <div class="foot"><button class="start" id="start"><span>시작</span><span class="n" id="tot">${total(c)}</span></button></div></div>`;
}
// 1씩 바뀜. fast = 오래 누를 때 5의 배수로 건너뜀
function bump(k, by, fast) {
  const c = cfg(), [lo, hi] = LIMIT[k], was = c[k];
  const to = fast ? (by > 0 ? Math.floor(was / 5) + 1 : Math.ceil(was / 5) - 1) * 5 : was + by;
  c[k] = Math.min(hi, Math.max(lo, to));
  if (c[k] === was) return false;
  save();
  $('#v-' + k).textContent = c[k]; $('#tot').textContent = total(c);
  return true;
}
const rehome = () => { const y = $('.body')?.scrollTop || 0; home(); $('.body').scrollTop = y; };
// 꾹 누르면 계속 바뀜
let hold, held = 0;
const stopHold = () => { clearTimeout(hold); clearInterval(hold); if (held) { held = 0; rehome(); } };
app.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-step]'); if (!b) return;
  bump(b.dataset.step, +b.dataset.by); held = 1;
  let n = 0;
  hold = setTimeout(() => { hold = setInterval(() => bump(b.dataset.step, +b.dataset.by, ++n > 15 && LIMIT[b.dataset.step][1] >= 60), 110); }, 450);
});
for (const x of ['pointerup', 'pointercancel']) addEventListener(x, stopHold);
app.addEventListener('contextmenu', e => { if (e.target.closest('button')) e.preventDefault(); });

/* ---------- 내 루틴 ---------- */
const about = r => `${r.mode === 'group' ? r.c.teams + '개 조, ' : ''}${r.c.work} / ${r.c.rest}초, ${r.c.rounds}라운드${r.c.sets > 1 ? ', ' + r.c.sets + '세트' : ''}`;
function routines() {
  app.innerHTML = `<div class="page"><div class="head"><button class="ib" data-go="home" aria-label="뒤로">${ic('back')}</button><h1>내 루틴</h1></div><div class="body"><div class="narrow">
  ${S.routines.map((r, i) => `<div class="row rt"><button class="go" data-load="${i}"><span><b>${esc(r.name)}</b><small>${about(r)}</small></span><span class="n">${total(r.c)}</span></button><button class="mini" data-rdel="${i}" aria-label="${esc(r.name)} 삭제">${ic('x')}</button></div>`).join('') || '<p class="cap">저장한 루틴이 없어요. 첫 화면에서 시간을 맞춘 뒤 아래에서 저장하세요.</p>'}
  <p class="cap" style="margin-top:22px">지금 설정을 루틴으로 저장 (${about({ mode: S.mode, c: cfg() })})</p>
  <form id="saveForm"><div class="row"><input type="text" id="rname" placeholder="루틴 이름" maxlength="20" autocomplete="off" enterkeyhint="done" aria-label="루틴 이름"></div><button class="start">저장</button></form></div></div></div>`;
}
app.addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#rname').value.trim(); if (!name) return toast('루틴 이름을 적어주세요');
  const r = { name, mode: S.mode, c: copy(cfg()) }, i = S.routines.findIndex(x => x.name === name);
  const put = () => { i < 0 ? S.routines.push(r) : S.routines[i] = r; save(); routines(); toast(`"${name}" 저장했어요`); };
  i < 0 ? put() : ask(`"${name}" 루틴이 이미 있어요. 바꿀까요?`, '바꾸기', put);
});

/* ---------- 사운드 ---------- */
let demo = [];
function clockDemo() { // 고른 시계 소리를 잠깐 들려줌
  demo.forEach(clearTimeout); Sound.unlock(S.sound);
  const slow = S.sound.beat === 1;
  demo = Array.from({ length: slow ? 3 : 8 }, (_, i) => setTimeout(() => { if (!R) Sound.tick(i % 2); }, 80 + i * (slow ? 1000 : 250)));
}
const HORN = [['horn', '나팔'], ['whistle', '호각'], ['bell', '종'], ['beep', '삐']];
function sound() {
  const s = S.sound, sw = (k, l, off) => `<label class="row">${l}<input type="checkbox" class="sw" id="s-${k}" data-snd="${k}" ${s[k] ? 'checked' : ''} ${off ? 'disabled' : ''}></label>`;
  app.innerHTML = `<div class="page"><div class="head"><button class="ib" data-go="home" aria-label="뒤로">${ic('back')}</button><h1>사운드 설정</h1></div><div class="body"><div class="narrow">
  <p class="cap">전체 볼륨</p><input type="range" id="vol" min="0" max="100" step="5" value="${s.vol}" aria-label="전체 볼륨">
  ${sw('voice', '음성 안내')}${sw('names', '운동 이름 읽기', !s.voice)}${sw('count3', '마지막 3초 카운트')}${sw('tick', '째깍째깍 시계 소리')}<div class="chips" id="beats" ${s.tick ? '' : 'hidden'}>${[[4, '빠르게', '1초에 4번'], [1, '천천히', '1초에 1번']].map(b => `<button data-beat="${b[0]}" class="${s.beat === b[0] ? 'on' : ''}">${b[1]}<small>${b[2]}</small></button>`).join('')}</div>${sw('interval', '인터벌 사운드')}
  <p class="cap" style="margin-top:18px">운동 시작 신호음</p><div class="chips">${HORN.map(h => `<button data-horn="${h[0]}" class="${s.start === h[0] ? 'on' : ''}">${h[1]}</button>`).join('')}</div>
  ${navigator.audioSession ? sw('loud', '무음 모드에서도 소리 내기') + '<p class="note">켜면 같은 기기에서 듣던 음악이 멈출 수 있어요.</p>' : ''}
  <button class="row dash" id="sreset" style="color:#ff7a6f">기본값으로 재설정</button></div></div></div>`;
}

/* ---------- 타이머 ---------- */
let R = null, raf = 0, lock = null, warned = false;
const exName = (c, i) => { const l = S.mode === 'group' ? c.ex.slice(0, c.teams) : c.ex.filter(e => e.trim()); return (i >= 0 && l.length && l[i % l.length].trim()) || ''; };

async function awake() {
  if (!R || !R.on || document.hidden) return;
  try { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); }
  catch (e) { if (!warned) { warned = true; toast('화면이 꺼지지 않게 기기 설정에서 자동 잠금을 길게 바꿔주세요'); } }
}
const sleep = () => { try { lock?.release(); } catch (e) {} lock = null; };

function begin() {
  const c = copy(cfg());
  R = { c, group: S.mode === 'group', tl: Engine.build(c), pos: 0, base: 0, on: false, i: -1, sec: -1, work: 0, rest: 0 };
  app.innerHTML = `<div class="run ${S.mode}"><div class="main"><div class="fill"></div>
    <div class="top"><button data-act="exit" aria-label="끝내기">${ic('x')}</button><span class="n" id="left"></span><button data-act="mute" id="mute" aria-label="소리 켜고 끄기"></button></div>
    <div class="mid"><div class="lt"><div class="st" id="st"></div>${R.group ? '' : '<div class="ex" id="ex"></div>'}<div class="num"><span class="n" id="num" role="timer"></span></div>
    <div class="sk"><button data-act="prev" aria-label="이전">${ic('prev')}</button><button data-act="next" aria-label="다음">${ic('next')}</button></div></div>${R.group ? '<div class="tm" id="tm"></div>' : ''}</div></div>
    <div class="seg" id="seg">${'<i></i>'.repeat(c.rounds)}</div>
    <div class="bar"><button class="sq" data-act="again" aria-label="처음부터">${ic('again')}</button><div class="rd"><small id="set"></small><span class="n" id="rd"></span></div><div class="nx" id="nx"><small>다음</small><b id="nxt"></b></div><button class="sq play" data-act="toggle" id="play" aria-label="일시정지"></button></div></div>`;
  muteIcon(); play();
}
const muteIcon = () => { $('#mute').innerHTML = ic(R.muted ? 'mute' : 'sound'); };
function play() { Sound.unlock(S.sound); R.on = true; R.q = -1; R.base = Date.now() - R.pos; paintPlay(); awake(); cancelAnimationFrame(raf); loop(); }
function pause() { if (!R.on) return; tick(); if (!R) return; R.on = false; cancelAnimationFrame(raf); Sound.hush(); sleep(); paintPlay(); }
function paintPlay() { $('#play').innerHTML = ic(R.on ? 'pause' : 'play'); $('#play').ariaLabel = R.on ? '일시정지' : '계속'; $('.run').classList.toggle('paused', !R.on); }
function loop() { if (!R || !R.on) return; tick(); if (R && R.on) raf = requestAnimationFrame(loop); }
setInterval(() => { if (R && R.on) tick(); }, 250); // 화면 그리기가 멈춰도 시간은 계속

function tick() {
  const p = Math.min(Date.now() - R.base, R.tl.total), d = Engine.spent(R.tl, R.pos, p);
  R.work += d.work; R.rest += d.rest; R.pos = p; draw();
}
function seek(p) {
  R.pos = Math.max(0, Math.min(p, R.tl.total)); R.base = Date.now() - R.pos; R.i = -1; R.q = -1; draw();
}
function skip(dir) {
  if (R.on) { tick(); if (!R) return; }
  const l = R.tl.list, i = Engine.index(R.tl, R.pos);
  if (dir > 0) seek(l[i].at + l[i].d);
  else seek(R.pos - l[i].at > 2000 || !i ? l[i].at : l[i - 1].at);
}
const TITLE = { prep: '준비', work: '운동', rest: '휴식', srest: '세트 휴식' };
function draw() {
  const { tl, c, pos } = R, i = Engine.index(tl, pos), ph = tl.list[i];
  if (!ph) return finish();
  const rem = ph.at + ph.d - pos, sec = Math.ceil(rem / 1000), changed = i !== R.i;
  if (changed) { R.i = i; enter(ph, tl.list[i + 1]); }
  $('.fill').style.transform = `scaleY(${rem / ph.d})`;
  if (ph.t === 'work') $('#seg').children[ph.r].style.setProperty('--p', (1 - rem / ph.d) * 100 + '%');
  if (sec !== R.sec || changed) {
    R.sec = sec;
    const n = $('#num'); n.textContent = sec < 60 ? String(sec).padStart(2, '0') : Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    n.classList.toggle('long', sec >= 60);
    $('#left').textContent = Engine.clock(tl.total - pos);
    if (R.on && !R.muted && !changed) {
      if (sec <= 3 && S.sound.count3) Sound.count();
    }
  }
  if (R.on && !R.muted && S.sound.tick) clockTick(ph);
}
// 1초에 4번 째깍째깍. 박자가 흔들리지 않게 다음 소리를 조금 미리 예약
function clockTick(ph) {
  const q = Math.floor(R.pos / 250) + 1, wait = q * 250 - R.pos, rem = ph.at + ph.d - q * 250;
  if (q === R.q || wait > 120) return;
  R.q = q;
  // 구간이 바뀌는 순간과 마지막 3초의 "삐" 자리는 비워 둠
  if (rem <= 0 || (q % 4 === 0 && rem <= 3000 && S.sound.count3)) return;
  if (S.sound.beat === 1) { if (q % 4 === 0) Sound.tick(q / 4 % 2, wait / 1000); }
  else Sound.tick(q % 2, wait / 1000);
}
function enter(ph, nx) {
  const { c, group } = R, last = ph.t === 'work' && ph.g === c.rounds * c.sets - 1, run = $('.run');
  const next = exName(c, ph.g + 1), now = exName(c, ph.g), move = group && ph.t !== 'work' && ph.t !== 'prep';
  run.dataset.t = ph.t; run.classList.toggle('last', last);
  $('#st').textContent = last ? '마지막 라운드' : move ? '자리 이동' : TITLE[ph.t];
  if (group) {
    const g = ph.t === 'work' ? ph.g : ph.g + 1;
    $('#tm').innerHTML = [...Array(c.teams)].map((_, t) => {
      const to = Engine.station(t, g, c.teams), from = Engine.station(t, g + c.teams - 1, c.teams);
      return `<div><span class="n">${'ABCDEF'[t]}</span><b><small>${move ? `${from + 1}번에서 ${to + 1}번 자리로` : to + 1 + '번 자리'}</small>${esc(exName(c, to) || '운동')}</b></div>`;
    }).join('');
  } else $('#ex').textContent = ph.t === 'work' ? now : next ? (ph.t === 'prep' ? '첫 운동 ' : '다음은 ') + next : '';
  $('#rd').textContent = `${ph.r + 1}/${c.rounds}`;
  $('#set').textContent = c.sets > 1 ? `세트 ${ph.set + 1}/${c.sets}` : '';
  [...$('#seg').children].forEach((e, k) => e.style.setProperty('--p', k < ph.r || (k === ph.r && ph.t !== 'work') ? '100%' : '0%'));
  $('#nx').dataset.t = nx ? nx.t : 'done';
  $('#nxt').textContent = !nx ? '완료' : `${nx.t === 'work' ? (!group && exName(c, nx.g)) || '운동' : group ? '자리 이동' : TITLE[nx.t]} ${nx.d / 1000}초`;
  document.querySelector('meta[name=theme-color]').content = { prep: '#ddd000', work: '#6cc820' }[ph.t] || '#b3180d';
  if (!R.on || R.muted) return;
  const s = S.sound;
  if (s.interval) ph.t === 'work' ? Sound.start(s.start) : ph.t === 'prep' ? Sound.count() : Sound.rest();
  if (s.voice) {
    const nm = s.names && !group;
    const text = ph.t === 'work' ? (last ? '마지막 라운드! ' : '') + (nm && now ? now : '운동 시작')
      : move ? '다음 자리로 이동하세요' : TITLE[ph.t] + (nm && next ? `. ${ph.t === 'prep' ? '첫 운동은' : '다음은'} ${next}` : '');
    Sound.say(text, s.vol, s.interval ? (ph.t === 'work' ? 750 : 500) : 0);
  }
}
const quit = () => { cancelAnimationFrame(raf); Sound.hush(); sleep(); R = null; document.querySelector('meta[name=theme-color]').content = '#1c1c1c'; };
function finish() {
  const r = R, full = r.work >= r.c.work * r.c.rounds * r.c.sets * 1000 - 500, loud = r.on && !r.muted, s = S.sound;
  quit();
  if (loud) { if (s.interval) Sound.done(); if (s.voice) Sound.say('운동 완료! 수고하셨습니다', s.vol, s.interval ? 1300 : 0); }
  if (r.work >= 1000) { S.log.push({ t: Date.now(), work: Math.round(r.work / 1000), rest: Math.round(r.rest / 1000) }); S.log = S.log.slice(-500); save(); }
  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
  const wk = S.log.filter(l => l.t >= +mon), days = new Set(wk.map(l => (new Date(l.t).getDay() + 6) % 7));
  const say = ms => { const x = Math.round(ms / 1000), m = Math.floor(x / 60); return (m ? m + '분 ' : '') + (x % 60 || !m ? x % 60 + '초' : ''); };
  const n = r.c.rounds * r.c.sets, sum = Math.round(r.work / 1000) + Math.round(r.rest / 1000);
  app.innerHTML = `<div class="scroll"><div class="done"><h1>${full ? n + '라운드<br>완료' : '운동<br>완료'}</h1><div><div class="n big">${Engine.clock(sum * 1000)}</div><div>운동 ${say(r.work)}, 휴식 ${say(r.rest)}</div></div>
  <div>이번 주 ${wk.length}번 운동했어요<div class="wk">${[...'월화수목금토일'].map((d, i) => `<span class="${days.has(i) ? 'on' : ''}">${d}</span>`).join('')}</div></div>
  <div class="two"><button class="sub" data-go="home">처음으로</button><button id="start">한 번 더</button></div></div></div>`;
}
const act = {
  toggle: () => R.on ? pause() : play(),
  prev: () => skip(-1), next: () => skip(1),
  mute() { R.muted = !R.muted; if (R.muted) Sound.hush(); muteIcon(); },
  exit() { const on = R.on; pause(); if (R) ask('운동을 끝낼까요?', '끝내기', () => { quit(); home(); }, () => { if (on) play(); }, '계속하기'); },
  again() { const on = R.on; pause(); if (R) ask('처음부터 다시 할까요?', '다시 시작', begin, () => { if (on) play(); }, '계속하기'); }
};

/* ---------- 누르기 ---------- */
const pages = { home, routines, sound };
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, c = cfg();
  if (d.act) return R && act[d.act]();
  if (b.id === 'start') { document.activeElement?.blur(); return begin(); }
  if (d.go) return pages[d.go]();
  if (d.step) { if (!e.detail) { bump(d.step, +d.by); const q = `[data-step="${d.step}"][data-by="${d.by}"]`; rehome(); $(q)?.focus(); } return; } // 키보드로 누른 경우
  if (d.mode) { S.mode = d.mode; save(); return home(); }
  if (d.preset) { const p = PRESET[d.preset]; [c.work, c.rest, c.rounds] = p.slice(1); save(); return rehome(); }
  if (d.up) { const i = +d.up; [c.ex[i - 1], c.ex[i]] = [c.ex[i], c.ex[i - 1]]; save(); return rehome(); }
  if (d.del) { c.ex.splice(+d.del, 1); save(); return rehome(); }
  if ('add' in d) { c.ex.push(''); save(); rehome(); return $('#ex' + (c.ex.length - 1)).focus(); }
  if (d.load) { const r = S.routines[d.load]; S.mode = r.mode; S[r.mode] = copy(r.c); save(); home(); return toast(`"${r.name}" 불러왔어요`); }
  if (d.rdel) { const r = S.routines[d.rdel]; return ask(`"${r.name}" 루틴을 삭제할까요?`, '삭제', () => { S.routines.splice(+d.rdel, 1); save(); routines(); }); }
  if (d.horn) { S.sound.start = d.horn; save(); Sound.unlock(S.sound); setTimeout(() => Sound.start(d.horn), 60); return document.querySelectorAll('[data-horn]').forEach(x => x.classList.toggle('on', x === b)); }
  if (d.beat) { S.sound.beat = +d.beat; save(); clockDemo(); return document.querySelectorAll('[data-beat]').forEach(x => x.classList.toggle('on', x === b)); }
  if (b.id === 'sreset') { S.sound = { ...SOUND }; save(); sound(); toast('기본값으로 바꿨어요'); }
});
app.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.ex) { cfg().ex[t.dataset.ex] = t.value; save(); }
  if (t.id === 'vol') { S.sound.vol = +t.value; Sound.volume(+t.value); save(); }
  if (t.dataset.snd) { S.sound[t.dataset.snd] = t.checked; save(); if (t.dataset.snd === 'voice') $('#s-names').disabled = !t.checked; if (t.dataset.snd === 'tick') { $('#beats').hidden = !t.checked; t.checked ? clockDemo() : demo.forEach(clearTimeout); } }
});
app.addEventListener('change', e => { if (e.target.id === 'vol') { Sound.unlock(S.sound); setTimeout(() => Sound.count(), 60); } });
addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset?.ex) return e.target.blur();
  if (!R || $('#ask').open) return;
  const k = { ' ': 'toggle', ArrowLeft: 'prev', ArrowRight: 'next', Escape: 'exit' }[e.key];
  if (k) { e.preventDefault(); if (!e.repeat) act[k](); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && R && R.on) { Sound.unlock(S.sound); tick(); awake(); } });
app.addEventListener('pointerup', () => { if (R && R.on && Sound.ctx?.state !== 'running') Sound.unlock(S.sound); });

home();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
