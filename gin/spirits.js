/* Copyright (c) 2026 Egbert Meseure. All rights reserved. */
/* =============================================================================
   ASSORTIMENT (gin-demo, veld sub = substijl voor vraag 3) — dit is het enige bestand dat een slijterij of bar hoeft te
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
  {"id": "tanqueray-gin", "name": "Tanqueray Gin", "producer": "Tanqueray", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "London Dry", "abv": 43.1, "size": "70 cl", "price": 15.95, "example": true, "image": null, "taste": ["citrus", "bitter"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "feest"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "bombay-sapphire-gin", "name": "Bombay Sapphire Gin", "producer": "Bombay Sapphire", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "London Dry", "abv": 40.0, "size": "70 cl", "price": 22.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "feest"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "suntory-roku-gin", "name": "Suntory Roku Gin", "producer": "Suntory", "type": "gin", "region": "Japan", "areaKey": "area.japan", "style": "Japanese gin", "abv": 43.0, "size": "70 cl", "price": 23.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "cadeau"], "cocktails": ["gintonic"], "sub": "modern"},
  {"id": "hendricks-gin", "name": "Hendrick's Gin", "producer": "Hendrick's", "type": "gin", "region": "Schotland", "areaKey": "area.schotland", "style": "Scottish gin", "abv": 41.4, "size": "70 cl", "price": 25.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "feest", "cadeau"], "cocktails": ["gintonic"], "sub": "modern"},
  {"id": "gin-mare", "name": "Gin Mare", "producer": "Gin Mare", "type": "gin", "region": "Spanje", "areaKey": "area.spanje", "style": "Mediterranean gin", "abv": 42.7, "size": "70 cl", "price": 27.95, "example": true, "image": null, "taste": ["bitter"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "cadeau"], "cocktails": ["gintonic", "negroni"], "sub": "modern"},
  {"id": "monkey-47-gin", "name": "Monkey 47 Gin", "producer": "Monkey 47", "type": "gin", "region": "Duitsland", "areaKey": "area.duitsland", "style": "Dry gin", "abv": 47.0, "size": "50 cl", "price": 30.49, "example": true, "image": null, "taste": ["bitter", "citrus"], "strength": "sterk", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "cadeau"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "bombay-london-dry-gin", "name": "Bombay London Dry Gin", "producer": "Bombay Sapphire", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "London Dry", "abv": 37.5, "size": "70 cl", "price": 14.99, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["feest", "aperitief"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "gordons-gin", "name": "Gordon's Gin", "producer": "Gordon's", "type": "gin", "region": "Schotland", "areaKey": "area.schotland", "style": "London Dry", "abv": 37.5, "size": "70 cl", "price": 12.49, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["feest"], "cocktails": ["gintonic"], "sub": "klassiek"},
  {"id": "haymans-sloe-gin", "name": "Hayman's Sloe Gin", "producer": "Hayman's", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "Sloe gin", "abv": 26.0, "size": "70 cl", "price": 21.45, "example": true, "image": null, "taste": ["zoet"], "strength": "licht", "serve": ["puur", "longdrink"], "occ": ["avond", "digestief"], "cocktails": [], "sub": "gerijpt"},
  {"id": "plymouth-gin", "name": "Plymouth Gin", "producer": "Plymouth", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "Plymouth gin", "abv": 41.2, "size": "70 cl", "price": 25.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["cocktail", "longdrink"], "occ": ["aperitief"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "tanqueray-gin-ten", "name": "Tanqueray Gin Ten", "producer": "Tanqueray", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "London Dry", "abv": 47.3, "size": "1 l", "price": 34.95, "example": true, "image": null, "taste": ["citrus"], "strength": "sterk", "serve": ["cocktail", "longdrink"], "occ": ["aperitief", "feest", "cadeau"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "martin-millers-gin", "name": "Martin Miller's Gin", "producer": "Martin Millers", "type": "gin", "region": "Engeland", "areaKey": "area.engeland", "style": "London Dry", "abv": 40.0, "size": "70 cl", "price": 29.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief"], "cocktails": ["gintonic"], "sub": "klassiek"},
  {"id": "the-botanist-hebridean-strength", "name": "The Botanist Hebridean Strength", "producer": "The Botanist Islay", "type": "gin", "region": "Schotland", "areaKey": "area.schotland", "style": "Islay gin", "abv": 51.5, "size": "70 cl", "price": 44.95, "example": true, "image": null, "taste": ["bitter", "citrus"], "strength": "sterk", "serve": ["longdrink", "cocktail"], "occ": ["cadeau", "aperitief"], "cocktails": ["gintonic", "negroni"], "sub": "modern"},
  {"id": "kinobi-kyoto-dry-gin", "name": "KiNoBi Kyoto Dry Gin", "producer": "Ki No Bi", "type": "gin", "region": "Japan", "areaKey": "area.japan", "style": "Japanese gin", "abv": 45.7, "size": "70 cl", "price": 39.95, "example": true, "image": null, "taste": ["citrus"], "strength": "sterk", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "cadeau"], "cocktails": ["gintonic"], "sub": "modern"},
  {"id": "the-sassenach-wild-scottish-gin", "name": "The Sassenach Wild Scottish Gin", "producer": "The Sassenach", "type": "gin", "region": "Schotland", "areaKey": "area.schotland", "style": "Scottish gin", "abv": 42.0, "size": "70 cl", "price": 44.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink"], "occ": ["aperitief", "cadeau"], "cocktails": ["gintonic"], "sub": "modern"},
  {"id": "monkey-47-barrel-cut-mulberry", "name": "Monkey 47 Barrel Cut Mulberry", "producer": "Monkey 47", "type": "gin", "region": "Duitsland", "areaKey": "area.duitsland", "style": "Dry gin", "abv": 47.0, "size": "50 cl", "price": 47.95, "example": true, "image": null, "taste": ["zoet", "bitter"], "strength": "sterk", "serve": ["puur", "longdrink"], "occ": ["cadeau", "avond"], "cocktails": ["gintonic"], "sub": "gerijpt"},
  {"id": "amuerte-coca-leaf-red-gin", "name": "Amuerte Coca Leaf Red Gin", "producer": "Amuerte", "type": "gin", "region": "België", "areaKey": "area.belgie", "style": "Belgian gin", "abv": 43.0, "size": "70 cl", "price": 49.95, "example": true, "image": null, "taste": ["zoet", "citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["cadeau", "feest"], "cocktails": ["gintonic"], "sub": "modern"},
  {"id": "the-botanist-islay-gin-by-bruichladdich", "name": "The Botanist Islay Gin by Bruichladdich", "producer": "The Botanist Islay", "type": "gin", "region": "Schotland", "areaKey": "area.schotland", "style": "Islay gin", "abv": 46.0, "size": "1 l", "price": 34.95, "example": true, "image": null, "taste": ["citrus"], "strength": "sterk", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "feest"], "cocktails": ["gintonic", "negroni"], "sub": "modern"},
  {"id": "method-and-madness-irish-micro-distilled-gin", "name": "Method And Madness Irish Micro Distilled Gin", "producer": "Midleton", "type": "gin", "region": "Ierland", "areaKey": "area.ierland", "style": "Irish gin", "abv": 43.0, "size": "70 cl", "price": 69.95, "example": true, "image": null, "taste": ["citrus"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["aperitief", "cadeau"], "cocktails": ["gintonic", "negroni"], "sub": "modern"},
  {"id": "herno-gin-high-coast-terroir-2018", "name": "Herno Gin High Coast Terroir 2018", "producer": "Hernö", "type": "gin", "region": "Zweden", "areaKey": "area.zweden", "style": "Swedish gin", "abv": 46.8, "size": "50 cl", "price": 125.0, "example": true, "image": null, "taste": ["citrus"], "strength": "sterk", "serve": ["puur", "longdrink"], "occ": ["cadeau", "aperitief"], "cocktails": ["gintonic"], "sub": "modern"},
  {"id": "herno-gin-sipping-ex-laphroaig-cask", "name": "Herno Gin Sipping Ex Laphroaig Cask", "producer": "Hernö", "type": "gin", "region": "Zweden", "areaKey": "area.zweden", "style": "Cask-aged gin", "abv": 45.3, "size": "50 cl", "price": 124.5, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["cadeau", "avond"], "cocktails": [], "sub": "gerijpt"},
  {"id": "herno-gin-sipping-ex-ardbeg-cask", "name": "Herno Gin Sipping Ex Ardbeg Cask", "producer": "Hernö", "type": "gin", "region": "Zweden", "areaKey": "area.zweden", "style": "Cask-aged gin", "abv": 49.1, "size": "50 cl", "price": 124.5, "example": true, "image": null, "taste": ["rook"], "strength": "sterk", "serve": ["puur"], "occ": ["cadeau", "avond"], "cocktails": [], "sub": "gerijpt"},
  {"id": "beefeater-crown-jewel", "name": "Beefeater Crown Jewel Dry Gin", "producer": "Beefeater", "type": "gin", "region": "Verenigd Koninkrijk", "areaKey": "area.engeland", "style": "London Dry", "abv": 50.0, "size": "1 l", "price": 79.95, "example": true, "image": null, "taste": ["citrus"], "strength": "sterk", "serve": ["longdrink", "cocktail"], "occ": ["cadeau", "feest"], "cocktails": ["gintonic", "negroni"], "sub": "klassiek"},
  {"id": "manguin-oli-gin", "name": "Manguin Oli Gin", "producer": "Manguin", "type": "gin", "region": "Frankrijk", "areaKey": "area.frankrijk", "style": "French gin", "abv": 41.0, "size": "70 cl", "price": 79.5, "example": true, "image": null, "taste": ["citrus", "bitter"], "strength": "midden", "serve": ["longdrink", "cocktail"], "occ": ["cadeau", "aperitief"], "cocktails": ["gintonic", "negroni"], "sub": "modern"}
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
