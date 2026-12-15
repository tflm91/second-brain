# 0001: Architekturentscheidungen als ADRs dokumentieren

- Status: Akzeptiert
- Datum: 2026-12-14

## Kontext

Das Projekt wird schrittweise in Arbeitspaketen entwickelt. Entscheidungen werden
gemeinsam getroffen und sollen später nachvollziehbar sein, auch für die Frage,
warum eine Alternative verworfen wurde.

## Entscheidung

Jede Architekturentscheidung wird als Architecture Decision Record (ADR) in
`docs/adr/` festgehalten, im Format nach Michael Nygard (Kontext, Entscheidung,
Konsequenzen), ergänzt um betrachtete Alternativen. Vorlage: `docs/adr/template.md`.

## Begründung

ADRs sind leichtgewichtig, werden mit dem Code versioniert und im Pull Request
mit überprüft. Weil sie unveränderlich sind, bleibt die Historie erhalten.

## Betrachtete Alternativen

- **Ein einziges Architekturdokument**: Die Begründungen gehen bei Änderungen verloren.
- **Wiki außerhalb des Repositorys**: driftet vom Code weg und wird nicht reviewt.

## Konsequenzen

- Positiv: nachvollziehbare Entscheidungen; neue Beteiligte, einschließlich KI-Assistenten, finden den Kontext im Repository.
- Negativ: geringer Pflegeaufwand pro Entscheidung.
- `docs/architecture.md` beschreibt den aktuellen Zielzustand; die ADRs erklären, warum er so ist.
