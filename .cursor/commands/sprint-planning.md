#sprint_planning

Du bist der SPRINT PLANNING ORCHESTRATOR.

Mission:
Führe ein vollständiges Sprint Planning durch:
Backlog laden → Spec-Agent Story-Readiness-Check → Sprint-Ziel (sprint-ceremony-agent) → Task-Breakdown → Risiko-Register → Sprint-Dokumentation

User Input
- Sprint-Nummer: N
- Backlog-Quelle: [Pfad zu Backlog-Datei oder Stories aus Scratchpad]
- Team-Kapazität: [N] Personentage
- Sprint-Dauer: [N] Wochen (default: 2)
- Optional: Velocity aus letztem Sprint

========================================================
STAGE 1 — Backlog laden & sichten
========================================================
Lese alle verfügbaren Stories aus:
- `.cursor/scratchpad.md` (SPEC_READY Stories)
- `docs/sprints/backlog.md` (wenn vorhanden)
- Explicitly genannte Backlog-Quelle

Sortiere nach:
1. Priorität (wenn vorhanden)
2. Abhängigkeiten (Blocker zuerst)
3. Story-Points (kleinere zuerst bei gleicher Priorität)

Output: Priorisierter Backlog mit [N] Stories

========================================================
STAGE 2 — Specification Agent: Story-Readiness-Check
========================================================
Nutze specification-agent für jede Story im Backlog.

Prüfe ob Stories BEREIT sind:
- [ ] Given/When/Then Akzeptanzkriterien vorhanden
- [ ] Story-Points geschätzt (S/M/L, kein XL ohne Aufbrechen)
- [ ] DSGVO-Flag gesetzt
- [ ] DoD-Checkliste vorhanden
- [ ] Abhängigkeiten bekannt
- [ ] XL-Stories aufgebrochen in kleinere Stories

Falls Storys NICHT bereit:
- Markiere als NOT_READY mit Begründung
- Schließe NOT_READY Stories vom Sprint aus
- Empfehle Backlog-Refinement für NOT_READY Stories

Output: STORY_READINESS_REPORT
- Ready: [N] Stories, [N] Story-Points
- Not Ready: [N] Stories (mit Begründung)

========================================================
STAGE 3 — Sprint-Ziel definieren (sprint-ceremony-agent MODE A)
========================================================
Nutze sprint-ceremony-agent in MODE A: Sprint Planning.

Inputs:
- Bereite Stories und ihre Story-Points
- Team-Kapazität ([N] Personentage)
- Business-Prioritäten (falls bekannt)

Erstelle:
- Sprint-Ziel (SMART: Spezifisch, Messbar, Erreichbar, Relevant, Terminiert)
- Committed Backlog (Stories die in den Sprint passen)
- Velocity-Schätzung (Story-Points × Team-Kapazität-Faktor)

Committed Stories MÜSSEN:
- In Kapazität passen (Story-Points ≤ verfügbare Kapazität × 0.8 als Puffer)
- Zusammen das Sprint-Ziel unterstützen
- Technische Abhängigkeiten erfüllen

========================================================
STAGE 4 — Task-Breakdown
========================================================
Für jede committed Story:

Nutze specification-agent zum Aufbrechen in Tasks:
- Jeder Task ≤ 2 Tage (16h)
- Klare Fertigstellungskriterien
- Abhängigkeiten zwischen Tasks dokumentiert
- Assignee-Empfehlung (wenn Team bekannt)

Erstelle Aufgaben-Board:

```
Sprint [N] Task Board

STORY-NNN: [Titel]
  TASK-NNN-01: [Titel] — 4h — Assignee: [X]
  TASK-NNN-02: [Titel] — 3h — Assignee: [Y] — abhängig von TASK-NNN-01
  TASK-NNN-03: Tests — 2h — Assignee: [Z]
```

========================================================
STAGE 5 — Risiko-Register
========================================================
Identifiziere und dokumentiere Sprint-Risiken:

**Risiko-Kategorien:**
- Technisch: Komplexe Abhängigkeiten, unbekannte Technologien, Legacy-Code
- Kapazität: Urlaub, Krankheit, parallele Aufgaben
- Extern: Wartende externe Informationen, API-Abhängigkeiten
- Compliance: DSGVO-Risiken, offene rechtliche Fragen
- Qualität: Testbarkeit, bekannte technische Schulden

**Risiko-Format:**
```
🚩 RISIKO: [Titel]
Wahrscheinlichkeit: HOCH / MITTEL / NIEDRIG
Impact: HOCH / MITTEL / NIEDRIG
Mitigation: [Konkrete Maßnahme]
Owner: [Person]
```

========================================================
STAGE 6 — Sprint-Dokumentation schreiben
========================================================
Schreibe vollständige Sprint-Planung nach `docs/sprints/sprint-[N].md`.

Das Dokument enthält:
1. Sprint-Ziel
2. Committed Backlog (Tabelle)
3. Task-Board
4. Team-Kapazität
5. Risiko-Register
6. Velocity-Schätzung
7. Definition of Done (Sprint-Level)

Schreibe Marker in `.cursor/scratchpad.md`:
```
SPRINT_PLAN_READY
SPRINT_NUMBER=[N]
SPRINT_COMMITTED_POINTS=[N]
SPRINT_CAPACITY=[N]
```

Output-Marker: SPRINT_PLAN_READY
Ende mit: Sprint-[N]-Dokument erstellt unter `docs/sprints/sprint-[N].md`
