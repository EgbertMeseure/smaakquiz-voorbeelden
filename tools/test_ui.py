"""Klikt elke demo door in 5 talen op 1440 en 390 px en maakt screenshots."""
import asyncio, re, sys, os
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8768'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else '/workspace/smaakquiz-voorbeelden/shots-test'
os.makedirs(SHOTS, exist_ok=True)
PICK = {'whisky': ['cadeau', 'puur', 'single', 'rook', 'sterk'], 'gin': ['aperitief', 'longdrink', 'klassiek', 'citrus', 'midden'], 'wijn': ['diner', 'vlees', 'rood']}
async def walk(pg, d):
    await pg.click('#start'); want = PICK[d]
    for i in range(8):
        if await pg.locator('.tier').count(): break
        step = pg.locator('.step:visible').first
        btns = step.locator('[data-v]')
        vals = await btns.evaluate_all('bs=>bs.map(b=>b.dataset.v)')
        hit = [v for v in want if v in vals]
        if hit: await step.locator(f'[data-v="{hit[0]}"]').first.click()
        elif vals: await btns.first.click()
        await pg.click('#qnext'); await pg.wait_for_timeout(120)
async def main():
    probs = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw in (1440, 390):
            for d in ('wijn', 'whisky', 'gin'):
                for lang in ('nl', 'fr', 'en', 'es', 'de'):
                    ctx = await b.new_context(viewport={'width': vw, 'height': 900}); pg = await ctx.new_page(); errs = []
                    pg.on('pageerror', lambda e: errs.append(str(e)))
                    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
                    await pg.goto(f'{BASE}/{d}/?lang={lang}'); await walk(pg, d)
                    tiers = await pg.eval_on_selector_all('.tier', "ts=>ts.map(t=>t.querySelectorAll('.rc').length)")
                    chips = await pg.locator('.ans-chip').count()
                    txt = await pg.inner_text('body')
                    bad = re.findall(r'\b(?:opt|desc|label|tier|cocktail|area|why|demo|note|q|step)\.[a-z0-9.-]+[a-z]', txt)
                    ov = await pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                    sw = await pg.locator('nav.styles a').count()
                    if lang == 'nl': await pg.screenshot(path=f'{SHOTS}/{d}-result-{vw}.png', full_page=True)
                    ok = tiers == [5, 5, 5, 5] and not bad and not ov and not errs and sw == 1
                    if not ok: probs += 1
                    print(vw, d, lang, tiers, 'chips', chips, 'bad', bad[:3], 'ov', ov, errs[:2], 'OK' if ok else 'PROBLEM', flush=True)
                    await ctx.close()
        for vw in (1440, 390):
            for lang in ('nl', 'fr', 'en', 'es', 'de'):
                ctx = await b.new_context(viewport={'width': vw, 'height': 900}); pg = await ctx.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.goto(f'{BASE}/?lang={lang}'); await pg.wait_for_timeout(300)
                ov = await pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1')
                cards = await pg.locator('a.card').count()
                imgs = await pg.evaluate('[...document.images].every(i=>i.complete&&i.naturalWidth>0)')
                txt = await pg.inner_text('body')
                if lang == 'nl': await pg.screenshot(path=f'{SHOTS}/start-{vw}.png', full_page=True)
                ok = cards == 3 and imgs and not ov and not errs and '© 2026 Egbert Meseure' in txt and '18' in txt
                if not ok: probs += 1
                print('start', vw, lang, cards, imgs, ov, errs[:2], 'OK' if ok else 'PROBLEM', flush=True)
                await ctx.close()
        await b.close()
    print('problems', probs)
asyncio.run(main())
