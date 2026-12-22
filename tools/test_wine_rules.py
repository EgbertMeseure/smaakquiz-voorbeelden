"""Wijnregels in de UI: uitgeschakelde opties, redenen, Vorige, Verras me, resultaat, 5 talen, 390 + 1440 px."""
import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765'
FITS = "()=>{const ids=[...document.querySelectorAll('.nc')].map(c=>c.dataset.id||c.querySelector('[data-id]')?.dataset.id).filter(Boolean);const bad=WINES.filter(w=>ids.includes(w.id)&&!WINE_RULES.wineFits(w,st));return {n:ids.length,bad:bad.map(w=>w.id)}}"
async def onstep(pg): return await pg.locator('.step.on').get_attribute('data-s')
async def click(pg, v):
    await pg.locator(f'.step.on [data-v="{v}"]').first.click(); await pg.wait_for_timeout(330)
async def run(b, vw, lang):
    ctx = await b.new_context(viewport={'width': vw, 'height': 900}); pg = await ctx.new_page(); errs = []; P = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'{BASE}/wijn/?lang={lang}'); await pg.click('#start'); await pg.wait_for_timeout(200)
    await click(pg, 'diner'); await click(pg, 'vlees')
    if await onstep(pg) != 'color': P.append('not-on-color')
    for v in ('bubbels', 'zoet'):
        bt = pg.locator(f'.step.on [data-v="{v}"]').first
        dis = await bt.is_disabled(); why = (await bt.locator('.why-off').inner_text()).strip() if await bt.locator('.why-off').count() else ''
        if not dis or len(why) < 4 or '.' in why[:6] and why.startswith('fit'): P.append(f'{v}-not-disabled/{why}')
        await bt.dispatch_event('click'); await pg.wait_for_timeout(250)
        if await onstep(pg) != 'color' or (await pg.evaluate('st.color')) : P.append(f'{v}-clickable')
    # telling op elke ingeschakelde knop = echte set
    mism = await pg.evaluate("""()=>[...document.querySelectorAll('.step.on [data-v]:not([disabled])')].filter(b=>b.dataset.v!=='any'&&b.querySelector('.cnt')).filter(b=>{const s=JSON.parse(JSON.stringify(st));s.tasteKey=null;s.color=[b.dataset.v];const n=WINES.filter(w=>hardMatch(w,s)).length;return parseInt(b.querySelector('.cnt').textContent.replace(/\\D/g,''))!==n}).map(b=>b.dataset.v)""")
    if mism: P.append(f'count-mismatch {mism}')
    cnts = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('.step.on [data-v]')].map(b=>[b.dataset.v,b.disabled?'off':(b.querySelector('.cnt')?.textContent||'').trim()]))")
    await click(pg, 'wit')
    tdis = await pg.evaluate("[...document.querySelectorAll('.step.on [data-v]')].filter(b=>b.disabled).map(b=>b.dataset.v)")
    if tdis != ['fris', 'rond', 'zacht']: P.append(f'taste-dis-wit {tdis}')
    await click(pg, 'vol'); await click(pg, 'any')
    r = await pg.evaluate(FITS)
    if r['bad'] or not r['n']: P.append(f'result {r}')
    # Vorige: terug tot gerecht, kies vis -> wit/vol mag blijven; kies dan opnieuw vlees->rood route via Verras me
    seen=[]
    for _ in range(6):
        seen.append(await onstep(pg))
        if seen[-1]=='food': break
        if await pg.locator('#qback').is_visible(): await pg.click('#qback')
        else: P.append(f'no-back@{seen[-1]}'); break
        await pg.wait_for_timeout(220)
    if await onstep(pg) != 'food': P.append('back-not-food')
    await click(pg, 'wild')
    st = await pg.evaluate("({c:st.color,t:st.tasteKey})")
    if st['c'] or (st['t'] and not await pg.evaluate('WINE_RULES.tasteOK("wild",[],st.tasteKey)')): P.append(f'not-cleared {st}')
    if await onstep(pg) != 'color': P.append('after-change-not-color')
    await click(pg, 'any')  # Verras me
    if await onstep(pg) != 'taste': P.append(f'after-colour {await onstep(pg)}')
    tdis2 = await pg.evaluate("[...document.querySelectorAll('.step.on [data-v]')].filter(b=>b.disabled).map(b=>b.dataset.v)")
    if sorted(tdis2) != ['fris', 'zacht']: P.append(f'taste-dis-wild {tdis2}')
    await click(pg, 'any'); await click(pg, 'any')
    r2 = await pg.evaluate(FITS)
    if r2['bad'] or not r2['n']: P.append(f'result2 {r2}')
    ov = await pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
    if ov: P.append('overflow')
    P += errs; await ctx.close()
    return P, cnts
async def main():
    fails = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw in (390, 1440):
            for lang in ('nl', 'fr', 'en', 'es', 'de'):
                P, c = await run(b, vw, lang); fails += bool(P)
                print(vw, lang, 'meat->colour', c, 'OK' if not P else P, flush=True)
        await b.close()
    print('fails', fails)
asyncio.run(main())
