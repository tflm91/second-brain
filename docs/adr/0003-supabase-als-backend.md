# 0003: Supabase als Backend; kein zusätzliches ORM

- Status: Akzeptiert
- Datum: 2026-12-14

## Kontext

Die ursprüngliche Präferenz nannte „PostgreSQL“ und „Supabase“ getrennt. Supabase
_ist_ gehostetes PostgreSQL. Die eigentliche Frage ist daher, welche Supabase-Dienste
wir nutzen und wie der Code auf die Datenbank zugreift.

## Entscheidung

- **Supabase** liefert **Postgres**, **Auth** und **Row Level Security**; Storage folgt später für Anhänge.
- Der Datenzugriff aus der App erfolgt über **`supabase-js`** (`@supabase/ssr`) mit dem
  Nutzerkontext, sodass jede Abfrage RLS unterliegt.
- DB-Typen werden mit `supabase gen types` generiert und versioniert.
- Das Schema wird ausschließlich über **SQL-Migrationen** in `supabase/migrations/` (Supabase CLI) verwaltet.
- **Kein ORM** (weder Prisma noch Drizzle) im MVP.

## Begründung

- RLS verlagert die Autorisierung in die Datenbank. Ein Fehler im App-Code führt so nicht automatisch zu einem Datenleck.
- Ein ORM verbindet sich typischerweise mit einer privilegierten DB-Rolle und **umgeht damit RLS**. Die Sicherheit hinge dann wieder allein am App-Code.
- Postgres-Features wie `tsvector`, Trigger, generierte Spalten und später `pgvector` lassen sich in SQL direkt und ohne ORM-Abstraktion nutzen.
- Generierte Typen liefern die Typsicherheit, die man sonst vom ORM erwarten würde.

## Betrachtete Alternativen

- **Prisma/Drizzle mit direkter DB-Verbindung**: umgeht RLS, verursacht zusätzliche Pooling-Konfiguration und eine doppelte Schemadefinition.
- **Eigenes Postgres + Auth.js**: mehr Betriebsaufwand, Autorisierung nur im App-Code.
- **Firebase/Firestore**: kein SQL, keine Postgres-Volltextsuche, stärkerer Lock-in.

## Konsequenzen

- Positiv: Sicherheit per Datenbank, wenig Infrastruktur, Zugriff auf alle Postgres-Features.
- Negativ: Komplexe Abfragen werden als SQL-Funktionen (RPC) oder Views formuliert. Die Abfrage-API von `supabase-js` ist weniger ausdrucksstark als ein ORM.
- Lock-in begrenzt: Schema und Daten sind Standard-Postgres; `supabase-js` ist in den Service-Modulen gekapselt.
- Der Service-Role-Key wird nur in Seeds und Tests verwendet, nie in der App.
