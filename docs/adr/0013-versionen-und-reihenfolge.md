# 0013: Werkzeugversionen, Rendering-Modus und Reihenfolge der Arbeitspakete

- Status: Akzeptiert
- Datum: 2026-12-20
- Ergänzt: [ADR-0002](0002-frontend-stack.md), [ADR-0010](0010-teststrategie.md), [ADR-0012](0012-git-workflow.md)

## Kontext

Beim Einrichten des Projekts (Arbeitspaket 1) zeigte der Abgleich mit den aktuellen
Paketversionen, dass einige Vorgaben von `create-next-app` und einige Annahmen aus
der Planung nicht zusammenpassen. Außerdem soll die App früher nutzbar sein als in
der ursprünglichen Roadmap vorgesehen.

## Entscheidung

### Versionen

| Werkzeug   | Version                                                | Grund                                                                                                              |
| ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Node.js    | 24 LTS in CI (`.nvmrc`), lokal mind. 24.15 (`engines`) | Vitest 5 und jsdom 31 verlangen mind. 24.15 in der 24er-Linie; neuere Versionen (z. B. 26) funktionieren ebenfalls |
| Next.js    | 16.5                                                   | aktuelle Version; `proxy.ts` statt `middleware.ts`                                                                 |
| TypeScript | 6.0                                                    | `typescript-eslint` unterstützt TypeScript 7 noch nicht                                                            |
| ESLint     | 10                                                     | ESLint 9 ist nicht mehr unterstützt; `create-next-app` verwendet selbst 10                                         |
| Vitest     | 5, mit Projekten `unit` (Node) und `component` (jsdom) | Integrationstests folgen in WP2 als drittes Projekt                                                                |
| Playwright | 1.66, Chromium in Desktop- und Mobilgröße              | E2E gegen den Production-Build                                                                                     |

- Alle npm-Abhängigkeiten werden **exakt** versioniert (ohne `^`). Updates erfolgen bewusst.
- GitHub Actions werden auf **Commit-SHAs** gepinnt, die Version steht als Kommentar daneben.
- Zeilenenden sind im Repository und im Arbeitsverzeichnis **LF** (`.gitattributes`), auch unter Windows.

**Bekannte Abweichung bei ESLint 10:** `eslint-plugin-react`, `eslint-plugin-import` und
`eslint-plugin-jsx-a11y` (Abhängigkeiten von `eslint-config-next`) deklarieren offiziell
nur ESLint bis Version 9. npm meldet deshalb Peer-Warnungen. Ein Test mit gezielten
Regelverstößen hat gezeigt, dass die Regeln aller drei Plugins unter ESLint 10 korrekt
greifen. Sobald die Plugins ESLint 10 offiziell unterstützen, verschwinden die Warnungen
ohne weiteres Zutun.

### Rendering

- **Cache Components (Partial Prerendering) ist ausgeschaltet**, obwohl `create-next-app`
  es inzwischen standardmäßig aktiviert. Laut Next.js-Dokumentation ist Partial Prerendering
  nicht mit einer Nonce-basierten Content Security Policy vereinbar, die in WP6 geplant ist.
  Fast alle Seiten erfordern eine Anmeldung und werden ohnehin dynamisch gerendert.
- Der Header `X-Powered-By` ist abgeschaltet.

### UI-Bibliothek

- shadcn/ui mit **Radix** als Basis (wie in ADR-0002 festgelegt). shadcn bindet dafür das
  Paket `cn` ein (Maintainer: shadcn, Repository `shadcn-ui/cn`), das `clsx` und
  `tailwind-merge` ersetzt.

### Reihenfolge der Arbeitspakete

Neue Reihenfolge: **1–6, dann 13 (Deployment), dann 7–12.**

## Begründung

- Exakte Versionen und gepinnte Actions machen Builds reproduzierbar und schützen vor
  unbemerkt veränderten Abhängigkeiten (Supply-Chain-Risiko).
- Ein früheres Deployment macht die App früher im Alltag nutzbar, und Probleme mit Vercel,
  Supabase Cloud oder der CSP zeigen sich, solange die Codebasis noch klein ist.
  WP6 (sicheres Markdown, CSP) bleibt davor, damit nichts ohne XSS-Schutz online geht.

## Betrachtete Alternativen

- **ESLint 9**: keine Peer-Warnungen, aber nicht mehr unterstützt und damit ohne Sicherheitsupdates.
- **Cache Components aktiv lassen**: schnellere statische Seiten, aber Konflikt mit der CSP
  aus WP6; für eine App hinter einem Login ohne nennenswerten Nutzen.
- **Versionsbereiche (`^`)**: weniger Pflegeaufwand, aber nicht reproduzierbar.

## Konsequenzen

- Positiv: reproduzierbare Builds, früh nutzbare App, klare Grundlage für die CSP.
- Negativ: Abhängigkeits-Updates sind Handarbeit; npm zeigt bis zu Plugin-Updates Peer-Warnungen.
- Folgearbeit: Bis zum Export (WP12) wird die Produktionsdatenbank vor jeder Migration
  mit `supabase db dump` gesichert (siehe Roadmap, WP13).
