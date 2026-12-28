# Architecture Decision Records

Hier wird jede Architekturentscheidung mit Kontext, Begründung und Konsequenzen festgehalten.
Format und Prozess sind in [ADR-0001](0001-architekturentscheidungen-dokumentieren.md) beschrieben.

| Nr.                                                      | Titel                                                                       | Status     |
| -------------------------------------------------------- | --------------------------------------------------------------------------- | ---------- |
| [0001](0001-architekturentscheidungen-dokumentieren.md)  | Architekturentscheidungen als ADRs dokumentieren                            | Akzeptiert |
| [0002](0002-frontend-stack.md)                           | Frontend-Stack: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui     | Akzeptiert |
| [0003](0003-supabase-als-backend.md)                     | Supabase als Backend; kein zusätzliches ORM                                 | Akzeptiert |
| [0004](0004-single-user-mit-mehrbenutzer-datenmodell.md) | Single-User-Betrieb mit mehrbenutzerfähigem Datenmodell und RLS             | Akzeptiert |
| [0005](0005-markdown-als-speicherformat.md)              | Markdown als Speicherformat für Notizen                                     | Akzeptiert |
| [0006](0006-tags-als-organisationsprinzip.md)            | Tags als Organisationsprinzip; Wiki-Links später                            | Akzeptiert |
| [0007](0007-authentifizierung-email-passwort.md)         | Authentifizierung mit E-Mail und Passwort, ohne Selbstregistrierung         | Akzeptiert |
| [0008](0008-datenzugriff-server-actions.md)              | Datenzugriff über Server Components, Server Actions und Service-Schicht     | Akzeptiert |
| [0009](0009-volltextsuche-postgres.md)                   | Volltextsuche mit Postgres (tsvector und pg_trgm)                           | Akzeptiert |
| [0010](0010-teststrategie.md)                            | Teststrategie: Vitest, Integrationstests gegen lokales Supabase, Playwright | Akzeptiert |
| [0011](0011-hosting-vercel-supabase-cloud.md)            | Hosting auf Vercel und Supabase Cloud                                       | Akzeptiert |
| [0012](0012-git-workflow.md)                             | Git-Workflow: `main`, ein Branch pro Arbeitspaket, Pull Requests            | Akzeptiert |
| [0013](0013-versionen-und-reihenfolge.md)                | Werkzeugversionen, Rendering-Modus und Reihenfolge der Arbeitspakete        | Akzeptiert |
| [0014](0014-datenbankrechte-und-lokale-schluessel.md)    | Datenbankrechte auf Spaltenebene und lokaler Umgang mit dem Secret Key      | Akzeptiert |
| [0015](0015-session-und-schluessel.md)                   | Session nur auf dem Server, `getClaims()` und Publishable Key               | Akzeptiert |

## Neue ADR anlegen

1. [template.md](template.md) als `NNNN-kurzer-titel.md` kopieren (nächste freie Nummer).
2. Kontext, Entscheidung und Konsequenzen ausfüllen; Status „Vorgeschlagen“.
3. Nach der Abstimmung den Status auf „Akzeptiert“ setzen und die Tabelle oben ergänzen.
4. Eine akzeptierte ADR wird nicht umgeschrieben. Eine neue ADR ersetzt sie, und die alte erhält den Status „Ersetzt durch NNNN“.
