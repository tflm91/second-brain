# 0011: Hosting auf Vercel und Supabase Cloud

- Status: Akzeptiert
- Datum: 2026-12-14

## Kontext

Die App soll mit minimalem Betriebsaufwand erreichbar sein. Das Team besteht aus einer Person.

## Entscheidung

- **Vercel** hostet die Next.js-App. Production-Deployment von `main`, Preview-Deployments für Pull Requests.
- **Supabase Cloud** hostet Datenbank und Auth, mit zwei Projekten:
  - **staging**: für Preview-Deployments und zum Testen von Migrationen
  - **production**: echte Daten
- Region möglichst in der EU (Supabase: Frankfurt; Vercel-Funktionen in einer nahen Region), damit die Latenz zwischen App und Datenbank gering bleibt und die Daten in der EU liegen.
- Migrationen werden per Supabase CLI (`supabase db push`) erst auf staging, dann auf production angewendet. Die Automatisierung folgt in Arbeitspaket 13.
- Umgebungsvariablen werden in Vercel gepflegt und beim Start durch `src/lib/env.ts` validiert.

## Begründung

- Vercel ist die Referenzplattform für Next.js, und Preview-Deployments unterstützen den PR-Workflow.
- Supabase Cloud übernimmt Betrieb, Backups und Updates der Datenbank.
- Zwei getrennte Supabase-Projekte verhindern, dass Tests oder Previews Produktionsdaten verändern.

## Betrachtete Alternativen

- **Selbst gehostet (Docker auf einem VPS)**: volle Kontrolle, aber Betriebsaufwand für Updates, Backups und TLS.
- **Nur ein Supabase-Projekt**: einfacher, aber Previews arbeiten dann auf Produktionsdaten.

## Konsequenzen

- Positiv: nahezu kein Betriebsaufwand.
- Negativ / Risiken:
  - Im Free Tier pausiert Supabase Projekte nach längerer Inaktivität, und die Backups sind eingeschränkt.
    Gegenmaßnahmen: regelmäßige Nutzung bzw. ein Keep-alive sowie der Markdown-Export als eigenes Backup.
  - Die Anzahl kostenloser Supabase-Projekte ist begrenzt. Staging und Production belegen beide Plätze.
  - Abhängigkeit von zwei Anbietern. Gemildert durch Standard-Postgres und ein portables Next.js.
