---
name: buchtexte
description: Texte für den Bücherblog schreiben und veröffentlichen. Verwenden, wenn Markus an Buchtexten arbeiten will, Stichworte zu einem gelesenen Buch liefert, Tags für Bücher vergeben oder Bücher von content/books-staging nach content/books verschieben möchte.
---

# Buchtexte für den Blog

Aus Markus' Stichworten werden kurze, persönliche Buchtexte auf Deutsch. Gearbeitet wird in
Gruppen von 3 bis 5 Büchern, immer von alt nach neu.

## Grundregeln

- **Die Meinung kommt von Markus.** Nie ein Urteil, ein Gefühl oder eine Leseerinnerung erfinden.
  Fehlt die Einschätzung in den Stichworten, nachfragen.
- **Handlung nicht raten.** Nur verwenden, was in den Stichworten steht oder in einer Quelle
  nachgelesen wurde. Unsicheres im Entwurf markieren und nachfragen.
- **Klappentexte nicht als eigenen Text ausgeben.** Mit eigenen Worten zusammenfassen. Ein kurzes
  Zitat ist möglich, wenn es als solches erkennbar ist ("Wie sagt doch Thalia: ...").
- **Deutsche Ausgabe ist der Normalfall.** Markus liest auf Deutsch, solange er nichts anderes sagt.
  Hat ein Buch in `content/books-staging` einen fremdsprachigen Titel, dann Titel, ISBN und Cover der
  deutschen Ausgabe nehmen, sofern es eine gibt (bei Reihen möglichst dieselbe Ausgabe wie bisher).
- **Nicht spoilern.** Ausgangslage und Konflikt ja, Auflösung nein.
- Veröffentlicht wird erst, wenn Markus die Texte freigegeben hat.

## Ablauf

### 1. Stichworte sammeln

Die ältesten Bücher in `content/books-staging` ohne Text heraussuchen und prüfen, ob in der
`index.md` schon Stichworte stehen. Sonst pro Buch fragen:

1. Worum geht es (Hauptfigur, Ausgangslage, Konflikt)?
2. Was hat gefallen, was nicht?
3. Gibt es einen persönlichen Bezug (Empfehlung, Reihe, andere Bücher der Autorin oder des Autors)?
4. Fazit: Empfehlung, weiterlesen, Finger weg?

Halbe Sätze genügen. Erinnert sich Markus kaum noch, darf der Text das offen sagen.

### 2. Text entwerfen

| Teil | Inhalt |
|---|---|
| Überschrift `##` | Eigene kurze Überschrift, nicht der Buchtitel: Eindruck, Frage oder Einordnung |
| Einleitung | 1 bis 2 Sätze: Eindruck, Bezug zur Reihe oder zum Autor. Darf entfallen |
| Handlung | Ausgangslage und Konflikt, gern mit offener Frage am Ende |
| Einschätzung | Figuren, Spannung, Erzählweise, dann das Fazit |

- **Länge:** 2 bis 3 Absätze, rund 90 bis 200 Wörter, im Mittel etwa 135.
- Einleitung und Handlung stehen oft im selben Absatz. Das Muster ist kein starres Schema.

**Ton:** locker, gesprochen, direkt, mit Ich-Form in der Einschätzung. Typisch sind
- Einschübe in Klammern: "(wird nicht verraten)"
- Fragen: "Worum geht es?", "Kann das gut gehen?"
- eine Überschrift, die im ersten Satz weiterläuft: "## Eine neue Reihe" / "... mit einem interessanten Mix an Themen."
- verkürzte Sätze: "Schön erzählt, und ..."
- ein knapper Schluss: "Großes Kino!", "Den Fortsetzungsband spare ich mir."

Diese Mittel sparsam einsetzen, nicht alle in einem Text, und die Beispiele nicht wörtlich
wiederholen. Kritik bleibt stehen und wird nicht geglättet. Keine Werbesprache.
Tippfehler aus alten Texten nicht nachahmen.

Vor dem ersten Entwurf einer Sitzung zwei bis drei Texte als Stilprobe lesen, zum Beispiel
`content/books/250808`, `250902` und `260223`.

### 3. Tags vergeben

Ein Genre pro Buch, höchstens zwei. Vorhandene Tags verwenden:
`fantasy`, `roman`, `krimi`, `thriller`, `horror`, `sf`, `sachbuch`, `kinder`, `jugend`.
Zusätzlich `reihe`, wenn das Buch zu einer Reihe gehört (dann auch Schritt 4).

Neue Tags nur nach Rückfrage. Vorschläge zusammen mit den Entwürfen zeigen.

### 4. Reihe pflegen

Reihen stehen in `_data/series.json`, nicht im Buch selbst. Daraus entstehen der Kasten auf der
Buchseite und die Seite `/reihen/`. Eine Autorin oder ein Autor kann mehrere Reihen haben, jede
ist ein eigener Eintrag mit eigener `id`.

- **Reihe schon erfasst:** beim gelesenen Band `"book": "JJMMTT"` ergänzen (Ordnername in `content/books`).
- **Gelesen, aber ohne Text im Blog:** `"read": true` statt `"book"`. Nur setzen, wenn Markus es bestätigt.
- **Neue Reihe:** `id`, `name`, `author` und alle Bände anlegen. Titel und Reihenfolge nachschlagen
  (am besten beim Verlag), nicht aus dem Gedächtnis. Frühere Bände, die schon im Blog sind, gleich verknüpfen.
- Die Bände stehen in Lesereihenfolge. `nr` ist die Nummer des Verlags und kann davon abweichen.
  `note` ist ein optionaler Zusatz wie "Kurzroman".
- **Sehr lange Reihe:** `"total": 26` angeben und nur einige Bände aufführen. Fehlende Nummern erscheinen
  als "Bände 6 bis 11" und lassen sich später ergänzen.
- Will Markus nicht weiterlesen, bekommt die Reihe `"dropped": true`. Das entscheidet Markus.
- Erst zusammen mit dem Verschieben eintragen: Ein Verweis auf ein Buch, das noch in
  `content/books-staging` liegt, bricht den Build ab.

### 5. Freigabe und Veröffentlichung

1. Entwürfe der Gruppe in die `index.md` schreiben und Markus zeigen, Änderungen einarbeiten.
2. Prüfen: Text, Tags, Cover (Datei vorhanden), ISBN, Datum und Autor sind gefüllt, keine Stichworte übrig.
3. Nach der Freigabe jedes Buch verschieben: `git mv content/books-staging/JJMMTT content/books/JJMMTT`.
   Vorher sicherstellen, dass das Ziel noch nicht existiert. Danach Reihen in `_data/series.json` eintragen.
4. Bauen mit `npx eleventy --quiet` und den Exit-Code prüfen. Der Build legt für neue Autoren
   Seiten in `content/authors` an, diese gehören mit in den Commit. Warnungen zu ähnlichen
   Autorennamen beachten.
5. Auf `main` committen und pushen, sofern Markus dem für diese Gruppe zugestimmt hat.

## Hilfsmittel

- Neue Bücher anlegen: `node scripts/import-storygraph.cjs <datei>.csv --since JJJJ-MM-TT --write`
- Cover holen: `node scripts/fetch-covers.cjs --write`, einzeln aus der Zwischenablage mit `--clipboard JJMMTT`
- Wurde ein Buch erneut gelesen, bekommt der vorhandene Eintrag das Datum: `reread: ["JJJJ-MM-TT"]`
