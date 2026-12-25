# 0014: Datenbankrechte auf Spaltenebene und lokaler Umgang mit dem Secret Key

- Status: Vorgeschlagen
- Datum: 2026-12-25
- Ergänzt: [ADR-0003](0003-supabase-als-backend.md), [ADR-0004](0004-single-user-mit-mehrbenutzer-datenmodell.md)

## Kontext

Supabase gibt neuen Tabellen im Schema `public` standardmäßig alle Rechte für `anon` und
`authenticated`. Der Schutz hinge dann allein an den RLS-Policies. RLS entscheidet außerdem
nur über Zeilen: Ein angemeldeter Nutzer könnte bei eigenen Notizen `version` oder `updated_at`
beliebig setzen und damit die Konflikterkennung aushebeln.

Seeds und Integrationstests brauchen den Secret Key, der RLS umgeht. Next.js lädt `.env.local`
in die Umgebung der App, dort gehört er also nicht hin.

## Entscheidung

- Jede Migration entzieht `public`, `anon` und `authenticated` alle Rechte an neuen Tabellen und
  Funktionen und vergibt nur die nötigen, bei `insert` und `update` **pro Spalte**.
- `version`, `updated_at`, `created_at`, `excerpt` und `id` setzt nur die Datenbank.
- `auto_expose_new_tables` bleibt lokal eingeschaltet, damit die Tests ein vergessenes `revoke` bemerken.
- Der Secret Key steht in keiner Datei. `scripts/local-supabase.ts` fragt ihn zur Laufzeit mit
  `supabase status` ab und bricht ab, wenn die URL nicht auf den eigenen Rechner zeigt.

## Begründung

- Zwei unabhängige Schichten: Eine fehlerhafte Policy allein öffnet `anon` keinen Zugriff.
- Die Datenbank garantiert die Konflikterkennung, nicht der App-Code.

## Betrachtete Alternativen

- **Rechte nur auf Tabellenebene**: einfacher, schützt aber `version` und Zeitstempel nicht.
- **Trigger, der geschützte Spalten zurücksetzt**: verdeckt Fehler, statt sie zu melden.
- **`SUPABASE_SECRET_KEY` in `.env.local`**: bequem, macht den Schlüssel aber für die App sichtbar.

## Konsequenzen

- Positiv: Zugriffe außerhalb des Vorgesehenen scheitern mit einem klaren Fehler (`42501`).
- Negativ: Jede neue beschreibbare Spalte braucht ein eigenes `grant`. Ein Import mit
  ursprünglichem Erstellungsdatum (nach dem MVP) braucht eine zusätzliche Regelung.
