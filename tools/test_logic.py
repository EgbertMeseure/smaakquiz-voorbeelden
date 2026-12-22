"""Alle antwoordcombinaties per demo: elke prijsklasse 5 unieke flessen binnen die klasse."""
import asyncio, json, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8768'
JS = r'''(tastes) => {
 const qs = QUESTIONS.filter(q => document.querySelector(`[data-q="${q}"]`));
 const choices = qs.map(q => {
   const el = document.querySelector(`[data-q="${q}"]`);
   const vals = [...new Set([...el.querySelectorAll('[data-v]')].map(b => b.dataset.v))];
   if (el.hasAttribute('data-single')) return [q, vals];
   const c = [[]]; const v2 = vals.filter(v => v !== 'any');
   if (vals.includes('any')) c.push(['any']);
   v2.forEach(v => c.push([v]));
   for (let i = 0; i < v2.length; i++) for (let j = i + 1; j < v2.length; j++) c.push([v2[i], v2[j]]);
   return [q, c];
 });
 const tasteList = (st.taste && !Array.isArray(st.taste) && typeof st.taste === 'object') ? tastes : [null];
 let combos = 0, fails = [], slots = 0, alt = 0;
 const rec = (i) => {
   if (i === choices.length) {
     for (const ta of tasteList) {
       if (ta) Object.assign(st.taste, ta);
       const res = tierPicks(snapshot()); combos++; const ids = new Set();
       for (const r of res) {
         if (r.top.length !== 5) fails.push([JSON.stringify(snapshot()), r.tier.key, r.top.length]);
         for (const x of r.top) { if (ids.has(x.w.id)) fails.push(['dup', x.w.id]); ids.add(x.w.id); if (!inTier(x.w, r.tier)) fails.push(['tier', x.w.id]); }
         slots += r.top.length; alt += r.top.filter(x => x.exact === false).length;
       }
     }
     return;
   }
   const [q, vals] = choices[i];
   for (const v of vals) { st[q] = Array.isArray(v) ? v.slice() : v; rec(i + 1); }
 };
 rec(0);
 return { qs: choices.map(c => c[0] + ':' + c[1].length), combos, nfails: fails.length, fails: fails.slice(0, 5), slots, alt, altShare: +(alt / slots).toFixed(3) };
}'''
TASTES = [{'round': a, 'body': b, 'earthy': c, 'sweet': d} for a in (0, .5, 1) for b in (0, 1) for c in (0, 1) for d in (.2, .9)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page()
        for d in ('wijn', 'whisky', 'gin'):
            await pg.goto(f'{BASE}/{d}/'); r = await pg.evaluate(JS, TASTES); print(d, json.dumps(r), flush=True)
        await b.close()
asyncio.run(main())
