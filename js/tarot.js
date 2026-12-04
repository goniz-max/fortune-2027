/* 별빛 공방 · 타로 스프레드 (무료 배포판) */

const TarotUI = (function () {
  const CAP = { love: 'Love', wish: 'Wish' };

  function josa(word, withFinal, withoutFinal) {
    const w = String(word).trim();
    if (!w) return withoutFinal;
    const code = w.charCodeAt(w.length - 1);
    if (code < 0xac00 || code > 0xd7a3) return withoutFinal;
    return (code - 0xac00) % 28 !== 0 ? withFinal : withoutFinal;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function backHTML(i) {
    return `<button class="tcard" type="button" data-i="${i}" aria-label="카드 ${i + 1}">
      <span class="tcard-inner">
        <span class="tcard-face tcard-back"><img src="assets/tarot-back.svg" alt=""></span>
        <span class="tcard-face tcard-front"></span>
      </span>
    </button>`;
  }

  function frontHTML(card, reversed) {
    return `<span class="tf-num">${card.n}</span>
      <span class="tf-sym" aria-hidden="true">${card.sym}</span>
      <span class="tf-name">${card.name}</span>
      <span class="tf-en">${card.en}</span>
      <span class="tf-key">${(reversed ? card.rev : card.up)[0]}</span>`;
  }

  function init(mode, store) {
    const spread = document.getElementById('spread' + CAP[mode]);
    const btn = document.getElementById('draw' + CAP[mode]);
    if (!spread || !btn) return null;

    const deck = shuffle(TAROT.map((c, i) => i)).slice(0, 7);
    store[mode] = { deck, picked: [], drawn: false, cards: [] };
    const st = store[mode];

    spread.innerHTML = deck.map((_, i) => backHTML(i)).join('');
    spread.classList.remove('is-read');
    btn.disabled = true;
    btn.textContent = '세 장을 고르세요 (0/3)';

    spread.querySelectorAll('.tcard').forEach((el) => {
      el.addEventListener('click', () => pick(mode, Number(el.dataset.i), st, spread, btn));
    });

    btn.onclick = () => draw(mode, st);
    return st;
  }

  function pick(mode, i, st, spread, btn) {
    if (st.drawn) return;
    const el = spread.querySelector(`.tcard[data-i="${i}"]`);
    if (!el) return;
    const at = st.picked.indexOf(i);
    if (at >= 0) {
      st.picked.splice(at, 1);
      el.classList.remove('is-picked');
      el.style.removeProperty('--order');
    } else {
      if (st.picked.length >= 3) return;
      st.picked.push(i);
      el.classList.add('is-picked');
      el.style.setProperty('--order', st.picked.length - 1);
    }
    btn.disabled = st.picked.length !== 3;
    btn.textContent = st.picked.length === 3 ? '카드 읽기' : `세 장을 고르세요 (${st.picked.length}/3)`;
  }

  function draw(mode, st) {
    if (st.picked.length !== 3 || st.drawn) return;
    st.drawn = true;
    const spread = document.getElementById('spread' + CAP[mode]);
    const btn = document.getElementById('draw' + CAP[mode]);

    const pickedIdx = st.picked.slice();
    const cards = pickedIdx.map((deckPos) => {
      const card = TAROT[st.deck[deckPos]];
      const reversed = Math.random() < 0.32;
      return { card, reversed };
    });
    st.cards = cards;

    pickedIdx.forEach((deckPos, k) => {
      const el = spread.querySelector(`.tcard[data-i="${deckPos}"]`);
      const front = el.querySelector('.tcard-front');
      front.innerHTML = frontHTML(cards[k].card, cards[k].reversed);
      if (cards[k].reversed) front.classList.add('is-rev');
      setTimeout(() => {
        el.classList.add('is-flipped');
        el.classList.add('is-reading');
      }, 200 + k * 260);
    });

    spread.querySelectorAll('.tcard:not(.is-picked)').forEach((el) => el.classList.add('is-dim'));
    btn.disabled = true;
    btn.textContent = '카드가 놓였습니다';

    setTimeout(() => {
      renderReading(mode, cards);
      const result = document.getElementById(mode + 'Result');
      result.hidden = false;
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200 + 3 * 260 + 320);

    setTimeout(() => spread.classList.add('is-read'), 1600);
  }

  function renderReading(mode, cards) {
    const sp = SPREADS[mode];
    const result = document.getElementById(mode + 'Result');
    const isLove = mode === 'love';
    const rows = cards.map((c) => (c.reversed ? c.card.love.rev : c.card.love.up));
    const wishRows = cards.map((c) => (c.reversed ? c.card.wish.rev : c.card.wish.up));

    const posBlocks = cards.map((c, k) => {
      const card = c.card;
      const set = isLove ? rows[k] : wishRows[k];
      const keys = (c.reversed ? card.rev : card.up).map((x) => `<span class="tkey">${x}</span>`).join('');
      return `<div class="pos-block">
        <div class="pos-head">
          <span class="pos-no">${String(k + 1).padStart(2, '0')}</span>
          <div>
            <p class="pos-label">${sp.pos[k].label}</p>
            <p class="pos-hint">${sp.pos[k].hint}</p>
          </div>
          <span class="pos-card">${card.name}${c.reversed ? ' 역방향' : ''}</span>
        </div>
        <div class="pos-flow">
          <p><b>핵심 메시지</b>${set.msg}</p>
          ${k === 1 ? `<p><b>${isLove ? '상대의 속마음' : '지금 상황'}</b>${isLove ? set.other : set.now}</p>` : ''}
          <p><b>현실 조언</b>${set.act}</p>
        </div>
        <div class="pos-keys">${keys}</div>
      </div>`;
    }).join('');

    const nm = (c) => `${c.card.name}${c.reversed ? ' 역방향' : ''}`;
    const revCount = cards.filter((c) => c.reversed).length;
    const temp = revCount === 0
      ? '세 장이 모두 앞을 보고 있습니다. 흐름이 열려 있으니 지금 움직이는 쪽이 유리합니다.'
      : revCount === 3
        ? '세 장이 모두 뒤집혀 있습니다. 밖으로 밀기보다 안을 정리하는 쪽이 지금은 맞습니다.'
        : `${revCount}장이 뒤집혀 있습니다. 한쪽은 열려 있고 한쪽은 막혀 있으니, 막힌 자리를 먼저 풀어야 나머지가 돕니다.`;

    const c1 = cards[0], c2 = cards[1], c3 = cards[2];
    const r1 = isLove ? rows[0] : wishRows[0];
    const r2 = isLove ? rows[1] : wishRows[1];
    const r3 = isLove ? rows[2] : wishRows[2];

    const synth = isLove
      ? `세 장을 겹쳐 보면 이 관계의 중심에는 <b>${nm(c1)}</b>${josa(nm(c1), '이', '가')} 있습니다. ${r1.msg} `
        + `상대 쪽에는 <b>${nm(c2)}</b>${josa(nm(c2), '이', '가')} 놓였습니다. ${r2.msg} `
        + `두 사람 사이에 다가오는 장면은 <b>${nm(c3)}</b>입니다. ${r3.msg} `
        + `정리하면, 지금 필요한 것은 상대의 마음을 맞히는 일이 아니라 내가 무엇을 원하는지 분명히 아는 일입니다. ${temp}`
      : `세 장을 겹쳐 보면 이 소원의 바닥에는 <b>${nm(c1)}</b>${josa(nm(c1), '이', '가')} 깔려 있습니다. ${r1.msg} `
        + `지금 필요한 것은 <b>${nm(c2)}</b>${josa(nm(c2), '이', '가')} 가리키는 방향입니다. ${r2.msg} `
        + `소원이 열리는 방식은 <b>${nm(c3)}</b>입니다. ${r3.msg} `
        + `정리하면, 이 소원은 한 번에 열리지 않습니다. 지금 할 수 있는 가장 작은 행동부터 시작하세요. ${temp}`;

    result.innerHTML = `
      <div class="reading-head">
        <p class="eyebrow">${sp.title}</p>
        <h3>세 장의 카드가 놓였습니다</h3>
        <p class="reading-sub">${sp.desc}</p>
      </div>
      <div class="reading-cards">
        ${cards.map((c, k) => `<div class="rcard${c.reversed ? ' is-rev' : ''}">
          <div class="rcard-inner">
            <span class="tf-num">${c.card.n}</span>
            <span class="tf-sym">${c.card.sym}</span>
            <span class="tf-name">${c.card.name}</span>
            <span class="tf-key">${(c.reversed ? c.card.rev : c.card.up)[0]}</span>
          </div>
          <span class="rcard-pos">${sp.pos[k].label}${c.reversed ? ' · 역' : ''}</span>
        </div>`).join('')}
      </div>
      <div class="reading-body">
        ${posBlocks}
        <div class="synth">
          <p class="synth-label">세 장을 겹친 종합 처방전</p>
          <p class="synth-text">${synth}</p>
          <div class="rx-grid">
            <div><b>이번 주에 할 일</b><span>${r2.act}</span></div>
            <div><b>이번 달에 볼 것</b><span>${r3.act}</span></div>
            <div><b>기억할 한 줄</b><span>${r1.msg}</span></div>
          </div>
        </div>
        <div class="share-band">
          <p class="eyebrow">결과 카드</p>
          <h4>세 장을 이미지로 저장하세요</h4>
          <p>저장한 카드를 스레드에 올리면 같은 고민을 가진 사람에게 닿습니다.</p>
          <button class="btn btn-gold wide" type="button" data-share="${mode}">결과 카드 이미지로 저장</button>
          <a class="btn btn-line wide" href="https://www.threads.com/@hois264" target="_blank" rel="noopener">스레드 @hois264 보기</a>
        </div>
      </div>`;

    const btn = result.querySelector('[data-share]');
    if (btn) btn.addEventListener('click', () => App.saveShare(mode));
  }

  return { init };
})();
