# 0010: Teststrategie: Vitest, Integrationstests gegen lokales Supabase, Playwright

- Status: Akzeptiert
- Datum: 2026-12-14
- Ergänzt durch: [ADR-0013](0013-versionen-und-reihenfolge.md)

## Kontext

Die wichtigsten Garantien der App sind Datenisolation (RLS), keine Datenverluste
und korrekte Suche. Diese liegen größtenteils in der Datenbank und lassen sich
nicht mit Mocks prüfen. Docker Desktop ist lokal verfügbar.

## Entscheidung

| Ebene       | Werkzeug                                   | Gegenstand                                                                                                          |
| ----------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest                                     | Zod-Schemas, Tag-Normalisierung, Markdown-Rendering inkl. **XSS-Payloads**, Query-Aufbereitung, Export-Formatierung |
| Komponenten | Vitest + Testing Library (jsdom)           | nur Komponenten mit eigener Logik (`TagInput`, `NoteEditor`)                                                        |
| Integration | Vitest gegen **lokales Supabase** (Docker) | Service-Module, **RLS mit zwei Nutzern**, Constraints, Trigger, Suchfunktion                                        |
| E2E         | Playwright gegen den Production-Build      | kritische Nutzerflüsse (Login, Notiz-CRUD, Tags, Suche, Papierkorb, Export)                                         |

Regeln:

- Jedes Arbeitspaket liefert seine Tests mit; ein Paket ist erst mit grünen Tests fertig.
- **Jede Tabelle hat RLS-Tests**: Nutzer A kann Daten von Nutzer B weder lesen, ändern, löschen noch verknüpfen.
- Datenbankzugriffe werden nicht gemockt; Integrationstests laufen gegen echtes Postgres.
- E2E bleibt schlank (Richtwert 5–10 Flows). Login über einen geseedeten Testnutzer und
  Playwright-`storageState`, damit nicht jeder Test die Login-Seite durchläuft.
- Tests sind voneinander unabhängig: eigene Testdaten pro Test bzw. Zurücksetzen über Seeds.
- **CI** (GitHub Actions) bei jedem Pull Request: Lint → Typecheck → Unit → Integration → E2E,
  sowie eine Prüfung, dass die generierten DB-Typen zu den Migrationen passen.

## Begründung

- Die kritischsten Fehlerklassen (Datenleck, XSS, Datenverlust) werden gezielt durch eigene Tests abgedeckt.
- Integrationstests gegen echtes Postgres prüfen auch Policies und SQL-Funktionen. Mocks würden genau das verfehlen.
- Weniger, stabile E2E-Tests sind wertvoller als viele flackernde.

## Betrachtete Alternativen

- **pgTAP für Datenbanktests**: geeignet, aber eine zweite Testsprache. Vitest mit zwei Supabase-Clients deckt RLS aus Sicht der App ab.
- **Supabase gemockt**: schnell, testet aber nicht, was zählt.

## Konsequenzen

- Positiv: hohe Sicherheit bei Änderungen an Schema und Policies.
- Negativ: Integrations- und E2E-Tests brauchen Docker und sind langsamer. Lokal ist `supabase start` Voraussetzung.
- Keine feste Coverage-Quote; Coverage wird gemessen und im PR sichtbar gemacht.
