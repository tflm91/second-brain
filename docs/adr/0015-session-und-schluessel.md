# 0015: Session nur auf dem Server, `getClaims()` und Publishable Key

- Status: Akzeptiert
- Datum: 2026-12-27
- Ergänzt: [ADR-0004](0004-single-user-mit-mehrbenutzer-datenmodell.md), [ADR-0007](0007-authentifizierung-email-passwort.md), [ADR-0008](0008-datenzugriff-server-actions.md)

## Kontext

ADR-0007 ließ offen, ob die App ohne Supabase-Client im Browser auskommt. Davon hängt ab, ob
die Session-Cookies `HttpOnly` sein können. Außerdem ersetzt Supabase den Anon-Key durch den
Publishable Key und empfiehlt zur Prüfung der Anmeldung `getClaims()` statt `getUser()`.

## Entscheidung

- **Kein Browser-Client.** Alle Zugriffe laufen über Server Components und Server Actions.
  Die Session-Cookies sind `HttpOnly`, `SameSite=Lax` und im Production-Build `Secure`.
- **Prüfung mit `getClaims()`**, nie mit `getSession()`. `getClaims()` prüft die Signatur des Tokens.
- **`src/proxy.ts`** erneuert abgelaufene Sessions und leitet Besucher nach `/login`. Er gilt für alle
  Pfade außer Build-Dateien, neue Seiten sind also automatisch erfasst. Er ist nur Komfort:
  Jede geschützte Seite und jede Server Action ruft selbst `requireUser()` auf.
- **Publishable Key** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) statt Anon-Key.
- **Abmelden** beendet nur die Session auf dem aktuellen Gerät.
- **Fehlermeldungen** beim Login unterscheiden nicht, ob ein Konto existiert.

## Begründung

- Eingeschleustes JavaScript kann `HttpOnly`-Cookies nicht auslesen. Das ergänzt den XSS-Schutz aus WP6.
- `getClaims()` prüft asymmetrisch signierte Tokens lokal und spart so eine Anfrage pro Seitenaufruf.

## Betrachtete Alternativen

- **`getUser()`**: erkennt gesperrte Sessions sofort, fragt aber bei jedem Aufruf den Auth-Server.
- **Browser-Client**: nötig für Echtzeitfunktionen, die nicht geplant sind; Tokens wären per Skript lesbar.
- **Prüfung nur im Proxy oder Layout**: Layouts laufen bei Navigation im Browser nicht erneut, und
  eine Änderung am Matcher könnte den Schutz unbemerkt aufheben.

## Konsequenzen

- Positiv: Tokens sind für Skripte unerreichbar; Integrations- und E2E-Tests sichern das ab.
- Negativ: Ein bereits ausgestelltes Token bleibt bis zu seinem Ablauf gültig (höchstens eine Stunde),
  auch wenn das Konto inzwischen gesperrt oder gelöscht wurde.
- Negativ: Ist der Auth-Server beim Erneuern nicht erreichbar, landet der Nutzer auf der Login-Seite.
- In der Cloud müssen asymmetrische Signaturschlüssel aktiv sein, sonst fragt `getClaims()`
  jedes Mal den Auth-Server. Das wird in WP13 geprüft.
