"""Echte schermafbeeldingen van elke demo (resultaat) voor de kaarten op de startpagina."""
import asyncio
from playwright.async_api import async_playwright
PICK = {'whisky': ['cadeau', 'puur', 'single', 'rook', 'sterk'], 'gin': ['aperitief', 'longdrink', 'klassiek', 'citrus', 'midden'], 'wijn': ['diner', 'vlees', 'rood']}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for d in PICK:
            pg = await (await b.new_context(viewport={'width': 1200, 'height': 800})).new_page()
            await pg.goto(f'http://127.0.0.1:8768/{d}/?lang=nl'); await pg.click('#start')
            for i in range(8):
                if await pg.locator('.tier').count(): break
                step = pg.locator('.step:visible').first
                vals = await step.locator('[data-v]').evaluate_all('bs=>bs.map(b=>b.dataset.v)')
                hit = [v for v in PICK[d] if v in vals]
                if hit: await step.locator(f'[data-v="{hit[0]}"]').first.click()
                await pg.click('#qnext'); await pg.wait_for_timeout(150)
            await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'img/{d}.png')
        await b.close()
asyncio.run(main())
