# Smaakquiz — drie voorbeelden

Startpagina met drie demo's, elk in een eigen stijl:

- `wijn/` — klassieke stijl (kopie van stijl 3 uit wijn-smaakquiz), echte voorbeeldwijnen.
- `whisky/` — donkere barstijl, 34 echte whisky's (drankdozijn.nl, 22-12-2026).
- `gin/` — lichte moderne stijl, 24 echte gins (drankdozijn.nl, aangevuld met drankgigant.nl, 22-12-2026).

Prijzen zijn indicatief. `tools/build_demos.py` bouwt de demo's opnieuw vanuit de twee bronquizzen;
`tools/test_logic.py` en `tools/test_ui.py` testen alle antwoordcombinaties en de pagina's in 5 talen.

© 2026 Egbert Meseure. Alle rechten voorbehouden.

## Stap 2
- `shared/flow.js`: één klik per vraag (meteen door), chips heropenen een vraag, nieuwe kaarten, tabbladen per prijsklasse op gsm.
- `shared/cards.css`: kaartopmaak; kleuren per demo via `--nc-*`.
- `*/img/*.webp`: echte productfoto's in één stijl (achtergrond weg, zelfde canvas en basislijn).
- `tools/apply_v2.py` zette dit eenmalig in de demo's; `tools/test_flow.py` test klikflow, kaarten, talen en schermbreedtes.
