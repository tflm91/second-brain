# 0004: Single-User-Betrieb mit mehrbenutzerfähigem Datenmodell und RLS

- Status: Akzeptiert
- Datum: 2026-12-14
- Ergänzt durch: [ADR-0015](0015-session-und-schluessel.md)

## Kontext

Die App wird zunächst nur vom Eigentümer genutzt. Eine spätere Öffnung für weitere
Nutzer soll nicht ausgeschlossen sein. Unabhängig davon müssen die Notizen gegen
unbefugten Zugriff geschützt sein.

## Entscheidung

- Jede fachliche Tabelle hat eine Spalte `user_id` (Fremdschlüssel auf `auth.users`, `on delete cascade`).
- Auf jeder Tabelle ist **RLS aktiviert**, mit Policies nach dem Muster
  `user_id = (select auth.uid())` für `select`, `insert`, `update` und `delete`.
- Verknüpfungstabellen (z. B. `note_tags`) tragen ebenfalls `user_id`. Ihre Policies
  prüfen zusätzlich, dass alle referenzierten Datensätze demselben Nutzer gehören.
- Die Selbstregistrierung ist deaktiviert (siehe [ADR-0007](0007-authentifizierung-email-passwort.md)).

## Begründung

- Der Mehraufwand ist gering: eine Spalte, ein Index und eine Policy pro Tabelle.
- RLS schützt auch im Single-User-Betrieb, etwa wenn der Anon-Key ausgelesen wird. Dieser ist öffentlich, weil er im Browser liegt.
- Ein späteres Nachrüsten von `user_id` und RLS erfordert eine Datenmigration und ist fehleranfällig.
- `(select auth.uid())` statt `auth.uid()` lässt Postgres den Wert einmal pro Abfrage auswerten statt pro Zeile (Supabase-Empfehlung).

## Betrachtete Alternativen

- **Reines Single-User-Modell ohne `user_id`**: einfacher, aber jeder authentifizierte Request sähe alle Daten. Ein Nachrüsten wäre teuer.
- **Workspaces/Teams**: über die Anforderungen hinaus (YAGNI).

## Konsequenzen

- Positiv: Defense in Depth; der Weg zum Mehrbenutzerbetrieb ist frei.
- Negativ: Jede neue Tabelle braucht Policies und RLS-Tests (siehe [ADR-0010](0010-teststrategie.md)).
- Regel: Eine Migration, die eine Tabelle anlegt, muss im selben PR RLS aktivieren und getestet sein.
