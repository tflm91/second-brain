# 0007: Authentifizierung mit E-Mail und Passwort, ohne Selbstregistrierung

- Status: Akzeptiert
- Datum: 2026-12-14
- Ergänzt durch: [ADR-0015](0015-session-und-schluessel.md)

## Kontext

Die App enthält private Daten und wird zunächst nur vom Eigentümer genutzt
(siehe [ADR-0004](0004-single-user-mit-mehrbenutzer-datenmodell.md)).

## Entscheidung

- **Supabase Auth** mit **E-Mail und Passwort**.
- **Selbstregistrierung deaktiviert** (`enable_signup = false` lokal in `supabase/config.toml`
  und in den Auth-Einstellungen des Cloud-Projekts). Nutzer werden über das Supabase-Dashboard
  bzw. lokal per Seed angelegt. Die App hat keine Registrierungsseite.
- Session-Handling mit `@supabase/ssr` über Cookies; `proxy.ts` (bis Next.js 15: `middleware.ts`) erneuert die Session.
  Die Cookies sind standardmäßig **nicht** `HttpOnly`, damit der Browser-Client sie lesen kann. Der XSS-Schutz
  (siehe [ADR-0005](0005-markdown-als-speicherformat.md)) ist deshalb auch für die Session entscheidend.
  In Arbeitspaket 3 wird geprüft, ob die App ohne Browser-Client auskommt und `HttpOnly` gesetzt werden kann.
- Serverseitige Prüfung immer mit `supabase.auth.getUser()` (validiert das Token am Auth-Server),
  nie mit `getSession()` als Vertrauensbasis.
- Passwort-Mindestlänge 12 Zeichen; Leaked-Password-Schutz, sofern der Supabase-Tarif ihn anbietet.
- Später: Passwort-Reset per E-Mail; Magic Link optional.

## Begründung

- E-Mail und Passwort funktionieren ohne verlässlichen E-Mail-Versand. Magic Links brauchen im Produktivbetrieb einen eigenen SMTP-Anbieter, weil das Supabase-Standard-SMTP stark limitiert ist.
- Ohne Selbstregistrierung kann niemand ein Konto anlegen, und RLS gewährt dann ohnehin keinen Datenzugriff.

## Betrachtete Alternativen

- **Magic Link**: komfortabel, aber abhängig vom E-Mail-Versand; als Ergänzung möglich.
- **OAuth (GitHub/Google)**: eine weitere Abhängigkeit, für einen einzelnen Nutzer unnötig.
- **Auth.js**: zweites System neben Supabase, RLS-Integration schwieriger.

## Konsequenzen

- Positiv: einfach, robust, ohne externe Dienste.
- Negativ: Passwortverwaltung liegt beim Nutzer. Ein Passwort-Reset braucht später einen E-Mail-Versand.
- Für E2E-Tests wird ein Testnutzer per Seed angelegt; Zugangsdaten nur lokal und in CI-Secrets.
