/* 별빛 공방 · 만세력 엔진
   - 1900~2049 음양력 변환 (KASI 기준 테이블)
   - 태양 황경으로 계산한 24절기 (KST)
   - 사주 여덟 글자, 십신, 신강·신약, 용신, 공망
   - 2027 정미년 월별 흐름 */

const Manse = (function () {
  const MS_DAY = 86400000;
  const LUNAR_EPOCH_UTC = Date.UTC(1900, 0, 31); // 음력 1900-01-01 = 양력 1900-01-31
  const MIN_YEAR = 1900, MAX_YEAR = 2049;

  const GENERATES = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  const CONTROLS = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
  const MOTHER = { 화: '목', 토: '화', 금: '토', 수: '금', 목: '수' };
  const CHILD = GENERATES;
  const OFFICER = { 목: '금', 화: '수', 토: '목', 금: '화', 수: '토' };
  const WEALTH = CONTROLS;

  /* ── 음력 → 양력 ─────────────────────────────────── */
  function yearRow(year) {
    if (year < MIN_YEAR || year > MAX_YEAR) return null;
    const i = (year - MIN_YEAR) * 5;
    const v = parseInt(LUNAR_DATA.slice(i, i + 5), 16);
    const leap = v & 15;
    const count = leap ? 13 : 12;
    const lengths = [];
    for (let k = 0; k < count; k++) lengths.push((v >> (4 + k)) & 1 ? 30 : 29);
    const seq = [];
    for (let m = 1; m <= 12; m++) {
      seq.push({ m, leap: false });
      if (leap === m) seq.push({ m, leap: true });
    }
    return { leap, lengths, seq };
  }

  function lunarToSolar(y, m, d, isLeap) {
    const row = yearRow(y);
    if (!row) throw new Error('1900년부터 2049년까지 계산할 수 있습니다.');
    let offset = 0;
    for (let yy = MIN_YEAR; yy < y; yy++) {
      const r = yearRow(yy);
      offset += r.lengths.reduce((a, b) => a + b, 0);
    }
    let idx = -1;
    if (isLeap) {
      if (!row.leap) throw new Error('그 해에는 윤달이 없습니다.');
      idx = row.seq.findIndex((s) => s.leap && s.m === m);
      if (idx < 0) throw new Error('윤달을 확인해 주세요.');
    } else {
      idx = row.seq.findIndex((s) => !s.leap && s.m === m);
    }
    if (idx < 0) throw new Error('음력 날짜를 확인해 주세요.');
    for (let k = 0; k < idx; k++) offset += row.lengths[k];
    if (d < 1 || d > row.lengths[idx]) throw new Error('음력 날짜를 확인해 주세요.');
    offset += d - 1;
    const dt = new Date(LUNAR_EPOCH_UTC + offset * MS_DAY);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  function hasLeap(year) {
    const r = yearRow(year);
    return r ? r.leap : 0;
  }

  function lunarMonthDays(year, month, isLeap) {
    const row = yearRow(year);
    if (!row) return 30;
    const idx = row.seq.findIndex((s) => s.m === month && !!s.leap === !!isLeap);
    return idx < 0 ? 30 : row.lengths[idx];
  }

  /* ── 태양 황경과 24절기 ──────────────────────────── */
  const RAD = Math.PI / 180;

  function jdFromYMDH(y, m, d, h) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + (h || 0) / 24;
  }

  function sunLongitude(jd) {
    const T = (jd - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * RAD)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * M * RAD)
      + 0.000289 * Math.sin(3 * M * RAD);
    const O = 125.04 - 1934.136 * T;
    let lam = L0 + C - 0.00569 - 0.00478 * Math.sin(O * RAD);
    lam %= 360;
    return lam < 0 ? lam + 360 : lam;
  }

  function termJD(year, deg) {
    let jd = jdFromYMDH(year, 1, 1, 0) + (((deg - 280 + 360) % 360) / 360) * 365.2422;
    for (let i = 0; i < 20; i++) {
      const diff = (((deg - sunLongitude(jd) + 540) % 360) - 180);
      jd += diff * (365.2422 / 360);
      if (Math.abs(diff) < 1e-8) break;
    }
    return jd;
  }

  // KST 벽시계 기준 ms
  function termMs(year, deg) {
    return (termJD(year, deg) - 2440587.5) * MS_DAY + 9 * 3600000;
  }

  const JEOL = [
    { deg: 315, name: '입춘', branch: 2 },
    { deg: 345, name: '경칩', branch: 3 },
    { deg: 15, name: '청명', branch: 4 },
    { deg: 45, name: '입하', branch: 5 },
    { deg: 75, name: '망종', branch: 6 },
    { deg: 105, name: '소서', branch: 7 },
    { deg: 135, name: '입추', branch: 8 },
    { deg: 165, name: '백로', branch: 9 },
    { deg: 195, name: '한로', branch: 10 },
    { deg: 225, name: '입동', branch: 11 },
    { deg: 255, name: '대설', branch: 0 },
    { deg: 285, name: '소한', branch: 1 },
  ];

  const jeolCache = {};
  function jeolList(year) {
    if (jeolCache[year]) return jeolCache[year];
    const list = JEOL.map((j) => ({ ...j, t: termMs(year, j.deg) }));
    jeolCache[year] = list;
    return list;
  }

  /* ── 사주 계산 ───────────────────────────────────── */
  function wallMs(y, m, d, h, mi) {
    // 절기 시각(termMs)과 같은 축에 놓기 위해 KST 벽시계를 그대로 ms로 씁니다.
    return Date.UTC(y, m - 1, d, h || 0, mi || 0);
  }

  function jdn(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524;
  }

  function ganji(index) {
    return {
      stem: ((index % 10) + 10) % 10,
      branch: ((index % 12) + 12) % 12,
      idx: ((index % 60) + 60) % 60,
    };
  }

  function monthPillarOf(y, m, d, tms) {
    // tms가 없으면 그날 정오(KST) 기준
    const t = tms !== undefined ? tms : wallMs(y, m, d, 12, 0);
    let monthTerm = null;
    for (const yy of [y, y - 1]) {
      for (const j of jeolList(yy)) {
        if (j.t <= t && (!monthTerm || j.t > monthTerm.t)) monthTerm = j;
      }
    }
    const branch = monthTerm ? monthTerm.branch : 2;
    const ipchun = termMs(y, 315);
    const yearForPillar = t < ipchun ? y - 1 : y;
    const yStem = ((yearForPillar - 4) % 10 + 10) % 10;
    const stem = ((yStem % 5) * 2 + 2 + ((branch - 2 + 12) % 12)) % 10;
    return { stem, branch, term: monthTerm, yearForPillar };
  }

  /* 십신 판정 */
  function tenGod(dayIdx, otherStemIdx) {
    const d = STEMS[dayIdx], o = STEMS[otherStemIdx];
    const same = d.yang === o.yang;
    if (o.el === d.el) return same ? '비견' : '겁재';
    if (GENERATES[d.el] === o.el) return same ? '식신' : '상관';
    if (CONTROLS[d.el] === o.el) return same ? '편재' : '정재';
    if (CONTROLS[o.el] === d.el) return same ? '편관' : '정관';
    if (GENERATES[o.el] === d.el) return same ? '편인' : '정인';
    return '비견';
  }

  function gongmangOf(dayIdx) {
    const pair = GONGMANG[Math.floor((((dayIdx % 60) + 60) % 60) / 10)];
    return { branches: pair, labels: pair.map((b) => BRANCHES[b].ko) };
  }

  function pillars(input) {
    let { y, m, d } = input;
    if (!input.solar) {
      const s = lunarToSolar(y, m, d, !!input.leap);
      y = s.y; m = s.m; d = s.d;
    }
    if (y < 1900 || y > 2049) throw new Error('1900년부터 2049년 사이의 생일만 계산할 수 있습니다.');

    const noTime = !!input.noTime;
    const hour = noTime ? null : Number(input.hour);
    const minute = noTime ? 0 : Number(input.minute || 0);
    const t = wallMs(y, m, d, hour || 0, minute);

    // 연주: 입춘 기준
    const ipchun = termMs(y, 315);
    const yearForPillar = t < ipchun ? y - 1 : y;
    const yearIdx = ((yearForPillar - 4) % 60 + 60) % 60;
    const yearP = ganji(yearIdx);

    // 월주
    const mp = monthPillarOf(y, m, d, t);
    const monthP = { stem: mp.stem, branch: mp.branch };
    const monthTerm = mp.term;

    // 일주: 자시(23시 이후)는 다음 날
    let dy = y, dm = m, dd = d;
    if (hour !== null && hour >= 23) {
      const nx = new Date(Date.UTC(y, m - 1, d) + MS_DAY);
      dy = nx.getUTCFullYear(); dm = nx.getUTCMonth() + 1; dd = nx.getUTCDate();
    }
    const dayIdx = ((jdn(dy, dm, dd) + 49) % 60 + 60) % 60;
    const dayP = ganji(dayIdx);

    // 시주
    let hourP = null;
    if (hour !== null) {
      const hb = Math.floor((((hour + 1) % 24)) / 2);
      const hs = (dayP.stem * 2 + hb) % 10;
      hourP = { stem: hs, branch: hb };
    }

    const counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    const chars = [];
    const push = (p, label, weight) => {
      if (!p) return;
      const s = STEMS[p.stem], b = BRANCHES[p.branch];
      counts[s.el]++; counts[b.el]++;
      chars.push({ label, stem: s, branch: b, stemIdx: p.stem, branchIdx: p.branch, weight });
    };
    push(yearP, '연주', 1); push(monthP, '월주', 1); push(dayP, '일주', 1); push(hourP, '시주', 1);

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const pct = {};
    Object.keys(counts).forEach((k) => { pct[k] = Math.round((counts[k] / total) * 100); });

    const dayStem = STEMS[dayP.stem];
    const dmEl = dayStem.el;

    /* 십신 — 천간은 그 글자, 지지는 정기(正氣)로 */
    const god = (stemIdx) => tenGod(dayP.stem, stemIdx);
    const tenGods = {
      year: { stem: god(yearP.stem), branch: god(BRANCH_QI[yearP.branch]) },
      month: { stem: god(monthP.stem), branch: god(BRANCH_QI[monthP.branch]) },
      day: { stem: '일간', branch: god(BRANCH_QI[dayP.branch]) },
      hour: hourP ? { stem: god(hourP.stem), branch: god(BRANCH_QI[hourP.branch]) } : null,
    };

    /* 신강·신약 — 자리별 무게 (월지가 가장 무겁습니다) */
    let support = 0;
    const addSupport = (stemIdx, branchIdx, w) => {
      if (stemIdx !== null && stemIdx !== undefined) {
        const el = STEMS[stemIdx].el;
        support += (el === dmEl ? w : (MOTHER[dmEl] === el ? w * 0.9 : 0));
      }
      if (branchIdx !== null && branchIdx !== undefined) {
        const el = BRANCHES[branchIdx].el;
        support += (el === dmEl ? w : (MOTHER[dmEl] === el ? w * 0.9 : 0));
      }
    };
    // 천간 무게
    addSupport(yearP.stem, null, 1.0);
    addSupport(monthP.stem, null, 1.2);
    if (hourP) addSupport(hourP.stem, null, 1.0);
    // 지지 무게
    addSupport(null, yearP.branch, 1.0);
    addSupport(null, monthP.branch, 3.2); // 월령
    addSupport(null, dayP.branch, 2.0);
    if (hourP) addSupport(null, hourP.branch, 1.3);
    const weightTotal = hourP ? 10.7 : 8.4;
    const strengthScore = Math.round((support / weightTotal) * 100);
    const level = strengthScore >= 58 ? '신강' : (strengthScore <= 42 ? '신약' : '중화');

    /* 무게 반영 오행 분포 (용신 판단에 사용) */
    const weighted = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    const addW = (el, w) => { weighted[el] += w; };
    addW(STEMS[yearP.stem].el, 1.0); addW(BRANCHES[yearP.branch].el, 1.0);
    addW(STEMS[monthP.stem].el, 1.2); addW(BRANCHES[monthP.branch].el, 3.2);
    addW(BRANCHES[dayP.branch].el, 2.0);
    if (hourP) { addW(STEMS[hourP.stem].el, 1.0); addW(BRANCHES[hourP.branch].el, 1.3); }

    const order = ['목', '화', '토', '금', '수'];
    // 화면에 보이는 분포는 글자 수 기준, 용신 판단은 월령 무게를 넣은 weighted를 씁니다.
    const weakest = order.reduce((a, b) => (counts[a] <= counts[b] ? a : b));
    const strongest = order.reduce((a, b) => (counts[a] >= counts[b] ? a : b));

    /* 용신 */
    let yong = { el: weakest, role: '보완', level };
    if (level === '신강') {
      const cands = [
        { el: CHILD[dmEl], role: '식상' },
        { el: WEALTH[dmEl], role: '재성' },
        { el: OFFICER[dmEl], role: '관성' },
      ];
      cands.sort((a, b) => (weighted[a.el] - weighted[b.el]) || 0);
      yong = { ...cands[0], level };
    } else if (level === '신약') {
      const cands = [
        { el: MOTHER[dmEl], role: '인성' },
        { el: dmEl, role: '비겁' },
      ];
      cands.sort((a, b) => (weighted[a.el] - weighted[b.el]));
      yong = { ...cands[0], level };
    }
    const avoidEl = level === '신강' ? dmEl : (level === '신약' ? OFFICER[dmEl] : strongest);

    /* 공망 */
    const gm = gongmangOf(dayP.idx);
    const gmHits = [];
    chars.forEach((c) => {
      if (gm.branches.includes(c.branchIdx)) gmHits.push(c.label);
    });

    const iljuName = `${STEMS[dayP.stem].ko}${BRANCHES[dayP.branch].ko}`;
    const iljuHan = `${STEMS[dayP.stem].han}${BRANCHES[dayP.branch].han}`;

    return {
      solar: { y, m, d },
      input: { ...input, y: input.y, m: input.m, d: input.d },
      noTime, hour, minute,
      pillars: { year: yearP, month: monthP, day: dayP, hour: hourP },
      chars,
      counts, pct, total,
      weighted,
      dayStem, dmEl,
      tenGods,
      strength: strengthScore,
      level,
      yongsin: yong,
      avoidEl,
      gongmang: { labels: gm.labels, hits: gmHits },
      weakest, strongest,
      monthTerm,
      monthBranchEl: BRANCHES[monthP.branch].el,
      yearForPillar,
      dayMaster: DAYMASTER[dayStem.ko],
      ilju: { idx: dayP.idx, name: iljuName, han: iljuHan, text: ILJU[dayP.idx] },
      iljuLabel: `${iljuName}일주`,
    };
  }

  /* ── 2027 정미년 월별 흐름 ───────────────────────── */
  const REL = {
    same: { add: 6, tone: '비화', text: '내 기운이 그대로 커지는 달' },
    in: { add: 9, tone: '인성', text: '도움과 배움이 들어오는 달' },
    out: { add: 5, tone: '식상', text: '표현과 시도가 통하는 달' },
    wealth: { add: 7, tone: '재성', text: '움직인 만큼 실속이 붙는 달' },
    press: { add: 3, tone: '관성', text: '책임은 늘고 속도는 더디게 느껴지는 달' },
  };

  function relation(dm, other) {
    if (dm === other) return 'same';
    if (GENERATES[other] === dm) return 'in';
    if (GENERATES[dm] === other) return 'out';
    if (CONTROLS[dm] === other) return 'wealth';
    return 'press';
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000;
  }

  function year2027(result) {
    const dm = result.dmEl;
    const dayStemIdx = result.pillars.day.stem;
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const mp = monthPillarOf(2027, m, 15);
      const sGod = tenGod(dayStemIdx, mp.stem);
      const bGod = tenGod(dayStemIdx, BRANCH_QI[mp.branch]);
      const stemEl = STEMS[mp.stem].el;
      const branchEl = BRANCHES[mp.branch].el;
      const r1 = relation(dm, stemEl);
      const r2 = relation(dm, branchEl);
      const jitter = Math.round((hash(dm + ':' + m + ':2027') - 0.5) * 14);
      let score = 56 + REL[r1].add * 1.6 + REL[r2].add * 1.1 + jitter;
      score = Math.max(45, Math.min(96, Math.round(score)));
      months.push({
        m,
        stem: STEMS[mp.stem],
        branch: BRANCHES[mp.branch],
        stemGod: sGod,
        branchGod: bGod,
        score,
        tone: TENGOD[sGod].role,
        text: MONTH_THEME[m - 1],
        line: REL[r1].text,
      });
    }
    const avg = Math.round(months.reduce((a, b) => a + b.score, 0) / 12);
    const sorted = [...months].sort((a, b) => b.score - a.score);
    const best = sorted.slice(0, 3).map((x) => x.m);
    const caution = sorted[sorted.length - 1].m;
    const kw = YEAR_KEYWORDS[Math.floor(hash(dm + 'kw2027') * YEAR_KEYWORDS.length)];
    const yearGod = tenGod(dayStemIdx, 3); // 2027년 천간 정(丁)
    return { months, avg, best, caution, keyword: kw, dm, yearGod };
  }

  return {
    pillars, lunarToSolar, lunarMonthDays, hasLeap, jeolList, termMs,
    year2027, monthPillarOf, tenGod, relation,
    MIN_YEAR, MAX_YEAR,
  };
})();
