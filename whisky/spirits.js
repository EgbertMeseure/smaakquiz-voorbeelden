/* Copyright (c) 2026 Egbert Meseure. All rights reserved. */
/* =============================================================================
   ASSORTIMENT (whisky-demo, veld sub = substijl voor vraag 3) — dit is het enige bestand dat een slijterij of bar hoeft te
   wijzigen om de smaakquiz met eigen flessen te laten werken.

   In deze demo staan ECHTE flessen als voorbeeld. Naam, merk, herkomst,
   alcoholpercentage, inhoud en prijs zijn overgenomen van de productpagina
   van Nederlandse online slijterijen (drankdozijn.nl, aangevuld met drankgigant.nl; geraadpleegd op 22-12-2026).
   De prijzen zijn indicatief; in de echte versie staat hier het eigen
   assortiment met de eigen prijzen van de winkel.

   Elke fles:
     id, name, producer (merk), type ('whisky'|'gin'|'rum'|'tequila'|'vodka'|'cognac'|'likeur'),
     region (herkomst), areaKey (vertaalsleutel herkomst), style, abv (% vol), size,
     price (euro, getal), example (true = voorbeeldfles in deze demo), image (optioneel),
     taste ('zoet'|'citrus'|'bitter'|'rook'|'romig'), strength ('licht' < 30% | 'midden' | 'sterk' >= 45%),
     serve ('puur'|'cocktail'|'longdrink'), occ ('aperitief'|'digestief'|'feest'|'cadeau'|'avond'),
     cocktails (id's uit COCKTAILS; leeg = geen recept, bv. bij flessen die je puur drinkt)
   De smaak-, gelegenheids- en serveerlabels zijn een eigen inschatting voor de demo.
   ============================================================================= */

const SHOP = {
  name: 'Uw Drankhuis',
  email: 'info@uwdrankhuis.be',
  place: 'België'
};

/* Prijscategorieën — pas labels en grenzen aan naar uw assortiment. */
const PRICE_TIERS = [
  { key: 'tot25',  label: 'Tot €25', min: 0,  max: 25 },
  { key: '25-40',  label: '€25–€40', min: 25, max: 40 },
  { key: '40-70',  label: '€40–€70', min: 40, max: 70 },
  { key: '70plus', label: '€70+',    min: 70, max: Infinity }
];

const SPIRITS = [
  {"id": "monkey-shoulder", "name": "Monkey Shoulder", "producer": "Monkey Shoulder", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Blended malt", "abv": 40.0, "size": "70 cl", "price": 23.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur", "cocktail"], "occ": ["avond", "feest"], "cocktails": ["oldfashioned", "whiskysour"], "sub": "blend"},
  {"id": "makers-mark", "name": "Maker's Mark", "producer": "Makers Mark", "type": "whisky", "region": "Amerika", "areaKey": "area.usa", "style": "Bourbon", "abv": 45.0, "size": "70 cl", "price": 21.49, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "sterk", "serve": ["puur", "cocktail", "longdrink"], "occ": ["avond", "feest"], "cocktails": ["oldfashioned", "whiskysour"], "sub": "usa"},
  {"id": "woodford-reserve", "name": "Woodford Reserve", "producer": "Woodford", "type": "whisky", "region": "Amerika", "areaKey": "area.usa", "style": "Bourbon", "abv": 43.2, "size": "70 cl", "price": 27.5, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur", "cocktail"], "occ": ["avond", "cadeau"], "cocktails": ["oldfashioned", "whiskysour"], "sub": "usa"},
  {"id": "nikka-from-the-barrel", "name": "Nikka from The Barrel", "producer": "Nikka", "type": "whisky", "region": "Japan", "areaKey": "area.japan", "style": "Blended", "abv": 51.4, "size": "50 cl", "price": 29.49, "example": true, "image": null, "taste": ["rook", "zoet"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "japans"},
  {"id": "laphroaig-10-years-single-malt", "name": "Laphroaig 10 years Single Malt", "producer": "Laphroaig", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 31.95, "example": true, "image": null, "taste": ["rook"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "digestief"], "cocktails": ["oldfashioned"], "sub": "single"},
  {"id": "talisker-10-years-single-malt", "name": "Talisker 10 years Single Malt", "producer": "Talisker", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 45.8, "size": "70 cl", "price": 32.49, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "digestief", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "ardbeg-10-years-single-malt", "name": "Ardbeg 10 years Single Malt", "producer": "Ardbeg", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 46.0, "size": "70 cl", "price": 39.95, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "lagavulin-8-years", "name": "Lagavulin 8 years", "producer": "Lagavulin", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 48.0, "size": "70 cl", "price": 40.49, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "aberfeldy-16-years-single-malt", "name": "Aberfeldy 16 years Single Malt", "producer": "Aberfeldy", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 47.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "oban-14-years-single-malt", "name": "Oban 14 years Single Malt", "producer": "Oban", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 43.0, "size": "70 cl", "price": 52.95, "example": true, "image": null, "taste": ["rook", "zoet"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "lagavulin-16-years-single-malt", "name": "Lagavulin 16 years Single Malt", "producer": "Lagavulin", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 43.0, "size": "70 cl", "price": 59.95, "example": true, "image": null, "taste": ["rook"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "ardbeg-uigeadail", "name": "Ardbeg Uigeadail", "producer": "Ardbeg", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 54.2, "size": "70 cl", "price": 64.49, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "balvenie-14-years-caribbean-cask", "name": "Balvenie 14 years Caribbean Cask", "producer": "Balvenie", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 43.0, "size": "70 cl", "price": 64.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "glenfiddich-18-years-single-malt", "name": "Glenfiddich 18 years Small Batch Single Malt", "producer": "Glenfiddich", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 78.49, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["cadeau", "digestief", "avond"], "cocktails": [], "sub": "single"},
  {"id": "johnnie-walker-blue-label", "name": "Johnnie Walker Blue Label", "producer": "Johnnie Walker", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Blended Scotch", "abv": 40.0, "size": "70 cl", "price": 129.49, "example": true, "image": null, "taste": ["rook", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["cadeau", "digestief"], "cocktails": [], "sub": "blend"},
  {"id": "talisker-18-years-single-malt", "name": "Talisker 18 years", "producer": "Talisker", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 45.8, "size": "70 cl", "price": 189.95, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "jameson", "name": "Jameson", "producer": "Jameson", "type": "whisky", "region": "Ierland", "areaKey": "area.ierland", "style": "Irish blend", "abv": 40.0, "size": "70 cl", "price": 17.49, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur", "longdrink", "cocktail"], "occ": ["feest", "avond"], "cocktails": ["whiskysour"], "sub": "iers"},
  {"id": "jack-daniels", "name": "Jack Daniels", "producer": "Jack Daniels", "type": "whisky", "region": "Amerika", "areaKey": "area.usa", "style": "Tennessee", "abv": 40.0, "size": "70 cl", "price": 18.95, "example": true, "image": null, "taste": ["zoet"], "strength": "midden", "serve": ["longdrink", "cocktail", "puur"], "occ": ["feest"], "cocktails": ["oldfashioned", "whiskysour"], "sub": "usa"},
  {"id": "buffalo-trace-bourbon", "name": "Buffalo Trace Bourbon", "producer": "Buffalo Trace", "type": "whisky", "region": "Amerika", "areaKey": "area.usa", "style": "Bourbon", "abv": 40.0, "size": "70 cl", "price": 17.49, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur", "cocktail"], "occ": ["avond", "feest"], "cocktails": ["oldfashioned", "whiskysour"], "sub": "usa"},
  {"id": "johnnie-walker-double-black", "name": "Johnnie Walker Double Black", "producer": "Johnnie Walker", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Blended Scotch", "abv": 40.0, "size": "70 cl", "price": 23.95, "example": true, "image": null, "taste": ["rook", "zoet"], "strength": "midden", "serve": ["puur", "longdrink"], "occ": ["avond", "feest"], "cocktails": [], "sub": "blend"},
  {"id": "connemara-peated-single-malt", "name": "Connemara Peated Single Malt", "producer": "Connemara", "type": "whisky", "region": "Ierland", "areaKey": "area.ierland", "style": "Peated single malt", "abv": 40.0, "size": "70 cl", "price": 23.95, "example": true, "image": null, "taste": ["rook"], "strength": "midden", "serve": ["puur"], "occ": ["avond"], "cocktails": [], "sub": "iers"},
  {"id": "auchentoshan-sherry-cask-finish", "name": "Auchentoshan Sherry Cask Finish", "producer": "Auchentoshan", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 22.95, "example": true, "image": null, "taste": ["zoet"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "the-glenlivet-founders-reserve", "name": "The Glenlivet Founder's Reserve", "producer": "Glenlivet", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 27.95, "example": true, "image": null, "taste": ["zoet", "citrus"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "aperitief"], "cocktails": [], "sub": "single"},
  {"id": "talisker-skye", "name": "Talisker Skye", "producer": "Talisker", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 45.8, "size": "70 cl", "price": 29.5, "example": true, "image": null, "taste": ["rook", "zoet"], "strength": "sterk", "serve": ["puur"], "occ": ["avond"], "cocktails": [], "sub": "single"},
  {"id": "redbreast-12-years-pot-still", "name": "Redbreast 12 years Pot Still", "producer": "Redbreast", "type": "whisky", "region": "Ierland", "areaKey": "area.ierland", "style": "Single pot still", "abv": 40.0, "size": "70 cl", "price": 39.95, "example": true, "image": null, "taste": ["romig", "zoet"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "iers"},
  {"id": "highland-park-12-years-single-malt", "name": "Highland Park 12 years Single Malt", "producer": "Highland Park", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 29.99, "example": true, "image": null, "taste": ["rook", "zoet"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "aberlour-12-years-double-cask-matured", "name": "Aberlour 12 years Double Cask Matured", "producer": "Aberlour", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 37.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["avond", "digestief", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "glenmorangie-quinta-ruban-14-years", "name": "Glenmorangie Quinta Ruban 14 years", "producer": "Glenmorangie", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 46.0, "size": "70 cl", "price": 42.95, "example": true, "image": null, "taste": ["romig", "zoet"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "the-dalmore-12-years-single-malt", "name": "The Dalmore 12 years Single Malt", "producer": "Dalmore", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 49.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["cadeau", "avond", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "hibiki-japanese-harmony", "name": "Hibiki Japanese Harmony", "producer": "Hibiki", "type": "whisky", "region": "Japan", "areaKey": "area.japan", "style": "Japanese blend", "abv": 43.0, "size": "70 cl", "price": 69.95, "example": true, "image": null, "taste": ["zoet", "citrus"], "strength": "midden", "serve": ["puur", "longdrink"], "occ": ["cadeau", "avond"], "cocktails": [], "sub": "japans"},
  {"id": "ardbeg-corryvreckan", "name": "Ardbeg Corryvreckan", "producer": "Ardbeg", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 57.1, "size": "70 cl", "price": 74.95, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["avond", "cadeau"], "cocktails": [], "sub": "single"},
  {"id": "lagavulin-distillers-edition", "name": "Lagavulin Distillers Edition", "producer": "Lagavulin", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 43.0, "size": "70 cl", "price": 89.5, "example": true, "image": null, "taste": ["rook", "zoet"], "strength": "midden", "serve": ["puur"], "occ": ["cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "glendronach-14-years-boynsmill-single-malt", "name": "GlenDronach 14 years Boynsmill Single Malt", "producer": "GlenDronach", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 46.8, "size": "70 cl", "price": 79.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "sterk", "serve": ["puur"], "occ": ["cadeau", "digestief"], "cocktails": [], "sub": "single"},
  {"id": "singleton-of-dufftown-18-years-giftset", "name": "Singleton of Dufftown 18 years Giftset", "producer": "The Singleton", "type": "whisky", "region": "Schotland", "areaKey": "area.schotland", "style": "Single malt", "abv": 40.0, "size": "70 cl", "price": 99.95, "example": true, "image": null, "taste": ["zoet", "romig"], "strength": "midden", "serve": ["puur"], "occ": ["cadeau", "digestief"], "cocktails": [], "sub": "single"}
];

/* Klassieke recepten — geen merknamen, bedoeld als inspiratie bij een fles. */
const COCKTAILS = [
  { id: 'gintonic', serve: 'longdrink', types: ['gin'], taste: ['citrus'] },
  { id: 'negroni', serve: 'cocktail', types: ['gin', 'likeur'], taste: ['bitter'] },
  { id: 'espressomartini', serve: 'cocktail', types: ['vodka', 'likeur'], taste: ['romig'] },
  { id: 'moscowmule', serve: 'longdrink', types: ['vodka'], taste: ['citrus'] },
  { id: 'oldfashioned', serve: 'cocktail', types: ['whisky'], taste: ['zoet', 'rook'] },
  { id: 'whiskysour', serve: 'cocktail', types: ['whisky'], taste: ['citrus', 'zoet'] },
  { id: 'mojito', serve: 'longdrink', types: ['rum'], taste: ['citrus'] },
  { id: 'daiquiri', serve: 'cocktail', types: ['rum'], taste: ['citrus'] },
  { id: 'darkstormy', serve: 'longdrink', types: ['rum'], taste: ['zoet'] },
  { id: 'margarita', serve: 'cocktail', types: ['tequila', 'likeur'], taste: ['citrus'] },
  { id: 'paloma', serve: 'longdrink', types: ['tequila'], taste: ['citrus'] },
  { id: 'sidecar', serve: 'cocktail', types: ['cognac', 'likeur'], taste: ['zoet', 'citrus'] },
  { id: 'spritz', serve: 'longdrink', types: ['likeur'], taste: ['bitter', 'citrus'] }
];
