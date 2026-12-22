"""Alle antwoordcombinaties per demo: elke prijsklasse 5 unieke flessen binnen die klasse."""
import asyncio, json, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8768'
JS = r'''() => {
 const W = typeof WINES !== 'undefined';
 const P = { fris: { round: .2, body: .3, earthy: .35, sweet: .1 }, rond: { round: .8, body: .6, earthy: .45, sweet: .2 }, vol: { round: .6, body: .85, earthy: .7, sweet: .1 }, zacht: { round: .6, body: .4, earthy: .3, sweet: .8 }, any: { round: .5, body: .5, earthy: .5, sweet: .2 } };
 const set = (q, v) => {
   if (W && q === 'taste') st.taste = Object.assign({}, P[v]);
   else if (q === 'occ' || q === 'serve') st[q] = v;
   else if (q === 'strength') st.strength = v === 'any' ? null : v;
   else if (q === 'type' || q === 'color') st[q] = [v];
   else st[q] = v === 'any' ? [] : [v];
 };
 const choices = QUESTIONS.map(q => [q, [...new Set([...document.querySelectorAll(`[data-q="${q}"] [data-v]`)].map(b => b.dataset.v))]]);
 let combos = 0, fails = [], slots = 0, alt = 0;
 const rec = (i) => {
   if (i === choices.length) {
     const res = tierPicks(snapshot()); combos++; const ids = new Set();
     for (const r of res) {
       if (r.top.length !== 5) fails.push([JSON.stringify(snapshot()), r.tier.key, r.top.length]);
       for (const x of r.top) { if (ids.has(x.w.id)) fails.push(['dup', x.w.id]); ids.add(x.w.id); if (!inTier(x.w, r.tier)) fails.push(['tier', x.w.id]); }
       slots += r.top.length; alt += r.top.filter(x => x.exact === false).length;
     }
     return;
   }
   const [q, vals] = choices[i];
   for (const v of vals) { set(q, v); rec(i + 1); }
 };
 rec(0);
 return { qs: choices.map(c => c[0] + ':' + c[1].length), combos, nfails: fails.length, fails: fails.slice(0, 5), slots, alt, exactShare: +(1 - alt / slots).toFixed(3) };
}'''
TASTES = [{'round': a, 'body': b, 'earthy': c, 'sweet': d} for a in (0, .5, 1) for b in (0, 1) for c in (0, 1) for d in (.2, .9)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page()
        for d in ('wijn', 'whisky', 'gin'):
            await pg.goto(f'{BASE}/{d}/'); r = await pg.evaluate(JS); print(d, json.dumps(r), flush=True)
        await b.close()
asyncio.run(main())
