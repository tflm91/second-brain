# 0005: Markdown als Speicherformat für Notizen

- Status: Akzeptiert
- Datum: 2026-12-14

## Kontext

Notizen enthalten Fließtext, Listen, Links und häufig Code. Das Format bestimmt
Editor, Suche, Export und langfristige Lesbarkeit der Daten.

## Entscheidung

- Der Notizinhalt wird als **Markdown (GitHub Flavored Markdown)** im Feld `notes.content` (`text`) gespeichert.
- Rendering mit `react-markdown` + `remark-gfm`, **ohne Raw-HTML** (kein `rehype-raw`),
  mit `rehype-sanitize` und Syntax-Highlighting über Shiki.
- Editor im MVP: Textarea mit Vorschau-Umschaltung; ein CodeMirror-Editor folgt in einem eigenen Arbeitspaket.

## Begründung

- Offenes, menschenlesbares Format ohne Lock-in; der Export ist praktisch trivial.
- Volltextsuche direkt auf dem Inhalt möglich, ohne JSON aus Blockstrukturen zu extrahieren.
- Für technische Notizen etabliert (Codeblöcke, Tabellen).
- Wiki-Links `[[…]]` lassen sich später per Remark-Plugin ergänzen.

## Betrachtete Alternativen

- **Rich-Text/Block-Editor (Tiptap, BlockNote, Lexical)** mit JSON-Speicherung:
  komfortabler WYSIWYG, aber das Format ist proprietär, Suche und Export sind aufwendiger, und XSS-Absicherung sowie Migrationen werden komplexer.
- **HTML speichern**: XSS-Risiko und schlecht editierbar.

## Konsequenzen

- Positiv: einfache Datenhaltung, Portabilität, gute Suchbarkeit.
- Negativ: Es gibt kein WYSIWYG. Markdown-Syntax ist in der Suche enthalten (z. B. `#`, `**`); das ist für die Relevanz vernachlässigbar.
- Sicherheitsregel: Markdown wird nie mit aktiviertem Raw-HTML gerendert. XSS-Testfälle sind Pflicht (siehe [ADR-0010](0010-teststrategie.md)).
