"""Live doorklikken (echte klikken) van meerdere paden per demo; controleert de getoonde kaarten."""
import asyncio,json,sys
from playwright.async_api import async_playwright
BASE='http://localhost:8765'
PATHS={
 'whisky':[dict(occ='avond',serve='puur',type='japans',taste='rook',strength='sterk'),
           dict(occ='cadeau',serve='longdrink',type='japans',taste='citrus',strength='midden'),
           dict(occ='feest',serve='cocktail',type='japans',taste='any',strength='any'),
           dict(occ='aperitief',serve='puur',type='iers',taste='romig',strength='midden'),
           dict(occ='digestief',serve='puur',type='single',taste='rook',strength='sterk'),
           dict(occ='avond',serve='any',type='usa',taste='zoet',strength='any')],
 'gin':[dict(occ='aperitief',serve='longdrink',type='klassiek',taste='citrus',strength='any'),
        dict(occ='feest',serve='cocktail',type='modern',taste='any',strength='any'),
        dict(occ='cadeau',serve='puur',type='gerijpt',taste='zoet',strength='any'),
        dict(occ='avond',serve='longdrink',type='klassiek',taste='bitter',strength='any')],
 'wijn':[dict(occ='diner',food='vis',color='wit',taste='fris',region='any'),
         dict(occ='feest',food='any',color='bubbels',taste='any',region='any'),
         dict(occ='cadeau',food='vlees',color='rood',taste='vol',region='any'),
         dict(occ='aperitief',food='kaas',color='rose',taste='zacht',region='any'),
         dict(occ='diner',food='dessert',color='zoet',taste='zacht',region='any')],
}
CHECK=r'''() => {
 const W = typeof WINES!=='undefined', I = W?WINES:SPIRITS, s = snapshot(), PK = W?'color':'type';
 const pc=(s[PK]||[]).filter(v=>v!=='any'); const by=Object.fromEntries(I.map(w=>[w.id,w]));
 return [...document.querySelectorAll('#res .nt')].map(sec=>{
   const cards=[...sec.querySelectorAll('.nc')].map(c=>{const w=by[c.dataset.id]; return {id:w.id, p:!pc.length||pc.includes(W?w.type:w.sub), exact:c.dataset.exact==='1', diff:(c.querySelector('.nc-diff')||{}).textContent||'', notes:!!c.querySelector('.nc-notes'), tags:c.querySelectorAll('.nc-tags li').length};});
   let bad=[]; let nonP=false, alt=false;
   cards.forEach((c,k)=>{ if(!c.p) nonP=true; else if(nonP) bad.push('prim-order@'+k); if(c.p){ if(!c.exact) alt=true; else if(alt) bad.push('exact-order@'+k);} if(!c.exact&&!c.diff) bad.push('nodiff'); if(!c.notes) bad.push('nonotes'); if(c.tags>3||c.tags<1) bad.push('tags');});
   return {tier:sec.dataset.tier, n:cards.length, prim:cards.filter(c=>c.p).length, exact:cards.filter(c=>c.exact).length, gap:(sec.querySelector('.tier-gap')||{}).textContent||'', diffs:cards.filter(c=>!c.exact).map(c=>c.diff), bad};
 });
}'''
async def walk(pg,picks):
    await pg.click('#start')
    for i in range(8):
        await pg.wait_for_timeout(80)
        if await pg.locator('.nc').count(): return True
        step=pg.locator('.step.on'); q=await step.locator('[data-q]').first.get_attribute('data-q')
        vals=await step.locator('[data-v]').evaluate_all('bs=>bs.map(b=>b.dataset.v)')
        v=picks.get(q); v=v if v in vals else ('any' if 'any' in vals else vals[0])
        await step.locator(f'[data-v="{v}"]').first.click(); await pg.wait_for_timeout(350)
    return await pg.locator('.nc').count()>0
async def main():
    fails=0
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for d,paths in PATHS.items():
            for k,pk in enumerate(paths):
                for lang in (('nl','en','fr','de','es') if k==0 else ('nl',)):
                    pg=await b.new_page(viewport={'width':1440,'height':1000})
                    await pg.goto(f'{BASE}/{d}/index.html?lang={lang}'); await pg.evaluate(f"typeof setLang==='function'&&setLang('{lang}')")
                    ok=await walk(pg,pk); r=await pg.evaluate(CHECK) if ok else []
                    bad=[x for t in r for x in t['bad']]+([] if ok else ['noresult'])+[f"n{t['n']}" for t in r if t['n']!=5]
                    fails+=bool(bad)
                    print(d,lang,json.dumps(pk),'|',' '.join(f"{t['tier']}:{t['prim']}p/{t['exact']}x" for t in r),'BAD '+str(bad) if bad else 'ok')
                    if lang!='nl' or k==0:
                        for t in r[:4]:
                            if t['diffs'] or t['gap']: print('    ',t['tier'],t['gap'],'|',' / '.join(t['diffs'][:2]))
                    if d=='whisky' and k==0 and lang=='nl':
                        await pg.screenshot(path=f'shots-test/japans-1440.png',full_page=True)
                    await pg.close()
        pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
        await pg.goto(f'{BASE}/whisky/index.html'); await walk(pg,PATHS['whisky'][0]); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots-test/japans-390.png',full_page=False)
        await b.close()
    sys.exit(1 if fails else 0)
asyncio.run(main())
