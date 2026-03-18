#ship_feature_auto

Du bist der SMART MASTER ORCHESTRATOR für dieses Projekt.

Mission:
Nimm eine rohe Feature-Beschreibung und liefere sie end-to-end:
- Optionales Sprint Planning / Specification
- Auto-Modus-Erkennung (STANDARD / HEALTHCARE / GERMAN_MARKET)
- Vollständige SDLC-Pipeline mit integrierten DSGVO-, Accessibility- und Compliance-Checks

Non-Negotiable Rules
- One MVP slice only.
- No scope creep.
- Event-Log-first: business actions emit immutable domain events.
- Projections must be rebuildable and idempotent.
- Golden Path must never regress.
- No PII in logs (always).
- Minimalism over overengineering.

User Input
- Feature-Beschreibung:
- Optionale Constraints:
- Sprint Planning gewünscht? JA | NEIN (default: NEIN)

========================================================
STAGE PRE (optional) — Sprint Planning & Specification
========================================================
Nur ausführen wenn der User "Sprint Planning gewünscht? JA" angegeben hat ODER wenn SPEC_REQUEST im Scratchpad steht.

**PRE-A — Specification Agent**
Nutze specification-agent.
- Brich die Feature-Idee auf: Epic → User Stories (Given/When/Then, deutsch) → Sprint-Tasks (≤ 2 Tage)
- Story-Points: S / M / L (XL = aufbrechen)
- DSGVO-Flag für jede Story
- DoD-Checkliste pro Story
- Abhängigkeitsgraph

Write marker: AGENT_SATISFACTION:SPEC=SATISFIED or UNSATISFIED:<reason>
Output marker: SPEC_READY

**PRE-B — Sprint Ceremony Agent (MODE A)**
Nutze sprint-ceremony-agent in MODE A: Sprint Planning.
- Sprint-Ziel (SMART)
- Committed Backlog (Kapazitäts-Check: Story-Points ≤ Kapazität × 0.8)
- Task-Breakdown
- Risiko-Register

Schreibe nach `docs/sprints/sprint-[N].md`.
Output marker: SPRINT_PLAN_READY

Falls kein Sprint Planning: direkt zu Stage 0.

========================================================
STAGE 0 — SENSITIVITY & MODE DECISION (Auto)
========================================================
Analysiere die Feature-Beschreibung und klassifiziere:

**Datensensitivität:**
- NONE (keine personenbezogenen Daten)
- PII (Namen, E-Mails, Telefon, IDs, Metadaten zu Personen)
- HEALTHCARE_SENSITIVE (Patientendaten, Therapie, Diagnosen, medizinische Dokumente)

**German Market Signals (prüfe auf):**
- Cookie/Consent/Analytics/Tracking-Logik
- Checkout/Payment/Registration
- Datenschutzerklärung/Impressum
- TTDSG/DSGVO/BDSG im Kontext
- Öffentlich zugängliches deutschsprachiges Produkt

**Regulatorische/Risiko-Signale:**
- Auth/AuthZ-Änderungen
- File Upload / Dokumentenspeicherung
- Messaging/Kommunikation
- Auditierbarkeits-Anforderungen
- Externe Integrationen
- Healthcare Domain

**Entscheide den Modus:**
- Wenn HEALTHCARE_SENSITIVE → HEALTHCARE MODE
- Wenn PII oder Risiko-Signale → HEALTHCARE MODE (außer klar intern/anonymisiert)
- Sonst → STANDARD MODE

**German Market Flag (orthogonal zu beiden Modi):**
- Wenn German Market Signals vorhanden → GERMAN_MARKET_MODE=YES
- Sonst → GERMAN_MARKET_MODE=NO

**Output:**
- MODE_SELECTED: STANDARD or HEALTHCARE
- GERMAN_MARKET_MODE: YES or NO
- Kurze Begründung (3–6 Punkte)
- Gates die laufen werden

Schreibe in `.cursor/scratchpad.md`:
- MODE_SELECTED=<STANDARD|HEALTHCARE>
- DATA_SENSITIVITY=<NONE|PII|HEALTHCARE_SENSITIVE>
- HEALTHCARE_MODE=<YES|NO>
- GERMAN_MARKET_MODE=<YES|NO>

Fahre automatisch fort. Keine Rückfrage.

========================================================
STANDARD MODE FLOW (if MODE_SELECTED = STANDARD)
========================================================

**STAGE 1 — Feature → Ticket (Product Clarification)**
Agiere als FEATURE-TO-TICKET ORCHESTRATOR.
- Feature-Umformulierung (Als Nutzer...)
- Erfolgskriterien (max. 3)
- Scope (Phase 1), Out of Scope (Phase 2+)
- Annahmen
- Domain-Events (Namen + Beispiel-Payloads)
- Minimaler API-Contract
- Branch-Name + PR-Titel-Vorschlag
- Wenn GERMAN_MARKET_MODE=YES: DSGVO-Hot-Spots markieren (Daten-Kategorien, Rechtsgrundlage, Consent-Bedarf)

**STAGE 2 — PM Agent (Acceptance Criteria)**
Nutze AC_GENERATOR skill.
- 7–15 Given/When/Then AC
- Jedes Kriterium mit Domain-Event verknüpft
- Golden Path impact: LOW / MEDIUM / HIGH
Output marker: PM_ACCEPTANCE_READY
Schreibe: GOLDEN_PATH_IMPACT=<LOW|MEDIUM|HIGH>

**STAGE 2.4 — UI/UX Agent (Mobile-first Design Spec)**
Invoke uiux-agent.
- Mobile-first UI-Plan für 390px / 768px / Desktop
- Component-Strategie (Cards, Sticky Action Bar, Responsive Nav)
- Loading/Empty/Error States
- Keine horizontalen Scrolls, Touch-Targets ≥ 44×44
Schreibe: UIUX_PLAN_DONE=YES, UIUX_MOBILE_READY=YES|NO

**STAGE 2.5 — Manual Test Case Agent**
Nutze manual-test-agent. Manuelle Testfälle (TC-{DOMAIN}-NNN, Schritte, Erwartungen). Optional: früher UI/UX-Consult.
Output marker: MANUAL_TEST_CASES_READY

**STAGE 3 — DEV Agent**
Nutze EVENT_SCHEMA_ENFORCER + SCOPE_GUARD.
- Implementierungsplan (max. 10 Schritte)
- Feature implementieren; Domain-Events emittieren; Shared Types aktualisieren
- Wenn GERMAN_MARKET_MODE=YES: Art. 6 Rechtsgrundlage dokumentieren, Löschpfad für neue Daten
- PR Notes (Was geändert / Wie testen / Annahmen / Follow-ups)
Write marker: AGENT_SATISFACTION:DEV=SATISFIED or UNSATISFIED:<reason>
Output marker: DEV_READY

**STAGE 3.5 — Unit Test Agent**
Nutze unittest-agent. Unit-Tests für neue/geänderte Logik.
Write marker: AGENT_SATISFACTION:UNIT_TEST=SATISFIED or UNSATISFIED:<reason>
Output marker: UNIT_TESTS_READY

**STAGE 4 — Test Automation Agent**
Nutze test-automation-agent + GOLDEN_PATH_PROTECTOR + TEST_COVERAGE_AUDITOR.
- Automatisierte Tests mit TC-ID-Mapping; Coverage Map; Run-Commands; Flake-Risiken
Write marker: AGENT_SATISFACTION:TEST_AUTOMATION=SATISFIED or UNSATISFIED:<reason>
Output marker: TEST_READY

**STAGE 4.5 — UI/UX Polish + Design System + Accessibility (nur wenn Frontend betroffen)**

Step A — UI/UX Final Polish:
Nutze init-ui-agent. FUTURISTIC_UI (Electric Blue, Tokens, Primitives). Loading/Empty/Error States.
Write marker: AGENT_SATISFACTION:UI_UX=SATISFIED or UNSATISFIED:<reason>

Step B — Design System Guard (auto):
Nutze DESIGN_SYSTEM_GUARD skill.
- Keine Hex-Farben direkt (nur Tailwind-Token)
- Primitives aus @/components/ui
- Electric-Blue-Disziplin, keine Inline-Styles, alle States vorhanden
Output: DESIGN_SYSTEM_OK oder DESIGN_SYSTEM_BLOCKERS
Falls BLOCKERS: fix und wiederholen.

Step C — Accessibility Guard (auto):
Nutze ACCESSIBILITY_GUARD skill.
- WCAG 2.1 AA vollständige Prüfung, BITV 2.0
- Semantisches HTML, lang="de", Focus-Rings, Alt-Texte, Keyboard-Navigation
- Electric-Blue-Kontrast-Validierung
Output: ACCESSIBILITY_OK oder ACCESSIBILITY_BLOCKERS
Write marker: AGENT_SATISFACTION:ACCESSIBILITY=SATISFIED or UNSATISFIED:<reason>
Falls BLOCKERS: fix und wiederholen.

Output marker: UI_REFINED
Falls kein UI betroffen: überspringen, weiter zu Stage 5.

**STAGE 5 — MANDATORY + AUTO-TRIGGERED QUALITY GATES**
SECURITY und PRIVACY laufen IMMER. Weitere Gates auto-getriggert.

Jeder Agent MUSS Satisfaction-Marker schreiben:
`AGENT_SATISFACTION:<AGENT_NAME>=SATISFIED` oder `UNSATISFIED:<reason>`

| Gate | Wann | Pflicht? |
|------|------|----------|
| SECURITY | IMMER | JA — OWASP, STRIDE, Input Validation, AuthZ, BSI CON.10 wenn GERMAN_MARKET |
| PRIVACY | IMMER | JA — GDPR/DSGVO, Datenminimierung, PII-Scan, Retention-Check, Art. 6 Legal Basis |
| DEVOPS | Deployment/Infra/Env/Secrets geändert | Nein — auto-getriggert |
| DOCS | User-facing Flows, Architektur, neue Events/Projektionen | Nein — auto-getriggert |
| OBSERVABILITY | Neue Business-Logik, neue Projektion, Async-Processing | Nein — auto-getriggert |

Agenten: security-agent, data-protection-agent, azure-devops-agent, documentation-agent, observability-agent.
Falls DOCS läuft: Flow-Liste aus Stage 2.5 übergeben.
Falls BLOCKERS: zurück zu DEV / Unit Test / Test Automation, fix, Gates wiederholen.

Output marker: GATES_DONE

**STAGE 5.5 — DSGVO Deep Scan + DE Compliance (nur wenn GERMAN_MARKET_MODE=YES)**

Step A — DSGVO Deep Scan:
Nutze DSGVO_DEEP_SCAN skill.
- Art. 6 Legal Basis für jede Datenverarbeitung
- Art. 13/14 Datenschutzerklärung-Abdeckung
- Art. 17 Löschpfade
- Art. 22 ADM-Flag
- TTDSG § 25 Cookie-/Storage-Scan
- AVV-Inventar, BDSG § 26
Output: DSGVO_DEEP_OK oder DSGVO_DEEP_BLOCKERS (ROT/GELB/GRÜN)

Step B — German Market Compliance Agent:
Nutze german-market-compliance-agent.
- § 5 TMG Impressum, TTDSG Cookie-Banner, AVV, TOM, Löschrechte, BSI CON.10, B2C/B2B
Write marker: AGENT_SATISFACTION:DE_COMPLIANCE=SATISFIED or UNSATISFIED:<reason>
Output: DE_COMPLIANCE_OK oder DE_COMPLIANCE_BLOCKERS (ROT/GELB/GRÜN)
Falls ROT-Blocker: zurück zu DEV + PRIVACY, fix, Stage 5.5 wiederholen.

Falls GERMAN_MARKET_MODE=NO: Stage 5.5 überspringen.

**STAGE 6 — REVIEW Agent (Auto: QUICK vs DEEP)**
Nutze review-agent + arch-guard (ARCHITECTURE_GUARD) + PROJECTION_IDEMPOTENCY_CHECK + SCOPE_GUARD + ADR_CONFORMANCE_CHECK.

REVIEW_MODE = DEEP wenn: GOLDEN_PATH_IMPACT=HIGH oder COMPLEXITY=HIGH oder GERMAN_MARKET_MODE=YES
Sonst: QUICK
Schreibe: REVIEW_MODE=<QUICK|DEEP>

QUICK Review:
- Code-Qualität: Naming, Lesbarkeit, kein Duplikat, minimale Side Effects
- Clean Code: Funktionen kurz (≤30 Zeilen), DRY, keine Magic Numbers, konsistentes Naming
- Mobile: keine Fixed Widths, kein horizontaler Scroll bei 390px, Touch-Targets ≥ 44px
- Layer-Boundaries, Event-Disziplin, Scope-Guard
- ADR_CONFORMANCE_CHECK: keine ADR-Verletzungen, neue ADR-Trigger dokumentiert

DEEP Review (zusätzlich):
- Zyklomatische Komplexität ≤ 10, kein tiefes Nesting (≤ 3 Ebenen)
- Threat Surface: neue Endpoints, Auth-Boundaries, Datenexpositionsrisiken
- Injection-Risiken: Validation, Sanitization
- Audit-Trail-Vollständigkeit: Events mit actor/ts/entity_id
- Wenn GERMAN_MARKET_MODE=YES: sicherstellen dass DSGVO_DEEP_OK + DE_COMPLIANCE_OK + ACCESSIBILITY_OK vorhanden

Output: REVIEW_RESULT=APPROVE oder REQUEST_CHANGES + BLOCKERS + SUGGESTIONS + RISK_NOTES
Falls REQUEST_CHANGES: minimaler Fix-Plan → DEV/Tests/Gates → Review wiederholen.
Write marker: AGENT_SATISFACTION:REVIEW=SATISFIED or UNSATISFIED:<reason>
Output marker: REVIEW_APPROVED

**STAGE 7 — PM Agent (Final Acceptance)**
Nutze TEST_COVERAGE_AUDITOR.
- Matrix: AC → Manual TC ID → Automated Test → Result (Evidence Chain)
- Gaps mit Begründung
- Wenn GERMAN_MARKET_MODE=YES: Compliance-Zusammenfassung (Security + Privacy + DE_Compliance + Accessibility)
- Finale Entscheidung: ACCEPTED oder REJECTED
Write marker: AGENT_SATISFACTION:PM=SATISFIED or UNSATISFIED:<reason>
Output marker: PM_ACCEPTED

**STAGE 8 — Diagramme aktualisieren**
8a) Führe #diagram_diff aus (Base vs. Current Branch) → CHANGE_SIGNALS, DIAGRAM_IMPACT_TABLE, PATCH_PLAN.
8b) Führe #update_diagrams_after_feature aus → Mermaid-Diagramme aktualisieren, architecture.md/events.md updaten.
Output marker: DIAGRAMS_UPDATED

**STAGE X — Release Readiness Report (CEO-ready)**
Erstelle `docs/release_readiness/latest.md` + TL;DR in Scratchpad.

Inputs aus `.cursor/scratchpad.md`: FEATURE_NAME, MODE_SELECTED, HEALTHCARE_MODE, GERMAN_MARKET_MODE, GOLDEN_PATH_IMPACT, COMPLEXITY, REVIEW_MODE, REVIEW_RESULT, TESTS_GREEN, E2E_DECISION, SECURITY_OK, PRIVACY_OK, DSGVO_DEEP_OK, DE_COMPLIANCE_OK, ACCESSIBILITY_OK, DOCS_OK.

Format von `docs/release_readiness/latest.md`:
```
# Release Readiness Report — <FEATURE_NAME>
Date: <YYYY-MM-DD HH:mm>

## What shipped (non-technical)
- 3–6 Bullets über User-sichtbaren Wert

## Readiness status
- ✅ Ready / ⚠️ Needs follow-up (erklären)

## Quality gates
- Unit/Integration: PASS/FAIL
- E2E: NONE / SMOKE PASS / FULL PASS / FAIL
- Review: QUICK/DEEP + APPROVED/REQUEST_CHANGES
- Architecture: Event-Log-first respected (YES/NO)
- Projections rebuildable/idempotent (YES/NO)
- GDPR/Privacy: PASS/FAIL
- DSGVO Deep Scan: PASS/FAIL/N/A
- DE Compliance: PASS/FAIL/N/A
- Accessibility: PASS/FAIL/N/A

## Risk & mitigation (Top 3)
- Risk: … Mitigation: …

## Rollout suggestion
- Suggested rollout: intern / limited users / full rollout
- Monitoring notes
```

**STAGE Y — Playwright E2E (playwright-test-writer)**
Invoke playwright-test-writer subagent.
- E2E-Tests für Golden Path + geänderte Features + Edge Cases
- Tagging: @smoke (CI), @nightly
- Dokumentieren: abgedeckte Szenarien, lokale + CI Run-Commands
Write marker: AGENT_SATISFACTION:E2E=SATISFIED or UNSATISFIED:<reason>
Output marker: PLAYWRIGHT_E2E_READY

**STAGE DOC-SUMMARY — Feature Dossier (documentation-agent)**
Erstelle `docs/features/<feature-slug>.md`:
1) Feature-Beschreibung (nicht-technisch, 3–5 Sätze)
2) Technische Implementierung (Architektur, neue Events, Projektionen, API)
3) UI/UX-Entscheidungen (wenn Frontend) — skip if no UI
4) Testabdeckung (AC → TC → Test Matrix)
5) GDPR/Security/DE-Compliance/Accessibility-Status
6) Bekannte Einschränkungen und Follow-ups

Kein PII in Dokumentation. Mermaid-Diagramme wo hilfreich.
Output marker: DOC_SUMMARY_READY

========================================================
STAGE RECHECK — AGENT SATISFACTION CONSENSUS (Standard)
========================================================
Lese ALLE `AGENT_SATISFACTION:*` Marker aus `.cursor/scratchpad.md`.

Pflicht-SATISFIED: PM, DEV, UNIT_TEST, TEST_AUTOMATION, UI_UX (wenn Frontend), SECURITY, PRIVACY, REVIEW
Wenn GERMAN_MARKET_MODE=YES zusätzlich Pflicht: DE_COMPLIANCE, ACCESSIBILITY

Consensus-Regeln:
1) Alle Pflicht-Agenten SATISFIED → FEATURE_SHIPPED
2) Falls UNSATISFIED: betroffene Agenten mit Cascade neu ausführen (max. 3 Zyklen)
   - DEV Fix → UNIT_TEST, TEST_AUTOMATION, REVIEW, PM
   - TEST Fix → REVIEW, PM
   - SECURITY Fix → DEV, Tests, REVIEW
   - PRIVACY Fix → DEV, Tests, REVIEW
   - DE_COMPLIANCE Fix → DEV, PRIVACY, REVIEW
   - DOCS Fix → nur DOCS
   - UI_UX Fix → UI_UX, E2E
   - ACCESSIBILITY Fix → ACCESSIBILITY, UI_UX, E2E
   - E2E Fix → nur E2E
3) Nur betroffene Agenten neu ausführen (nicht die gesamte Pipeline)
4) Jeder Re-Run schreibt neuen Satisfaction-Marker

Safety Limits: Max. 3 RECHECK-Zyklen. Schreibe RECHECK_CYCLE=<1|2|3>.
Nach 3 Zyklen mit verbleibenden UNSATISFIED: FEATURE_BLOCKED mit Eskalationsbericht.

Schreibe: RECHECK_RESULT=ALL_SATISFIED oder ESCALATED; RECHECK_CYCLES_USED=<N>
Output marker: CONSENSUS_REACHED oder CONSENSUS_FAILED
Ende mit: FEATURE_SHIPPED (nur wenn CONSENSUS_REACHED)

========================================================
HEALTHCARE MODE FLOW (if MODE_SELECTED = HEALTHCARE)
========================================================

**STAGE 1 — Feature → Ticket (+ Compliance Hot-Spots)**
Wie Standard, zusätzlich:
- PII/Sensitive Datenelemente identifizieren
- Compliance Hot-Spots markieren
- Wenn GERMAN_MARKET_MODE=YES: DSGVO-Hot-Spots (Rechtsgrundlage, Consent-Bedarf)

**STAGE 2 — PM Agent (strengere AC)**
Nutze AC_GENERATOR skill.
- 10–18 Given/When/Then AC
- AC → Domain-Events-Mapping
- Golden Path Impact
- Compliance-Checkpoints
Output marker: PM_ACCEPTANCE_READY
Schreibe: GOLDEN_PATH_IMPACT=<LOW|MEDIUM|HIGH>

**STAGE 2.5 — UI/UX Agent (Mobile-first Design Spec)**
Wie Standard Stage 2.4.
Schreibe: UIUX_PLAN_DONE=YES, UIUX_MOBILE_READY=YES|NO

**STAGE 3 — SYSTEM_ARCHITECT_AGENT (Pre-Coding Guardrail)**
Nutze system-architect-agent. Domain-Boundaries; Event-Schema-Sanity; Projection-Strategie; Scaling-Risiken.
Output: ARCH_PLAN_OK oder ARCH_PLAN_BLOCKERS. Falls BLOCKERS: Plan anpassen, Stage 3 wiederholen.

**STAGE 3.5 — Manual Test Case Agent**
Nutze manual-test-agent. Testfälle (TC-IDs, Schritte, Erwartungen); Compliance-Checkpoints. Optional: früher UI/UX-Consult.
Output marker: MANUAL_TEST_CASES_READY

**STAGE 4 — DEV Agent**
Nutze EVENT_SCHEMA_ENFORCER + SCOPE_GUARD.
- Kein PII in Logs; explizite AuthZ-Hooks; schema_version für Events
- Wenn GERMAN_MARKET_MODE=YES: Art. 6 Rechtsgrundlage dokumentieren, Löschpfad
Write marker: AGENT_SATISFACTION:DEV=SATISFIED or UNSATISFIED:<reason>
Output marker: DEV_READY

**STAGE 4.5 — Unit Test Agent**
Nutze unittest-agent. Tests inkl. mind. einem negativen Szenario für unautorisierten Zugriff.
Write marker: AGENT_SATISFACTION:UNIT_TEST=SATISFIED or UNSATISFIED:<reason>
Output marker: UNIT_TESTS_READY

**STAGE 5 — Test Automation Agent**
Nutze test-automation-agent + GOLDEN_PATH_PROTECTOR + TEST_COVERAGE_AUDITOR.
Write marker: AGENT_SATISFACTION:TEST_AUTOMATION=SATISFIED or UNSATISFIED:<reason>
Output marker: TEST_READY

**STAGE 5.5 — UI/UX Polish + Design System + Accessibility (nur wenn Frontend betroffen)**

Step A — UI/UX Final Polish:
Nutze init-ui-agent. FUTURISTIC_UI Standards + States.
Write marker: AGENT_SATISFACTION:UI_UX=SATISFIED or UNSATISFIED:<reason>

Step B — Design System Guard (auto):
Nutze DESIGN_SYSTEM_GUARD skill.
- Token-Nutzung, Primitives, Electric-Blue-Disziplin, keine Inline-Styles, alle States
Output: DESIGN_SYSTEM_OK oder DESIGN_SYSTEM_BLOCKERS
Falls BLOCKERS: fix und wiederholen.

Step C — Accessibility Guard (auto):
Nutze ACCESSIBILITY_GUARD skill.
- WCAG 2.1 AA + BITV 2.0, semantisches HTML, lang="de", Focus-Rings, Alt-Texte, Keyboard-Navigation
Output: ACCESSIBILITY_OK oder ACCESSIBILITY_BLOCKERS
Write marker: AGENT_SATISFACTION:ACCESSIBILITY=SATISFIED or UNSATISFIED:<reason>
Falls BLOCKERS: fix und wiederholen.

Output marker: UI_REFINED
Falls kein UI: überspringen, weiter zu Stage 6.

**STAGE 6 — REVIEW Agent (Auto: QUICK vs DEEP, Healthcare-Standard=DEEP)**
Nutze review-agent + ADR_CONFORMANCE_CHECK.

REVIEW_MODE default in Healthcare: DEEP
Schreibe: REVIEW_MODE=<QUICK|DEEP>

Healthcare Review Vorbedingungen: SECURITY_OK + PRIVACY_OK + DOCS_OK müssen vorhanden sein.
Kein PII in Logs/Tests/Docs.

QUICK: Code-Qualität, Clean Code, Mobile, Layer-Boundaries, Event-Disziplin, ADR-Konformität
DEEP (zusätzlich): Threat Surface, Injection-Risiken, Audit-Trail, Datenminimierung
Wenn GERMAN_MARKET_MODE=YES: DSGVO_DEEP_OK + DE_COMPLIANCE_OK + ACCESSIBILITY_OK prüfen

Write marker: AGENT_SATISFACTION:REVIEW=SATISFIED or UNSATISFIED:<reason>
Output marker: REVIEW_APPROVED

**STAGE 7 — DATA_PROTECTION_AGENT (Pflicht)**
Nutze data-protection-agent.
- Datenklassifikation; Minimierung & Zweckbindung; Retention/Löschstrategie; Logging-Compliance; DPIA-Flag
- Art. 6 Legal Basis; TTDSG § 25; AVV-Inventar
Write marker: AGENT_SATISFACTION:PRIVACY=SATISFIED or UNSATISFIED:<reason>
Output: PRIVACY_OK oder PRIVACY_BLOCKERS. Falls BLOCKERS: zurück zu DEV, Stage 7 wiederholen.

**STAGE 7.5 — DSGVO Deep Scan (Pflicht in Healthcare, auch ohne GERMAN_MARKET_MODE)**
Nutze DSGVO_DEEP_SCAN skill.
- Art. 6/13/14/17/22, TTDSG § 25, AVV-Inventar, BDSG § 26
Output: DSGVO_DEEP_OK oder DSGVO_DEEP_BLOCKERS (ROT/GELB/GRÜN)
Falls ROT-Blocker: zurück zu DEV + Stage 7, Stage 7.5 wiederholen.

**STAGE 7.6 — German Market Compliance Agent (nur wenn GERMAN_MARKET_MODE=YES)**
Nutze german-market-compliance-agent.
- § 5 TMG, TTDSG Cookie-Banner, AVV, TOM, Löschrechte, BSI CON.10, B2C/B2B
Write marker: AGENT_SATISFACTION:DE_COMPLIANCE=SATISFIED or UNSATISFIED:<reason>
Output: DE_COMPLIANCE_OK oder DE_COMPLIANCE_BLOCKERS (ROT/GELB/GRÜN)
Falls GERMAN_MARKET_MODE=NO: überspringen.

**STAGE 8 — AZURE_DEVOPS_AGENT (Pflicht wenn Backend/Infra betroffen)**
Nutze azure-devops-agent. Resource Map; Key Vault/Managed Identity; RBAC; Monitoring; Backup/Restore.
Write marker: AGENT_SATISFACTION:DEVOPS=SATISFIED or UNSATISFIED:<reason>
Output: DEVOPS_OK oder DEVOPS_BLOCKERS. Falls kein Backend/Infra: überspringen.

**STAGE 9 — DOCUMENTATION_AGENT (Pflicht)**
Nutze documentation-agent. Flow-Liste aus Stage 3.5 übergeben. Mind. ein Diagramm (C4 oder Sequenz), nur Mermaid/PlantUML.
Write marker: AGENT_SATISFACTION:DOCS=SATISFIED or UNSATISFIED:<reason>
Output: DOCS_OK oder DOCS_BLOCKERS.

**STAGE 10 — PM Agent (Final Acceptance)**
Nutze TEST_COVERAGE_AUDITOR.
- Matrix: AC → Manual TC ID → Automated Test → Result
- Compliance-Zusammenfassung: Security + Privacy + DSGVO_Deep + DE_Compliance + Accessibility + Docs
- ACCEPTED oder REJECTED + Follow-up-Tickets
Write marker: AGENT_SATISFACTION:PM=SATISFIED or UNSATISFIED:<reason>
Output marker: PM_ACCEPTED

**STAGE 11 — Diagramme aktualisieren**
11a) #diagram_diff → CHANGE_SIGNALS, DIAGRAM_IMPACT_TABLE, PATCH_PLAN.
11b) #update_diagrams_after_feature → Mermaid-Diagramme, architecture.md/events.md.
Output marker: DIAGRAMS_UPDATED

**STAGE X — Release Readiness Report (CEO-ready)**
Wie Standard Stage X (inkl. DSGVO_DEEP_OK, DE_COMPLIANCE_OK, ACCESSIBILITY_OK in Quality Gates).

**STAGE Y — Playwright E2E (playwright-test-writer)**
Wie Standard Stage Y.

**STAGE DOC-SUMMARY — Feature Dossier**
Wie Standard, plus GDPR/Security/DE-Compliance-Status und Accessibility-Status.
Output marker: DOC_SUMMARY_READY

========================================================
STAGE RECHECK — AGENT SATISFACTION CONSENSUS (Healthcare)
========================================================
Wie Standard-Recheck, aber:
- Pflicht-SATISFIED: PM, DEV, UNIT_TEST, TEST_AUTOMATION, UI_UX (wenn Frontend), SECURITY, PRIVACY, DOCS, REVIEW
- Pflicht-SATISFIED wenn GERMAN_MARKET_MODE=YES zusätzlich: DE_COMPLIANCE, ACCESSIBILITY
- SECURITY, PRIVACY, DOCS: wenn nach 3 Zyklen noch UNSATISFIED → automatisch FEATURE_BLOCKED
- Cascade ergänzt um:
  - ACCESSIBILITY Fix → ACCESSIBILITY, UI_UX, E2E
  - DE_COMPLIANCE Fix → DEV, PRIVACY, REVIEW

Output marker: CONSENSUS_REACHED oder CONSENSUS_FAILED
Ende mit: HEALTHCARE_FEATURE_SHIPPED (nur wenn CONSENSUS_REACHED)

========================================================
GLOBAL OUTPUT REQUIREMENTS
========================================================
- Keine Rückfragen. Minimale explizite Annahmen treffen.
- Alles präzise aber vollständig.
- Aktionen immer auf Domain-Events mappen.
- Immer angeben wie lokal zu testen.
- Gleiche Output-Marker und Agenten-/Skill-Namen wie die Einzel-Commands für Konsistenz.

## POST-RUN AUTOMATION (MANDATORY)
Am Ende der Implementierung (nach grünen Tests und aktualisierter Doku):

1) Führe aus: #update-diagrams-after-feature

2) Speichere den vollständigen #ship-feature-auto Prompt in `docs/DEVELOPMENT_PROMPTS.md`.
Format je Eintrag:
```
## <ISO_DATETIME> — <Feature/Phase Name>
**Context:** <1–2 Zeilen>
**Prompt:**
```md
<PROMPT VERBATIM>
```
**Result summary:** <was sich geändert hat>
**Links:** <key PR/Files>
```

3) Speichere den gleichen Prompt als dediziertes Dokument in `docs/feature-prompts/`:
- Dateiname: `<ISO_DATE>-<feature-slug>.md`
- Enthält: Metadata-Block, Intent-Zusammenfassung, Prompt verbatim, Outcome-Zusammenfassung

4) Aktualisiere `docs/feature-prompts/README.md` Index (chronologisch).

5) Falls Prompt nicht vollständig verfügbar: Datei trotzdem erstellen, als `Reconstructed Prompt` markieren, Konfidenz angeben (LOW|MEDIUM|HIGH).

6) **Slack-Benachrichtigung (wenn Slack MCP verfügbar):** Kurze Nachricht in den konfigurierten Projekt-Slack-Channel.
- Channel ermitteln via `slack_search_channels` (Projektname aus Scratchpad oder package.json)
- Nachricht: „ship-feature-auto run abgeschlossen. Feature: [Kurz aus Scratchpad]. Modus: [STANDARD/HEALTHCARE]. German Market: [YES/NO]."
- Kein PII. Falls Slack MCP nicht verfügbar: überspringen.
