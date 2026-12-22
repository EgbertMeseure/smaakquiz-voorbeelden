"""Telt antwoordcombinaties zonder één exacte match (1 vraag, 2 vragen, alle vragen)."""
import asyncio,json,sys,itertools
from playwright.async_api import async_playwright
JS=r'''() => {
 const W = typeof WINES !== 'undefined', ITEMS = W ? WINES : SPIRITS;
 const qs = QUESTIONS.slice();
 const opts = qs.map(q => [...new Set([...document.querySelectorAll(`.step [data-q="${q}"] [data-v]`)].map(b => b.dataset.v))].filter(v=>v!=='any'));
 const base = () => W ? {occ:null,food:[],color:[],region:[],style:null,tasteKey:null} : {occ:null,serve:null,strength:null,type:[],taste:[]};
 const P = {fris:{round:.2,body:.3,earthy:.35,sweet:.1},rond:{round:.8,body:.6,earthy:.45,sweet:.2},vol:{round:.6,body:.85,earthy:.7,sweet:.1},zacht:{round:.6,body:.4,earthy:.3,sweet:.8}};
 const R = window.WINE_RULES;
 const put = (s,q,v) => { if (W) { if(q==='occ') s.occ=v; else if(q==='taste') s.tasteKey=v; else s[q]=[v]; } else { if(q==='occ'||q==='serve') s[q]=v; else if(q==='strength') s.strength=v; else s[q]=[v]; } };
 const blocked = s => { if (!W || !R) return false; const f=(s.food||[])[0]||null, c=(s.color||[])[0]; if (c && !R.colOK(f,c)) return true; if (s.tasteKey && !R.tasteOK(f, s.color, s.tasteKey)) return true; return false; };
 const n = s => { st.tasteKey = s.tasteKey||null; return ITEMS.filter(w => hardMatch(w, s)).length; };
 const out = {};
 for (const k of [1,2,qs.length]) {
   let tot=0, zero=0, blk=0;
   const idx = [...Array(qs.length).keys()];
   const combos = k===1 ? idx.map(i=>[i]) : k===2 ? idx.flatMap(i=>idx.filter(j=>j>i).map(j=>[i,j])) : [idx];
   for (const c of combos) {
     const rec = (i, s) => { if (i===c.length) { if (blocked(s)) { blk++; return; } tot++; if (!n(s)) zero++; return; }
       for (const v of opts[c[i]]) { const s2 = JSON.parse(JSON.stringify(s)); put(s2, qs[c[i]], v); rec(i+1, s2); } };
     rec(0, base());
   }
   out[k===qs.length?'all':k] = {combos: tot, zero, blocked_by_rule: blk};
 }
 st.tasteKey=null;
 return out;
}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); res={}
        for name,base in (('before','http://localhost:8765'),('after','http://localhost:8765')):
            for d in ('wijn','whisky','gin'):
                pg=await b.new_page(); await pg.goto(f'{base}/{d}/index.html'); await pg.wait_for_timeout(400)
                res.setdefault(d,{})[name]=await pg.evaluate(JS); await pg.close()
        print(json.dumps(res,indent=1)); await b.close()
asyncio.run(main())
