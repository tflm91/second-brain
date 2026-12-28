# 0008: Datenzugriff über Server Components, Server Actions und Service-Schicht

- Status: Akzeptiert
- Datum: 2026-12-14
- Ergänzt durch: [ADR-0015](0015-session-und-schluessel.md)

## Kontext

Es braucht eine einheitliche, sichere und testbare Strategie dafür, wie die UI Daten
liest und schreibt.

## Entscheidung

- **Lesen**: Server Components rufen `src/features/<feature>/queries.ts` auf.
- **Schreiben**: ausschließlich über **Server Actions** (`actions.ts`), jeweils nach dem Muster:
  1. Eingabe mit **Zod** validieren
  2. Nutzer mit `getUser()` ermitteln (sonst Fehler „nicht angemeldet“)
  3. Domänenlogik in `service.ts` aufrufen
  4. `revalidatePath`/`revalidateTag` für betroffene Seiten
  5. Typisiertes Ergebnis zurückgeben: `{ ok: true, data } | { ok: false, error: { code, message } }`
- **Service-Schicht** (`service.ts`): reine Funktionen, die einen Supabase-Client als Parameter erhalten.
  Sie kennen kein Next.js und sind dadurch isoliert testbar.
- Komplexe Abfragen (z. B. die Suche) als **Postgres-Funktionen** mit `security invoker`, aufgerufen per `rpc()`.
- **Route Handler** nur, wo eine echte HTTP-Schnittstelle nötig ist (Export-Download).
- **Optimistische Nebenläufigkeit** über die Spalte `version` bei Notiz-Updates.

## Begründung

- Eine durchgängige Kette (Validierung, Authentifizierung, Logik, Revalidierung) macht jede Mutation gleich aufgebaut und gut reviewbar.
- Die Service-Schicht entkoppelt Domänenlogik vom Framework und kapselt `supabase-js`.
- Typisierte Ergebnisse statt Exceptions verhindern, dass interne Fehlerdetails an den Client gelangen.

## Betrachtete Alternativen

- **REST-API über Route Handler**: zusätzliche Schicht ohne Mehrwert für einen einzelnen Client.
- **tRPC**: redundant zu Server Actions.
- **Direkter Supabase-Zugriff aus Client Components**: technisch dank RLS sicher, aber Validierung und Logik wären auf Client und Server verstreut. Wird nur ausnahmsweise genutzt (z. B. Echtzeit, die nicht geplant ist).

## Konsequenzen

- Positiv: einheitliche Muster, klare Testebenen (Service: Integrationstests; Actions: E2E).
- Negativ: Server Actions sind öffentlich erreichbare Endpunkte. Validierung und Authentifizierungsprüfung dürfen nie fehlen. Das wird im Review geprüft, Hilfsfunktionen können es erzwingen.
