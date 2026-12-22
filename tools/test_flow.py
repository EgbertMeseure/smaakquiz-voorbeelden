"""Eén klik per vraag + nieuwe kaarten: alle demo's, 5 talen, 1440 en 390 px."""
import asyncio, re, sys, os
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8768'
SH = sys.argv[2] if len(sys.argv) > 2 else '/workspace/smaakquiz-voorbeelden/shots-test'
os.makedirs(SH, exist_ok=True)
PICK = {'whisky': ['cadeau', 'puur', 'single', 'rook', 'sterk'], 'gin': ['aperitief', 'longdrink', 'klassiek', 'citrus', 'midden'], 'wijn': ['diner', 'vlees', 'rood', 'vol', 'any']}
async def walk(pg, d, picks):
    await pg.click('#start'); seen = []
    for i in range(8):
        await pg.wait_for_timeout(60)
        if await pg.locator('.nc').count(): break
        step = pg.locator('.step.on')
        key = await step.get_attribute('data-s'); seen.append(key)
        nxt = await pg.locator('#qnext').is_visible()
        vals = await step.locator('[data-v]').evaluate_all('bs=>bs.map(b=>b.dataset.v)')
        v = picks[i] if picks[i] in vals else vals[0]
        await step.locator(f'[data-v="{v}"]').first.dblclick()   # dubbelklik mag geen vraag overslaan
        await pg.wait_for_timeout(320)
        if nxt: return seen, 'next-visible'
    return seen, None
async def main():
    probs = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw in (1440, 390):
            for d in ('wijn', 'whisky', 'gin'):
                for lang in ('nl', 'fr', 'en', 'es', 'de'):
                    ctx = await b.new_context(viewport={'width': vw, 'height': 900}); pg = await ctx.new_page(); errs = []
                    pg.on('pageerror', lambda e: errs.append(str(e)))
                    pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
                    await pg.goto(f'{BASE}/{d}/?lang={lang}')
                    seen, err = await walk(pg, d, PICK[d])
                    if err: errs.append(err)
                    rows = await pg.eval_on_selector_all('.nt', "ts=>ts.map(t=>t.querySelectorAll('.nc').length)")
                    imgs_ok = await pg.evaluate("Promise.all([...document.querySelectorAll('.nt.on img, .nt:first-of-type img')].map(i=>{i.loading='eager';return i.decode().then(()=>i.naturalWidth>0).catch(()=>false)})).then(a=>a.every(Boolean))")
                    alts = await pg.eval_on_selector_all('.nc img', "is=>is.every(i=>i.alt.length>2)")
                    tags = await pg.eval_on_selector_all('.nc-tags', "ts=>Math.max(...ts.map(t=>t.children.length))")
                    txt = await pg.inner_text('body')
                    bad = re.findall(r'\b(?:opt|desc|label|tier|cocktail|area|why|demo|note|q|step|card|country|taste)\.[a-z0-9.-]+[a-z]', txt)
                    ov = await pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                    small = await pg.evaluate("[...document.querySelectorAll('.nc-txt,.nc-name')].some(e=>parseFloat(getComputedStyle(e).fontSize)<14)")
                    chips = await pg.locator('.ans-chip').count()
                    rep = 'indicatie' in txt.lower() and txt.lower().count('indicatie') > 2
                    # chip opnieuw openen: kies ander antwoord -> terug naar resultaat, rest blijft
                    await pg.locator('.ans-chip').nth(1).click(); await pg.wait_for_timeout(100)
                    step2 = await pg.locator('.step.on').get_attribute('data-s')
                    await pg.locator('.step.on [data-v]').last.click(); await pg.wait_for_timeout(350)
                    back_res = await pg.locator('.nc').count() > 0
                    chips2 = await pg.locator('.ans-chip').count()
                    # kaart-aantal -> bestelstap
                    await pg.locator('.nt.on .cq [data-d="1"], .nt:first-of-type .cq [data-d="1"]').first.click()
                    if vw == 390:
                        await pg.locator('[data-tab="2"]').click(); vis = await pg.eval_on_selector_all('.nt', "ts=>ts.map(t=>getComputedStyle(t).display!=='none')")
                        tabs_ok = vis == [False, False, True, False]
                    else: tabs_ok = True
                    if lang == 'nl':
                        await pg.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>0)}))"); await pg.wait_for_timeout(300)
                        await pg.evaluate('window.scrollTo(0,0)')
                        await pg.screenshot(path=f'{SH}/{d}-v2-{vw}.png', full_page=(vw == 1440))
                    ok = rows == [5, 5, 5, 5] and imgs_ok and alts and tags <= 3 and not bad and not ov and not errs and not small and len(seen) == 5 and back_res and chips2 == chips and tabs_ok and step2 and not rep
                    probs += not ok
                    print(vw, d, lang, rows, 'steps', len(seen), 'img', imgs_ok, 'tags', tags, 'chips', chips, chips2, 'reedit', step2, back_res, 'tabs', tabs_ok, bad[:2], ov, small, errs[:2], 'OK' if ok else 'PROBLEM', flush=True)
                    await ctx.close()
        await b.close()
    print('problems', probs)
asyncio.run(main())
