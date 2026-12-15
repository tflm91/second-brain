# 0009: Volltextsuche mit Postgres (tsvector und pg_trgm)

- Status: Akzeptiert
- Datum: 2026-12-14

## Kontext

Die Suche ist eine Kernfunktion. Die Notizen sind gemischt deutsch und englisch
und enthalten Code-Bezeichner. Die Datenmenge ist klein bis mittel (Tausende Notizen).

## Entscheidung

- Generierte Spalte `notes.search_vector` mit
  `setweight(to_tsvector('simple', title), 'A') || setweight(to_tsvector('simple', content), 'B')`
  und GIN-Index.
- Textsuchkonfiguration **`'simple'`**: kein Stemming und keine Stoppwörter.
- Ergänzend **`pg_trgm`** (GIN-Index auf `title`) für tolerante Titelsuche (Tippfehler, Teilwörter).
- Abfragen über die Funktion `search_notes(q text, max_results int)` (`security invoker`):
  `websearch_to_tsquery('simple', q)` mit Präfixsuche für das letzte Wort, Ranking mit `ts_rank_cd`,
  Snippets mit `ts_headline`.
- Gelöschte Notizen (`deleted_at is not null`) sind von der Suche ausgeschlossen.

## Begründung

- Postgres ist ohnehin vorhanden: kein zusätzliches System, keine Synchronisation, RLS gilt automatisch.
- `'simple'` behandelt Deutsch, Englisch und Code gleich. Ein sprachspezifischer Stemmer
  würde die jeweils andere Sprache und Bezeichner verfälschen.
- `websearch_to_tsquery` versteht eine vertraute Syntax (`"Phrase"`, `-ausschließen`, `or`) und ist robust gegen Syntaxfehler.

## Betrachtete Alternativen

- **Sprachspezifische Konfiguration (`german`)**: besser für deutschen Fließtext, schlechter für Englisch und Code.
  Eine Kombination beider Vektoren ist später möglich, falls die Evaluation es nahelegt.
- **Meilisearch/Typesense/Algolia**: bessere Tippfehlertoleranz, aber ein weiterer Dienst, Synchronisation und eine eigene Zugriffskontrolle.
- **Semantische Suche (`pgvector`)**: als spätere Ergänzung vorgesehen, nicht als Ersatz.

## Konsequenzen

- Positiv: einfache Architektur, gute Performance bei der erwarteten Datenmenge.
- Negativ: Ohne Stemming findet „Datenbanken“ nicht „Datenbank“. Die Präfixsuche mildert das ab.
  Die Suchqualität wird nach Arbeitspaket 8 mit echten Notizen bewertet.
