# Anforderungen – Second Brain

Stand: 2026-12-14 · Status: abgestimmt (Arbeitspaket 0)

## 1. Ziel

Eine persönliche Knowledge-Management-Anwendung, mit der Wissen, Ideen und
technische Notizen gespeichert, organisiert und durchsucht werden können.

## 2. Nutzer und Betriebsmodell

- Zunächst genau **ein Nutzer** (der Eigentümer). Eine öffentliche Registrierung gibt es nicht.
- Architektur und Datenmodell sind **mehrbenutzerfähig**: Alle Daten gehören
  einem Nutzer, und die Trennung wird in der Datenbank erzwungen (siehe [ADR-0004](adr/0004-single-user-mit-mehrbenutzer-datenmodell.md)).

## 3. Funktionale Anforderungen

Priorität: **M** = MVP, **S** = später (nach dem MVP), **K** = Kann/Idee.

### 3.1 Authentifizierung

| ID       | Anforderung                                                                         | Prio |
| -------- | ----------------------------------------------------------------------------------- | ---- |
| F-AUTH-1 | Anmeldung mit E-Mail und Passwort                                                   | M    |
| F-AUTH-2 | Abmeldung                                                                           | M    |
| F-AUTH-3 | Nicht angemeldete Nutzer werden von allen App-Seiten auf die Login-Seite umgeleitet | M    |
| F-AUTH-4 | Selbstregistrierung ist deaktiviert; Nutzer werden administrativ angelegt           | M    |
| F-AUTH-5 | Passwort zurücksetzen per E-Mail                                                    | S    |
| F-AUTH-6 | Login per Magic Link                                                                | K    |

### 3.2 Notizen

| ID        | Anforderung                                                                       | Prio |
| --------- | --------------------------------------------------------------------------------- | ---- |
| F-NOTE-1  | Notiz anlegen (Titel, Markdown-Inhalt)                                            | M    |
| F-NOTE-2  | Notiz bearbeiten                                                                  | M    |
| F-NOTE-3  | Notizen auflisten, sortiert nach letzter Änderung                                 | M    |
| F-NOTE-4  | Notiz anzeigen; Markdown wird gerendert, Codeblöcke mit Syntax-Highlighting       | M    |
| F-NOTE-5  | Notiz löschen (in den Papierkorb verschieben)                                     | M    |
| F-NOTE-6  | Papierkorb: Notizen wiederherstellen oder endgültig löschen                       | M    |
| F-NOTE-7  | Notizen anpinnen (erscheinen oben in der Liste)                                   | M    |
| F-NOTE-8  | Notizen archivieren (aus der Standardliste ausgeblendet)                          | M    |
| F-NOTE-9  | Automatisches Speichern während der Bearbeitung                                   | M    |
| F-NOTE-10 | Erkennen konkurrierender Änderungen (z. B. zwei Tabs); kein stilles Überschreiben | M    |
| F-NOTE-11 | Komfortabler Editor (CodeMirror) mit Markdown-Unterstützung                       | S    |
| F-NOTE-12 | Anhänge und Bilder                                                                | S    |

### 3.3 Organisation

| ID       | Anforderung                                                               | Prio |
| -------- | ------------------------------------------------------------------------- | ---- |
| F-TAG-1  | Notizen mit beliebig vielen Tags versehen                                 | M    |
| F-TAG-2  | Tags beim Zuweisen per Autovervollständigung auswählen oder neu anlegen   | M    |
| F-TAG-3  | Tag-Namen sind pro Nutzer eindeutig, unabhängig von Groß-/Kleinschreibung | M    |
| F-TAG-4  | Notizliste nach Tag filtern                                               | M    |
| F-TAG-5  | Tags umbenennen und löschen                                               | M    |
| F-LINK-1 | Wiki-Links `[[Notiz]]` zwischen Notizen                                   | S    |
| F-LINK-2 | Backlinks: Anzeige, welche Notizen auf die aktuelle verweisen             | S    |

### 3.4 Suche

| ID         | Anforderung                                                     | Prio |
| ---------- | --------------------------------------------------------------- | ---- |
| F-SEARCH-1 | Volltextsuche über Titel und Inhalt                             | M    |
| F-SEARCH-2 | Ergebnisse nach Relevanz sortiert; Titeltreffer wiegen stärker  | M    |
| F-SEARCH-3 | Trefferausschnitte (Snippets) mit hervorgehobenen Suchbegriffen | M    |
| F-SEARCH-4 | Tolerante Titelsuche (Tippfehler, Teilwörter)                   | M    |
| F-SEARCH-5 | Suche mit Tag-Filter kombinieren                                | S    |
| F-SEARCH-6 | Semantische Suche (Embeddings)                                  | K    |

### 3.5 Bedienung

| ID     | Anforderung                                                      | Prio |
| ------ | ---------------------------------------------------------------- | ---- |
| F-UX-1 | Command Palette (Cmd/Ctrl+K): Notizen finden, Aktionen ausführen | M    |
| F-UX-2 | Tastenkürzel für häufige Aktionen (neue Notiz, Suche, Speichern) | M    |
| F-UX-3 | Responsive Layout (Desktop zuerst, mobil nutzbar)                | M    |
| F-UX-4 | Dark Mode                                                        | S    |

### 3.6 Datenhoheit

| ID       | Anforderung                                                                   | Prio |
| -------- | ----------------------------------------------------------------------------- | ---- |
| F-DATA-1 | Export aller Notizen als ZIP mit Markdown-Dateien (Metadaten als Frontmatter) | M    |
| F-DATA-2 | Import von Markdown-Dateien                                                   | S    |

## 4. Nicht-funktionale Anforderungen

| ID         | Anforderung                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| NF-SEC-1   | Notizen sind streng privat. Die Zugriffstrennung wird per Row Level Security in der Datenbank erzwungen, nicht nur im Anwendungscode. |
| NF-SEC-2   | Kein Service-Role-Key im Anwendungscode oder im Browser.                                                                              |
| NF-SEC-3   | Gerendertes Markdown ist gegen XSS abgesichert (kein Raw-HTML, Sanitizing, Content Security Policy).                                  |
| NF-SEC-4   | Alle Eingaben werden an der Vertrauensgrenze (Server Actions, Route Handler) mit Zod validiert.                                       |
| NF-SEC-5   | Geheimnisse liegen nur in Umgebungsvariablen und nie im Repository.                                                                   |
| NF-PERF-1  | Notizliste und Suche antworten bei 5.000 Notizen serverseitig in unter 200 ms (p95).                                                  |
| NF-MAINT-1 | TypeScript im strict-Modus; DB-Typen werden aus dem Schema generiert.                                                                 |
| NF-MAINT-2 | Schemaänderungen erfolgen ausschließlich über versionierte SQL-Migrationen.                                                           |
| NF-MAINT-3 | Jedes Arbeitspaket liefert seine Tests mit; CI muss grün sein, bevor gemergt wird.                                                    |
| NF-DATA-1  | Kein Datenverlust durch Fehlbedienung: Soft-Delete und Versionsprüfung.                                                               |
| NF-DATA-2  | Daten liegen in einem offenen Format (Markdown, Standard-Postgres).                                                                   |
| NF-A11Y-1  | Grundlegende Barrierefreiheit: Bedienung per Tastatur, semantisches HTML, sichtbare Fokuszustände.                                    |

## 5. Abgrenzung (nicht Teil des MVP)

- Kollaboration, Teilen von Notizen, öffentliche Seiten
- Offline-Betrieb und native Apps
- Echtzeit-Synchronisation zwischen Geräten (Neuladen genügt)
- Ordnerhierarchien

## 6. Getroffene Entscheidungen

Die Entscheidungen sind als Architecture Decision Records dokumentiert: siehe [adr/README.md](adr/README.md).
