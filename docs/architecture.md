# Architektur – Second Brain

Stand: 2026-12-31 · Status: abgestimmt (Arbeitspaket 0), ergänzt in den Arbeitspaketen 1 bis 5

Dieses Dokument beschreibt den Zielzustand. Die Begründungen stehen in den
[ADRs](adr/README.md), die Anforderungen in [requirements.md](requirements.md).

## 1. Überblick

```
Browser
  │  Server Components rendern; Client Components nur, wo Interaktivität nötig ist
  │  (Editor, Tag-Eingabe, Suche, Command Palette)
  ▼
Next.js App Router (gehostet auf Vercel)
  ├─ proxy.ts ................... Session-Refresh per Cookie, Redirect auf /login
  ├─ src/app/ ................... Routen: dünn, laden Daten, rendern Feature-Komponenten
  ├─ src/features/<feature>/
  │    ├─ components/ ........... UI des Features
  │    ├─ schema.ts ............. Zod-Schemas (Eingabe/Ausgabe)
  │    ├─ queries.ts ............ Lesezugriffe für Server Components
  │    ├─ actions.ts ............ Server Actions: validieren → authentifizieren → Service
  │    └─ service.ts ............ Domänenlogik und Datenzugriff (supabase-js)
  ├─ src/components/ui/ ......... shadcn/ui-Komponenten
  └─ src/lib/
       ├─ supabase/ ............. Client-Fabriken (server, proxy)
       ├─ env.ts ................ per Zod validierte Umgebungsvariablen
       └─ database.types.ts ..... aus dem Schema generiert
  ▼
Supabase Cloud
  ├─ Auth ....................... E-Mail + Passwort, Selbstregistrierung deaktiviert
  ├─ Postgres ................... Tabellen, RLS-Policies, Trigger, Suchfunktion
  └─ Storage .................... (später) Anhänge
```

Repository-Struktur außerhalb von `src/`:

```
supabase/
  config.jsonc .................. lokale Supabase-Konfiguration
  migrations/ ................... versionierte SQL-Migrationen (einzige Quelle des Schemas)
scripts/
  seed.ts ....................... Testnutzer und Beispielnotizen, nur für das lokale Supabase
tests/
  integration/ .................. Vitest gegen lokales Supabase (u. a. RLS)
  e2e/ .......................... Playwright
docs/ ........................... Anforderungen, Architektur, ADRs, Roadmap
```

## 2. Routen

| Route         | Zweck                                                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`      | Anmeldung mit E-Mail und Passwort                                                                                                       |
| `/notes`      | Notizliste; Filter per Query-Parameter (`?tag=`, `?view=archived`). „Neue Notiz“ legt per Server Action an und leitet zum Editor weiter |
| `/notes/[id]` | Notiz anzeigen und bearbeiten                                                                                                           |
| `/search?q=`  | Suchergebnisse mit Snippets                                                                                                             |
| `/trash`      | Papierkorb                                                                                                                              |
| `/settings`   | Export und Konto                                                                                                                        |
| `/api/export` | Route Handler für den ZIP-Download (einzige HTTP-API)                                                                                   |

## 3. Komponenten und Verantwortlichkeiten

| Komponente                    | Verantwortung                                                                       |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| `AppShell`                    | Layout mit Sidebar (Navigation, Tags), Header und Command Palette                   |
| `NoteList`, `NoteListItem`    | Liste mit Titel, Auszug, Tags und Änderungsdatum                                    |
| `NoteEditor`                  | Titel- und Markdown-Eingabe, Vorschau-Umschaltung, Autosave-Status, Konflikthinweis |
| `MarkdownView`                | Sicheres Rendering (ohne Raw-HTML, mit Sanitizing) und Syntax-Highlighting          |
| `TagInput`                    | Tag-Zuweisung mit Autovervollständigung; legt fehlende Tags an                      |
| `SearchBox`, `CommandPalette` | Suche und Schnellaktionen (Cmd/Ctrl+K)                                              |
| `features/notes/service`      | CRUD, Pin, Archiv, Soft-Delete, Versionsprüfung                                     |
| `features/tags/service`       | Normalisierung, Eindeutigkeit, Zuordnung                                            |
| `features/search/service`     | Query-Aufbereitung, Aufruf von `search_notes()`                                     |
| `features/export/service`     | Erzeugung des Markdown-ZIP mit Frontmatter                                          |

## 4. Datenmodell

```sql
notes
  id            uuid primary key default gen_random_uuid()
  user_id       uuid not null references auth.users on delete cascade
  title         text not null default ''        -- check (char_length(title) <= 300)
  content       text not null default ''        -- Markdown; check (octet_length(content) <= 262144), 256 KB
  excerpt       text generated always as (left(content, 200)) stored  -- für die Liste
  is_pinned     boolean not null default false
  archived_at   timestamptz null
  deleted_at    timestamptz null                -- Papierkorb
  version       integer not null default 1      -- optimistische Nebenläufigkeit
  created_at    timestamptz not null default now()
  updated_at    timestamptz not null default now()  -- Trigger
  unique (id, user_id)                          -- Ziel für zusammengesetzte Fremdschlüssel (WP7)

  -- ab WP8:
  search_vector tsvector generated always as (
                  setweight(to_tsvector('simple', title), 'A') ||
                  setweight(to_tsvector('simple', content), 'B')
                ) stored

  index (user_id, updated_at desc)
  index using gin (search_vector)               -- ab WP8
  index using gin (title gin_trgm_ops)          -- ab WP8

tags
  id         uuid primary key default gen_random_uuid()
  user_id    uuid not null references auth.users on delete cascade
  name       text not null                      -- check (char_length(name) between 1 and 50)
  created_at timestamptz not null default now()
  unique index (user_id, lower(name))

note_tags
  note_id  uuid not null references notes on delete cascade
  tag_id   uuid not null references tags  on delete cascade
  user_id  uuid not null references auth.users on delete cascade
  primary key (note_id, tag_id)
```

Später: `note_links (source_note_id, target_note_id, user_id)` für Backlinks und
`attachments (id, note_id, user_id, storage_path, mime_type, size_bytes)`.

Ein Trigger erhöht `version` und setzt `updated_at`, aber nur wenn sich Titel oder Inhalt ändern.
Anpinnen, Archivieren und Löschen verändern also weder Version noch Sortierung.

### Rechte

Jede Migration entzieht `anon` und `authenticated` zuerst alle Rechte und vergibt dann nur die
nötigen an `authenticated` (siehe [ADR-0014](adr/0014-datenbankrechte-und-lokale-schluessel.md)).
Bei `notes`: Lesen und Löschen; Anlegen mit `user_id`, `title`, `content`; Ändern von `title`,
`content`, `is_pinned`, `archived_at`, `deleted_at`. Alle anderen Spalten setzt nur die Datenbank.

### Row Level Security

- RLS ist auf **jeder** Tabelle aktiviert. Ohne Policy gibt es keinen Zugriff.
- Standard-Policy: `using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))`.
- `note_tags`: Beim Einfügen wird zusätzlich geprüft, dass Notiz **und** Tag
  dem Nutzer gehören, damit keine fremden IDs verknüpft werden können.
- Datenbankfunktionen laufen als `security invoker`, damit RLS auch dort greift.

## 5. Datenzugriff

- **Lesen**: Server Components → `queries.ts` → Supabase-Server-Client mit Nutzer-Cookie.
- **Schreiben**: Formulare und Editor → Server Action →
  `Zod.parse` → `requireUser()` → `service` → `revalidatePath`.
  Rückgabe ist ein typisiertes `Result`; es werden keine Exceptions oder internen Fehlertexte an den Client gegeben.
  Im Browser laufen die Aufrufe über `attemptAction()` (`src/lib/attempt-action.ts`), das auch Verbindungsfehler in ein
  `Result` übersetzt. So bleibt der Text im Editor erhalten.
  Ins Server-Log kommt nur der Fehlercode, weil Datenbankmeldungen Teile einer Notiz enthalten können.
- **Fehlercodes der Notizen**: `invalid_input`, `not_found` (auch bei Notizen anderer Nutzer), `conflict`, `unavailable`.
- **Papierkorb**: Notizen im Papierkorb lassen sich nur wiederherstellen oder endgültig löschen, nicht bearbeiten.
  Endgültig löschen geht nur aus dem Papierkorb.
- **Liste**: 50 Notizen pro Seite, angepinnte zuerst, dann nach letzter Änderung; der Papierkorb nach Löschdatum.
- **Suche**: `rpc('search_notes', { q, limit })`. Die Funktion liefert Notiz, Rang und
  `ts_headline`-Snippet. Titeltreffer per Trigram ergänzen die Volltextsuche.
- **Autosave**: Der Client speichert entprellt (~1 s) mit der zuletzt bekannten `version`.
  Das Update filtert mit `where id = ? and version = ?`; der Trigger erhöht die Version.
  Werden 0 Zeilen geändert, ist das ein Konflikt, und der Nutzer bekommt einen Hinweis.
- **Typen**: `supabase gen types typescript` → `src/lib/database.types.ts`.
  CI prüft, dass die generierten Typen aktuell sind.

## 6. Sicherheit

| Maßnahme                                 | Umsetzung                                                                                                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Zugriffstrennung                         | RLS in Postgres; Integrationstests mit zwei Nutzern                                                                                                                                        |
| Authentifizierung                        | `@supabase/ssr`; serverseitig immer `getClaims()`, nie `getSession()` als Vertrauensbasis. Jede Seite und Action ruft `requireUser()` auf ([ADR-0015](adr/0015-session-und-schluessel.md)) |
| Session                                  | Cookies `HttpOnly`, `Secure`, `SameSite=Lax`; kein Supabase-Client im Browser                                                                                                              |
| Kein privilegierter Schlüssel in der App | Nur der Publishable Key wird verwendet; der Secret Key ist ausschließlich für Seeds und Tests                                                                                              |
| XSS                                      | `react-markdown` ohne `rehype-raw`, `rehype-sanitize`, Content Security Policy                                                                                                             |
| Eingaben                                 | Zod in jeder Server Action                                                                                                                                                                 |
| CSRF                                     | Origin-Prüfung der Server Actions (Next.js)                                                                                                                                                |
| Registrierung                            | In Supabase deaktiviert (`enable_signup = false`)                                                                                                                                          |
| Passwörter                               | Mindestlänge 12; Leaked-Password-Schutz, sofern im Supabase-Tarif verfügbar                                                                                                                |
| Security-Header                          | CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`                                                                                                                 |
| Geheimnisse                              | `.env.local` (git-ignoriert), Vercel-Umgebungsvariablen; `env.ts` validiert beim Start                                                                                                     |

## 7. Umgebungen

| Umgebung   | App                        | Datenbank                                    |
| ---------- | -------------------------- | -------------------------------------------- |
| Lokal      | `next dev`                 | Supabase CLI in Docker (`supabase start`)    |
| CI         | Production-Build           | Supabase CLI in Docker auf dem GitHub-Runner |
| Preview    | Vercel Preview Deployments | Supabase-Cloud-Projekt „staging“             |
| Produktion | Vercel Production (`main`) | Supabase-Cloud-Projekt „production“          |

Migrationen werden lokal und in CI getestet und anschließend per `supabase db push`
auf Staging und danach auf Produktion angewendet.

## 8. Technische Risiken

| Risiko                                            | Gegenmaßnahme                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| Fehlkonfigurierte RLS führt zu einem Datenleck    | Deny by default; RLS-Integrationstests für jede Tabelle                    |
| XSS über Markdown                                 | Kein Raw-HTML, Sanitizing, CSP, XSS-Unit-Tests                             |
| Veraltete Anzeigen durch Next.js-Caching          | Explizites `revalidatePath`; E2E prüft die Sichtbarkeit nach dem Speichern |
| Konkurrierende Änderungen                         | Spalte `version`, Konflikthinweis                                          |
| Suchqualität bei gemischten Sprachen              | `'simple'`-Konfiguration plus Trigram; mit echten Notizen evaluieren       |
| Supabase Free Tier pausiert inaktive Projekte     | Regelmäßige Nutzung bzw. Keep-alive; Export als Backup                     |
| Vendor-Lock-in                                    | Standard-SQL-Migrationen; die Service-Schicht kapselt `supabase-js`        |
| Docker unter Windows (WSL2) instabil oder langsam | Früh in Arbeitspaket 2 verifizieren; CI als Referenz                       |

## 9. Werkzeuge und Qualitätssicherung

Versionen und Begründungen: [ADR-0013](adr/0013-versionen-und-reihenfolge.md).

| Prüfung                    | Befehl                     | Werkzeug                                                              |
| -------------------------- | -------------------------- | --------------------------------------------------------------------- |
| Formatierung               | `npm run format:check`     | Prettier (inkl. Sortierung der Tailwind-Klassen)                      |
| Statische Analyse          | `npm run lint`             | ESLint mit `eslint-config-next`, ohne Warnungen                       |
| Typen                      | `npm run typecheck`        | TypeScript `strict` + `noUncheckedIndexedAccess`, Next.js-Routentypen |
| Unit- und Komponententests | `npm test`                 | Vitest (Projekte `unit` und `component`)                              |
| Integrationstests          | `npm run test:integration` | Vitest (Projekt `integration`) gegen das lokale Supabase              |
| E2E-Tests                  | `npm run test:e2e`         | Playwright gegen den Production-Build, Desktop und Mobil              |

Die CI (`.github/workflows/ci.yml`) führt alle Prüfungen bei jedem Pull Request und jedem Push
auf `main` aus, aufgeteilt in die Jobs **Checks**, **Integration** und **E2E**. **Integration** wendet alle
Migrationen auf eine leere Datenbank an und bricht ab, wenn `database.types.ts` nicht dazu passt.
