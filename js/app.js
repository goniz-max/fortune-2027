/* 별빛 공방 · 화면 로직 (무료 배포판 · 잠금 없음) */

const App = (function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const THREADS = 'https://www.threads.com/@hois264';

  function josa(word, withFinal, withoutFinal) {
    const w = String(word).trim();
    if (!w) return withoutFinal;
    const code = w.charCodeAt(w.length - 1);
    if (code < 0xac00 || code > 0xd7a3) return withoutFinal;
    return (code - 0xac00) % 28 !== 0 ? withFinal : withoutFinal;
  }
  // 한 문단에서 첫 문장만 (월별 조합이 길어지지 않게)
  function one(text) {
    const m = String(text).match(/^[^.!?]*[.!?]/);
    return m ? m[0] : text;
  }

  let lastSaju = null;
  let lastGender = 'f';
  let activeTab = 'saju';
  const tarotState = { love: null, wish: null };

  /* ── 토스트 ───────────────────────────────────────── */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2800);
  }

  /* ── 서비스 카드 ───────────────────────────────────── */
  function renderServices() {
    const grid = $('#serviceGrid');
    if (!grid) return;
    grid.innerHTML = ['saju', 'y2027', 'love', 'wish'].map((id) => {
      const p = SERVICES[id];
      return `
      <article class="product reveal" data-service="${p.id}" tabindex="0" role="button" aria-label="${p.name} 열기">
        <div class="product-art">
          <img src="${p.art}" alt="" loading="lazy">
          <span class="tag">무료</span>
          ${p.tag ? `<span class="tag tag-soft">${p.tag}</span>` : ''}
        </div>
        <div class="product-body">
          <h3>${p.name}</h3>
          <p>${p.desc}</p>
          <div class="product-foot">
            <span class="free">결제 없이</span>
            <span class="go">열기 <i aria-hidden="true">→</i></span>
          </div>
        </div>
      </article>`;
    }).join('');

    $$('.product', grid).forEach((card) => {
      const go = () => {
        switchTab(card.dataset.service);
        $('#studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      card.addEventListener('click', go);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  /* ── 탭 ───────────────────────────────────────────── */
  function switchTab(id) {
    activeTab = id;
    $$('.tab').forEach((t) => {
      const on = t.dataset.tab === id;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const panelKey = id === 'y2027' ? 'saju' : id;
    ['saju', 'love', 'wish'].forEach((k) => {
      const panel = document.getElementById('panel-' + k);
      if (panel) panel.hidden = k !== panelKey;
    });
    const submit = $('#sajuForm button[type="submit"]');
    if (submit) submit.textContent = id === 'y2027' ? '2027 신년사주 보기' : '내 사주 보기';
  }

  /* ── 입력 폼 ───────────────────────────────────────── */
  function buildForm() {
    const ySel = $('#fYear'), mSel = $('#fMonth'), dSel = $('#fDay'), hSel = $('#fHour'), miSel = $('#fMinute');
    let yOpts = '<option value="">태어난 해</option>';
    for (let y = 2049; y >= 1900; y--) yOpts += `<option value="${y}">${y}년</option>`;
    ySel.innerHTML = yOpts;
    let mOpts = '<option value="">월</option>';
    for (let m = 1; m <= 12; m++) mOpts += `<option value="${m}">${m}월</option>`;
    mSel.innerHTML = mOpts;
    let hOpts = '';
    for (let h = 0; h < 24; h++) hOpts += `<option value="${h}">${String(h).padStart(2, '0')}시</option>`;
    hSel.innerHTML = hOpts;
    let miOpts = '';
    for (let mi = 0; mi < 60; mi += 5) miOpts += `<option value="${mi}">${String(mi).padStart(2, '0')}분</option>`;
    miSel.innerHTML = miOpts;

    let lunarMode = false;
    const syncDays = () => {
      const y = Number(ySel.value) || 2000, m = Number(mSel.value) || 1;
      const leapOn = lunarMode && $('#fLeap') && $('#fLeap').checked;
      const days = lunarMode ? Manse.lunarMonthDays(y, m, leapOn) : new Date(y, m, 0).getDate();
      const prev = dSel.value;
      let opts = '<option value="">일</option>';
      for (let d = 1; d <= days; d++) opts += `<option value="${d}">${d}일</option>`;
      dSel.innerHTML = opts;
      if (prev && Number(prev) <= days) dSel.value = prev;
    };
    const syncLeap = () => {
      const wrap = $('#leapWrap');
      if (!wrap || wrap.hidden) return;
      const y = Number(ySel.value);
      const m = Number(mSel.value);
      const leapMonth = y ? Manse.hasLeap(y) : 0;
      const cb = $('#fLeap');
      const label = wrap.querySelector('span');
      if (label) label.textContent = leapMonth ? `윤${leapMonth}월` : '윤달';
      if (!leapMonth || leapMonth !== m) {
        cb.checked = false;
        cb.disabled = true;
        wrap.classList.add('is-off');
        wrap.title = leapMonth ? `이 해의 윤달은 ${leapMonth}월입니다` : '이 해에는 윤달이 없습니다';
      } else {
        cb.disabled = false;
        wrap.classList.remove('is-off');
        wrap.title = '';
      }
    };
    ySel.addEventListener('change', () => { syncLeap(); syncDays(); });
    mSel.addEventListener('change', () => { syncLeap(); syncDays(); });
    $('#fLeap').addEventListener('change', syncDays);
    syncDays();

    let solar = true;
    $$('.seg-btn[data-solar]').forEach((b) => {
      b.addEventListener('click', () => {
        solar = b.dataset.solar === '1';
        lunarMode = !solar;
        $$('.seg-btn[data-solar]').forEach((x) => x.classList.toggle('is-on', x === b));
        $('#leapWrap').hidden = solar;
        syncLeap();
        syncDays();
      });
    });

    // 시간을 모르는 경우가 많아 기본값을 '모름'으로 둡니다.
    const noTime = $('#fNoTime');
    const applyNoTime = () => {
      $('#timeRow').classList.toggle('is-off', noTime.checked);
      hSel.disabled = noTime.checked;
      miSel.disabled = noTime.checked;
    };
    noTime.checked = true;
    applyNoTime();
    noTime.addEventListener('change', applyNoTime);

    $$('.seg-btn[data-gender]').forEach((b) => {
      b.addEventListener('click', () => {
        lastGender = b.dataset.gender;
        $$('.seg-btn[data-gender]').forEach((x) => x.classList.toggle('is-on', x === b));
      });
    });

    $('#sajuForm').addEventListener('submit', (e) => {
      e.preventDefault();
      runSaju({ solar, noTime: noTime.checked });
    });
  }

  function runSaju(opts) {
    const err = $('#formError');
    err.hidden = true;
    const y = Number($('#fYear').value), m = Number($('#fMonth').value), d = Number($('#fDay').value);
    if (!y || !m || !d) {
      err.textContent = '생년월일을 모두 선택해 주세요.';
      err.hidden = false;
      return;
    }
    const input = {
      y, m, d,
      solar: opts.solar,
      leap: opts.solar ? false : $('#fLeap').checked,
      noTime: opts.noTime,
      hour: Number($('#fHour').value),
      minute: Number($('#fMinute').value),
    };
    let res;
    try {
      res = Manse.pillars(input);
    } catch (e) {
      err.textContent = e.message;
      err.hidden = false;
      return;
    }
    res.name = $('#fName').value.trim();
    res.gender = lastGender;
    res.f2027 = Manse.year2027(res);
    lastSaju = res;
    renderSaju(res);
    const el = $('#sajuResult');
    el.hidden = false;
    const target = activeTab === 'y2027' ? ($('#block2027') || el) : el;
    setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  /* ── 결과 렌더 ─────────────────────────────────────── */
  const EL_ORDER = ['목', '화', '토', '금', '수'];
  const elColor = (el) => (ELEMENTS[el] || {}).color || '#D4AF37';

  function pillarCol(res, key, label, isDay) {
    const p = res.pillars[key];
    const g = res.tenGods[key];
    if (!p) {
      return `<div class="pillar is-empty">
        <span class="pillar-label">${label}</span>
        <span class="god">—</span>
        <span class="glyph glyph-empty">?</span>
        <span class="glyph glyph-empty">?</span>
        <span class="god sub">—</span>
        <span class="pillar-ko">모름</span>
      </div>`;
    }
    const s = STEMS[p.stem], b = BRANCHES[p.branch];
    return `<div class="pillar ${isDay ? 'is-day' : ''}">
      <span class="pillar-label">${label}${isDay ? '<i>나</i>' : ''}</span>
      <span class="god">${g.stem}</span>
      <span class="glyph" style="--el:${elColor(s.el)}">${s.han}</span>
      <span class="glyph" style="--el:${elColor(b.el)}">${b.han}</span>
      <span class="god sub">${g.branch}</span>
      <span class="pillar-ko">${s.ko}${b.ko}</span>
    </div>`;
  }

  function barsHTML(res) {
    return EL_ORDER.map((k) => {
      const p = res.pct[k], c = res.counts[k];
      return `<div class="el-row">
        <span class="el-name" style="color:${elColor(k)}">${k}<i>${ELEMENTS[k].han}</i></span>
        <span class="el-track"><span class="el-fill" style="width:${Math.max(p, 2)}%;background:linear-gradient(90deg,${elColor(k)}55,${elColor(k)})"></span></span>
        <span class="el-val">${p}%<i>${c}개</i></span>
      </div>`;
    }).join('');
  }

  function graphHTML(y27) {
    const W = 340, H = 176, padL = 14, padR = 14, base = 136, top = 24;
    const xs = (i) => padL + (i * (W - padL - padR)) / 11;
    const ys = (s) => base - ((s - 40) / 58) * (base - top);
    const pts = y27.months.map((m, i) => [xs(i), ys(m.score)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const area = `${line} L${W - padR},${base + 10} L${padL},${base + 10} Z`;
    const dots = pts.map((p, i) => {
      const isBest = y27.best.includes(i + 1);
      const isCaution = y27.caution === i + 1;
      return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${isBest ? 4.4 : 2.6}"
        fill="${isBest ? '#F4E3AE' : isCaution ? '#B4705F' : '#0B1020'}"
        stroke="${isBest ? '#F4E3AE' : isCaution ? '#B4705F' : '#C9A227'}" stroke-width="1.4"/>`;
    }).join('');
    const labels = y27.months.map((m, i) => `<text x="${xs(i).toFixed(1)}" y="${base + 26}" text-anchor="middle"
      class="g-label ${y27.best.includes(i + 1) ? 'is-best' : ''}">${i + 1}</text>`).join('');
    return `<svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="2027년 월별 흐름 그래프">
      <defs>
        <linearGradient id="gfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#D4AF37" stop-opacity=".34"/>
          <stop offset="1" stop-color="#D4AF37" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="gline" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#9C7C2E"/><stop offset=".45" stop-color="#F4E3AE"/><stop offset="1" stop-color="#D4AF37"/>
        </linearGradient>
      </defs>
      ${[60, 70, 80, 90].map((v) => `<line x1="${padL}" y1="${ys(v).toFixed(1)}" x2="${W - padR}" y2="${ys(v).toFixed(1)}" stroke="#D4AF37" stroke-opacity=".10" stroke-dasharray="2 6"/>`).join('')}
      <path d="${area}" fill="url(#gfill)"/>
      <path d="${line}" fill="none" stroke="url(#gline)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      ${labels}
    </svg>`;
  }

  function strengthCard(res) {
    const s = STRENGTH[res.level];
    return `<div class="block strength-card">
      <div class="block-head"><h4>기운의 세기</h4><span>${s.label} · ${res.strength}점</span></div>
      <div class="gauge"><span style="width:${Math.min(Math.max(res.strength, 4), 100)}%"></span><i></i></div>
      <div class="gauge-scale"><span>신약 0</span><span>중화 50</span><span>신강 100</span></div>
      <p class="block-note">${s.summary}</p>
    </div>`;
  }

  function yongCard(res) {
    const y = res.yongsin;
    const e = ELEMENTS[y.el];
    const roleName = { 식상: '식상', 재성: '재성', 관성: '관성', 인성: '인성', 비겁: '비겁', 보완: '보완' }[y.role] || y.role;
    const note = (YONGSIN_NOTE[res.level + '-' + y.role] || YONGSIN_NOTE['중화-보완']);
    return `<div class="yong-card" style="--el:${e.color}">
      <div class="yong-head">
        <span class="yong-han">${e.han}</span>
        <div>
          <p class="eyebrow">용신 · 2027 개운 처방</p>
          <h4>${y.el} ${e.han} 기운을 채우세요</h4>
        </div>
        <span class="chip">${roleName}</span>
      </div>
      <p class="yong-note">${note}</p>
      <div class="yong-grid">
        <div><b>색</b><span>${e.color2}</span></div>
        <div><b>방향</b><span>${e.dir}</span></div>
        <div><b>습관</b><span>${e.habit}</span></div>
        <div><b>먹거리</b><span>${e.food}</span></div>
      </div>
      <p class="yong-avoid">${avoidText(res)}</p>
    </div>`;
  }

  function avoidText(res) {
    const el = res.avoidEl;
    const desc = ELEMENTS[el].desc;
    const pari = (w, a, b) => {
      const c = w.charCodeAt(w.length - 1);
      return ((c - 0xac00) % 28 !== 0) ? a : b;
    };
    const obj = desc + pari(desc, '을', '를');
    if (res.level === '신강') return `이미 넘치는 ${el} ${ELEMENTS[el].han} 기운은 줄이는 편이 좋습니다. ${obj} 앞세우는 선택은 한 박자 늦추세요.`;
    if (res.level === '신약') return `${el} ${ELEMENTS[el].han} 기운이 강해지면 오히려 나를 누릅니다. ${desc} 쪽 결정은 서두르지 말고 한 사람에게 먼저 물어보세요.`;
    return `${el} ${ELEMENTS[el].han} 기운이 가장 두껍습니다. ${obj} 앞세우는 선택은 한 번 더 점검하세요.`;
  }

  function sectionHTML(title, sub, paras, tip) {
    return `<section class="rsec">
      <div class="rsec-head"><h4>${title}</h4><span>${sub}</span></div>
      ${paras.map((p) => `<p>${p}</p>`).join('')}
      ${tip ? `<p class="rsec-tip"><b>올해의 실천</b> ${tip}</p>` : ''}
    </section>`;
  }

  function monthCards(res) {
    const y27 = res.f2027;
    return y27.months.map((m) => {
      const d = Y2027_DETAIL[m.m - 1];
      const sg = TENGOD[m.stemGod], bg = TENGOD[m.branchGod];
      const isBest = y27.best.includes(m.m);
      const isCare = y27.caution === m.m;
      return `<article class="mcard ${isBest ? 'is-best' : ''} ${isCare ? 'is-care' : ''}">
        <header class="mcard-head">
          <span class="mcard-m">${m.m}월</span>
          <div class="mcard-t">
            <b>${d.p}월 · ${m.text}</b>
            <span>${d.title}</span>
          </div>
          <span class="mcard-score">${m.score}</span>
        </header>
        <div class="mcard-bar"><i style="width:${m.score}%"></i></div>
        <div class="mcard-tags">
          ${isBest ? '<span class="tag-mini gold">기회의 달</span>' : ''}
          ${isCare ? '<span class="tag-mini clay">조심할 달</span>' : ''}
          <span class="tag-mini">${m.stemGod} · ${m.branchGod}</span>
        </div>
        <dl class="mcard-body">
          <div><dt>흐름</dt><dd>${d.flow}</dd></div>
          <div><dt>일·재물</dt><dd>${one(d.work)} ${one(sg.money)}</dd></div>
          <div><dt>관계·연애</dt><dd>${one(d.love)} ${one(bg.love)}</dd></div>
          <div><dt>조심할 점</dt><dd>${one(d.care)} ${one(sg.care)}</dd></div>
        </dl>      </article>`;
    }).join('');
  }

  function renderSaju(res) {
    const el = $('#sajuResult');
    const y27 = res.f2027;
    const dm = res.dayMaster;
    const lv = STRENGTH[res.level];
    const name = res.name ? esc(res.name) + '님의' : '당신의';
    const timeTxt = res.noTime ? '시간 모름' : String(res.hour).padStart(2, '0') + ':' + String(res.minute).padStart(2, '0');
    const inputTxt = res.input.solar
      ? `양력 ${res.input.y}. ${res.input.m}. ${res.input.d}`
      : `음력 ${res.input.y}. ${res.input.m}. ${res.input.d}${res.input.leap ? ' (윤달)' : ''}`;
    const e = ELEMENTS[res.yongsin.el];
    const gm = res.gongmang;

    el.innerHTML = `
      <div class="result-head">
        <p class="eyebrow">사주 원국</p>
        <h3>${name} 여덟 글자</h3>
        <p class="result-meta">${inputTxt} · ${timeTxt} · ${res.gender === 'm' ? '남성' : '여성'} · ${res.iljuLabel}</p>
      </div>

      <div class="pillar-wrap">
        ${pillarCol(res, 'year', '연주', false)}
        ${pillarCol(res, 'month', '월주', false)}
        ${pillarCol(res, 'day', '일주', true)}
        ${pillarCol(res, 'hour', '시주', false)}
      </div>
      <p class="pillar-note">${res.noTime
        ? '시간을 몰라 시주는 비워 두었습니다. 세 기둥만으로도 충분히 읽을 수 있습니다.'
        : `${res.monthTerm ? res.monthTerm.name : '절기'} 절입 시각을 기준으로 월주를 세웠습니다.`}</p>

      <div class="dm-card">
        <div class="dm-top">
          <span class="dm-han" style="--el:${elColor(res.dmEl)}">${res.dayStem.han}</span>
          <div class="dm-title">
            <p>일간 · 나를 나타내는 글자</p>
            <h4>${res.dayStem.ko}${res.dmEl}, <span>${dm.line}</span></h4>
          </div>
        </div>
        <div class="chips">${res.dayStem.keys.map((k) => `<span class="chip">${k}</span>`).join('')}</div>
        <p class="dm-body">${dm.deep}</p>
        <div class="dm-facts">
          <div><b>잘 맞는 일</b><span>${dm.good}</span></div>
          <div><b>지켜볼 점</b><span>${dm.watch}</span></div>
        </div>
      </div>

      <div class="block ilju-card">
        <div class="block-head"><h4>${res.iljuLabel} · ${res.ilju.han}</h4><span>60갑자 일주</span></div>
        <p class="ilju-text">${res.ilju.text}</p>
      </div>

      <div class="block">
        <div class="block-head"><h4>오행의 균형</h4><span>여덟 글자 기준</span></div>
        <div class="el-chart">${barsHTML(res)}</div>
        <p class="block-note">${res.strongest}${josa(res.strongest, '이', '가')} 가장 많고 ${res.weakest}${josa(res.weakest, '이', '가')} 가장 적습니다. 넘치는 쪽은 이미 익숙한 재주이고, 비어 있는 쪽이 앞으로 채울 여지입니다. 아래 용신은 그 여지를 채우는 방향입니다.</p>
      </div>

      ${strengthCard(res)}
      ${yongCard(res)}

      <div class="block gongmang-card">
        <div class="block-head"><h4>공망</h4><span>비어 있는 두 자리</span></div>
        <p class="block-note">${gm.hits.length
          ? `공망은 ${gm.labels.join(', ')}입니다. ${gm.hits.join(', ')} 자리에 그 기운이 걸렸습니다. 이 자리는 애써도 채워지지 않는 곳이라, 힘을 덜 쏟고 다른 곳에 쓰는 편이 낫습니다.`
          : `공망은 ${gm.labels.join(', ')}입니다. 여덟 글자 안에 그 자리가 없어 이번 사주에서는 크게 작용하지 않습니다. 걱정할 자리는 아닙니다.`}</p>
      </div>

      ${sectionHTML('재물과 소비', '돈이 들어오는 방식과 새는 자리',
        [dm.money, lv.money],
        `지갑이나 카드는 ${e.color2} 계열로 맞추고, 큰 지출은 하루 묵혀 결정하세요.`)}
      ${sectionHTML('직업과 적성', '힘을 써야 하는 자리',
        [dm.career, lv.career],
        `용신은 ${res.yongsin.el}입니다. ${ELEMENTS[res.yongsin.el].desc} 쪽 일에서 성과가 빨리 납니다.`)}
      ${sectionHTML('연애와 인연', '가까워지는 방식과 어긋나는 지점',
        [dm.love, lv.love],
        `이번 해에는 ${res.f2027.best.slice().sort((a, b) => a - b).slice(0, 2).join('월과 ')}월에 인연의 장면이 열립니다. 그 달에는 약속을 미루지 마세요.`)}
      ${sectionHTML('건강과 컨디션', '먼저 지치는 자리',
        [dm.health, lv.health],
        `${ELEMENTS[res.yongsin.el].habit} — 이 하나만 3주 해 보세요.`)}

      <div class="block" id="block2027">
        <div class="block-head"><h4>2027 정미년의 흐름</h4><span>정미년 · 총운 ${y27.avg}점</span></div>
        <p class="block-note year-lead">${Y2027_YEAR.flow}</p>
        <p class="block-note">${y27.yearGod}의 기운이 들어오는 해입니다. ${TENGOD[y27.yearGod].year}</p>
        <div class="graph-wrap">
          ${graphHTML(y27)}
          <div class="graph-key">
            <span class="gk"><i class="dot gold"></i>기회의 달</span>
            <span class="gk"><i class="dot clay"></i>조심할 달</span>
          </div>
        </div>
        <div class="year-top">
          <div class="year-kw"><p>2027년의 키워드</p><strong>${y27.keyword}</strong></div>
          <div class="year-best"><p>세 번의 기회</p><span>${y27.best.slice().sort((a, b) => a - b).map((m) => m + '월').join(', ')}</span></div>
        </div>
        <p class="block-note">${Y2027_YEAR.mood}</p>
      </div>

      <div class="block month-block">
        <div class="block-head"><h4>열두 달 상세</h4><span>2027 · 월별 리포트</span></div>
        <div class="month-list">${monthCards(res)}</div>
      </div>

      <div class="share-band">
        <p class="eyebrow">결과 카드</p>
        <h4>이 리포트를 카드로 저장하세요</h4>
        <p>이미지로 저장해 스레드에 올리면, 같은 고민을 가진 사람에게 닿습니다.</p>
        <button class="btn btn-gold wide" type="button" data-share="saju">결과 카드 이미지로 저장</button>
        <a class="btn btn-line wide" href="${THREADS}" target="_blank" rel="noopener">스레드 @hois264 보기</a>
        <p class="cta-foot">더 많은 연애·관계 이야기는 스레드 <a href="${THREADS}" target="_blank" rel="noopener">@hois264</a>에서 이어집니다.</p>
      </div>`;

    $$('[data-share]', el).forEach((b) => b.addEventListener('click', () => saveShare(b.dataset.share)));
  }

  /* ── 결과 카드 PNG ─────────────────────────────────── */
  function makeCanvas() {
    const W = 1080, H = 1620;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, '#0A0E1C'); bg.addColorStop(0.55, '#101731'); bg.addColorStop(1, '#080B16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W / 2, H * 0.24, 10, W / 2, H * 0.24, W * 0.78);
    glow.addColorStop(0, 'rgba(244,227,174,.18)');
    glow.addColorStop(0.45, 'rgba(212,175,55,.08)');
    glow.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    let seed = 20270101;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    for (let i = 0; i < 170; i++) {
      const x = rnd() * W, y = rnd() * H, r = rnd() * 1.9 + 0.4;
      ctx.globalAlpha = 0.08 + rnd() * 0.38;
      ctx.fillStyle = rnd() > 0.82 ? '#F4E3AE' : '#F5F0E6';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#C9A227';
    ctx.lineWidth = 3; ctx.strokeRect(52, 52, W - 104, H - 104);
    ctx.globalAlpha = 0.4; ctx.lineWidth = 1; ctx.strokeRect(68, 68, W - 136, H - 136); ctx.globalAlpha = 1;
    return { cv, ctx, W, H };
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    let cy = y;
    words.forEach((w) => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = w;
        cy += lineHeight;
      } else {
        line = test;
      }
    });
    if (line) ctx.fillText(line, x, cy);
    return cy;
  }

  function brandFooter(ctx, W, H, note) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244,227,174,.85)';
    ctx.font = '500 27px "Hahmlet", "Pretendard", serif';
    ctx.fillText('@hois264 · 별빛 공방', W / 2, H - 132);
    ctx.fillStyle = 'rgba(245,240,230,.42)';
    ctx.font = '400 21px "Pretendard", sans-serif';
    ctx.fillText(note, W / 2, H - 100);
  }

  function paintBrandTop(ctx, W) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#D4AF37';
    ctx.font = '500 30px "Hahmlet", serif';
    ctx.fillText('별빛 공방', W / 2, 166);
    ctx.fillStyle = 'rgba(245,240,230,.5)';
    ctx.font = '400 21px "Pretendard", sans-serif';
    ctx.fillText('무료 사주와 타로 · 만세력 계산', W / 2, 202);
  }

  function saveShare(kind) {
    if (kind === 'saju') return shareSaju();
    return shareTarot(kind);
  }

  function shareSaju() {
    if (!lastSaju) { toast('먼저 사주를 봐 주세요.'); return; }
    const { cv, ctx, W, H } = makeCanvas();
    const r = lastSaju, y27 = r.f2027;
    const serif = '"Hahmlet", "Nanum Myeongjo", serif';
    const sans = '"Pretendard", "Apple SD Gothic Neo", sans-serif';

    paintBrandTop(ctx, W);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5F0E6';
    ctx.font = `500 46px ${serif}`;
    ctx.fillText(r.name ? `${r.name}님의 2027` : '2027년의 나', W / 2, 296);

    const birth = `${r.solar.y}. ${r.solar.m}. ${r.solar.d}` + (r.noTime ? ' · 시간 모름' : ` · ${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}`);
    ctx.fillStyle = 'rgba(245,240,230,.5)';
    ctx.font = `400 23px ${sans}`;
    ctx.fillText(`${birth} · ${r.iljuLabel}`, W / 2, 336);

    // 중앙 문양
    ctx.save();
    ctx.translate(W / 2, 470);
    ctx.strokeStyle = 'rgba(212,175,55,.5)';
    ctx.lineWidth = 1.6;
    [122, 96].forEach((rad) => { ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke(); });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 96, Math.sin(a) * 96);
      ctx.lineTo(Math.cos(a) * (i % 3 === 0 ? 140 : 122), Math.sin(a) * (i % 3 === 0 ? 140 : 122));
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(244,227,174,.9)';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F4E3AE';
    ctx.font = `600 90px ${serif}`;
    ctx.fillText(y27.keyword, W / 2, 660);

    ctx.fillStyle = 'rgba(245,240,230,.55)';
    ctx.font = `400 24px ${sans}`;
    ctx.fillText(`일간 ${r.dayStem.ko}${r.dmEl} · ${r.level} · 2027 총운 ${y27.avg}점`, W / 2, 706);

    // 오행
    let y = 790;
    ctx.textAlign = 'left';
    EL_ORDER.forEach((k) => {
      ctx.fillStyle = 'rgba(245,240,230,.75)';
      ctx.font = `400 26px ${sans}`;
      ctx.fillText(k, 212, y);
      const trackX = 268, trackW = 500;
      ctx.fillStyle = 'rgba(245,240,230,.10)';
      ctx.fillRect(trackX, y - 15, trackW, 9);
      const g = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
      g.addColorStop(0, elColor(k) + '77'); g.addColorStop(1, elColor(k));
      ctx.fillStyle = g;
      ctx.fillRect(trackX, y - 15, Math.max(trackW * r.pct[k] / 100, 6), 9);
      ctx.fillStyle = 'rgba(245,240,230,.55)';
      ctx.textAlign = 'right';
      ctx.font = `400 22px ${sans}`;
      ctx.fillText(r.pct[k] + '%', 862, y);
      ctx.textAlign = 'left';
      y += 52;
    });

    // 용신
    const e = ELEMENTS[r.yongsin.el];
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244,227,174,.9)';
    ctx.font = `500 26px ${sans}`;
    ctx.fillText(`용신 ${r.yongsin.el} ${e.han} · ${e.color2} · ${e.dir} · ${e.habit}`, W / 2, y + 42);

    ctx.fillStyle = 'rgba(245,240,230,.62)';
    ctx.font = `400 22px ${sans}`;
    ctx.fillText(`기회의 달 ${y27.best.slice().sort((a, b) => a - b).map((m) => m + '월').join(', ')} · 조심할 달 ${y27.caution}월`, W / 2, y + 86);

    // 사주 여덟 글자
    const pillars = [
      { label: '연주', p: r.pillars.year },
      { label: '월주', p: r.pillars.month },
      { label: '일주', p: r.pillars.day },
      { label: '시주', p: r.pillars.hour },
    ];
    const startX = W / 2 - 3 * 88;
    pillars.forEach((it, i) => {
      const cx = startX + i * 176;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(245,240,230,.35)';
      ctx.font = `400 19px ${sans}`;
      ctx.fillText(it.label, cx, H - 300);
      if (it.p) {
        const s = STEMS[it.p.stem], b = BRANCHES[it.p.branch];
        ctx.fillStyle = elColor(s.el);
        ctx.font = `500 44px ${serif}`;
        ctx.fillText(s.han, cx - 24, H - 246);
        ctx.fillStyle = elColor(b.el);
        ctx.fillText(b.han, cx + 24, H - 246);
      } else {
        ctx.fillStyle = 'rgba(245,240,230,.2)';
        ctx.font = `500 44px ${serif}`;
        ctx.fillText('? ?', cx, H - 246);
      }
    });

    brandFooter(ctx, W, H, 'threads.com/@hois264');
    download(cv, `byeolbit-2027-${r.name || 'saju'}.png`);
  }

  function shareTarot(mode) {
    const st = tarotState[mode];
    if (!st || !st.cards || !st.cards.length) { toast('먼저 카드를 뽑아 주세요.'); return; }
    const { cv, ctx, W, H } = makeCanvas();
    const serif = '"Hahmlet", serif';
    const sans = '"Pretendard", sans-serif';
    paintBrandTop(ctx, W);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5F0E6';
    ctx.font = `500 44px ${serif}`;
    ctx.fillText(mode === 'love' ? '오늘의 연애 세 장' : '소원 세 장', W / 2, 292);

    const sp = SPREADS[mode];
    let y = 372;
    st.cards.forEach((c, i) => {
      const card = c.card;
      const set = mode === 'love'
        ? (c.reversed ? card.love.rev : card.love.up)
        : (c.reversed ? card.wish.rev : card.wish.up);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(212,175,55,.9)';
      ctx.font = `400 21px ${sans}`;
      ctx.fillText(sp.pos[i].label, 150, y);
      ctx.fillStyle = '#F4E3AE';
      ctx.font = `500 40px ${serif}`;
      ctx.fillText(`${card.n}. ${card.name}${c.reversed ? ' (역)' : ''}`, 150, y + 48);
      ctx.fillStyle = 'rgba(245,240,230,.82)';
      ctx.font = `400 23px ${sans}`;
      const end = wrapText(ctx, set.msg, 150, y + 92, 780, 34);
      ctx.fillStyle = 'rgba(245,240,230,.52)';
      ctx.font = `400 21px ${sans}`;
      const end2 = wrapText(ctx, set.act, 150, end + 44, 780, 31);
      y = end2 + 92;
    });

    ctx.strokeStyle = 'rgba(212,175,55,.28)';
    ctx.beginPath(); ctx.moveTo(150, y - 26); ctx.lineTo(W - 150, y - 26); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244,227,174,.85)';
    ctx.font = `500 25px ${sans}`;
    ctx.fillText('세 장을 겹친 종합 처방전은 별빛 공방에서 무료로', W / 2, y + 24);

    brandFooter(ctx, W, H, 'threads.com/@hois264');
    download(cv, `byeolbit-tarot-${mode}.png`);
  }

  function download(cv, filename) {
    cv.toBlob((blob) => {
      if (!blob) { toast('이미지를 만들지 못했습니다.'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('결과 카드를 저장했습니다.');
    }, 'image/png');
  }

  /* ── 스크롤 등장 ───────────────────────────────────── */
  function revealOnScroll() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach((e) => io.observe(e));
  }

  /* ── 초기화 ────────────────────────────────────────── */
  function init() {
    renderServices();
    buildForm();
    TarotUI.init('love', tarotState);
    TarotUI.init('wish', tarotState);
    revealOnScroll();

    $$('.tab').forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.tab)));
    $$('[data-go="studio"]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.tab) switchTab(b.dataset.tab);
      $('#studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    const bar = $('#topbar');
    const onScroll = () => bar.classList.toggle('is-solid', window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  return { init, toast, switchTab, saveShare, tarotState };
})();

document.addEventListener('DOMContentLoaded', App.init);
