# wd-advent-calendar

Adventskalender als Universal Section für Shopify-Themes. Ein schwebender Button unten links oder rechts öffnet ein Popup mit 24 Türen. Jede Tür kann einen Rabattcode, einen Tipp oder ein Gewinnspiel enthalten, mit Bild, Text und Button. Die Section bringt eigenes CSS und JS mit und nutzt keine Snippets, Klassen oder Skripte des Themes.

## Installation

1. Drei Dateien ins Theme kopieren:
   - `sections/wd-advent-calendar.liquid` → `sections/`
   - `assets/wd-advent-calendar.css` → `assets/`
   - `assets/wd-advent-calendar.js` → `assets/`
2. Im Theme-Editor in der **Footer-Gruppe** „Section hinzufügen“ → **WD · Adventskalender** wählen. Die Section läuft nur dort (`enabled_on: footer`) und erscheint damit auf allen Seiten.
3. Das Preset legt den Block „Texte (Popup)“ und 24 Beispieltüren an. Türen anpassen, speichern.

## Wichtigste Einstellungen

| Einstellung | Wirkung |
|---|---|
| **Jahr / Erster Tag (Tür 1)** | Tür 1 öffnet am ersten Tag (Format `TT.MM.`, Standard `01.12.`), Tür n genau n − 1 Tage später. |
| **Startdatum / Enddatum** | Sichtbarkeit des Buttons (Format `TT.MM.`, Standard 01.12. bis 26.12.). |
| **Auslöser** | Position unten links/rechts, Abstand mobil/Desktop, optional automatisch öffnen (höchstens einmal pro Tag und Browser). |
| **Farben** | 7 Farbwähler (Hintergrund, Hell, Akzent, Türfarben 2 und 3, Hervorhebung, Button). Alle weiteren Töne und die Textfarben auf Flächen leitet die Section ab. Hintergrund und Hell brauchen mindestens 4,5:1 Kontrast. |
| **Block „Texte (Popup)“** | Alle festen Texte (Countdown, Hinweise, Buttons, Screenreader). Ein geleertes Feld zeigt wieder den Standardtext. |
| **Block „Tür“** | Tag, Kurzinfo, Typ, Motiv, Bild, Titel, Text, Rabattcode, Button-Text, Ziel-Link, Gewinnspiel ja/nein. |
| **Vorschau-Datum** | Format `TT.MM.JJJJ`, simuliert einen Tag im Theme-Editor. Im Shop gilt immer das echte Datum. |
| **Vorschau: alle Türen offen** | Wirkt im Theme-Editor und in unveröffentlichten Themes, nie im Live-Theme. |

## Rabattcodes

Jeden Rabattcode im Shopify-Admin **nur für den jeweiligen Tag** gültig anlegen (Start- und Enddatum des Rabatts = Tag der Tür). Die Section schreibt den Inhalt einer Tür erst ab 36 Stunden vor ihrem Tag in den Seitenquelltext, das Ablaufdatum des Codes muss aber der Admin erzwingen.

Mit Rabattcode führt der Tür-Button über `/discount/CODE` zum Ziel-Link (leer = Warenkorb), der Code wird dabei automatisch angewendet.

## Getestete Themes

- Dawn 15 und 16
- Horizon 2 und 4

## Regeln

Aufbau und Prüfliste für Universal Sections: [docs/UNIVERSAL-SECTIONS-REGELWERK.md](docs/UNIVERSAL-SECTIONS-REGELWERK.md)
