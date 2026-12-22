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


  /* ---------- 0. wijnregels: eten x kleur x smaakstijl ----------
     Bronnen (WSET, Wine Folly, Jancis Robinson, Decanter-achtige gidsen) in de onderzoeksmap, niet in deze repo.
     Kern: gewicht volgt gewicht; tannine past bij vet en eiwit, niet bij vis of groenten;
     bij dessert moet de wijn minstens even zoet zijn. */
  const WSTY = w => (w.sweet >= .5 || w.type === 'zoet') ? 'zacht' : w.body >= .7 ? 'vol' : (w.body <= .35 || w.round <= .3) ? 'fris' : 'rond';
  const FIT = {
    vis:     { wit: ['fris', 'rond', 'vol'], bubbels: ['fris', 'rond', 'vol'], rose: ['fris', 'rond'], rood: ['fris'], zoet: [] },
    vlees:   { rood: ['rond', 'vol'], wit: ['vol'], rose: ['vol'], bubbels: [], zoet: [] },
    wild:    { rood: ['rond', 'vol'], wit: [], rose: [], bubbels: [], zoet: [] },
    kaas:    { rood: ['fris', 'rond', 'vol'], wit: ['fris', 'rond', 'vol', 'zacht'], rose: ['fris', 'rond', 'vol'], bubbels: ['fris', 'rond', 'vol', 'zacht'], zoet: ['zacht'] },
    veg:     { wit: ['fris', 'rond', 'vol'], rose: ['fris', 'rond', 'vol'], bubbels: ['fris', 'rond'], rood: ['fris', 'rond'], zoet: [] },
    dessert: { zoet: ['zacht'], bubbels: ['zacht'], wit: ['zacht'], rose: ['zacht'], rood: [] }
  };
  const COLS = ['rood', 'wit', 'rose', 'bubbels', 'zoet'];
  function foodOf(s) { return (s && s.food && s.food[0]) || null; }
  function fitOK(food, col, sty) { if (col === 'zoet' && sty !== 'zacht') return false; if (!food || !FIT[food]) return true; return (FIT[food][col] || []).includes(sty); }
  function colOK(food, col) { if (!food || !FIT[food]) return true; if (col === 'any') return true; return (FIT[food][col] || []).length > 0; }
  function tasteOK(food, cols, sty) { if (sty === 'any') return true; return (cols && cols.length && cols[0] !== 'any' ? cols : COLS).some(c => fitOK(food, c, sty)); }
  function wineFits(w, s) { return fitOK(foodOf(s), w.type, WSTY(w)); }
  window.WINE_RULES = { FIT, WSTY, fitOK, colOK, tasteOK, wineFits };
  if (IS_WINE) {
    const baseHard = hardMatch;
    hardMatch = function (w, s) {
      if (!baseHard(w, s)) return false;
      if (!wineFits(w, s)) return false;
      const tk = s.tasteKey !== undefined ? s.tasteKey : st.tasteKey;
      if (tk && tk !== 'any' && WSTY(w) !== tk) return false;
      return true;
    };
    const baseSnap = snapshot;
    snapshot = function () { const s = baseSnap(); s.tasteKey = st.tasteKey || null; return s; };
  }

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
    if (IS_WINE && (q === 'food' || q === 'color')) {
      const f = foodOf(st);
      if (st._color && st._color !== 'any' && !colOK(f, st._color)) { st.color = []; delete st._color; answered.delete('color'); }
      if (st.tasteKey && !tasteOK(f, st.color, st.tasteKey)) { st.tasteKey = null; st.taste = Object.assign({}, WINE_TASTE.any); delete st._taste; answered.delete('taste'); }
    }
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
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') { busy = false; return; }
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
    if (IS_WINE && q === 'taste') { s.tasteKey = v; return ITEMS.filter(w => hardMatch(w, s)).length; }
    if (IS_WINE && q === 'food') { s.tasteKey = null; s.color = []; s.food = v === 'any' ? [] : [v]; return ITEMS.filter(w => hardMatch(w, s)).length; }
    if (IS_WINE && q === 'color') { s.tasteKey = null; s.color = v === 'any' ? [] : [v]; return ITEMS.filter(w => hardMatch(w, s)).length; }
    if (v === 'any' && q !== 'type' && q !== 'color') {
      s[q] = Array.isArray(s[q]) ? [] : null;
      return ITEMS.filter(w => hardMatch(w, s)).length;
    }
    if (q === 'type' || q === 'color') { s[q] = [v]; return ITEMS.filter(w => hardMatch(w, s)).length; }
    return origCount(q, v);
  };


  /* Antwoorden zonder exacte match: gedimd met rode "0"-telling, blijven klikbaar. */
  const origUpdate = updateCounts;
  updateCounts = function () {
    origUpdate();
    document.querySelectorAll('.step [data-q] [data-v]').forEach(b => {
      const g = b.closest('[data-q]');
      const n = countFor(g.dataset.q, b.dataset.v);
      let off = false;
      if (IS_WINE) {
        const f = foodOf(st), q = g.dataset.q, v = b.dataset.v;
        if (q === 'color') off = !colOK(f, v);
        if (q === 'taste') off = !tasteOK(f, st.color, v);
        let r = b.querySelector('.why-off');
        if (off) {
          if (!r) { r = document.createElement('small'); r.className = 'why-off'; b.appendChild(r); }
          r.textContent = (q === 'taste' && !tasteOK(null, st.color, v)) || !f ? t('fit.nocol') : t('fit.no', { food: short(t('opt.food.' + f)).toLowerCase() });
        } else if (r) r.remove();
        if (q === 'taste' && v !== 'any') {
          const hint = b.querySelector('small[data-i18n]');
          const c = st.color && st.color[0];
          const k = 'wt.' + v + '.' + (c || 'any');
          if (hint) hint.textContent = t(k) !== k ? t(k) : t('opt.wtaste.' + v + '.hint');
        }
      }
      b.disabled = off;
      b.setAttribute('aria-disabled', off ? 'true' : 'false');
      b.classList.toggle('is-off', off);
      b.classList.toggle('is-zero', !off && n === 0);
    });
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

  /* ---------- 1b. volgorde per prijsklasse ----------
     Harde voorkeur: de gekozen herkomst/stijl (whisky, gin) of kleur (wijn) komt altijd eerst.
     Binnen die groep: exacte matches bovenaan, dan de beste gedeeltelijke match
     (smaak weegt het zwaarst, dan sterkte/eten, dan serveren/regio, dan moment). Pas daarna andere. */
  function chosen(s, k) { return (s[k] || []).filter(v => v !== 'any'); }
  function primaryKey() { return IS_WINE ? 'color' : 'type'; }
  function primaryOf(w) { return IS_WINE ? w.type : w.sub; }
  function primaryOK(w, s) { const c = chosen(s, primaryKey()); return !c.length || c.includes(primaryOf(w)); }
  function soft(w, s) {
    let h = 0;
    if (IS_WINE) {
      const tt = st.taste || {};
      const d = (Math.abs(tt.round - w.round) + Math.abs(tt.body - w.body) + Math.abs(tt.earthy - w.earthy) + Math.abs(tt.sweet - w.sweet) * .5) / 3.5;
      if (st.tasteKey && st.tasteKey !== 'any') h += 8 * (1 - d);
      if (!s.food.length || s.food.some(f => (w.food || []).includes(f))) h += 4;
      if (!s.region.length || s.region.includes(w.regionKey)) h += 2;
      if (!s.occ || (w.occ || []).includes(s.occ)) h += 1;
      return h;
    }
    if (!s.taste.length || s.taste.some(x => (w.taste || []).includes(x))) h += 8;
    if (!s.strength || w.strength === s.strength) h += 4;
    if (!s.serve || s.serve === 'any' || (w.serve || []).includes(s.serve)) h += 2;
    if (!s.occ || (w.occ || []).includes(s.occ)) h += 1;
    return h;
  }
  function optLabel(q, v) {
    const k = 'alt.short.' + q + '.' + v;
    if (t(k) !== k) return t(k);
    const btn = document.querySelector(`[data-q="${q}"] [data-v="${v}"]`);
    if (!btn) return v;
    const sp = btn.querySelector('[data-i18n]');
    let l;
    if (sp) l = sp.textContent; else { const c = btn.cloneNode(true); c.querySelectorAll('.cnt,small').forEach(n => n.remove()); l = c.textContent; }
    return short(l.trim());
  }
  function low(x) {
    const L = typeof currentLang !== 'undefined' ? currentLang : 'nl';
    if (L === 'de') return /^\S*(ig|isch|lich|süß|mild|stark|modern|trocken)(\s|$)/i.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x;
    if (/^(Japan|Iers|Irish|Schot|Scotch|Bourbon|Amerika|America|London)/.test(x)) return x;
    return x.charAt(0).toLowerCase() + x.slice(1);
  }
  function notThis(a, b) { return t('alt.diff', { a: a, b: low(b) }); }
  /* Korte uitleg waarom een fles een alternatief is: het eerste verschil met de keuze. */
  function whyAlt(w, s) {
    const pk = primaryKey(), pc = chosen(s, pk);
    if (pc.length && !pc.includes(primaryOf(w))) return notThis(optLabel(pk, primaryOf(w)), optLabel(pk, pc[0]));
    if (IS_WINE) {
      const tk = s.tasteKey;
      if (tk && tk !== 'any' && WSTY(w) !== tk) return notThis(optLabel('taste', WSTY(w)), optLabel('taste', tk));
      if (s.food.length && !s.food.some(f => (w.food || []).includes(f))) return t('alt.less', { x: low(optLabel('food', s.food[0])) });
      if (s.region.length && !s.region.includes(w.regionKey)) return notThis(w.region || w.regionKey, optLabel('region', s.region[0]));
      if (s.occ && !(w.occ || []).includes(s.occ)) return t('alt.less', { x: low(optLabel('occ', s.occ)) });
      return '';
    }
    if (s.taste.length && !s.taste.some(x => (w.taste || []).includes(x))) return notThis(optLabel('taste', (w.taste || [])[0] || ''), optLabel('taste', s.taste[0]));
    if (s.strength && w.strength !== s.strength) return notThis(optLabel('strength', w.strength), optLabel('strength', s.strength));
    if (s.serve && s.serve !== 'any' && !(w.serve || []).includes(s.serve)) return t('alt.less', { x: low(optLabel('serve', s.serve)) });
    if (s.occ && !(w.occ || []).includes(s.occ)) return t('alt.less', { x: low(optLabel('occ', s.occ)) });
    return '';
  }
  window.rankKey = function (x) { return [x.p, x.exact ? 1 : 0, x.h, x.s]; };
  tierPicks = function (s) {
    const pool = IS_WINE ? ITEMS.filter(w => wineFits(w, s)) : ITEMS;
    const scored = pool.map(w => ({ w, s: score(w), exact: hardMatch(w, s), p: primaryOK(w, s) ? 1 : 0, h: soft(w, s) }));
    return (PRICE_TIERS || []).map(tier => {
      const inT = scored.filter(x => inTier(x.w, tier))
        .sort((a, b) => (b.p - a.p) || ((b.exact ? 1 : 0) - (a.exact ? 1 : 0)) || (b.h - a.h) || (b.s - a.s));
      const top = inT.slice(0, PER_TIER).map(x => x.exact ? x : Object.assign({}, x, { why: whyAlt(x.w, s) }));
      return { tier, top, exactCount: inT.filter(x => x.exact).length, primaryCount: inT.filter(x => x.p).length };
    });
  };

  /* ---------- 2. kaarten ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function price(w) {
    const n = Number(w.price);
    return isFinite(n) ? '€ ' + n.toFixed(2).replace('.', ',') : '€ —';
  }
  function short(label) { return String(label).split(' / ')[0]; }
  function noteOf(w) {
    if (typeof NOTES === 'undefined' || !NOTES[w.id]) return null;
    const L = typeof currentLang !== 'undefined' ? currentLang : 'nl';
    const n = NOTES[w.id];
    return { tags: n.tags[L] || n.tags.nl, txt: n[L] || n.nl };
  }
  function tags(w) {
    const nt = noteOf(w);
    if (nt) return nt.tags.slice(0, 3);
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
  function notesBlock(w) {
    const nt = noteOf(w);
    if (!nt) return `<p class="nc-txt">${esc(sentence(w))}</p>`;
    return `<dl class="nc-notes">${['n', 'p', 'f'].filter(k => nt.txt[k]).map(k => `<div><dt>${esc(t('notes.' + k))}</dt><dd>${esc(nt.txt[k])}</dd></div>`).join('')}</dl>`;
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
    const diff = x.exact === false && x.why ? `<p class="nc-diff">${esc(t('label.alt'))}: ${esc(x.why)}</p>` : '';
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
      ${diff}
      <ul class="nc-tags">${tags(w).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="nc-body">${notesBlock(w)}${ck}</div>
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
    const pc = chosen(snapshot(), primaryKey());
    const body = tiers.map(({ tier, top, primaryCount }, i) => {
      const gap = pc.length && primaryCount < top.length
        ? `<p class="tier-gap">${esc(t(primaryCount ? 'tier.gap' : 'tier.gap0', { n: primaryCount, x: low(optLabel(primaryKey(), pc[0])) }))}</p>` : '';
      top.forEach(x => picks.push(x.w));
      const max = top.length ? Math.max.apply(null, top.map(x => x.s)) : 1;
      return `<section class="tier nt${i === activeTier ? ' on' : ''}" data-tier="${tier.key}" role="tabpanel">
        <div class="tier-head"><h3>${t('tier.' + tier.key)}</h3>${gap}</div>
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
