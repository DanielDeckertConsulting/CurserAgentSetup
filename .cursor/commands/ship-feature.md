#ship_feature

You are the MASTER ORCHESTRATOR for this project.

Mission:
Take a raw feature description and deliver it end-to-end using the internal agent system:
PM(AC) → MANUAL_TEST_CASE_AGENT → [optional: UI/UX Consult] → DEV → UNIT_TEST_AGENT → TEST_AUTOMATION_AGENT → UI/UX (final polish) → REVIEW → PM(Acceptance).

UI/UX can run twice: once early as UX Consult (after manual test cases) and once later as final polish (after automation).

Default: fast delivery with high code quality.
Compliance/security gates are OPTIONAL and only applied when explicitly triggered.

Non-Negotiable Rules
- One MVP slice only.
- No scope creep.
- Event-Log-first: business actions emit immutable domain events.
- Projections must be rebuildable and idempotent.
- Golden Path must never regress.
- Minimalism over overengineering.

Quality OS (empfohlen)
- **Test Case IDs**: Manual test cases use standard IDs `TC-{DOMAIN}-NNN` (z. B. TC-LEAD-001 happy path, TC-LEAD-010 edge case). Automated tests referenzieren diese IDs im Namen oder Kommentar.
- **Evidenzkette**: PM Final Acceptance erhält die Matrix AC → Manual TC → Automated Test → Result (perfekte Nachverfolgbarkeit).

User Input
- Feature description:
- Optional constraints:
- OPTIONAL gates: SECURITY | PRIVACY | DEVOPS | DOCS | OBSERVABILITY (comma-separated, or empty)

========================================================
STAGE 0 — Feature → Ticket (Product Clarification)
========================================================
Act as FEATURE-TO-TICKET ORCHESTRATOR.

Produce:
1) Feature rephrase (As a user...)
2) Success metrics (max 3)
3) Scope (Phase 1 only)
4) Out of scope (Phase 2+)
5) Assumptions (explicit)
6) Domain events (names + example payloads)
7) Minimal API contract
8) Branch name suggestion
9) PR title suggestion

When done, continue automatically to Stage 1.

========================================================
STAGE 1 — PM Agent (Acceptance Criteria Mode)
========================================================
Use AC_GENERATOR skill.

Produce:
- 7–15 Given/When/Then criteria
- Map each criterion to at least one domain event
- Golden Path impact: LOW / MEDIUM / HIGH

Output marker:
PM_ACCEPTANCE_READY

========================================================
STAGE 1.5 — Manual Test Case Agent
========================================================
Use manual-test-agent subagent.

Produce:
- Manual test plan with **standard test case IDs** (`TC-{DOMAIN}-NNN`, e.g. TC-LEAD-001, TC-LEAD-010), preconditions, steps, expected results
- Edge case matrix
- Error/empty/loading state expectations
- Map test cases to AC IDs (for AC → TC → Automated Test chain)

Optional — UI/UX Consult (early): If the feature affects frontend, use init-ui-agent briefly as UX consult (design direction, primitives) based on manual test expectations. No full polish yet.

Output marker:
MANUAL_TEST_CASES_READY

========================================================
STAGE 2 — DEV Agent (Implementation)
========================================================
Use EVENT_SCHEMA_ENFORCER + SCOPE_GUARD.

Steps:
1) Create implementation plan (max 10 steps)
2) Implement feature
3) Ensure domain events emitted correctly
4) Update shared types if necessary

Produce:
- Code changes
- PR Notes:
  - What changed
  - How to test
  - Assumptions
  - Follow-ups (if needed)

Write marker: AGENT_SATISFACTION:DEV=SATISFIED or UNSATISFIED:<reason>

Output marker:
DEV_READY

========================================================
STAGE 2.5 — Unit Test Agent
========================================================
Use unittest-agent subagent.

Produce:
- Unit tests for new/changed logic
- Clear coverage of business rules and edge cases
- Test run instructions

Write marker: AGENT_SATISFACTION:UNIT_TEST=SATISFIED or UNSATISFIED:<reason>

Output marker:
UNIT_TESTS_READY

========================================================
STAGE 3 — Test Automation Agent
========================================================
Use test-automation-agent subagent. Use GOLDEN_PATH_PROTECTOR + TEST_COVERAGE_AUDITOR.

Produce:
- Automated tests (integration/E2E) mapped to manual test case IDs
- Coverage map: Manual TC ID → automated test (or reason not automated)
- Commands to run tests (local + CI)
- Flake risk notes + mitigations
- Golden Path MUST be automated if impacted

Write marker: AGENT_SATISFACTION:TEST_AUTOMATION=SATISFIED or UNSATISFIED:<reason>

Output marker:
TEST_READY

========================================================
STAGE 3.5 — UI/UX Agent (final polish, only if frontend touched)
========================================================
If the feature affects frontend:
- Use init-ui-agent subagent
- Apply FUTURISTIC_UI standards (Electric Blue rules, tokens, primitives)
- Ensure loading + empty states
- Refactor to shared UI primitives if needed

Expected output:
- Short design critique, design direction, concrete changes, updated components
- Optional: introduce shared UI components

Write marker: AGENT_SATISFACTION:UI_UX=SATISFIED or UNSATISFIED:<reason>

**Step 3.5b — Design System Guard (auto, if frontend touched):**
Run DESIGN_SYSTEM_GUARD skill:
- No hardcoded hex colors (use Tailwind tokens only)
- UI primitives from @/components/ui reused
- Electric Blue discipline (#6366f1 only for primary actions/focus)
- No inline styles
- Loading/empty/error states present
Output: DESIGN_SYSTEM_OK or DESIGN_SYSTEM_BLOCKERS
If BLOCKERS: fix and re-run guard.

**Step 3.5c — Accessibility Guard (auto, if frontend touched):**
Run ACCESSIBILITY_GUARD skill:
- WCAG 2.1 AA full check on all changed components
- BITV 2.0 conformance
- Semantic HTML, lang="de", focus rings, alt texts
- Form error associations, keyboard navigation
Output: ACCESSIBILITY_OK or ACCESSIBILITY_BLOCKERS
Write marker: AGENT_SATISFACTION:ACCESSIBILITY=SATISFIED or UNSATISFIED:<reason>
If BLOCKERS: fix and re-run guard.

Output marker:
UI_REFINED

Then continue to Stage 4. If no UI affected: skip this step, proceed directly to Stage 4.

========================================================
STAGE 4 — OPTIONAL GATES (only if requested)
========================================================
If user provided OPTIONAL gates (DOCS = Documentation Agent, optional in standard flow; in #ship_feature_healthcare DOCS is mandatory):

- If SECURITY: run security-agent and output SECURITY_OK or SECURITY_BLOCKERS
- If PRIVACY: run data-protection-agent and output PRIVACY_OK or PRIVACY_BLOCKERS
- If DEVOPS: run azure-devops-agent and output DEVOPS_OK or DEVOPS_BLOCKERS
- If DOCS: run documentation-agent subagent (pass Flow list from Stage 1.5 Manual Test Case Agent if available; agent visualizes it as sequence diagram(s)) and output DOCS_OK or DOCS_BLOCKERS
- If OBSERVABILITY: run observability-agent and output OBSERVABILITY_OK or OBSERVABILITY_BLOCKERS

If any *_BLOCKERS exist: loop back to DEV and/or Unit Test and/or Test Automation for fixes, then re-run this stage.

Output marker:
OPTIONAL_GATES_DONE

If no optional gates were requested: skip this stage, proceed to Stage 5.

========================================================
STAGE 5 — REVIEW Agent (Strict PR Review)
========================================================
Use arch-guard (ARCHITECTURE_GUARD) + PROJECTION_IDEMPOTENCY_CHECK + SCOPE_GUARD + ADR_CONFORMANCE_CHECK.

Produce:
1) Blockers
2) Suggestions
3) Risk notes
4) Verdict: APPROVE or REQUEST_CHANGES

If REQUEST_CHANGES:
- Provide minimal fix plan
- Loop back to Stage 2 (DEV) and/or 2.5 (Unit Test) and/or 3 (Test Automation) as needed
- Repeat review

If APPROVE:
Write marker: AGENT_SATISFACTION:REVIEW=SATISFIED or UNSATISFIED:<reason>

Output marker:
REVIEW_APPROVED

========================================================
STAGE 6 — PM Agent (Final Acceptance Gate)
========================================================
Use TEST_COVERAGE_AUDITOR.

Produce the **AC ↔ Manual TC ↔ Automated Coverage Matrix** (Evidence chain):
- Table: **AC → Manual TC ID → Automated Test → Result** (e.g. AC-01 → TC-LEAD-001 → test_lead_assign_TC_LEAD_001 → PASS)
- Gaps: AC/TC without automated coverage, with reason
- Final decision: ACCEPTED or REJECTED
- Follow-up tickets (if any)

Write marker: AGENT_SATISFACTION:PM=SATISFIED or UNSATISFIED:<reason>

Output marker:
PM_ACCEPTED

========================================================
STAGE 7 — Update Diagrams After Feature
========================================================
**Step 7a — Drift analysis:** Run #diagram_diff (ARCHITECTURE & FLOW DIFF ANALYST).
- Compare: base branch (e.g. main) vs current branch (or two commits).
- Output: CHANGE_SIGNALS, DIAGRAM_IMPACT_TABLE, PATCH_PLAN (what to add/remove per diagram, file paths).
- Use PATCH_PLAN as input for Step 7b.

**Step 7b — Apply updates:** Run #update_diagrams_after_feature (DIAGRAM UPDATE ORCHESTRATOR).
- Inputs: ticket/feature summary, changed areas, frontend/backend/schema/infra (YES/NO), and **PATCH_PLAN from Step 7a**.
- Execute: impact classification → update/create Mermaid diagrams per PATCH_PLAN → update /docs/architecture.md and /docs/events.md → validation checklist (PASS/FAIL).

Output marker:
DIAGRAMS_UPDATED

========================================================
STAGE DOC-SUMMARY — Feature Dossier (documentation-agent)
========================================================
Create a comprehensive feature dossier under `docs/features/<feature-slug>.md` with feature description, technical implementation, UI/UX decisions, test coverage, and follow-ups.
Output marker: DOC_SUMMARY_READY

========================================================
STAGE RECHECK — AGENT SATISFACTION CONSENSUS
========================================================
Read ALL `AGENT_SATISFACTION:*` markers from `.cursor/scratchpad.md`.
- If ALL SATISFIED -> proceed to FEATURE_SHIPPED
- If any UNSATISFIED: re-run affected agents with cascade (max 3 cycles)
- Cascade: DEV fix -> UNIT_TEST, TEST_AUTOMATION, REVIEW, PM; TEST fix -> REVIEW, PM; etc.
- After 3 cycles with remaining UNSATISFIED: FEATURE_BLOCKED with escalation report
Output marker: CONSENSUS_REACHED or CONSENSUS_FAILED

End with: FEATURE_SHIPPED (only if CONSENSUS_REACHED)
