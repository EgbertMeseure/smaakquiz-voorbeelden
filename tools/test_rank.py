"""Volledige test over ALLE antwoordcombinaties in de drie demo's:
- volgorde: gekozen herkomst/stijl/kleur eerst, exact bovenaan, geen exacte match onder of verdrongen door een alternatief;
- 5 flessen per prijsklasse, geen dubbels, juiste prijsklasse;
- getoonde tellingen = aantal exacte matches; 0-antwoorden gedimd, andere niet;
- elk alternatief heeft een korte reden."""
import asyncio,json,sys
from playwright.async_api import async_playwright
BASE='http://localhost:8765'
JS=r'''async () => {
 const W = typeof WINES !== 'undefined', ITEMS = W ? WINES : SPIRITS;
 const qs = QUESTIONS.slice();
 const opts = qs.map(q => [q, [...new Set([...document.querySelectorAll(`.step [data-q="${q}"] [data-v]`)].map(b => b.dataset.v))]]);
 const PK = W ? 'color' : 'type', prim = w => W ? w.type : w.sub;
 const P = { fris:{round:.2,body:.3,earthy:.35,sweet:.1}, rond:{round:.8,body:.6,earthy:.45,sweet:.2}, vol:{round:.6,body:.85,earthy:.7,sweet:.1}, zacht:{round:.6,body:.4,earthy:.3,sweet:.8}, any:{round:.5,body:.5,earthy:.5,sweet:.2} };
 const set = (q, v) => {
   if (W) { if (q==='occ') st.occ = v==='any'?null:v; else if (q==='food') st.food = v==='any'?[]:[v]; else if (q==='color') st.color=[v]; else if (q==='taste'){st.taste=Object.assign({},P[v]); st.tasteKey=v;} else if (q==='region'){st.region=v==='any'?[]:[v]; st.style=null;} }
   else { if (q==='occ') st.occ = v==='any'?null:v; else if (q==='serve') st.serve=v; else if (q==='strength') st.strength=v==='any'?null:v; else if (q==='type') st.type=[v]; else st[q]=v==='any'?[]:[v]; }
 };
 let disChecks=0, combos=0, fails=[], primShort=[], countChecks=0, dimChecks=0;
 const F = (m) => { if (fails.length < 30) fails.push(m); else fails.length++; };
 const rec = (i, path) => {
   if (i === opts.length) {
     combos++;
     const s = snapshot(), res = tierPicks(s);
     const pc = (s[PK]||[]).filter(v=>v!=='any');
     for (const r of res) {
       const FW = w => !W || WINE_RULES.fitOK((s.food||[])[0]||null, w.type, WINE_RULES.WSTY(w));
       const all = ITEMS.filter(w => inTier(w, r.tier) && FW(w));
       if (r.top.some(x => !FW(x.w))) F(['rule-broken', path, r.tier.key]);
       const want = Math.min(5, all.length);
       if (r.top.length !== want) F(['count', path, r.tier.key, r.top.length]);
       const ids = new Set(r.top.map(x=>x.w.id)); if (ids.size !== r.top.length) F(['dup', path, r.tier.key]);
       if (r.top.some(x => !inTier(x.w, r.tier))) F(['tier', path]);
       const exactAll = all.filter(w => hardMatch(w, s)).length;
       const exactTop = r.top.filter(x => x.exact).length;
       if (exactTop !== Math.min(5, exactAll)) F(['exact-left-out', path, r.tier.key, exactTop, exactAll]);
       const primAll = pc.length ? all.filter(w => pc.includes(prim(w))).length : all.length;
       const isP = x => !pc.length || pc.includes(prim(x.w));
       if (r.top.filter(isP).length !== Math.min(5, primAll)) F(['primary-left-out', path, r.tier.key]);
       let seenNonP=false, seenAlt=false;
       r.top.forEach((x, k) => {
         if (!isP(x)) seenNonP = true; else if (seenNonP) F(['primary-below-other', path, r.tier.key, k]);
         if (x.exact && !isP(x)) F(['exact-not-primary', path]);
         if (isP(x)) { if (!x.exact) seenAlt = true; else if (seenAlt) F(['exact-below-alt', path, r.tier.key, k]); }
         if (!x.exact && !x.why) F(['no-why', path, r.tier.key, x.w.id]);
       });
       if (pc.length && primAll < 5) primShort.push([pc[0], r.tier.key, primAll]);
     }
     return;
   }
   const [q, vals] = opts[i];
   for (const v of vals) { set(q, v); rec(i + 1, path.concat(q+'='+v)); }
 };
 rec(0, []);
 /* tellingen + dimmen: per vraag na willekeurige eerdere antwoorden, met de echte UI */
 resetQuiz && resetQuiz();
 const ui = [];
 for (let n = 0; n < 60; n++) {
   resetQuiz && resetQuiz();
   for (let i = 0; i < opts.length; i++) {
     const [q, vals] = opts[i];
     updateCounts();
     for (const b of document.querySelectorAll(`.step [data-q="${q}"] [data-v]`)) {
       const v = b.dataset.v, c = b.querySelector('.cnt');
       const expect = countFor(q, v);
       /* onafhankelijke telling */
       const s = snapshot();
       let ind;
       if (W) { if (q==='occ') s.occ=v==='any'?null:v; else if (q==='food') {s.food=v==='any'?[]:[v]; s.color=[]; s.tasteKey=null;} else if (q==='color') {s.color=v==='any'?[]:[v]; s.tasteKey=null;} else if (q==='taste') s.tasteKey=v; else if (q==='region') s.region=v==='any'?[]:[v]; }
       else { if (q==='occ') s.occ=v==='any'?null:v; else if (q==='serve') s.serve=v; else if (q==='strength') s.strength=v==='any'?null:v; else if (q==='type') s.type=[v]; else s[q]=v==='any'?[]:[v]; }
       ind = ITEMS.filter(w => hardMatch(w, s)).length;
       if (c) { countChecks++; const shown = parseInt(c.textContent.replace(/\D+/g,''), 10); if (shown !== ind) F(['shown-count', q, v, shown, ind, expect]); }
       dimChecks++;
       if (!b.disabled && (ind === 0) !== b.classList.contains('is-zero')) F(['dim', q, v, ind, b.className]);
       if (W) { const f=(st.food||[])[0]||null; const shouldOff = q==='color' ? !WINE_RULES.colOK(f,v) : q==='taste' ? !WINE_RULES.tasteOK(f, st.color, v) : false;
         if (shouldOff !== b.disabled) F(['disabled-mismatch', q, v, f, st.color]); if (b.disabled) disChecks++; }
     }
     const en = vals.filter(v => { const b=document.querySelector(`.step [data-q="${q}"] [data-v="${v}"]`); return b && !b.disabled; });
     set(q, en[(n * 7 + i * 3) % en.length]);
   }
 }
 const ps = {}; primShort.forEach(([p,t,n]) => ps[p+'@'+t] = n);
 return { qs: opts.map(o => o[0]+':'+o[1].length), combos, nfails: fails.length, fails, primShort: ps, countChecks, dimChecks, disChecks };
}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); out={}
        for d in ('wijn','whisky','gin'):
            pg=await b.new_page(); await pg.goto(f'{BASE}/{d}/index.html'); await pg.wait_for_timeout(500)
            r=await pg.evaluate(JS); out[d]=r
            print(d, json.dumps({k:v for k,v in r.items()},ensure_ascii=False))
        await b.close()
        sys.exit(1 if any(v['nfails'] for v in out.values()) else 0)
asyncio.run(main())
