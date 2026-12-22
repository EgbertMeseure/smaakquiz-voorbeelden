/* Demo-versie: de vraag "type" filtert hier op substijl (veld sub). */
/* Copyright (c) 2026 Egbert Meseure. All rights reserved. */
if (/(?:^|[?&])shot=full(?:&|$)/.test(location.search)) document.documentElement.classList.add('shot-full');
/* Gedeelde quizlogica voor alle drie de stijlen.
   Verwacht: spirits.js (SHOP, PRICE_TIERS, SPIRITS, COCKTAILS) en de HTML van de stijlpagina's. */

function itemName(w) { return w.name; }
/* Korte eigen omschrijving, opgebouwd uit de gegevens van de fles (in elke taal). */
function itemDesc(w) {
  const taste = (w.taste || []).map(x => t('opt.taste.' + x).toLowerCase()).join(', ');
  return t('desc.tpl', { style: w.style, area: itemArea(w), taste: taste });
}
function abvText(w) {
  return (w.abv != null ? String(w.abv).replace('.', ',') + '% vol' : '') + (w.size ? ' · ' + w.size : '');
}
function itemArea(w) { return w.areaKey ? t(w.areaKey) : w.region; }
function itemStyle(w) { return w.style || ''; }

function renderAnswers() {
  const box = document.getElementById('answers');
  if (!box) return;
  const chips = [];
  if (st.occ) chips.push({ jump: 'occ', label: t('opt.occ.' + st.occ) });
  if (st.serve) chips.push({ jump: 'serve', label: t('opt.serve.' + st.serve) });
  if (st.type.length) {
    const labs = st.type.map(c => t('opt.type.' + (c === 'any' ? 'any' : c)));
    chips.push({ jump: 'type', label: labs.join(' · ') });
  }
  if (st.taste.length) {
    chips.push({ jump: 'taste', label: st.taste.map(x => t('opt.taste.' + x)).join(' · ') });
  }
  if (st.strength) chips.push({ jump: 'strength', label: t('opt.strength.' + st.strength) });
  if (!chips.length || flow[idx] === 'thanks') {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  box.innerHTML = chips.map(c =>
    `<button type="button" class="ans-chip" data-jump="${c.jump}">${c.label}</button>`
  ).join('');
}

const QUESTIONS = ['occ', 'serve', 'type', 'taste', 'strength'];
const FLOW = QUESTIONS.concat(['result', 'order', 'thanks']);

const st = {
  occ: null,
  serve: null,
  type: [],
  taste: [],
  strength: null,
  picks: [],
  qtys: {}
};

let flow = FLOW.slice(), idx = 0;

const intro = document.getElementById('intro');
const quizEl = document.getElementById('quiz');
const steps = [...document.querySelectorAll('.step')];

function fillShop() {
  document.querySelectorAll('[data-brand]').forEach(el => { el.textContent = t('shop.name'); });
  document.querySelectorAll('[data-email]').forEach(el => { el.textContent = SHOP.email; });
  const tmsg = document.getElementById('tmsg');
  if (tmsg) tmsg.textContent = t('thanks.body', { shop: t('shop.name') });
  const oh = document.getElementById('ohint');
  if (oh) oh.innerHTML = t('q.order.hint', { email: '<span data-email>' + SHOP.email + '</span>' });
}

function showIntro() {
  intro.hidden = false;
  quizEl.hidden = true;
  document.body.classList.remove('quiz-on');
}

function showQuiz() {
  intro.hidden = true;
  quizEl.hidden = false;
  document.body.classList.add('quiz-on');
  show();
}

function show() {
  const key = flow[idx];
  steps.forEach(s => s.classList.toggle('on', s.dataset.s === key));
  const stepNames = {
    occ: 'step.occ', serve: 'step.serve', type: 'step.type',
    taste: 'step.taste', strength: 'step.strength',
    result: 'step.result', order: 'step.order'
  };
  steps.forEach(s => {
    const sn = s.querySelector('.stepn');
    if (!sn || !stepNames[s.dataset.s]) return;
    const k = s.dataset.s;
    if (k === 'result' || k === 'order') sn.textContent = t(stepNames[k]);
    else sn.textContent = t('step.of', { n: QUESTIONS.indexOf(k) + 1, total: QUESTIONS.length, name: t(stepNames[k]) });
  });
  const denom = Math.max(1, flow.length - 1);
  document.getElementById('pbar').style.width = Math.round(idx / denom * 100) + '%';
  const back = document.getElementById('qback');
  const nextBtn = document.getElementById('qnext');
  const skip = document.getElementById('qskip');
  const foot = document.querySelector('.qfoot');
  back.style.visibility = (idx === 0 || key === 'thanks') ? 'hidden' : 'visible';
  skip.style.visibility = (key === 'type' || key === 'taste') ? 'visible' : 'hidden';
  nextBtn.style.display = key === 'thanks' ? 'none' : '';
  foot.style.display = key === 'thanks' ? 'none' : '';
  nextBtn.textContent =
    key === 'strength' ? t('quiz.show') :
    key === 'result' ? t('quiz.order') :
    key === 'order' ? t('quiz.send') :
    t('quiz.next');
  if (back) back.textContent = t('quiz.back');
  if (skip) skip.textContent = t('quiz.skip');
  if (key === 'result') renderResult();
  if (key === 'order') renderOrder();
  updateCounts();
  renderAnswers();
  const body = document.querySelector('.qbody');
  if (body) body.scrollTop = 0;
  window.scrollTo(0, 0);
}

function startQuiz() {
  flow = FLOW.slice();
  idx = 0;
  showQuiz();
}

function resetQuiz() {
  st.occ = null;
  st.serve = null;
  st.type = [];
  st.taste = [];
  st.strength = null;
  st.picks = [];
  st.qtys = {};
  document.querySelectorAll('.opt.sel, .chip.sel').forEach(el => el.classList.remove('sel'));
  ['f_name', 'f_mail', 'f_tel', 'f_lev', 'f_note'].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.tagName !== 'SELECT') el.value = '';
    if (el) el.style.borderColor = '';
  });
  showIntro();
  if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
}

function markSel(q, v) {
  document.querySelectorAll(`[data-q="${q}"] [data-v]`).forEach(b => b.classList.toggle('sel', b.dataset.v === v));
}

function bindChoices(root) {
  root.querySelectorAll('[data-q]').forEach(g => {
    const q = g.dataset.q;
    const single = g.hasAttribute('data-single');
    g.addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (!b || !g.contains(b)) return;
      const v = b.dataset.v;
      if (single) {
        st[q] = v;
        markSel(q, v);
      } else {
        let a = st[q];
        if (q === 'type' && v === 'any') {
          a.length = 0;
          a.push('any');
        } else {
          if (q === 'type') {
            const i = a.indexOf('any');
            if (i > -1) a.splice(i, 1);
          }
          const i = a.indexOf(v);
          i > -1 ? a.splice(i, 1) : a.push(v);
        }
        g.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('sel', a.includes(x.dataset.v)));
      }
      updateCounts();
    });
  });
}

function snapshot() {
  return {
    occ: st.occ,
    serve: st.serve,
    type: st.type.slice(),
    taste: st.taste.slice(),
    strength: st.strength
  };
}

function hardMatch(w, s) {
  if (s.occ && !(w.occ || []).includes(s.occ)) return false;
  if (s.serve && s.serve !== 'any' && !(w.serve || []).includes(s.serve)) return false;
  const types = s.type && s.type.length && !s.type.includes('any') ? s.type : null;
  if (types && !types.includes(w.sub)) return false;
  if (s.taste && s.taste.length && !s.taste.some(x => (w.taste || []).includes(x))) return false;
  if (s.strength && w.strength !== s.strength) return false;
  return true;
}

function countFor(q, v) {
  const s = snapshot();
  if (q === 'occ' || q === 'serve' || q === 'strength') {
    s[q] = v;
  } else if (q === 'type' && v === 'any') {
    s.type = ['any'];
  } else {
    s[q] = [v];
  }
  return SPIRITS.filter(w => hardMatch(w, s)).length;
}

function itemWord(n) {
  return n === 1 ? t('count.one') : t('count.many', { n: n });
}

function updateCounts() {
  document.querySelectorAll('[data-q] [data-v]').forEach(b => {
    const g = b.closest('[data-q]');
    if (!g) return;
    const n = countFor(g.dataset.q, b.dataset.v);
    let el = b.querySelector('.cnt');
    if (!el) {
      el = document.createElement('span');
      el.className = 'cnt';
      b.appendChild(el);
    }
    el.textContent = itemWord(n);
  });
}

function score(w) {
  let s = 0;
  const types = st.type.length && !st.type.includes('any') ? st.type : null;
  if (types) s += types.includes(w.sub) ? 40 : -30;
  else s += 10;
  if (st.taste.length) s += Math.min(30, st.taste.filter(x => (w.taste || []).includes(x)).length * 15);
  if (st.occ && (w.occ || []).includes(st.occ)) s += 12;
  if (st.serve && st.serve !== 'any' && (w.serve || []).includes(st.serve)) s += 12;
  else if (st.serve === 'any') s += 6;
  if (st.strength && w.strength === st.strength) s += 10;
  return s;
}

function why(w) {
  const r = [];
  if (st.occ && (w.occ || []).includes(st.occ)) r.push(t('why.occ', { occ: t('opt.occ.' + st.occ) }));
  if (st.serve && st.serve !== 'any' && (w.serve || []).includes(st.serve)) r.push(t('why.serve', { serve: t('opt.serve.' + st.serve) }));
  const types = st.type.length && !st.type.includes('any') ? st.type : [];
  if (types.includes(w.sub)) r.push(t('why.type', { type: t('opt.type.' + w.sub) }));
  if (st.taste.length) {
    const f = st.taste.filter(x => (w.taste || []).includes(x)).map(x => t('opt.taste.' + x));
    if (f.length) r.push(t('why.taste', { taste: f.join(' & ') }));
  }
  if (st.strength && w.strength === st.strength) r.push(t('why.strength', { strength: t('opt.strength.' + st.strength) }));
  return r.length ? '✓ ' + r.join(' · ') : '✓ ' + t('why.default');
}

function bottle(w) {
  if (w.image) return `<img src="${w.image}" alt="">`;
  const fills = {
    whisky: '#8B5A2B', gin: '#C5D0B0', rum: '#5C2E15',
    tequila: '#E8D9A0', vodka: '#DDE5EC', cognac: '#9A3B12',
    likeur: '#B44A4A'
  };
  const glass = fills[w.type] || '#8B5A2B';
  const label = (w.style || w.type || '').slice(0, 14);
  const cap = (w.type === 'whisky' || w.type === 'cognac') ? '#2A1A10' : '#1A1A1A';
  let body;
  if (w.type === 'whisky') {
    body = `<rect x="23" y="2" width="14" height="8" rx="1" fill="${cap}"/>
    <path d="M26 10h8v18h16v148a4 4 0 01-4 4H14a4 4 0 01-4-4V28h16z" fill="${glass}"/>
    <rect x="12" y="118" width="36" height="44" fill="#F4F1E6"/>`;
  } else if (w.type === 'cognac') {
    body = `<rect x="24" y="2" width="12" height="8" rx="1" fill="${cap}"/>
    <path d="M26 10h8v22c18 10 20 28 20 52 0 48-8 92-20 108H26C14 176 6 132 6 84 6 60 8 42 26 32z" fill="${glass}"/>
    <rect x="16" y="118" width="28" height="44" fill="#F4F1E6"/>`;
  } else if (w.type === 'likeur') {
    body = `<rect x="24" y="6" width="12" height="8" rx="1" fill="${cap}"/>
    <path d="M26 14h8v24c10 8 14 18 14 36v102a4 4 0 01-4 4H18a4 4 0 01-4-4V74c0-18 4-28 14-36z" fill="${glass}"/>
    <rect x="14" y="118" width="32" height="44" fill="#F4F1E6"/>`;
  } else {
    // gin, rum, tequila, vodka: tall spirits bottle
    body = `<rect x="24" y="2" width="12" height="10" rx="1" fill="${cap}"/>
    <path d="M26 12h8v40c0 6 10 12 10 28v106a4 4 0 01-4 4H20a4 4 0 01-4-4V80c0-16 10-22 10-28z" fill="${glass}"/>
    <rect x="16" y="118" width="28" height="44" fill="#F4F1E6"/>`;
  }
  return `<svg viewBox="0 0 60 200" height="160" aria-hidden="true">
    ${body}
        <text x="30" y="150" font-size="5" text-anchor="middle" fill="#3A2A2A" font-family="Georgia,serif">${label}</text>
  </svg>`;
}

function formatPrice(w) {
  const n = Number(w.price);
  if (!isFinite(n)) return w.price || '€ —';
  const s = '€ ' + n.toFixed(2).replace('.', ',');
  return w.example ? s + ' ' + t('label.examplePrice') : s;
}

function inTier(w, tier) {
  const n = Number(w.price);
  if (!isFinite(n)) return false;
  return n >= tier.min && n < tier.max;
}

function wantsCocktails() {
  return st.serve === 'cocktail' || st.serve === 'longdrink' || st.serve === 'any';
}

function cocktailFor(spirit, used) {
  if (!wantsCocktails()) return null;
  const list = (typeof COCKTAILS !== 'undefined' ? COCKTAILS : []);
  const cands = (spirit.cocktails || []).map(id => list.find(c => c.id === id)).filter(Boolean);
  if (!cands.length) return null;
  const prefer = st.serve === 'longdrink' || st.serve === 'cocktail' ? st.serve : null;
  const ranked = cands.slice().sort((a, b) => {
    const au = used && used.has(a.id) ? 1 : 0;
    const bu = used && used.has(b.id) ? 1 : 0;
    const as = prefer ? (a.serve === prefer ? 0 : 1) : 0;
    const bs = prefer ? (b.serve === prefer ? 0 : 1) : 0;
    return (au - bu) || (as - bs);
  });
  if (prefer) {
    const match = ranked.filter(c => c.serve === prefer);
    if (match.length) return match[0];
    return st.serve === 'any' ? ranked[0] : null;
  }
  return ranked[0] || null;
}

function cocktailBlock(c) {
  if (!c) return '';
  return `<div class="ck">
    <div class="ck-k">${t('label.cocktail')}</div>
    <h4>${t('cocktail.' + c.id + '.name')}</h4>
    <p class="ck-ing">${t('cocktail.' + c.id + '.ing')}</p>
    <p class="ck-st">${t('cocktail.' + c.id + '.steps')}</p>
  </div>`;
}

const PER_TIER = 5;

/* Hoeveel van de gekozen antwoorden een fles haalt (voor de dichtstbijzijnde alternatieven). */
function relaxedHits(w, s) {
  let n = 0;
  if (!s.occ || (w.occ || []).includes(s.occ)) n++;
  if (!s.serve || s.serve === 'any' || (w.serve || []).includes(s.serve)) n++;
  const types = s.type.length && !s.type.includes('any') ? s.type : null;
  if (!types || types.includes(w.sub)) n += 2;
  if (!s.taste.length || s.taste.some(x => (w.taste || []).includes(x))) n++;
  if (!s.strength || w.strength === s.strength) n++;
  return n;
}

/* Per prijscategorie: eerst exacte matches, daarna aangevuld tot 5 met de dichtstbijzijnde alternatieven. */
function tierPicks(s) {
  const scored = SPIRITS.map(w => ({ w, s: score(w), exact: hardMatch(w, s) }));
  return (PRICE_TIERS || []).map(tier => {
    const inT = scored.filter(x => inTier(x.w, tier));
    const exact = inT.filter(x => x.exact).sort((a, b) => b.s - a.s);
    /* Gekozen basisdrank is bindend: alternatieven zijn altijd van een gekozen soort. */
    const types = s.type.length && !s.type.includes('any') ? s.type : null;
    const alts = inT.filter(x => !x.exact && (types || true) /* één soort drank: alternatieven mogen elke substijl zijn */)
      .map(x => Object.assign({}, x, { h: relaxedHits(x.w, s) }))
      .sort((a, b) => (b.h - a.h) || (b.s - a.s));
    const top = exact.slice(0, PER_TIER).concat(alts.slice(0, Math.max(0, PER_TIER - exact.length)));
    return { tier, top, exactCount: exact.length };
  });
}

function spiritCard(x, maxInTier, usedCocktails) {
  const pct = Math.max(62, Math.round(98 * x.s / (maxInTier || x.s || 1)));
  const ex = x.w.example ? '<span class="ex">' + t('label.exampleSpirit') + '</span>' : '';
  const producer = x.w.producer ? `<b>${x.w.producer}</b> · ` : '';
  const badge = x.exact === false
    ? `<span class="m alt-m">${t('label.alt')}</span>`
    : `<span class="m">${t('label.match', { pct: pct })}</span>`;
  const ck = cocktailFor(x.w, usedCocktails);
  if (ck && usedCocktails) usedCocktails.add(ck.id);
  return `<div class="rc${x.exact === false ? ' is-alt' : ''}" data-exact="${x.exact === false ? 0 : 1}" data-id="${x.w.id}">
    ${badge}
    <div class="pic">${bottle(x.w)}</div>
    <h3>${itemName(x.w)}</h3>
    <div class="pr">${ex}${producer}${itemArea(x.w)} · ${itemStyle(x.w)} · ${t('opt.type.' + x.w.type)}</div>
    <div class="price">${formatPrice(x.w)} · ${abvText(x.w)}</div>
    <p>${itemDesc(x.w)}</p>
    <div class="why">${x.exact === false ? t('label.altHint') : why(x.w)}</div>
    ${cocktailBlock(ck)}
  </div>`;
}

function renderResult() {
  const picks = [];
  const usedCocktails = new Set();
  const html = tierPicks(snapshot()).map(({ tier, top, exactCount }) => {
    top.forEach(x => picks.push(x.w));
    const max = top.length ? Math.max.apply(null, top.map(x => x.s)) : 1;
    const body = top.length
      ? top.map(x => spiritCard(x, max, usedCocktails)).join('')
      : '<p class="tier-empty">' + t('tier.empty') + '</p>';
    const more = exactCount > PER_TIER ? `<p class="tier-more">${t('tier.more', { n: exactCount })}</p>` : '';
    return `<div class="tier" data-tier="${tier.key}">
      <div class="tier-head"><h3>${t('tier.' + tier.key)}</h3><span>${t('tier.example')}</span></div>
      ${body}${more}
    </div>`;
  }).join('');
  st.picks = picks;
  Object.keys(st.qtys).forEach(id => {
    if (!picks.some(w => w.id === id)) delete st.qtys[id];
  });
  document.getElementById('res').innerHTML = html;
}

function val(id) {
  const el = document.getElementById(id);
  return (el && el.value || '').trim();
}

function selectedOrderLines() {
  return st.picks.map(w => ({ w, qty: Math.max(0, parseInt(st.qtys[w.id], 10) || 0) })).filter(x => x.qty > 0);
}

function summary() {
  const lines = selectedOrderLines();
  const list = lines.length
    ? lines.map(x => itemName(x.w) + ' × ' + x.qty + ' (' + formatPrice(x.w) + ')').join(', ')
    : t('order.summary.none');
  const total = lines.reduce((n, x) => n + x.qty, 0);
  const bottles = total === 1 ? t('order.bottle.one') : t('order.bottle.many', { n: total });
  const types = st.type.map(c => t('opt.type.' + (c === 'any' ? 'any' : c))).join(', ') || '–';
  const taste = st.taste.map(x => t('opt.taste.' + x)).join(', ') || '–';
  return `<b>${t('order.summary.sel')}:</b> ${list}<br>` +
    `<b>${t('order.summary.qty')}:</b> ${bottles}<br>` +
    `<b>${t('order.summary.occ')}:</b> ${st.occ ? t('opt.occ.' + st.occ) : '–'} · ` +
    `<b>${t('order.summary.serve')}:</b> ${st.serve ? t('opt.serve.' + st.serve) : '–'} · ` +
    `<b>${t('order.summary.type')}:</b> ${types} · ` +
    `<b>${t('order.summary.taste')}:</b> ${taste}`;
}

function renderOrder() {
  const box = document.getElementById('order-qtys');
  st.picks.forEach(w => {
    if (st.qtys[w.id] == null) st.qtys[w.id] = 1;
  });
  if (!box) return;
  if (!st.picks.length) {
    box.innerHTML = '<p class="ow-empty">' + t('order.empty') + '</p>';
  } else {
    box.innerHTML = '<div class="sub2">' + t('order.qtyTitle') + '</div>' + st.picks.map(w =>
      `<div class="ow">
        <div class="ow-info"><strong>${itemName(w)}</strong><span>${w.example ? t('label.exampleSpirit') + ' · ' : ''}${formatPrice(w)}</span></div>
        <div class="qty" data-id="${w.id}">
          <button type="button" data-d="-1" aria-label="${t('form.less')}">−</button>
          <input value="${st.qtys[w.id]}" inputmode="numeric" aria-label="${t('form.qtyOf', { name: itemName(w) })}">
          <button type="button" data-d="1" aria-label="${t('form.more')}">+</button>
        </div>
      </div>`
    ).join('');
  }
  document.getElementById('sum').innerHTML = summary();
}

function setQty(id, n) {
  st.qtys[id] = Math.max(0, n);
  const input = document.querySelector(`.qty[data-id="${id}"] input`);
  if (input) input.value = st.qtys[id];
  const sum = document.getElementById('sum');
  if (sum) sum.innerHTML = summary();
}

function flash() {
  const opts = document.querySelector('.step.on .opts');
  if (!opts || !opts.animate) return;
  opts.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
    { duration: 250 }
  );
}

function next() {
  const key = flow[idx];
  if (key === 'occ' && !st.occ) { flash(); return; }
  if (key === 'serve' && !st.serve) { flash(); return; }
  if (key === 'order') {
    let ok = true;
    ['f_name', 'f_mail'].forEach(i => {
      if (!val(i)) {
        document.getElementById(i).style.borderColor = 'var(--accent, #C8964A)';
        ok = false;
      } else {
        document.getElementById(i).style.borderColor = '';
      }
    });
    if (!selectedOrderLines().length) ok = false;
    if (!ok) return;
    const txt = document.getElementById('sum').innerText +
      `\n\nNaam: ${val('f_name')}\nE-mail: ${val('f_mail')}\nTelefoon: ${val('f_tel')}\nLevering: ${val('f_lev')}\nOpmerking: ${val('f_note')}`;
    const subject = t('mail.subject');
    document.getElementById('mailto').href =
      'mailto:' + SHOP.email +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(txt);
  }
  if (idx < flow.length - 1) { idx++; show(); }
}

function applyDemoAnswers() {
  st.occ = 'feest';
  markSel('occ', 'feest');
  st.serve = 'cocktail';
  markSel('serve', 'cocktail');
  st.type = [];
  st.taste = [];
  st.strength = null;
  document.querySelectorAll('[data-q="type"] [data-v], [data-q="taste"] [data-v], [data-q="strength"] [data-v]').forEach(b => b.classList.remove('sel'));
}

function openFromHash() {
  const h = location.hash;
  if (!h.startsWith('#quiz')) return false;
  const m = h.match(/^#quiz-(\d+)$/);
  showQuiz();
  if (h === '#quiz-result' || h === '#quiz-order' || h === '#quiz-thanks') {
    applyDemoAnswers();
    if (h === '#quiz-thanks') {
      document.getElementById('f_name').value = 'Jan Peeters';
      document.getElementById('f_mail').value = 'jan@voorbeeld.be';
      idx = flow.indexOf('result');
      show();
      idx = flow.indexOf('order');
      show();
      next();
      return true;
    }
    if (h === '#quiz-order') {
      idx = flow.indexOf('result');
      show();
      idx = flow.indexOf('order');
      document.getElementById('f_name').value = 'Jan Peeters';
      document.getElementById('f_mail').value = 'jan@voorbeeld.be';
      show();
      return true;
    }
    idx = flow.indexOf('result');
    show();
    return true;
  }
  if (m) {
    const n = +m[1];
    applyDemoAnswers();
    idx = Math.max(0, Math.min(QUESTIONS.length - 1, n - 1));
    show();
    return true;
  }
  startQuiz();
  return true;
}

window.onLangChange = function () {
  fillShop();
  if (document.body.classList.contains('quiz-on')) show();
};

const answersBox = document.getElementById('answers');
if (answersBox) {
  answersBox.addEventListener('click', e => {
    const b = e.target.closest('[data-jump]');
    if (!b) return;
    const i = flow.indexOf(b.dataset.jump);
    if (i >= 0) { idx = i; show(); }
  });
}

fillShop();
bindChoices(document);
const orderBox = document.getElementById('order-qtys');
if (orderBox) {
  orderBox.addEventListener('click', e => {
    const btn = e.target.closest('[data-d]');
    if (!btn) return;
    const wrap = btn.closest('.qty');
    if (!wrap || !wrap.dataset.id) return;
    const cur = parseInt(st.qtys[wrap.dataset.id], 10) || 0;
    setQty(wrap.dataset.id, cur + parseInt(btn.dataset.d, 10));
  });
  orderBox.addEventListener('change', e => {
    const input = e.target.closest('.qty input');
    if (!input) return;
    const wrap = input.closest('.qty');
    if (!wrap || !wrap.dataset.id) return;
    setQty(wrap.dataset.id, parseInt(input.value, 10) || 0);
  });
}
document.getElementById('start').addEventListener('click', startQuiz);
document.getElementById('qnext').addEventListener('click', next);
document.getElementById('qskip').addEventListener('click', () => { idx++; show(); });
document.getElementById('qback').addEventListener('click', () => { if (idx > 0) { idx--; show(); } });
document.getElementById('qreset').addEventListener('click', resetQuiz);
window.addEventListener('hashchange', openFromHash);
if (!openFromHash()) showIntro();
