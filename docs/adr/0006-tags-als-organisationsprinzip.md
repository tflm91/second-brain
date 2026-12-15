# 0006: Tags als Organisationsprinzip; Wiki-Links später

- Status: Akzeptiert
- Datum: 2026-12-14

## Kontext

Notizen müssen organisiert und gefiltert werden können. Gängige Ansätze sind
Ordnerhierarchien, Tags und Verlinkungen zwischen Notizen.

## Entscheidung

- MVP: **Tags** (n:m zwischen `notes` und `tags` über `note_tags`).
- Tag-Namen sind pro Nutzer eindeutig, unabhängig von Groß-/Kleinschreibung
  (`unique (user_id, lower(name))`). Führende und folgende Leerzeichen werden entfernt, die Länge beträgt 1–50 Zeichen.
- **Keine Ordnerhierarchie.**
- Später: **Wiki-Links** `[[Notiz]]` mit Backlinks über eine Tabelle `note_links`, eigene ADR bei Umsetzung.

## Begründung

- Eine Notiz kann mehreren Themen angehören. Ordner erzwingen eine einzige Einordnung.
- Tags sind einfach zu modellieren, zu filtern und zu exportieren (Frontmatter).
- Wiki-Links ergänzen Tags um explizite Beziehungen und bilden die Grundlage eines Wissensgraphen.

## Betrachtete Alternativen

- **Ordner/Notizbücher**: hierarchisch, aber starr; Rekursion im Datenmodell und Verschiebelogik.
- **Hierarchische Tags (`dev/react`)**: später als Namenskonvention möglich, ohne Schemaänderung.

## Konsequenzen

- Positiv: einfaches Schema, flexible Organisation.
- Negativ: Ohne Disziplin wachsen viele ähnliche Tags. Gegenmittel: Autovervollständigung, Umbenennen und Zusammenführen.
