# Changelog

## 1.0.0 – 26.11.2026

Erste Version als eigenes Repo.

- Schwebender Auslöser unten links oder rechts mit eigenem Abstand für mobil und Desktop, Text mit Platzhalter `{heute}` für die heutige Tür, auch über Sticky-Elementen des Themes klickbar.
- Popup als natives `<dialog>` mit 24 Türen, Raster per Container-Queries (unabhängig von der Root-Schriftgröße des Themes).
- Erster Tag frei wählbar (Tür n öffnet am ersten Tag + n − 1 Tage), Sichtbarkeit des Auslösers per Start- und Enddatum.
- Türzustand „gesperrt / heute / offen“ in JS nach Shop-Zeit (UTC-Versatz aus Liquid, Rückfall Europe/Berlin), erneute Prüfung beim Öffnen, um Mitternacht, bei `visibilitychange` und `pageshow`, damit gecachte Seiten stimmen.
- Türinhalte stehen erst ab 36 Stunden vor ihrem Tag im HTML, künftige Rabattcodes sind nicht im Quelltext lesbar.
- Tür-Ansicht mit Bild, Alt-Text, Titel, Text, Typzeile „Datum · Typ“, Rabattcode mit Kopieren-Button (Clipboard-API mit Rückfall) und Button über `/discount/CODE` zum Ziel-Link.
- Gewinnspiel-Türen mit Hinweis „Teilnahme ohne Kauf“ und Link zu den Teilnahmebedingungen.
- Countdown bis Heiligabend (Tage, Stunden, Minuten), danach „Frohe Weihnachten“; Zeile „Tür X öffnet morgen …“.
- 12 Türmotive (automatisch reihum oder je Tür), optionales Muster auf Türen, Deko mit Schneegestöber und Schneeflocken.
- 7 Farbwähler, abgeleitete Töne und automatische Textfarbe nach Kontrast (`color_mix`, `color_contrast`), Eckenradius für Türen und Buttons, Schrift wahlweise vom Theme oder eigene.
- Optional automatisch öffnen nach einstellbarer Verzögerung, höchstens einmal pro Tag und Browser, nie im Theme-Editor.
- Alle festen Texte im Block „Texte (Popup)“ (übersetzbar, geleerte Felder fallen auf den Standard zurück).
- Theme-Editor: Vorschau-Datum, Schalter „alle Türen offen“ (auch in unveröffentlichten Themes, nie live), Auswahl eines Tür-Blocks öffnet die passende Tür, Zustand bleibt beim Neurendern erhalten.
- Barrierefreiheit: Tastaturbedienung, Fokusführung, Screenreader-Texte für alle Türzustände, `prefers-reduced-motion`.
- Preset mit 24 Beispieltüren und Standardfarben.
