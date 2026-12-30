// 시간 계산만 담당 (화면과 무관). 모든 시간은 ms.
const Engine = {
  // 설정 → 구간 목록. g = 전체에서 몇 번째 운동 라운드인지 (0부터)
  build(c) {
    const out = [];
    let at = 0;
    const add = (t, sec, set, r, g) => {
      if (sec > 0) { out.push({ t, d: sec * 1000, at, set, r, g }); at += sec * 1000; }
    };
    add('prep', c.prep, 0, -1, -1);
    for (let s = 0, g = 0; s < c.sets; s++)
      for (let r = 0; r < c.rounds; r++, g++) {
        add('work', c.work, s, r, g);
        if (r < c.rounds - 1) add('rest', c.rest, s, r, g);
        else if (s < c.sets - 1) add('srest', c.setRest, s, r, g);
      }
    return { list: out, total: at };
  },
  // 위치 → 현재 구간 번호 (끝났으면 list.length)
  index(tl, pos) {
    const i = tl.list.findIndex(p => pos < p.at + p.d);
    return i < 0 ? tl.list.length : i;
  },
  // a~b 사이에 실제로 보낸 운동/휴식 시간
  spent(tl, a, b) {
    const o = { work: 0, rest: 0 };
    for (const p of tl.list) {
      const ms = Math.min(b, p.at + p.d) - Math.max(a, p.at);
      if (ms > 0 && p.t !== 'prep') o[p.t === 'work' ? 'work' : 'rest'] += ms;
    }
    return o;
  },
  // 단체: team 조가 g 라운드에 있을 자리 (0부터)
  station: (team, g, teams) => (team + g) % teams,
  clock(ms) {
    const s = Math.ceil(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
};
if (typeof module !== 'undefined') module.exports = Engine;
