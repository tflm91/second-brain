# 0012: Git-Workflow: `main`, ein Branch pro Arbeitspaket, Pull Requests

- Status: Akzeptiert
- Datum: 2026-12-14
- Ergänzt durch: [ADR-0013](0013-versionen-und-reihenfolge.md)

## Kontext

Die Entwicklung erfolgt in kleinen, unabhängig überprüfbaren Arbeitspaketen
(siehe [roadmap.md](../roadmap.md)). Jedes Paket soll einzeln reviewt und abgenommen werden.

## Entscheidung

- Hauptbranch ist **`main`**. Er ist jederzeit deploybar, und es wird nicht direkt darauf committet (außer dem initialen Commit).
- Pro Arbeitspaket gibt es einen Branch nach dem Schema **`wp/NN-kurzbeschreibung`**, z. B. `wp/01-projekt-setup`.
- Commit-Nachrichten folgen **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- Jedes Paket wird per **Pull Request** nach `main` gemergt (Squash-Merge). Voraussetzungen: grüne CI und erfüllte Abnahmekriterien aus der Roadmap.
- Die Roadmap wird im Pull Request des Pakets aktualisiert (Status „erledigt“).

## Begründung

- Kleine PRs sind leicht zu reviewen und einzeln zurückzunehmen.
- Squash-Merge hält die Historie von `main` linear: ein Commit pro Arbeitspaket.
- Conventional Commits machen die Historie lesbar und ermöglichen später automatische Changelogs.

## Betrachtete Alternativen

- **Git Flow mit `develop`**: zu schwergewichtig für eine Person mit kontinuierlichem Deployment.
- **Direkt auf `main` arbeiten**: keine Review- und CI-Grenze.

## Konsequenzen

- Positiv: klarer, überprüfbarer Fortschritt; Vercel-Previews pro PR.
- Folgearbeiten: GitHub-Repository anlegen und Branch-Schutz für `main` einrichten (PR + grüne CI erforderlich), spätestens in Arbeitspaket 1.
