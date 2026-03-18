---
name: golden-path-protector
description: Protects the project's Golden Path (primary user flow). Reads the Golden Path definition from docs/golden-path.md, validates end-to-end testability, assesses regression risk, and suggests missing E2E coverage. Use when tickets or changes touch core user flows, API routes, state transitions, or critical business logic.
---

# Golden Path Protector

Sichert den projektspezifischen Golden Path (primaeren User-Flow) und bewertet Regressionsrisiko sowie E2E-Abdeckung.

## Golden Path Definition

Der Golden Path wird aus `docs/golden-path.md` gelesen. Diese Datei wird bei `#init-mvp` oder `#init-project` erstellt und beschreibt den primaeren User-Flow als nummerierte Schritte mit erwarteten Domain-Events.

**Fallback:** Wenn `docs/golden-path.md` nicht existiert:
1. Analysiere die vorhandene Codebasis (Routes, Events, Tests) um den primaeren Flow zu identifizieren
2. Schlage einen Golden Path vor und frage den User um Bestaetigung
3. Erstelle `docs/golden-path.md` mit dem bestaetigten Flow

## Wann anwenden

Skill anwenden, wenn Aenderungen oder Tickets folgende Bereiche betreffen:

- **Core User Flows** (primaere Geschaeftslogik, Hauptnavigation, Kern-Workflows)
- **State Transitions** (Status-Aenderungen, Zustandsautomaten, Domain-Events)
- **API Routes** (Endpoints die Teil des Golden Path sind)
- **Business Logic** (Validierungen, Berechnungen, Entscheidungslogik im Kernfluss)
- **Data Persistence** (Event Store, Projektionen die den Golden Path betreffen)

## Ablauf

1. **Golden Path laden**
   - `docs/golden-path.md` lesen und die Schritte/Events parsen
   - Wenn nicht vorhanden: Fallback-Logik ausfuehren (siehe oben)

2. **Betroffene Bereiche identifizieren**
   Aus Diff/Ticket: Welche Schritte des Golden Path werden geaendert?

3. **Golden Path testbar pruefen**
   - Gibt es einen durchgaengigen E2E-Test (oder Testkette), der den gesamten Golden Path abdeckt?
   - Sind neue/geaenderte Pfade in diesem Flow durch Tests abgedeckt?

4. **Regressionsrisiko bewerten**
   Siehe Matrix unten -> **Regression Risk Level** (LOW / MEDIUM / HIGH) festlegen.

5. **Fehlende Szenarien benennen**
   Konkrete fehlende E2E-Szenarien als Liste ausgeben.

## Regression Risk Level

| Level | Bedingung |
|-------|-----------|
| **LOW** | Nur periphere Bereiche geaendert (z.B. Reporting, Export); Golden Path unveraendert; bestehende E2E-Tests decken den Flow ab. |
| **MEDIUM** | Kern-Logik oder State Transitions geaendert; E2E-Tests vorhanden, aber geaenderte Zweige/Edge-Cases evtl. nicht abgedeckt. |
| **HIGH** | Kern des Flows geaendert ohne passende E2E-Anpassung; oder keine E2E-Tests fuer den Golden Path. |

## Output-Format

Am Ende immer in diesem Format antworten:

```markdown
## Golden Path Protector – Ergebnis

**Golden Path:** [Kurzform des Flows aus docs/golden-path.md]

**Regression Risk Level:** LOW | MEDIUM | HIGH

**Begruendung:** [1–2 Saetze]

**Fehlende E2E-Szenarien:**
- [Szenario 1]
- [Szenario 2 oder "Keine identifiziert"]

**Empfehlung:** [Eine konkrete Handlungsempfehlung]
```

## Checkliste vor Abschluss

- [ ] Golden Path aus `docs/golden-path.md` geladen (oder Fallback-Logik ausgefuehrt)
- [ ] Alle vom Ticket/Change betroffenen Schritte des Golden Path beruecksichtigt
- [ ] Risk Level mit Begruendung gesetzt
- [ ] Fehlende Szenarien konkret (Given/When/Then-aehnlich) formuliert
- [ ] Empfehlung ist umsetzbar (Test ergaenzen, bestehenden Test anpassen, oder "nichts noetig")

Aenderungen im Golden Path muessen end-to-end testbar bleiben; fehlende oder veraltete E2E-Tests gelten als Regressionsrisiko.
