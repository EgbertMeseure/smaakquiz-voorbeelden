/* Copyright (c) 2026 Egbert Meseure. All rights reserved. */
/* Gedeeld voor de drie demo's (na quiz.js geladen):
   1. één klik per vraag: antwoord kiezen = meteen door naar de volgende vraag;
   2. overzichtelijke kaarten met echte foto, prijs, smaaklabels, één zin en een rustige feitenrij;
   3. op gsm: tabbladen per prijsklasse en een veegrij met de 5 flessen. */
(function () {
  const IS_WINE = typeof WINES !== 'undefined';
  const ITEMS = IS_WINE ? WINES : SPIRITS;
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DELAY = REDUCED ? 0 : 200;
  const answered = new Set();
  let busy = false, editing = false, activeTier = 0;

  /* Smaakprofielen voor de wijnvraag (vervangt de schuifjes). */
  const WINE_TASTE = {
    fris: { round: .2, body: .3, earthy: .35, sweet: .1 },
    rond: { round: .8, body: .6, earthy: .45, sweet: .2 },
    vol: { round: .6, body: .85, earthy: .7, sweet: .1 },
    zacht: { round: .6, body: .4, earthy: .3, sweet: .8 },
    any: { round: .5, body: .5, earthy: .5, sweet: .2 }
  };

  /* ---------- 1. één klik per vraag ---------- */
  function setAnswer(q, v) {
    if (IS_WINE) {
      if (q === 'occ') st.occ = v;
      else if (q === 'food') st.food = v === 'any' ? [] : [v];
      else if (q === 'color') st.color = [v];
      else if (q === 'taste') { st.taste = Object.assign({}, WINE_TASTE[v]); st.tasteKey = v; }
      else if (q === 'region') { st.region = v === 'any' ? [] : [v]; st.style = null; }
    } else {
      if (q === 'occ' || q === 'serve') st[q] = v;
      else if (q === 'strength') st.strength = v === 'any' ? null : v;
      else if (q === 'type') st.type = [v];
      else if (q === 'taste') st.taste = v === 'any' ? [] : [v];
    }
    st['_' + q] = v;
    answered.add(q);
  }
  function markGroup(q, v) {
    document.querySelectorAll(`[data-q="${q}"] [data-v]`).forEach(b => {
      const on = b.dataset.v === v;
      b.classList.toggle('sel', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function stepOf(q) { return QUESTIONS.includes(q) ? q : null; }
  function nextIndex(cur) {
    if (editing) {
      const open = QUESTIONS.find(q => !answered.has(q));
      return flow.indexOf(open || 'result');
    }
    return cur + 1;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-q] [data-v]');
    if (!b) return;
    const g = b.closest('[data-q]');
    const stepEl = b.closest('.step');
    if (!stepEl || !stepOf(stepEl.dataset.s)) return;
    e.stopPropagation();
    e.preventDefault();
    if (busy || !stepEl.classList.contains('on')) return;
    busy = true;
    const q = g.dataset.q, v = b.dataset.v;
    setAnswer(q, v);
    markGroup(q, v);
    setTimeout(() => {
      idx = nextIndex(flow.indexOf(stepEl.dataset.s));
      editing = false;
      show();
      busy = false;
    }, DELAY);
  }, true);

  /* Chip = die vraag opnieuw openen; daarna verder naar wat nog open staat of het resultaat. */
  const box = document.getElementById('answers');
  if (box) box.addEventListener('click', e => {
    if (e.target.closest('[data-jump]')) editing = true;
  }, true);

  /* Telling per antwoord, ook voor "Geen voorkeur" en de wijnsmaak. */
  const origCount = countFor;
  countFor = function (q, v) {
    const s = snapshot();
    if (IS_WINE && q === 'taste') return ITEMS.filter(w => hardMatch(w, s)).length;
    if (v === 'any' && q !== 'type' && q !== 'color') {
      s[q] = Array.isArray(s[q]) ? [] : null;
      return ITEMS.filter(w => hardMatch(w, s)).length;
    }
    if (q === 'type' || q === 'color') { s[q] = [v]; return ITEMS.filter(w => hardMatch(w, s)).length; }
    return origCount(q, v);
  };

  const origShow = show;
  show = function () {
    origShow();
    const key = flow[idx];
    const isQ = QUESTIONS.includes(key);
    document.body.classList.toggle('on-question', isQ);
    const nb = document.getElementById('qnext'), sk = document.getElementById('qskip');
    if (nb) nb.style.display = isQ || key === 'thanks' ? 'none' : '';
    if (sk) sk.style.display = 'none';
    if (isQ) markGroup(key, st['_' + key]);
    const h = document.querySelector('.step.on h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    const top = document.getElementById('quiz');
    if (top && window.innerWidth < 760) top.scrollIntoView({ block: 'start' });
  };

  const origReset = resetQuiz;
  resetQuiz = function () {
    answered.clear(); editing = false; activeTier = 0;
    QUESTIONS.forEach(q => { delete st['_' + q]; });
    if (IS_WINE) st.tasteKey = null;
    origReset();
    document.querySelectorAll('[aria-pressed="true"][data-v]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  };

  /* Chips: één label per vraag, ook voor de wijnsmaak en "Geen voorkeur". */
  const origAnswers = renderAnswers;
  renderAnswers = function () {
    origAnswers();
    const bx = document.getElementById('answers');
    if (!bx || flow[idx] === 'thanks') return;
    const chips = QUESTIONS.filter(q => answered.has(q)).map(q => {
      const v = st['_' + q];
      const btn = document.querySelector(`[data-q="${q}"] [data-v="${v}"]`);
      let label = v;
      if (btn) {
        const sp = btn.querySelector('[data-i18n]');
        if (sp) label = sp.textContent.trim();
        else { const c = btn.cloneNode(true); c.querySelectorAll('.cnt,small').forEach(n => n.remove()); label = c.textContent.trim(); }
      }
      return `<button type="button" class="ans-chip" data-jump="${q}">${label}</button>`;
    });
    bx.hidden = !chips.length;
    bx.innerHTML = chips.join('');
  };

  /* ---------- 2. kaarten ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function price(w) {
    const n = Number(w.price);
    return isFinite(n) ? '€ ' + n.toFixed(2).replace('.', ',') : '€ —';
  }
  function short(label) { return String(label).split(' / ')[0]; }
  function tags(w) {
    if (!IS_WINE) return (w.taste || []).slice(0, 3).map(x => short(t('opt.taste.' + x)));
    const out = [];
    if (w.round <= .35) out.push(t('taste.chip.fresh')); else if (w.round >= .65) out.push(t('taste.chip.round'));
    if (w.body <= .35) out.push(t('taste.chip.light')); else if (w.body >= .65) out.push(t('taste.chip.full'));
    if (w.earthy <= .35) out.push(t('taste.chip.fruit')); else if (w.earthy >= .65) out.push(t('taste.chip.earthy'));
    if (w.sweet >= .5) out.push(t('taste.chip.soft'));
    return out.slice(0, 3);
  }
  function sentence(w) {
    if (IS_WINE) {
      const f = (w.food || []).slice(0, 2).map(x => t('opt.food.' + x).toLowerCase());
      return f.length ? t('card.food', { food: f.join(t('card.and')) }) : wineDesc(w);
    }
    const sv = (w.serve || [])[0];
    return (w.style ? w.style + '. ' : '') + (sv ? t('card.serve.' + sv) : '');
  }
  function facts(w) {
    if (IS_WINE) return [w.region, w.country ? t('country.' + w.country) : '', w.grape].filter(Boolean);
    return [itemArea(w), w.abv != null ? String(w.abv).replace('.', ',') + '%' : '', w.size].filter(Boolean);
  }
  function nameOf(w) { return IS_WINE ? wineName(w) : itemName(w); }
  function qtyCtl(w) {
    const n = parseInt(st.qtys[w.id], 10) || 0;
    return `<div class="qty cq" data-id="${esc(w.id)}">
      <button type="button" data-d="-1" aria-label="${esc(t('form.less'))}">−</button>
      <input value="${n}" inputmode="numeric" aria-label="${esc(t('form.qtyOf', { name: nameOf(w) }))}">
      <button type="button" data-d="1" aria-label="${esc(t('form.more'))}">+</button>
    </div>`;
  }
  function card(x, max, used) {
    const w = x.w;
    const pct = Math.max(62, Math.round(98 * x.s / (max || x.s || 1)));
    const badge = x.exact === false
      ? `<span class="m alt-m">${t('label.alt')}</span>`
      : `<span class="m">${t('label.match', { pct: pct })}</span>`;
    let ck = '';
    if (!IS_WINE) {
      const c = cocktailFor(w, used);
      if (c) {
        used.add(c.id);
        ck = `<details class="ckd"><summary>${t('label.cocktail')}: ${t('cocktail.' + c.id + '.name')}</summary>
          <p class="ck-ing">${t('cocktail.' + c.id + '.ing')}</p><p class="ck-st">${t('cocktail.' + c.id + '.steps')}</p></details>`;
      }
    }
    const nm = nameOf(w);
    const img = `img/${w.id}.webp`;
    return `<article class="rc nc${x.exact === false ? ' is-alt' : ''}" data-exact="${x.exact === false ? 0 : 1}" data-id="${esc(w.id)}">
      <div class="nc-pic">${badge}<img src="${img}" width="480" height="640" loading="lazy" decoding="async" alt="${esc(nm)}"></div>
      <h3 class="nc-name">${esc(nm)}</h3>
      <div class="nc-price">${price(w)}</div>
      <ul class="nc-tags">${tags(w).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="nc-body"><p class="nc-txt">${esc(sentence(w))}</p>${ck}</div>
      <p class="nc-facts">${facts(w).map(esc).join('<i aria-hidden="true"> · </i>')}</p>
      ${qtyCtl(w)}
    </article>`;
  }

  /* ---------- 3. resultaat met tabbladen per prijsklasse ---------- */
  renderResult = function () {
    const picks = [];
    const used = new Set();
    const tiers = tierPicks(snapshot());
    if (activeTier >= tiers.length) activeTier = 0;
    const tabs = `<div class="ttabs" role="tablist">${tiers.map(({ tier }, i) =>
      `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === activeTier}">${t('tier.' + tier.key)}</button>`).join('')}</div>`;
    const body = tiers.map(({ tier, top }, i) => {
      top.forEach(x => picks.push(x.w));
      const max = top.length ? Math.max.apply(null, top.map(x => x.s)) : 1;
      return `<section class="tier nt${i === activeTier ? ' on' : ''}" data-tier="${tier.key}" role="tabpanel">
        <div class="tier-head"><h3>${t('tier.' + tier.key)}</h3></div>
        <div class="nc-row">${top.map(x => card(x, max, used)).join('')}</div>
      </section>`;
    }).join('');
    st.picks = picks;
    Object.keys(st.qtys).forEach(id => { if (!picks.some(w => w.id === id)) delete st.qtys[id]; });
    const res = document.getElementById('res');
    res.classList.add('nres');
    res.innerHTML = tabs + body;
  };
  const resEl = document.getElementById('res');
  function setCardQty(id, n) {
    st.qtys[id] = Math.max(0, Math.min(99, n || 0));
    document.querySelectorAll(`.cq[data-id="${id}"] input`).forEach(i => { i.value = st.qtys[id]; });
  }
  resEl.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      activeTier = +tab.dataset.tab;
      resEl.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === tab ? 'true' : 'false'));
      resEl.querySelectorAll('.nt').forEach((s, i) => s.classList.toggle('on', i === activeTier));
      return;
    }
    const d = e.target.closest('.cq [data-d]');
    if (d) {
      const id = d.closest('.cq').dataset.id;
      setCardQty(id, (parseInt(st.qtys[id], 10) || 0) + parseInt(d.dataset.d, 10));
    }
  });
  resEl.addEventListener('change', e => {
    const i = e.target.closest('.cq input');
    if (i) setCardQty(i.closest('.cq').dataset.id, parseInt(i.value, 10));
  });
  /* Bestelstap: gekozen aantallen van de kaarten blijven; zonder keuze staat elke fles op 1 zoals voorheen. */
  const origOrder = renderOrder;
  renderOrder = function () {
    if (Object.values(st.qtys).some(n => n > 0)) st.picks.forEach(w => { if (st.qtys[w.id] == null) st.qtys[w.id] = 0; });
    origOrder();
  };
  if (typeof formatPrice === 'function') {
    const origFP = formatPrice;
    formatPrice = function (w) { return price(w); };
  }
})();
