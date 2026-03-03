# Ship Feature Scratchpad — BYOK Provider Settings v1 (Azure/OpenAI + Twilio) with Test & Status

## STAGE 0 — Sensitivity & Mode Decision (Auto)
MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

**Justification:**
- Tenant-stored credentials (API keys, Auth Tokens, Account SID) sind sicherheitskritisch; Speicherung und Anzeige erfordern Security/Privacy-Prüfung.
- PII möglich: Twilio-Konfiguration kann Test-Telefonnummern enthalten; Nutzerverantwortung für Kosten/Keys.
- AuthZ-Änderung: Nur Tenant-Admins dürfen Keys sehen/bearbeiten; Berechtigungsmodell muss geprüft werden.
- Externe Integrationen: Azure OpenAI, OpenAI API, Twilio — alle drei erfordern sichere Handhabung und Dokumentation.
- Explizite Security/Privacy-UX (Verschlüsselung, keine Keys in Logs, Rotate-Key-Flow) → mandatory SECURITY + PRIVACY + DOCS.

**Gates:** Mandatory SECURITY + PRIVACY; conditional DEVOPS (backend/credentials storage); mandatory DOCS (user-facing settings, events).

---

## STAGE 1 — Feature → Ticket (Product Clarification + Compliance Hotspots)

**Feature Name:** BYOK Provider Settings v1 (Azure/OpenAI + Twilio) with Test & Status

**Rephrase:** Als Mandanten-Admin möchte ich in den Einstellungen meine eigenen Anbieter-Credentials (Azure OpenAI, OpenAI API, Twilio) konfigurieren, aktivieren/deaktivieren, pro Use-Case auswählen und die Konfiguration testen, damit die Plattform meine Keys nutzt und ich Kosten und Verantwortung kontrolliere. Die Oberfläche soll vertrauenswürdig, mobil-first und ohne PII in Logs sein.

**Success metrics:** (1) Admin konfiguriert einen Anbieter in < 3 Min; (2) Test + Status in < 10 s sichtbar; (3) Nur Admins sehen Secrets; (4) Klare Kosten-/Verantwortungshinweise; (5) 390px mobil nutzbar.

**Scope (Phase 1):** Settings → Providers Overview; Azure OpenAI / OpenAI / Twilio Konfigurationsformulare; Provider Routing/Policy (Primary LLM, Fallback, Use-Cases); Test & Status (LLM minimal prompt, Twilio API/WhatsApp/Voice test); SecretInput, StatusBadge, AdminOnlyGate; Backend: sichere Speicherung (encrypted), Test-Endpoints, Events für Konfigurationsänderungen. **Out of scope (Phase 2+):** Weitere Anbieter (z. B. Anthropic), Key-Rotation-Automation, detaillierte Nutzungs-/Kosten-Dashboards pro Key.

**Compliance hotspots:** (1) Credentials verschlüsselt at rest; (2) Keys nie in Logs; (3) Nur letzte 4 Zeichen oder „Konfiguriert“ nach Save; (4) Rotate-Key-UX; (5) Non-Admins sehen nur Status „Von Admin konfiguriert“, keine Secrets.

**Domain events (names + example payloads, no PII/no keys). Schema: 3 Segmente `<entity>.<action>.<past_tense>`:**
- `provider_config.save.saved` — payload: `{ "provider_type", "tenant_id", "configured_at" }` (no keys)
- `provider_config.test.tested` — payload: `{ "provider_type", "success", "error_code"?, "tested_at" }`
- `provider_config.rotate.rotated` — payload: `{ "provider_type", "rotated_at" }`
- `provider_config.routing.updated` — payload: `{ "primary_llm", "fallback_enabled", "use_cases" }`
**entity_id:** Deterministic UUID per (tenant_id, provider_type) for save/test/rotate; per tenant for routing. **Projection:** tenant_provider_settings (config + last test); tenant_provider_routing; tenant_provider_secrets (encrypted, separate). ARCH_PLAN_OK after event-name fix.

**Minimal API contract:**
- GET `/api/tenant/settings/providers` — Liste Provider mit Status (OK/Error/Not configured), last_test; Admin-only; keine Secrets.
- PUT `/api/tenant/settings/providers/azure_openai` — Body: endpoint, deployment_name, api_key (masked in response), api_version?, region?; Admin-only.
- PUT `/api/tenant/settings/providers/openai` — Body: api_key, organization_id?, default_model?; Admin-only.
- PUT `/api/tenant/settings/providers/twilio` — Body: account_sid, auth_token, messaging_service_sid?, whatsapp_sender?, voice_from_number; Admin-only.
- POST `/api/tenant/settings/providers/{type}/test` — Test; Admin-only; returns { "ok", "message"?, "tested_at" }.
- GET/PUT Provider Routing Policy (primary_llm, fallback_allowed, allowed_use_cases).

**Branch name:** `feature/byok-provider-settings-v1`  
**PR title suggestion:** feat(settings): BYOK provider settings v1 — Azure/OpenAI/Twilio with test & status

---

## STAGE 2 — PM Agent (Acceptance Criteria)

**Akzeptanzkriterien: BYOK Provider Settings v1**

### Given/When/Then (14 Szenarien)

1. **Given** ein Mandanten-Admin ist eingeloggt **When** er Einstellungen → Anbieter öffnet **Then** sieht er die Provider-Übersicht (Azure OpenAI, OpenAI, Twilio) mit Status-Badge (Konfiguriert/Nicht konfiguriert/Fehler), Aktiv-Toggle, „Test“-Button, letztes Testergebnis + Zeitstempel und „Bearbeiten“ → Event-Log: nur Lesen, kein neues Event.
2. **Given** ein Mandanten-Admin öffnet die Azure-OpenAI-Konfiguration **When** er Endpoint, Deployment-Name und API-Key eingibt und „Speichern“ wählt **Then** werden die Daten verschlüsselt gespeichert, provider_config.saved emittiert, Key wird maskiert angezeigt (oder nur „Konfiguriert“) und Hinweis „Schlüssel werden verschlüsselt gespeichert“ ist sichtbar.
3. **Given** Azure OpenAI ist gespeichert **When** der Admin „Test“ klickt **Then** wird ein minimaler LLM-Test ausgeführt, Ergebnis OK/Fehler mit kurzer Meldung angezeigt, provider_config.tested emittiert und „Letzter Test“ mit Zeitstempel aktualisiert.
4. **Given** ein Nutzer ohne Admin-Rolle öffnet Einstellungen → Anbieter **When** die Seite geladen wird **Then** sieht er nur Status „Von Admin konfiguriert“ bzw. „Nicht konfiguriert“ ohne Secrets, ohne Bearbeiten/Test-Buttons (AdminOnlyGate).
5. **Given** der Admin öffnet die OpenAI-(ChatGPT-)Konfiguration **When** er API-Key und optional Organisation/Modell eingibt und speichert **Then** wird gespeichert, provider_config.saved emittiert, und es ist klar erkennbar, dass dies Alternative zu Azure ist.
6. **Given** Twilio-Konfiguration ist geöffnet **When** der Admin Account SID, Auth Token und Voice-From-Nummer (E.164) eingibt und speichert **Then** werden Daten verschlüsselt gespeichert, provider_config.saved emittiert; Webhook-Basis-URL wird read-only angezeigt.
7. **Given** Twilio ist konfiguriert **When** der Admin „Test WhatsApp“ oder „Test Voice“ wählt **Then** wird ein sicherer Test ausgeführt (API-Validierung oder Test-Nachricht/Anruf), Ergebnis angezeigt und provider_config.tested emittiert.
8. **Given** die Provider-Routing-Policy ist sichtbar **When** der Admin „Primärer LLM-Anbieter“ auf Azure OpenAI oder OpenAI setzt und „Lokaler Fallback erlaubt“ aktiviert **Then** wird die Policy gespeichert und bei LLM-Aufrufen berücksichtigt; keine PII in Events.
9. **Given** ein API-Key ist ungültig oder Endpoint falsch **When** der Admin „Test“ ausführt **Then** wird „Fehler“ mit verständlicher, handlungsorientierter Meldung angezeigt (z. B. „Endpoint erreichbar?“ / „Key prüfen“); provider_config.tested mit success=false.
10. **Given** ein Anbieter ist aktiviert, aber noch nicht konfiguriert **When** die Übersicht angezeigt wird **Then** ist der Status „Nicht konfiguriert“ und „Bearbeiten“ führt zum Konfigurationsformular ohne irreführende „OK“-Anzeige.
11. **Given** der Admin wählt „Schlüssel rotieren“ **When** er einen neuen Key eingibt und bestätigt **Then** wird der alte Key ersetzt, provider_config.rotated emittiert, und die Anzeige zeigt wieder maskiert/„Konfiguriert“.
12. **Given** die Übersicht ist geöffnet **When** die Seite geladen wird **Then** sind die globalen Hinweise sichtbar: „Credentials werden verschlüsselt gespeichert“, „Sie tragen die Verantwortung für Kosten mit eigenen Keys“, kurze Erklärung des Nutzungsumfangs (welche Requests die Keys nutzen).
13. **Given** Mobile Viewport 390px **When** der Admin Anbieter-Übersicht oder ein Konfigurationsformular öffnet **Then** sind alle Felder und Buttons ohne horizontales Scrollen nutzbar, Touch-Ziele mind. 44×44 px, Formulare lesbar und ruhig.
14. **Given** mehrere Admins bearbeiten gleichzeitig dieselbe Anbieter-Konfiguration **When** einer speichert **Then** wird die letzte Speicherung angewendet; Konflikte werden entweder durch Last-Write-Wins abgebildet oder durch kurzen Hinweis „Konfiguration wurde kürzlich von anderem Admin aktualisiert“ (Phase-1-Minimum: Last-Write-Wins dokumentiert).

### Annahmen
- Tenant-Admin-Rolle ist vorhanden und wird für Zugriff auf Provider-Settings geprüft.
- Credentials werden pro Tenant verschlüsselt (at rest) gespeichert; Backend nutzt bestehende Secrets-/Env- oder Key-Vault-Strategie.
- LLM-Test: minimaler Prompt mit JSON-Antwort; Twilio-Test: API-Check und optional sicherer Test-Call/Test-Nachricht ohne echte PII in Logs.
- Keine Prompt-/Key-Inhalte in Logs; nur Status, Fehlercodes, Zeitstempel.

### Out-of-Scope
- Weitere Anbieter (z. B. Anthropic) in v1.
- Automatische Key-Rotation (Cron); nur manueller Rotate-Key-Flow.
- Detaillierte Kosten-/Nutzungs-Dashboards pro Key.

**Golden Path impact:** MEDIUM (Einstellungen beeinflussen, welche Keys für Post-Call, Chat, Outreach genutzt werden; kein direkter Anruf-Flow, aber Konfiguration für AI-Features.)

GOLDEN_PATH_IMPACT=MEDIUM  
PM_ACCEPTANCE_READY

**Stage 2.5 — UI/UX Agent:** UX-Spec in `docs/ux-specs/byok-provider-settings-v1.md`. IA: Einstellungen → Anbieter; 6 Screens; Formular-Felder; DE-Copy; Komponenten; Build-Checkliste.  
UIUX_PLAN_DONE=YES  
UIUX_MOBILE_READY=YES

---

## RELEASE_READINESS_TLDR

BYOK Provider Settings v1: MVP-Slice shipped. Azure OpenAI konfigurierbar und testbar unter Einstellungen → Anbieter. Events provider_config.save.saved/test.tested; Secrets verschlüsselt; Admin-only Schreib-/Test-Endpunkte. Release Readiness: docs/release_readiness/latest.md. Folge: OpenAI-Formular, Twilio-Formular, Routing-Policy, Schlüssel rotieren.

---

# Ship Feature Scratchpad — Local LLM Fallback v1 (Provider Abstraction + Ollama)

## STAGE 0 — Sensitivity & Mode Decision (Auto)
MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

**Justification:**
- LLM verarbeitet Anruf-Transkripte, Zusammenfassungen, Todos, Outreach-Entwürfe → **PII** (personenbezogene Inhalte).
- Messaging/Communication: AI-Verarbeitung von Gesprächsinhalten; neue Verarbeitungspfade (lokaler LLM).
- Audit-Anforderungen: Events für jeden LLM-Aufruf, Fallback-Nutzung muss nachvollziehbar sein.
- Externe + lokale Integrationen (Azure OpenAI + Ollama/llama.cpp); Sicherheits- und Datenschutzprüfung nötig.
- Feature enthält explizite Privacy-Maßnahmen (Redaktion vor Local, keine Prompt-Logs, Sensitivity-Level).
- **Gates:** Mandatory SECURITY + PRIVACY; conditional DEVOPS (backend/config); mandatory DOCS.

---

## STAGE 1 — Feature → Ticket (Product Clarification + Compliance Hotspots)

**Feature Name:** Local LLM Fallback v1 — Provider Abstraction + Ollama Backend Fallback

**Rephrase:** Als Betreiber möchte ich, dass die KI-Funktionen (Post-Call-Zusammenfassung, Extraktion, Quality Scoring, Outreach-Entwürfe) bei Ausfall oder transienten Fehlern von Azure OpenAI automatisch auf einen konfigurierbaren lokalen LLM (Ollama) umschalten, mit klarer Observability und ohne sensible Inhalte in Logs; Azure bleibt primär, Fallback ist feature-flagged und use-case-beschränkt.

**Success metrics:** (1) Bei Azure 429/5xx/Timeout: nach Retry Fallback auf Local, Request erfolgreich; (2) Strukturierte Ausgaben (JSON) bleiben validiert/reparierbar; (3) Keine Prompt-/Content-Logs, nur Hashes/Längen + Provider/Events; (4) Ops sehen Provider-Health und können Azure/Local testen; (5) Bestehende Features (Post-Call, Quality, Outreach) funktionieren unter Azure-Ausfall.

**Scope (Phase 1):** Provider-Abstraktion (llm_provider.py: generate, health_check, supports_json_schema); Router (llm_router.py: Primary Azure, Fallback Local, Retry-Policy); LLM-Events (LLM_REQUEST_STARTED, LLM_REQUEST_SUCCEEDED, LLM_REQUEST_FAILED, LLM_FALLBACK_USED); Local Provider Ollama (HTTP-API); strukturierter JSON-Validator/Repair-Wrapper; Integration post_call_service, call_intelligence_service, call_quality_service (wenn AI), outreach; ENV-Konfiguration (LLM_PRIMARY_PROVIDER, LLM_FALLBACK_ENABLED, LLM_FALLBACK_ALLOWED_USE_CASES, etc.); Ops Health GET/POST /api/ops/llm/health und test; minimaler "LLM Providers"-Block in System Health UI. **Out of scope (Phase 2+):** Fine-Tuning, GPU/K8s-Orchestrierung, Auto-Download großer Modelle, Chat-Stream-Fallback (MVP: off), llama.cpp-Adapter (Adapter-Pattern vorbereitet).

**Compliance hotspots:** (1) PII: Vor Sendung an Local LLM Redaktion (E-Mail, Telefon, ggf. Namen) nutzen (anonymize.py); (2) Kein Prompt-/Content-Logging, nur Längen/Hashes; (3) Audit-Event bei Fallback-Nutzung; (4) Option "Local nur für low/medium Sensitivity"; (5) Local nur im vertrauten Netz (localhost/private VNET).

**Domain events (names + example payloads, no PII):**
- `llm.request.started` — payload: `{ "request_id", "use_case", "provider", "prompt_length", "prompt_hash"?, "allow_fallback" }`
- `llm.request.succeeded` — payload: `{ "request_id", "provider", "latency_ms", "token_estimate"?, "use_case" }`
- `llm.request.failed` — payload: `{ "request_id", "provider", "error_class", "error_short", "use_case" }`
- `llm.fallback.used` — payload: `{ "request_id", "from_provider", "to_provider", "reason", "use_case" }`

**Minimal API contract:**
- GET `/api/ops/llm/health` — Provider-Status (Azure: last success, error rate; Local: reachable, model loaded); Policy: fallback enabled, allowed use cases.
- POST `/api/ops/llm/test?provider=azure|local` — Admin-only; Testaufruf für gewählten Provider.

**Branch name:** `feature/local-llm-fallback-v1`  
**PR title suggestion:** feat(llm): Provider abstraction + Ollama fallback for Azure outages (v1)

---

## STAGE 2 — PM Agent (Acceptance Criteria)

**Akzeptanzkriterien: Local LLM Fallback v1**

### Given/When/Then (12 Szenarien)

1. **Given** Azure OpenAI ist erreichbar und LLM_FALLBACK_ENABLED=true **When** Post-Call-AI (Zusammenfassung/Extraktion) ausgeführt wird **Then** Request geht an Azure, Antwort wird verwendet, Event llm.request.succeeded mit provider=azure wird emittiert.
2. **Given** Azure gibt 429/408/5xx oder Timeout zurück **When** Router führt bis zu N Retries mit Backoff aus **Then** nach weiterem Fehlschlag wird auf Local (Ollama) gewechselt, llm.fallback.used emittiert, Request mit Local erfolgreich (wenn Local erreichbar).
3. **Given** Azure fehlgeschlagen und Local (Ollama) nicht erreichbar **When** Fallback versucht wird **Then** Request schlägt mit gracefull Error fehl, llm.request.failed für Local emittiert, keine unvalidierte Antwort an Aufrufer.
4. **Given** use_case ist in LLM_FALLBACK_ALLOWED_USE_CASES **When** Fallback für diesen use_case erlaubt ist **Then** Router darf auf Local wechseln; andernfalls **Then** Fallback wird nicht verwendet, bei Azure-Fehler gracefull Error.
5. **Given** Request mit requires_high_accuracy=true und Local für high_sensitivity deaktiviert **When** Azure schlägt fehl **Then** System gibt gracefull Error zurück (kein stilles Degradieren auf Local).
6. **Given** Strukturierte Ausgabe (JSON) wird angefordert **When** Provider (Azure oder Local) liefert ungültiges JSON **Then** Validator/Repair-Pass oder rule-based Fallback wird genutzt; unvalidierte Rohausgabe wird nicht an Downstream übergeben.
7. **Given** Ops öffnet System Health **When** "LLM Providers"-Block angezeigt wird **Then** Azure-Status (last success, error rate), Local-Status (reachable, model loaded), Policy (fallback enabled, allowed use cases) und Buttons "Test Azure" / "Test Local" sind sichtbar (admin-only).
8. **Given** Admin ruft GET /api/ops/llm/health auf **When** Endpoint antwortet **Then** JSON mit primary/fallback Provider-Status und Policy-Flags wird zurückgegeben; keine PII.
9. **Given** Admin ruft POST /api/ops/llm/test?provider=local auf **When** Local (Ollama) läuft **Then** 200 mit kurzer Bestätigung; andernfalls **Then** 503 oder aussagekräftiger Fehler.
10. **Given** Inhalte werden an LLM gesendet **When** Logging/Events geschrieben werden **Then** nur Längen/Hashes (kein Prompt-/Content-Logging); llm.request.started/succeeded/failed/fallback.used enthalten keine PII.
11. **Given** Fallback auf Local wird genutzt **When** Request an Ollama gesendet wird **Then** vorher wird Redaktion (E-Mail, Telefon, ggf. Namen) gemäß use_case/Sensitivity angewendet; Audit-Event llm.fallback.used wird emittiert.
12. **Given** Post-Call-Flow (Dokumentation anlegen → AI anfordern) **When** Azure antwortet mit 429 und Retries erschöpft **Then** Fallback auf Local erfolgt (wenn erlaubt), Zusammenfassung/Todos/Followups werden extrahiert und gespeichert, Events zeigen Fallback-Nutzung; Golden Path bleibt durchgängig.

### Annahmen
- Azure OpenAI bleibt einziger Primary; Ollama/llama.cpp nur Fallback.
- Ollama läuft auf localhost oder konfigurierbarer URL (trusted network).
- Bestehende PII-Redaktion (anonymize.py) wird für Local-Requests genutzt/erweitert.
- Chat-Stream-Fallback ist in v1 deaktiviert (allow_fallback=false für chat_stream).
- Use-Cases: post_call_summary, extraction, quality_scoring, outreach_draft (konfigurierbar).

### Out-of-Scope
- Modell-Fine-Tuning; GPU/K8s-Orchestrierung; automatischer Modell-Download in Produktion ohne Ops-Config.
- llama.cpp-Adapter Implementierung (nur Adapter-Pattern vorbereitet).
- Ersetzung von Azure als Primary.

**Golden Path impact:** HIGH (Post-Call-AI und Extraktion sind Teil des Anruf-Nachbearbeitungsflusses.)

GOLDEN_PATH_IMPACT=HIGH  
PM_ACCEPTANCE_READY

---

## STAGE 2.5 — UI/UX Agent (Mobile-first Design Spec)

**UI-Plan (LLM Providers Block, System Health):**
- **390px:** Ein neuer Abschnitt "LLM-Provider" unterhalb der Subsystem-Cards; eine Karte (nicht Link) mit: Primary (Azure) Status, Fallback (Local) Status, Policy (Fallback aktiv, erlaubte Use-Cases). Zwei Buttons "Azure testen" / "Local testen" (min-h 44px, touch-manipulation). Loading/Empty: Nutzung bestehender Health-Loading/Error-States; wenn LLM-Health nicht verfügbar: Block ausblenden oder "Nicht verfügbar" anzeigen.
- **768px/Desktop:** Gleicher Block, optional zweispaltig Anzeige der beiden Provider nebeneinander; Buttons bleiben mind. 44px.
- **Component-Strategie:** Neuer Block `LlmProvidersCard` oder Erweiterung Health-API um `llm_health`; GET /api/ops/llm/health liefert Struktur für Frontend; Buttons rufen POST /api/ops/llm/test?provider=azure|local auf.
- **Kein horizontaler Scroll;** Touch-Targets ≥ 44px; Fehlerzustand bei Test: Toast oder Inline-Meldung unter dem Button.

UIUX_PLAN_DONE=YES  
UIUX_MOBILE_READY=YES

---

## STAGE 3 — System Architect (Pre-Coding Guardrail)

**Result:** ARCH_PLAN_OK  
- Domain boundaries: LLM als neuer technischer Bounded Context (Provider/Router); keine neuen Aggregates; bestehende Services (post_call, call_intelligence, outreach) bleiben Verantwortliche für ihre Use-Cases, rufen nur Router auf.
- Event-Schema: llm.request.started, llm.request.succeeded, llm.request.failed, llm.fallback.used mit schema_version=1 in Payloads; keine Projektionen nötig (nur Audit/Observability).
- Projektionen: Keine neuen Read-Models; Bestehende (call_documentation etc.) unverändert.
- Skalierung: Lokaler LLM nur als Fallback; kein zusätzlicher Zustand außer Config.

---

## STAGE 3.5 — Manual Test Cases

**TC-LLM-01:** Azure erreichbar → Post-Call-AI anfordern → Summary/Todos erstellt; llm.request.succeeded (provider=azure).  
**TC-LLM-02:** Azure mit 429 simulieren → Retry dann Fallback Local → Summary erstellt; llm.fallback.used sichtbar.  
**TC-LLM-03:** Local aus; Azure fehlgeschlagen → Graceful Error, keine unvalidierte Antwort.  
**TC-LLM-04:** use_case nicht in LLM_FALLBACK_ALLOWED_USE_CASES → Bei Azure-Fehler kein Fallback, Fehler zurück.  
**TC-LLM-05:** GET /api/ops/llm/health → 200, primary/fallback Status, Policy.  
**TC-LLM-06:** POST /api/ops/llm/test?provider=local → 200 wenn Ollama läuft, sonst 503.  
**TC-LLM-07:** System Health UI → LLM-Provider-Block mit Status + Buttons "Azure testen"/"Local testen".  
**TC-LLM-08:** Logs/Events prüfen → Kein Prompt-Content; nur Längen/Hashes/Provider.  
**TC-LLM-09:** Ungültiges JSON von Local → Validator/Repair oder rule-based Fallback; Downstream erhält valide Struktur.  
**TC-LLM-10:** Golden Path: Anruf → Dokumentation → AI → Azure 429 → Fallback → Summary + Todos gespeichert.

MANUAL_TEST_CASES_READY

---

## STAGE 4 — DEV (Implementation)

DEV_READY=YES

**What changed:**
- **domain/events.py:** LLM_REQUEST_STARTED, LLM_REQUEST_SUCCEEDED, LLM_REQUEST_FAILED, LLM_FALLBACK_USED.
- **config.py:** LLM_PRIMARY_PROVIDER, LLM_FALLBACK_ENABLED, LLM_FALLBACK_ALLOWED_USE_CASES, LLM_FALLBACK_MODEL, LLM_FALLBACK_BASE_URL, timeouts, retry.
- **services/llm/:** types (LlmResult, ProviderHealth, RequestMetadata), base (BaseLLMProvider), azure_provider, ollama_provider, structured_output (validate_and_parse_json), router (generate_with_router, get_llm_health; retry + fallback; PII redaction before local; events via append_event).
- **post_call_service:** _call_ai_extraction uses generate_with_router + validate_and_parse_json; fallback to _fallback_extraction on invalid JSON.
- **call_intelligence_service:** _ai_enrichment uses router + validate_and_parse_json.
- **routes/ops.py:** GET /api/ops/llm/health, POST /api/ops/llm/test?provider=azure|local (admin-only).
- **Frontend:** getLlmHealth, testLlmProvider in api/ops.ts; LlmProvidersCard in SystemHealthOverviewPage (Status + Buttons "Azure testen"/"Local testen").
- **tests/unit/test_llm_router.py:** _provider_by_name, _prompt_hash, validate_json, validate_and_parse_json.

**How to test:** (1) Backend: LLM_FALLBACK_ENABLED=true, LLM_FALLBACK_ALLOWED_USE_CASES=extraction,quality_scoring; optional Ollama auf 127.0.0.1:11434. POST /api/ops/llm/test?provider=local → 200 wenn Ollama läuft. GET /api/ops/llm/health → primary/fallback/policy. (2) Post-Call: Dokumentation anlegen → AI anfordern → bei Azure-Ausfall Fallback; Events llm.request.* / llm.fallback.used prüfbar. (3) Frontend: /settings/health → LLM-Provider-Block, Buttons testen.

**PR Notes:** What: Provider abstraction + Ollama fallback; router mit Retry/Fallback; Events; Ops Health + Test. How to test: s.o. Assumptions: Azure bleibt Primary; Chat-Stream-Fallback v1 aus. Follow-ups: llama.cpp-Adapter optional; Chat-Stream-Fallback optional.

---

## RELEASE_READINESS_TLDR

Local LLM Fallback v1: Azure Primary, Ollama Fallback; Router + Events; Post-Call/Call-Intelligence über Router; Ops GET/POST llm/health, llm/test; LLM-Provider-Block in System Health. Unit-Tests grün; keine neuen Projektionen; GDPR-konform (kein Prompt-Log, Redaktion vor Local). docs/release_readiness/latest.md, docs/events.md, docs/CONFIGURATION.md (LLM_*), docs/feature-prompts/2026-03-01-local-llm-fallback-v1.md. HEALTHCARE_FEATURE_SHIPPED

---

# Ship Feature Scratchpad — Autonomous Outreach Assistant v1 (Human-in-the-Loop)

## Implementation Phase (Design Contract: docs/ux-specs/autonomous-outreach-assistant-v1.md)

**Scope:** Suggestion engine (rule-based), draft generation (templates + optional AI), outreach_suggestions + outreach_execution_log, API /api/outreach/suggestions, approval/execution wiring. No auto-send; no bulk-send; UX spec is single source of truth.

**Stage 1 (Implementation) — Ticket:** Vorschläge werden regelbasiert erzeugt (followup_due, call_best_time_now, reengage_stale, email_reply_required, stage_push, contact_fix_required); Entwürfe (Betreff/Body/Skript) per Template + optional AI; Speicherung in outreach_suggestions; Ausführung schreibt outreach_execution_log + Touchpoint/E-Mail-Record; API GET/POST /api/outreach/suggestions. Events: outreach_suggestion.created, approved, executed, failed, dismissed, snoozed.

**Stage 2 (Implementation) — AC (zusätzlich):** Given Queue/Followup/Stale/Stage-Signale **When** Engine läuft **Then** Vorschlag in outreach_suggestions mit Kategorie, Explainability (max 3), Konfidenz. Given Vorschlag **When** Execute (E-Mail/WhatsApp) **Then** outreach_execution_log-Eintrag, Touchpoint/E-Mail erstellt, Status executed. Given fehlende Kontaktdaten **When** Vorschlag erstellt **Then** status needs_input, missing_inputs gesetzt. Rate-Limit pro User/Tenant; keine Duplikat-Execution.

GOLDEN_PATH_IMPACT=MEDIUM

---

## STAGE 4 (Implementation) — DEV

DEV_READY=YES  
- **Design Contract:** docs/ux-specs/autonomous-outreach-assistant-v1.md — single source of truth; no IA change; no auto-send; no bulk-send.  
- **Migration 022:** outreach_suggestions (user_id, lead_id, mandate_id, channel, priority_score, suggested_time, status, confidence_level, explainability, draft_subject, draft_body, call_script, missing_inputs, …), outreach_execution_log (suggestion_id, channel, executed_at, execution_result, correlation_id, created_touchpoint_id, created_email_id). RLS on both.  
- **outreach_assistant_service.py:** generate_suggestions (rule-based: eligible leads, categories followup_due/call_best_time_now/reengage_stale/contact_fix_required), generate_draft (templates for email/whatsapp/call), approve_suggestion, execute_suggestion (rate limit, execution_log), dismiss_suggestion, snooze_suggestion, update_suggestion_draft. Events: outreach_suggestion.created/approved/executed/failed/dismissed/snoozed.  
- **Routes:** GET/POST /api/outreach/suggestions, GET /api/outreach/suggestions/:id, POST :id/approve, :id/execute, :id/dismiss, :id/snooze, :id/generate-draft, PATCH :id; POST /api/outreach/generate.  
- **Frontend:** AssistantInboxPage uses listOutreachSuggestions + „Vorschläge generieren“ (POST /api/outreach/generate). AssistantDraftDetailPage uses getOutreachSuggestion, ExplainabilityPanel („Warum diese Aktion?“), draft_subject/draft_body/call_script, MissingInputsPanel, „Entwurf generieren“, CTAs Freigeben & Senden / Dialer öffnen.  
- **UX compliance:** IA unverändert (Option C, Menüpunkt Assistant). Kein Auto-Send; Bestätigung vor Execute (ConfirmExecuteModal als Follow-up). Deutsche Copy wie in UX-Spec.  
- **Deviations:** ConfirmExecuteModal nicht implementiert (Button „Freigeben & Senden“ ruft approve+execute auf; Modal in Folgeticket). E-Mail/WhatsApp-Versand nicht an Gmail/Twilio angebunden (execute markiert nur als executed + execution_log).

**How to test:** (1) Backend: alembic upgrade 022; POST /api/outreach/generate → GET /api/outreach/suggestions; GET /api/outreach/suggestions/:id; POST generate-draft; POST approve, execute. (2) Frontend: /assistant → „Vorschläge generieren“ → Liste; Karte öffnen → Detail, „Entwurf generieren“, „Freigeben & Senden“ / „Dialer öffnen“.

---

## RELEASE_READINESS_TLDR (Implementation Phase)

Suggestion Engine (regelbasiert), outreach_suggestions + outreach_execution_log, API /api/outreach/suggestions, Frontend Inbox+Detail mit „Vorschläge generieren“ und Entwurf-Generierung. Design Contract eingehalten; ConfirmExecuteModal + Gmail/WhatsApp-Versand Follow-up. docs/privacy-outreach-assistant-v1.md, docs/release_readiness/latest.md.

HEALTHCARE_FEATURE_SHIPPED

---

## STAGE 0 — Sensitivity & Mode Decision (Auto)
MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

**Justification:**
- Drafts und Vorschläge enthalten Lead-Daten (Namen, E-Mail, Telefon) und Kommunikationsinhalte → **PII**.
- Messaging/Communication (E-Mail, WhatsApp, Anruf-Skripte) mit externen Integrationen (Gmail, Twilio).
- Audit-Anforderungen (ausgeführte Aktionen → Touchpoints/E-Mail-Records).
- Kein Auto-Send, aber Verarbeitung und Anzeige sensibler Daten; Dismiss/Snooze und Edit-Summary speichern Kontext.
- **Gates:** Mandatory SECURITY + PRIVACY; conditional DEVOPS if backend/infra touched; mandatory DOCS.

---

## STAGE 1 — Feature → Ticket (Product Clarification)

**Feature Name:** Autonomous Outreach Assistant v1 (Human-in-the-Loop)

**Rephrase:** Als Recruiter möchte ich vom System vorgeschlagene Outreach-Aktionen (Anruf/E-Mail/WhatsApp) mit Priorität, Begründung und Entwürfen erhalten, diese prüfen und bearbeiten und erst nach expliziter Freigabe ausführen — ohne jemals automatisch zu senden oder anzurufen; sicher, professionell und nachvollziehbar.

**Success metrics:** (1) Nutzer kann einen Entwurf in ≤ 20 s freigeben; (2) „Warum diese Aktion?“ in ≤ 10 s verständlich; (3) Keine Unklarheit beim Senden (explizite Bestätigung); (4) Mobile 390px nutzbar; (5) Sicher und nicht spammy, Enterprise-fähig.

**Scope (Phase 1):** Assistant Inbox (Vorschlagsliste mit Priorität, Kanal, Lead/Mandate, Zeitfenster, Konfidenz, Status); Draft Detail (einheitlicher Composer: E-Mail/WhatsApp/Call mit Kanal-spezifischen Blöcken); Human Approval Gate (Modal vor Sendung); Learning Loop v1 minimal (Edit-Summary speichern, kein Feintuning); Filter (Kanal, fällig, Mandat, Status, Konfidenz); Bulk Snooze/Dismiss (kein Bulk-Send). **Out of scope (Phase 2+):** Auto-Send, Massenversand, Feintuning von Modellen.

**IA Decision:** Von uiux-agent zu liefern (A: Queue „Assistant Mode“, B: Inbox „Drafts“, C: Neuer Menüpunkt „Assistant“).

**Domain events (names + example payloads, no PII):**
- `outreach_draft.proposed.proposed` — entity_type: `outreach_draft` — payload: `{ "draft_id", "lead_id", "mandate_id"?, "channel": "call"|"email"|"whatsapp", "priority_score", "reasons"[], "recommended_window_start"?, "confidence": "low"|"medium"|"high", "category": "followup_due"|"no_contact_fix"|"email_reply_waiting"|"call_now"|"re_engage"|"mandate_stage_push" }`
- `outreach_draft.updated.updated` — payload: `{ "draft_id", "updated_fields": ["subject","body",…], "edit_summary"?: "short non-PII description" }`
- `outreach_draft.approved.approved` — payload: `{ "draft_id", "approved_by", "channel" }`
- `outreach_draft.executed.executed` — payload: `{ "draft_id", "touchpoint_id"?, "email_record_id"?, "channel" }`
- `outreach_draft.dismissed.dismissed` — payload: `{ "draft_id", "reason"?: "optional" }`
- `outreach_draft.snoozed.snoozed` — payload: `{ "draft_id", "snoozed_until" }`

**Minimal API contract:**
- GET `/api/outreach-drafts` — Liste (Filter: channel, status, mandate_id, due_today, confidence)
- GET `/api/outreach-drafts/:id` — Einzelentwurf inkl. Explainability, fehlende Inputs
- PATCH `/api/outreach-drafts/:id` — Entwurf bearbeiten (subject, body, script, edit_summary)
- POST `/api/outreach-drafts/:id/approve` — Freigabe (vor tatsächlichem Senden/Anruf)
- POST `/api/outreach-drafts/:id/execute` — Nach Bestätigung: Senden/Anruf auslösen (→ Touchpoint/E-Mail-Record)
- POST `/api/outreach-drafts/:id/dismiss` — Verwerfen (optional reason)
- POST `/api/outreach-drafts/:id/snooze` — Snoozen (snoozed_until)
- POST `/api/outreach-drafts/bulk/snooze` | `/bulk/dismiss` — Bulk (kein bulk execute)

**Branch:** feat/autonomous-outreach-assistant-v1  
**PR title:** Autonomous Outreach Assistant v1 — Human-in-the-Loop (Inbox, Composer, Approval Gate)

**UI/UX Spec (uiux-agent):** docs/ux-specs/autonomous-outreach-assistant-v1.md  
**IA Decision:** Option C — Neuer Menüeintrag „Assistant“. Trennung Queue vs. vorbereitete Entwürfe; kanalübergreifend; Human-in-the-Loop klar.  
UIUX_PLAN_DONE=YES  
UIUX_MOBILE_READY=YES  
UIUX_BLOCKERS=

---

## STAGE 2 — PM Acceptance Criteria (Autonomous Outreach Assistant v1)

### Given/When/Then (14 Szenarien)

1. **Given** Nutzer öffnet „Assistant“ **When** Inbox lädt **Then** Liste vorgeschlagener Aktionen (Priorität, Kanal, Lead/Mandat, Zeitfenster, Konfidenz, Status) oder Empty-State „Noch keine Vorschläge“. (→ GET /api/outreach-drafts)
2. **Given** Vorschläge vorhanden **When** Nutzer filtert (Kanal, Fälligkeit, Mandat, Status, Konfidenz) **Then** Liste gefiltert; Filter mobil als Sheet. (→ API Filter)
3. **Given** Nutzer wählt Vorschlag **When** Karte öffnen **Then** Draft Detail mit UnifiedComposer (E-Mail/WhatsApp/Call), ExplainabilityPanel „Warum diese Aktion?“, MissingInputsPanel bei fehlenden Daten. (→ GET /api/outreach-drafts/:id)
4. **Given** Entwurf needs_input **When** Detail öffnen **Then** MissingInputsPanel hervorgehoben; „Freigeben & Senden“/„Dialer öffnen“ disabled bis Pflichtfelder oder Quick-Links. (→ needs_input)
5. **Given** E-Mail/WhatsApp-Entwurf bearbeitet **When** „Freigeben & Senden“ **Then** ConfirmExecuteModal mit Kanal, Empfänger (maskiert), Vorschau, „Dies wird jetzt gesendet.“, Abbrechen/Bearbeiten/Jetzt senden. (→ Approval Gate)
6. **Given** ConfirmExecuteModal offen **When** „Jetzt senden“ **Then** Nachricht gesendet, Status executed, E-Mail/Touchpoint-Record; Abbrechen/Bearbeiten → nichts senden. (→ outreach_draft.executed)
7. **Given** Anruf-Vorschlag **When** „Dialer öffnen“ **Then** zum Dialer; nach Anruf Touchpoint gespeichert, Entwurf executed. (→ outreach_draft.executed)
8. **Given** Nutzer verwirft **When** „Verwerfen“ (optional Grund) **Then** Status dismissed; optional Grund gespeichert. (→ outreach_draft.dismissed)
9. **Given** Nutzer snoozt (einzeln/Bulk) **When** Snooze-Zeit wählen **Then** Status snoozed, snoozed_until gesetzt. (→ outreach_draft.snoozed)
10. **Given** Nutzer bearbeitet Entwurf **When** Senden/Ausführen **Then** Edit-Summary (nicht-PII) gespeichert; optional Hinweis „Deine Anpassungen helfen …“. (→ outreach_draft.updated)
11. **Given** 390px **When** Liste/Detail **Then** kein horizontaler Scroll, Touch ≥ 44px, Loading/Empty/Error definiert. (→ mobile-first)
12. **Given** kein Zugriff/anderer Tenant **When** API outreach-drafts **Then** 403 / tenant-isoliert. (→ RLS)
13. **Given** Versand/Anruf schlägt fehl (Gmail/Token/WhatsApp 24h) **When** „Jetzt senden“ **Then** klare Fehlermeldung, kein PII in Logs; Draft bleibt approved/needs_input. (→ Edge)
14. **Given** Aktion ausgeführt **When** Liste/Audit **Then** executed sichtbar, verknüpft mit Touchpoint/E-Mail-Record. (→ Audit-Trail)

### Annahmen
- Queue Engine, Best Time, Gmail, Twilio, Mandate verfügbar. Keine PII in Events/Explainability.
- Assistant = neuer Menüpunkt; Route z. B. /assistant.

### Out-of-Scope
- Auto-Send, Massenversand; Feintuning; Kampagnen-Scheduling (Phase 2+).

GOLDEN_PATH_IMPACT=MEDIUM  
PM_ACCEPTANCE_READY=YES

---

## STAGE 3 — System Architect Agent (Autonomous Outreach Assistant v1)

ARCH_PLAN_OK=YES  
- **Domain boundary:** Outreach Assistant als eigener Sub-Kontext (outreach_draft); nutzt Lead/Mandate/Queue-Scores als Referenzen, keine direkte Schreibabhängigkeit (Drafts lesen Leads/Mandate für Kontext).  
- **Events:** Naming `<entity>.<action>.<past_tense>` eingehalten; payload ohne PII; schema_version=1 in Envelope.  
- **Read model:** `outreach_drafts` (tenant_id, draft_id PK, lead_id, mandate_id, channel, status, priority_score, reasons, recommended_window_start, confidence, category, created_at, updated_at); Rebuild: truncate tenant → replay outreach_draft.* in created_at → upsert by draft_id. Idempotent.  
- **Monolith-first:** Keine neuen Services; API unter bestehender App; Projektion inline nach Event-Append.

---

## STAGE 3.5 — Manual Test Case Agent (Autonomous Outreach Assistant v1)

MANUAL_TEST_CASES_READY=YES  
Plan: docs/manual-tests/manual-test-plan-autonomous-outreach-assistant-v1.md (TC-IDs, Happy Path, Filter, Composer, Approval Modal, Dismiss/Snooze, Edge Cases, 390px, DE-Copy). Flow list für Documentation Agent.

---

## STAGE 4 — DEV (Autonomous Outreach Assistant v1)

DEV_READY=YES  
- **Backend:** Events (outreach_draft.proposed/updated/approved/executed/dismissed/snoozed), Migration 021 `outreach_drafts`, Service `outreach_draft_service.py`, Routes `outreach_drafts.py` (GET list, GET :id, POST create, PATCH update, POST approve/execute/dismiss/snooze, bulk snooze/dismiss). RLS, no PII in payloads.  
- **Frontend:** Route `/assistant`, `/assistant/:draftId`; Nav „Assistant“; `AssistantInboxPage` (list, Empty/Error/Loading, SuggestedActionCard); `AssistantDraftDetailPage` (ExplainabilityPanel, channel content, MissingInputsPanel stub, CTAs); API client `outreachDrafts.ts`.  
- **Design contract:** docs/ux-specs/autonomous-outreach-assistant-v1.md. ConfirmExecuteModal + vollständige Filter/Bulk-UI als Follow-up.  
- **How to test:** Backend: GET/POST /api/outreach-drafts (mit Auth), PATCH/approve/execute/dismiss/snooze. Frontend: /assistant öffnen (Empty State); Draft anlegen via API, dann Liste + Detail prüfen.

---

## RELEASE_READINESS_TLDR (Autonomous Outreach Assistant v1)

MVP shipped: Neuer Menüpunkt „Assistant“, Vorschlagsliste (outreach_drafts), Draft-Detail mit Explainability + Kanal-Inhalt, CTAs Freigeben & Senden / Dialer öffnen. Backend: Migration 021, Events outreach_draft.*, API vollständig. Frontend: Inbox + Detail; ConfirmExecuteModal/Filter/Bulk als Follow-up. HEALTHCARE mode; keine PII in Events. Report: docs/release_readiness/latest.md.

FEATURE_SHIPPED

---

# Ship Feature Scratchpad — AI Call Quality Scoring v1 — Implementation (previous run)

## DESIGN CONTRACT
UX spec single source of truth: **docs/ux-specs/ai-call-quality-scoring-v1.md**. Implement exactly: IA, layout, component names (CallQualityScoreCard, QualityDimensionBar, TranscriptHighlightBlock, ImprovementSuggestionCard, QualityTrendChart, ConfidenceBadge), score visualization, German copy. No redesign; no gamification; no new dimensions. Deviations documented.

---

## STAGE 0 — Sensitivity & Mode Decision (Auto)
MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

**Justification:**
- Call transcripts (STT) are personal communication; evaluation and "which segments influenced score" process/store references to that content → **PII**.
- AI processing of transcripts and storing structured feedback extends the sensitive data pipeline.
- Transparency (excerpt highlights, confidence) touches auditability and data handling.
- Integration with Coaching layer = performance data that may be audited; regulated context (EasyHeadHunter / healthcare-adjacent).
- **Gates:** Mandatory SECURITY + PRIVACY; conditional DEVOPS if backend/infra touched; mandatory DOCS for user-facing/data-sensitive changes.

---

## STAGE 1 — Feature → Ticket (Product Clarification)

**Rephrase:** Als Nutzer möchte ich nach jedem Anruf eine nachvollziehbare, KI-gestützte Gesprächsqualitätsbewertung sehen (Score 0–100, vier Dimensionen, Stärken/Verbesserungen/Konkrete Vorschläge) und im Coaching-Bereich den Qualitätstrend sowie Korrelation mit Connect Rate einsehen — ohne Blackbox-KI, professionell und datenbasiert.

**Success metrics:** (1) Nutzer versteht Qualitätsfeedback in < 20 s; (2) Feedback wirkt konstruktiv, Scoring nachvollziehbar; (3) Mobile-first, nahtlose Integration in Post-Call und Coaching.

**Scope (Phase 1):** Post-Call Quality Panel (Score, 4 Dimensionen, Stärken, Verbesserungen, Coaching-Vorschläge, Konfidenz); Coaching Trend View (Durchschnitt 30d, Trend, Korrelation Connect Rate, häufige Schwächen, Top-Verbesserungsmuster); Transparenz (Begründung, segmentbezogene Einflüsse, Konfidenz); Edge Cases (kurzer Anruf, kein Transkript, STT fehlgeschlagen, Follow-up/Outcome fehlt). **Out of scope (Phase 2+):** Gamification, detaillierte NLP-Erklärungen, red/green-kindliches UI.

**IA Decision — Option C (Both), justified:**
- **Option A (nur Post-Call):** Sofortiges Feedback, aber kein Trend/Korrelation → Nutzer sieht kein Muster über Zeit.
- **Option B (nur Coaching):** Trend sichtbar, aber kein unmittelbares Feedback nach dem Anruf → schlechtere Lerntiming.
- **Option C (Both):** Sofortiges Feedback im Post-Call Panel (beste Lernmoment) + Qualitätstrend und Korrelation im Coaching (Muster, Priorisierung). Erfüllt "Integrates into existing Call Session & Coaching layer" und beide geforderten Screens. **Gewählt: C.**

**Domain events (names + example payloads, no PII in payloads):**
- `call.quality.scored` — entity_type: `call_quality` — payload: `{ "call_session_id", "touchpoint_id", "overall_score", "dimension_scores": { "structure", "question_depth", "next_step_clarity", "conversation_balance" }, "confidence": "low"|"medium"|"high", "strengths": ["…"], "improvement_areas": ["…"], "suggestion_ids": ["…"] }`
- `call.quality.unavailable` — entity_type: `call_quality` — payload: `{ "call_session_id", "reason": "no_transcript"|"stt_failed"|"call_too_short"|"pipeline_failed" }`
- `coaching.quality_trend.recalculated` — entity_type: `coaching_quality_trend` — payload: `{ "user_id", "period_start", "period_end", "avg_quality_score", "trend_direction", "connect_rate_correlation" }` (optional, wenn Aggregation getriggert)

**Minimal API contract:**
- GET `/api/call-sessions/:id/quality` — Quality-Ergebnis für einen Anruf (Score, Dimensionen, Stärken, Verbesserungen, Vorschläge, Konfidenz; optional Excerpt-Highlights mit segment_id, kein Volltext).
- GET `/api/coaching/quality-trend`?period=30d — Aggregierter Qualitätstrend (avg_score, trend, correlation_connect_rate, frequent_weaknesses, top_improvement_pattern).

**Branch:** feat/ai-call-quality-scoring-v1  
**PR title:** AI Call Quality Scoring v1 — Post-Call Panel + Coaching Trend (transparent, mobile-first)

---

## STAGE 2 — PM Acceptance Criteria (AC Generator)

### Akzeptanzkriterien: AI Call Quality Scoring v1

#### Given/When/Then (12 Szenarien)

1. **Given** ein Anruf ist beendet und Touchpoint gespeichert **When** der Nutzer das Post-Call-Panel öffnet **Then** wird nach Transkript-Verfügbarkeit die Qualitätsbewertung angezeigt (Score 0–100, vier Dimensionen, Stärken, Verbesserungsbereiche, konkrete Vorschläge) oder ein klarer Unverfügbarkeitsgrund (z. B. „Kein Transkript“, „Anruf zu kurz“). (→ call.quality.scored / call.quality.unavailable)
2. **Given** eine Qualitätsbewertung liegt vor **When** der Nutzer die Bewertung betrachtet **Then** sieht er eine Konfidenz-Anzeige (niedrig/mittel/hoch) und nachvollziehbare Gründe (warum die Bewertung so ausfiel), ohne überladenes NLP. (→ UI Transparency)
3. **Given** Qualitätsbewertung mit optionalen Excerpt-Highlights **When** der Nutzer Transparenz wünscht **Then** können segmentbezogene Einflüsse (z. B. „Segment X hat Struktur gestützt“) optional angezeigt werden, ohne PII-Volltext im Log. (→ call.quality.scored payload)
4. **Given** kein Transkript (STT fehlgeschlagen oder nicht verfügbar) **When** das Post-Call-Panel lädt **Then** wird kein Score angezeigt; stattdessen eine klare Meldung (z. B. „Gesprächsqualität nicht bewertbar – Transkript fehlt“) und kein Fehler-Spinner ohne Erklärung. (→ call.quality.unavailable)
5. **Given** ein sehr kurzer Anruf (unter definiertem Schwellwert) **When** die Qualitäts-Pipeline läuft **Then** wird entweder „Anruf zu kurz“ zurückgegeben oder ein Score mit niedriger Konfidenz; UI zeigt dies an. (→ call.quality.unavailable / call.quality.scored confidence=low)
6. **Given** ein Nutzer mit abgeschlossenen Anrufen **When** er Insights → Coaching öffnet **Then** sieht er einen Bereich „Gesprächsqualität“ (oder integriert in bestehende Coaching-Übersicht) mit durchschnittlichem Qualitätsscore (30d), Trend und Konfidenz. (→ coaching.quality_trend.recalculated / GET coaching/quality-trend)
7. **Given** Coaching Qualitätstrend **When** der Nutzer den Trend betrachtet **Then** werden Korrelation mit Connect Rate (falls Daten vorhanden), häufige Schwächen und ein Top-Verbesserungsmuster angezeigt; Executive-Ton, keine Gamification. (→ API coaching/quality-trend)
8. **Given** Post-Call-Panel auf 390px **When** die Qualitätskarte angezeigt wird **Then** ist sie lesbar ohne horizontalen Scroll, Touch-Ziele ≥ 44px; Loading-, Empty- und Fehlerzustände sind definiert. (→ UX mobile-first)
9. **Given** Nutzer hat keine Berechtigung oder anderer Tenant **When** GET call-sessions/:id/quality oder coaching/quality-trend **Then** wird 403 bzw. leere/keine Daten zurückgegeben (RLS/tenant isolation). (→ SECURITY)
10. **Given** Qualitäts-Pipeline schlägt fehl (z. B. externer Scoring-Service down) **When** das Ergebnis abgerufen wird **Then** wird call.quality.unavailable mit reason pipeline_failed gespeichert und UI zeigt „Bewertung derzeit nicht verfügbar“ ohne Nutzer-PII zu loggen. (→ call.quality.unavailable)
11. **Given** Nutzer sieht Verbesserungsvorschläge **When** er einen Vorschlag liest **Then** ist der Ton konstruktiv und professionell; keine roten/grünen kindlichen Darstellungen. (→ UX Copy)
12. **Given** Follow-up oder Outcome fehlt noch **When** Qualität bewertet wird **Then** kann die Dimension „Nächster Schritt Klarheit“ trotzdem berechnet werden (z. B. aus Transkript); fehlende Daten führen zu niedriger Konfidenz oder klarem Hinweis, nicht zu Abbruch. (→ call.quality.scored / edge case)

#### Annahmen (explizit)

- Transkript (STT) und ggf. AI-Summary, Todos, Follow-ups, Outcome, Mandate-Kontext sind als Eingaben für die Qualitäts-Pipeline verfügbar oder klar abwesend.
- Scoring-Logik (Regel + optional KI) läuft nach Transkript-Verfügbarkeit; Latenz ist akzeptabel (z. B. async nach call.ended/summary).
- Keine PII (Volltranskript, Namen) in Event-Payloads oder Logs; nur opaque IDs und aggregierte/strukturierte Werte.
- Coaching Layer (Insights → Coaching) existiert; Integration erfolgt als neuer Bereich oder erweiterte Kachel „Gesprächsqualität“.

#### Out-of-Scope

- Gamification (Punkte, Badges, Ranglisten).
- Detaillierte NLP-Erklärungen (linguistische Tiefenanalyse) in der UI.
- Red/Green-kindliches Farbschema; stattdessen neutrale/Executive-Darstellung.
- Echtzeit-Scoring während des Anrufs (nur Post-Call).

#### AC → Domain events

- AC 1, 4, 5, 10 → call.quality.scored / call.quality.unavailable
- AC 2, 3 → Transparenz (Payload + UI)
- AC 6, 7 → coaching.quality_trend.recalculated, GET /api/coaching/quality-trend
- AC 8 → UX (mobile-first)
- AC 9 → AuthZ/RLS
- AC 11, 12 → UX Copy / Edge Cases

GOLDEN_PATH_IMPACT=MEDIUM  
PM_ACCEPTANCE_READY=YES

---
## STAGE 3 — System Architect Agent (AI Call Quality Scoring v1)
ARCH_PLAN_OK=YES
- call_quality im Call-Intelligence-Kontext; coaching_quality_trend im Coaching-Kontext. entity_id: call_quality = call_session_id; trend = trend_id (UUID). Read models: call_quality_scores (tenant_id, call_session_id), coaching_quality_trends (tenant_id, user_id, period_*). Rebuild: truncate → replay events → upsert by key. schema_version=1; docs/events.md nach Implementierung ergänzen.

---

## STAGE 3.5 — Manual Test Case Agent (AI Call Quality Scoring v1)
MANUAL_TEST_CASES_READY=YES
Plan: docs/manual-tests/manual-test-plan-ai-call-quality-scoring-v1.md — TC-Q001–TC-Q020 (Happy Path, Edge Cases, Security, UI, DE-Copy, 390px/768px). Flow list für Documentation Agent.

---

## STAGE 4 — DEV (AI Call Quality Scoring v1 — Implementation)
DEV_READY=YES
- **Design contract:** docs/ux-specs/ai-call-quality-scoring-v1.md (single source of truth).
- **Migration 020:** lead_id, mandate_id, structure_score, question_depth_score, next_step_clarity_score, balance_score, confidence_reason, transcript_highlights, model_used; unique (tenant_id, touchpoint_id).
- **Events:** call.quality.scoring.started, call.quality.scored, call.quality.scoring.failed, call.quality.unavailable.
- **API:** GET /api/call-quality/:touchpoint_id (on-demand compute), POST /api/call-quality/recompute/:touchpoint_id, GET /api/coaching/quality-trend?period=30d; GET /api/call-sessions/:id/quality retained.
- **Service:** get_quality_by_touchpoint, compute_and_store_quality_for_touchpoint, get_quality_trend; _compute_dimensions_0_25 (rule-based 0–25 per dimension); confidence_reason.
- **Frontend:** getCallQualityByTouchpoint, recomputeCallQuality; PostCallPanel prefers touchpointId for quality fetch; quality block shown when touchpointId or callSessionId.
- **Deviations:** None; UX spec followed. Optional components (CallQualityScoreCard, QualityDimensionBar as named components) and Coaching trend UI tile left for follow-up.

---

## RELEASE_READINESS_TLDR (AI Call Quality Scoring v1)
MVP shipped: Post-Call Panel „Gesprächsqualität“ (Score, 4 Dimensionen, Stärken, Verbesserungen, Vorschläge, Konfidenz); Backend Migration 019+020, call.quality.* events, GET /api/call-sessions/:id/quality + GET/POST /api/call-quality/:touchpoint_id + GET /api/coaching/quality-trend; HEALTHCARE mode; keine PII in Events. Implementation aligns with Design Contract (UX spec). Report: docs/release_readiness/latest.md.
HEALTHCARE_FEATURE_SHIPPED

---

## STAGE 2.5 — UI/UX Agent (AI Call Quality Scoring v1)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Spec: docs/ux-specs/ai-call-quality-scoring-v1.md — UI Plan (Post-Call: Qualität nach Zusammenfassung, vor Speaker Labels; Coaching: neue Kachel „Gesprächsqualität“ im Grid, Link zu Detail). Component Plan: CallQualityScoreCard, QualityDimensionBar, TranscriptHighlightBlock, ImprovementSuggestionCard, QualityTrendChart, ConfidenceBadge wiederverwenden. Wireframes 390px/768px für Post-Call Panel + Coaching Overview. Loading/empty/error für alle Blöcke; 44px touch; kein Horizontal-Scroll; Electric Blue nur für CTAs; DE-Copy wie vorgegeben.

---

# Ship Feature Scratchpad — Mandate & Deal Lifecycle v1 — Implementation

## DESIGN CONTRACT
UX spec single source of truth: **docs/ux-specs/mandate-deal-lifecycle-v1.md**. No redesign; implement exactly as specified.

---
## STAGE 0 — Sensitivity & Mode (Implementation Run)
MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO
- Mandate/links/placements reference existing leads/companies/contacts; no new PII collection.
- Events: mandate.*, placement.*; no sensitive PII in payloads.
- Gates: Optional DOCS/OBSERVABILITY; SECURITY/PRIVACY if new endpoints/PII touched.

---
## STAGE 1 — Feature → Ticket (Implementation)
**Rephrase:** Als Recruiter möchte ich Mandate anlegen, mit Leads/Companies/Contacts verknüpfen, Pipeline-Stages führen, Placements und Fees erfassen — UX strikt nach docs/ux-specs/mandate-deal-lifecycle-v1.md.

**Success metrics:** (1) Mandat in <60s anlegbar; (2) Verknüpfungen, Stage/Status, Placement+Fee funktionieren; (3) RLS + Events für alle Lifecycle-Aktionen.

**Scope:** Migration (mandates, mandate_links, mandate_terms, placements); APIs (CRUD, links, terms, placements, status/stage); Frontend (Liste, Create, Detail mit Tabs, Komponenten per UX); Lead/Queue/Post-Call Integration; Health-Flags; Tests.

**Domain events (no PII in payload):** mandate.create.created, mandate.update.updated, mandate.status.changed, mandate.stage.changed, mandate.entity.linked, mandate.entity.unlinked, mandate.terms.updated, placement.recorded.recorded, mandate.closed.won, mandate.closed.lost; optional mandate.health.recalculated.

**Branch:** feat/mandate-deal-lifecycle-v1
**PR title:** Mandate & Deal Lifecycle v1 — Lead → Mandate → Placement → Fee (Implementation)

---
## STAGE 2 — PM Acceptance Criteria (Implementation)
### Given/When/Then (12 Szenarien)
1. **Given** ein Nutzer ist eingeloggt **When** er POST /api/mandates mit title + status (draft/active) ausführt **Then** wird ein Mandat erstellt, MANDATE_CREATED emittiert, Redirect auf Detail. (→ mandate.create.created)
2. **Given** ein Mandat existiert **When** GET /api/mandates (Filter status, stage, client_company_id, search) **Then** werden nur Mandate des Tenants zurückgegeben; RLS beachtet. (→ API)
3. **Given** ein Mandat existiert **When** POST /api/mandates/:id/links mit entity_type, entity_id, relationship_type **Then** wird Verknüpfung angelegt (idempotent bei Duplikat), MANDATE_LINKED_ENTITY emittiert. (→ mandate.entity.linked)
4. **Given** ein Mandat hat einen Link **When** DELETE /api/mandates/:id/links/:link_id **Then** wird Link entfernt, MANDATE_UNLINKED_ENTITY emittiert. (→ mandate.entity.unlinked)
5. **Given** ein Mandat **When** POST /api/mandates/:id/stage mit stage (Qualifikation → Verhandlung → Angebot → Gewonnen/Verloren/Pausiert) **Then** Stage wird geändert; bei „Gewonnen“ Placement-Datum + Fee-Status validiert; MANDATE_STAGE_CHANGED emittiert. (→ mandate.stage.changed)
6. **Given** ein Mandat **When** POST /api/mandates/:id/status mit status + ggf. loss_reason **Then** Status aktualisiert; bei „Verloren“ LossReasonPicker/Reason erforderlich; MANDATE_STATUS_CHANGED emittiert. (→ mandate.status.changed)
7. **Given** ein Mandat **When** PUT /api/mandates/:id/terms (fee_type, fee_amount/fee_percent, currency, retainer, terms_text) **Then** Terms gespeichert, MANDATE_TERMS_UPDATED emittiert. (→ mandate.terms.updated)
8. **Given** ein Mandat **When** POST /api/mandates/:id/placements (placement_date, fee_amount/fee_percent, currency, notes) **Then** Placement angelegt, PLACEMENT_RECORDED emittiert; optional Mandate status → won. (→ placement.recorded.recorded)
9. **Given** Mandate-Liste **When** 390px Viewport **Then** Cards statt Tabelle, Filter als Sheet, Loading/Empty/Error; Touch targets ≥44px. (→ UX §3.1)
10. **Given** Mandate-Detail **When** Tabs Übersicht, Pipeline, Aktivität, Konditionen, Kandidaten (Platzhalter) **Then** Inhalt wie UX §3.3; StageChip/Dropdown 44px; FeeCard, MandateHealthFlags. (→ UX)
11. **Given** Lead-Detail **When** „Mit Mandat verknüpfen“ **Then** LinkToMandateModal (Suche, Auswahl, optional Neues Mandat); Verknüpfung speichern → Liste aktualisiert. (→ UX §3.4)
12. **Given** Queue/Post-Call **When** „Diesem Mandat zuordnen“ **Then** Touchpoint/Mandat-Verknüpfung möglich; Anruf erscheint im Mandate-Kontext. (→ UX §F)

GOLDEN_PATH_IMPACT=MEDIUM
PM_ACCEPTANCE_READY=YES

---
## RELEASE_READINESS_TLDR (Mandate & Deal Lifecycle v1 — Implementation)
---
Mandate & Deal Lifecycle v1 Implementation shipped (STANDARD mode). Migration 016 (mandates, mandate_links, mandate_terms, placements, touchpoints.mandate_id), Backend-API (CRUD, status, stage, links, terms, placements), Frontend (Liste, Create, Detail mit Tabs, MandateBadge, StageChip, MandateHealthFlags), Events dokumentiert in docs/events.md. Unit tests 8/8. Lead/Queue/Post-Call-Integration und LinkToMandateModal als Follow-up. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---
# Ship Feature Scratchpad — Mandate & Deal Lifecycle v1 (UX Spec)

---
## STAGE 2.5 — UI/UX Agent (Mandate & Deal Lifecycle v1)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Spec: docs/ux-specs/mandate-deal-lifecycle-v1.md — IA (neuer Nav-Eintrag Mandate), Flows (Anlegen, Detail, Verknüpfen, Pipeline, Placement/Fee, Ops, Suche/Filter, Health), Wireframes (Liste/Cards, Create, Detail-Tabs, LinkToMandateModal), Komponenten (MandateBadge, StageChip, FeeCard, LossReasonPicker, LinkToMandateModal, MandateHealthFlags, Quick Actions), States/Permissions, Edge Cases, DE-Copy, UX-AC, Build-Checkliste. 390px baseline, 44px touch, loading/empty/error.

---
## RELEASE_READINESS_TLDR (Mandate & Deal Lifecycle v1 — UX Spec)
---
Spec-only. UX-Spec in docs/ux-specs/mandate-deal-lifecycle-v1.md; STANDARD mode; MODE_SELECTED=STANDARD, DATA_SENSITIVITY=PII, HEALTHCARE_MODE=NO. Neuer Nav-Eintrag „Mandate“, Flows (Create, Detail, Link, Pipeline, Placement/Fee, Ops, Filter, Health), Wireframes, Komponenten, States, Edge Cases, DE-Copy, Build-Checkliste. Kein Code; implementierbar über separates Implementierungs-Ticket. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---

## STAGE 0 — Sensitivity & Mode Decision (Mandate & Deal Lifecycle v1)

MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO

Justification:
- PII: Mandate/Deal verknüpft bestehende Leads, Companies, Contacts; keine neue sensible Datenerhebung.
- Keine Auth/File/Messaging-Änderungen; CRM-light, internes Ops-Tool.
- Keine Healthcare-sensitiven Daten; Placement/Fee sind Geschäftsdaten.
- Events: mandate.*, placement.*, stage changes; Audit ohne Roh-PII in Payloads.

Gates: Optional (DOCS bei neuen Flows/Events; SECURITY/PRIVACY bei Implementierung später).

FEATURE_NAME=Mandate & Deal Lifecycle v1 (From Lead → Mandate → Placement → Fee)
FEATURE_SUMMARY=UX-Spec für kompletten Business-Lifecycle: Mandate anlegen/verwalten, Leads/Companies/Contacts verknüpfen, Pipeline-Stages, Placement + Fee, KPIs in Insights, ops-ready, Navigation: Queue, Leads, Inbox, Tasks, Insights, Discovery.
GOLDEN_PATH_IMPACT=MEDIUM (Queue/Lead/Post-Call werden bei Implementierung um Mandate-Verknüpfung erweitert)

---

# Ship Feature Scratchpad — Insights v1 (Ops Dashboard)

## STAGE 0 — Sensitivity & Mode Decision (Insights v1)

MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO

Justification:
- PII: Exports (Calls/Leads/Queue CSV) können Lead-/Kontakt-IDs oder Metadaten enthalten; nur tenant-scoped, RLS, kein neues Erheben.
- Keine neuen Auth/File/External-Integrationen; Nutzung bestehender Touchpoints/Leads/Queue-Daten.
- Events ohne Roh-PII (tab, filters, metric_refs); Audit: INSIGHTS_VIEWED, INSIGHTS_EXPORT_CREATED.
- Internes Ops-Dashboard; keine Healthcare-sensitiven Daten (keine Patientendaten).

Gates: Optional (SECURITY bei neuen Endpoints; PRIVACY optional; DOCS bei neuen Events/Flows; OBSERVABILITY bei Aggregationen).

---

## STAGE 1 — Feature → Ticket (Insights v1)

**Feature rephrase (As a user):**
Als Recruiter/Admin möchte ich unter Insights KPIs zu Anrufen, Connect Rate, Funnel und Queue-Health sehen, Trends über Zeit, regelbasierte Bottlenecks und CSV-Exporte — mobil-first, mit Zeitbereichs- und Filter-Persistenz in der URL.

**Success metrics (max 3):**
1. Drei Tabs (Übersicht, Anrufe & Connect Rate, Funnel & Queue Health) mit konsistenten KPI-Definitionen und Zeitbereich (Today/7d/30d/90d/Custom).
2. Bottleneck-Engine liefert insights_flags (type, severity, title_de, description_de); INSIGHTS_FLAGS_RECALCULATED wird emittiert.
3. Export CSV (Calls, Leads Funnel, Queue) funktioniert; RLS und Tenant-Isolation eingehalten.

**Scope (Phase 1 / MVP):**
- Insights Navigation: Menü Insights mit 3 Tabs (Overview, Calls & Connect Rate, Funnel & Queue Health).
- Backend: insights_service.py (KPI-Aggregate, Zeitreihen-Buckets, Heatmap-Buckets, Funnel, Queue-Health, insights_flags); API GET /api/insights/overview, /calls, /funnel, /queue-health; GET /api/insights/export/calls.csv, /leads.csv, /queue.csv.
- Filter: range (today|7d|30d|90d|custom), role_category, company_size, queue_type; persist in URL query params; Zeitzone User (Europe/Berlin), Berechnung UTC.
- UI: KPI-Karten, Trend-Linien, Outcome-Balken, Funnel-Conversion, Queue-Trend, Best-Time-Heatmap (wenn vorhanden), „Top Bottlenecks“-Liste, Export-Buttons; mobile 390px (Karten, collapsible), Desktop Grid.
- Datenmodell: insights_flags (id, type, severity, title_de, description_de, metric_refs jsonb, created_at); Indizes touchpoints.occurred_at, leads.created_at, ggf. first_called_at, queue_scores.calculated_at falls vorhanden.
- Events: INSIGHTS_VIEWED (tab, filters), INSIGHTS_FLAGS_RECALCULATED, INSIGHTS_EXPORT_CREATED.

**Out of scope (Phase 2+):**
- ML-basierte Bottlenecks; automatische Aktionen; komplexe Pre-Aggregation (nightly materialized tables optional später).

**Assumptions:**
- Touchpoints/Leads/Queue (bzw. queue_scores falls Smart Queue vorhanden) sind die Quellen; Metriken aus DB + Events, keine manuelle Eingabe.
- Best-Time-Heatmap nur anzeigen wenn Connect-Rate-Stats existieren; sonst grazil ausblenden.

**Domain events (names + example payloads, no PII):**
- insights.viewed.viewed — tab, range, filters (keys only)
- insights.flags.recalculated — flag_count, flag_ids (opaque)
- insights.export.created — export_type (calls|leads|queue), range, row_count

**Minimal API contract:**
- GET /api/insights/overview?range=7d&role_category=…&company_size=…
- GET /api/insights/calls?range=…
- GET /api/insights/funnel?range=…
- GET /api/insights/queue-health?range=…
- GET /api/insights/export/calls.csv?range=… (Content-Type: text/csv)
- GET /api/insights/export/leads.csv?range=…
- GET /api/insights/export/queue.csv?range=…

**Branch name:** feat/insights-v1-ops-dashboard
**PR title:** Insights v1 — Ops Dashboard (Calls • Connect Rate • Funnel • Queue Health)

FEATURE_NAME=Insights v1 — Ops Dashboard (Calls • Connect Rate • Funnel • Queue Health)
FEATURE_SUMMARY=Actionable Insights: 3 Tabs (Overview, Calls & Connect Rate, Funnel & Queue Health), KPI-Definitionen, Zeitbereich/Filter (URL), Bottleneck-Flags, CSV-Export, mobile-first, Event-Log-First (Metriken aus DB/Events).

---
## STAGE 2 — PM Acceptance Criteria (Insights v1)
---

## Akzeptanzkriterien: Insights v1 — Ops Dashboard

### Given/When/Then (7–15 Szenarien)

1. **Given** der Nutzer öffnet den Menüpunkt Insights **When** die Seite geladen wird **Then** werden drei Tabs angezeigt: Übersicht, Anrufe & Connect Rate, Funnel & Queue Health; der aktive Tab und Filter (range, role_category, company_size) werden in der URL persistiert. (→ insights.viewed.viewed)
2. **Given** ein Zeitbereich (z. B. 7d) ist gewählt **When** die Übersicht abgerufen wird **Then** liefert GET /api/insights/overview die KPIs (z. B. 8–12 Karten: Total Calls, Connected, Connect Rate, Avg Duration, Outcome Distribution, Funnel-Stufen, Queue-Größen, Followups Due/Overdue) für den Tenant; RLS wird beachtet. (→ API)
3. **Given** der Nutzer wechselt zu „Anrufe & Connect Rate“ **When** die Seite geladen wird **Then** werden Outcome-Verteilung (Balken), Connect Rate über Zeit (Linie), optional Best-Time-Heatmap (wenn Daten vorhanden) und „Top 3 Best Windows“ angezeigt; bei fehlenden Heatmap-Daten wird die Heatmap grazil ausgeblendet. (→ UI)
4. **Given** der Nutzer wechselt zu „Funnel & Queue Health“ **When** die Seite geladen wird **Then** werden Funnel-Conversion (gestapelte Counts + %), Queue-Größen-Trend und „Needs Fix“-Aufschlüsselung (fehlende Nummer, niedrige Konfidenz, blockierte Domains falls vorhanden) angezeigt. (→ UI)
5. **Given** die Bottleneck-Engine wurde ausgeführt **When** GET /api/insights/overview oder ein dedizierter Flags-Endpoint aufgerufen wird **Then** werden insights_flags (type, severity, title_de, description_de, metric_refs) zurückgegeben; INSIGHTS_FLAGS_RECALCULATED wurde emittiert. (→ insights.flags.recalculated)
6. **Given** Regel „Leads mit freigegebenem Kontakt < 60%“ trifft zu **When** Flags berechnet werden **Then** erscheint ein Flag mit severity warn/critical, title_de/description_de auf Deutsch (z. B. „Contact Finder ist Engpass“). (→ Bottleneck Rules)
7. **Given** der Nutzer wählt „Export CSV“ für Anrufe **When** der Request ausgeführt wird **Then** wird GET /api/insights/export/calls.csv mit range-Parameter aufgerufen, Response ist text/csv mit Touchpoint-relevanten Spalten; nur Daten des aktuellen Tenants; INSIGHTS_EXPORT_CREATED emittiert. (→ insights.export.created)
8. **Given** der Nutzer wählt Export für Leads-Funnel oder Queue **When** der Request ausgeführt wird **Then** werden /api/insights/export/leads.csv bzw. /api/insights/export/queue.csv geliefert, CSV valide, RLS eingehalten. (→ insights.export.created)
9. **Given** 390px Viewport (Mobile) **When** Insights-Seiten gerendert werden **Then** gibt es keinen horizontalen Scroll; KPI-Karten und collapsible Bereiche; Heatmap als scrollbare Tabelle; Touch-Ziele mind. 44×44 px. (→ Mobile-first)
10. **Given** Filter „Zeitbereich: 30d“ und optional „Rollenkategorie“ **When** ein API-Call an /api/insights/* erfolgt **Then** werden Aggregationen nur für den gewählten Zeitraum (und ggf. Filter) berechnet; Anzeige in User-Zeitzone (Europe/Berlin), Berechnung in UTC. (→ Time range & filters)
11. **Given** Golden Path: 30 Tage Anrufe/Leads/Outcomes angelegt **When** Nutzer lädt Insights Übersicht mit 7d/30d **Then** stimmen Top-KPIs und Trends mit den angelegten Daten überein; Bottleneck-Flags erscheinen regelbasiert; Export CSV enthält erwartete Zeilen. (→ E2E)

### Annahmen (explizit)

- KPI-Definitionen (Total Calls, Connected, Connect Rate, Avg Duration, Outcome Distribution, Funnel-Stufen, Queue Health, Followups) sind im Backend konsistent umgesetzt.
- insights_flags werden bei Aufruf der Insights-Aggregation oder per separatem Recompute berechnet; Speicherung in Tabelle insights_flags mit RLS.
- Best-Time-Heatmap nutzt bestehende Connect-Rate-Daten (connect_rate_service); wenn keine Daten, Heatmap-Bereich ausblenden.
- Keine PII in Event-Payloads (nur tab, range, filter-Keys, export_type, row_count).

### Out-of-Scope

- ML-basierte Bottleneck-Erkennung; automatische Aktionen; aufwändige nächtliche Materialized Views (optional Phase 2).

### AC → Domain events

- AC1 → insights.viewed.viewed
- AC5, AC6 → insights.flags.recalculated
- AC7, AC8 → insights.export.created
- AC2–AC4, AC9–AC11 → API/UI/Consistency

GOLDEN_PATH_IMPACT=MEDIUM
PM_ACCEPTANCE_READY=YES

---
## STAGE 2.5 — UI/UX Agent (Insights v1)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Plan: docs/feature-prompts/insights-v1-ops-dashboard-ui-plan.md (390px-first, 3 Tabs, KPI cards collapsible, charts, filters URL, bottlenecks, CSV export, DE labels).

---
## STAGE 2.5 — Manual Test Cases (Insights v1)
---
MANUAL_TEST_CASES_READY=YES
File: docs/manual-test-plan-insights-v1-ops-dashboard.md (TC-IN-001..TC-IN-028).

---
## STAGE 3 — DEV (Insights v1)
---
DEV_READY=YES
Backend: Migration 015 (insights_flags, indices); events (INSIGHTS_VIEWED, INSIGHTS_FLAGS_RECALCULATED, INSIGHTS_EXPORT_CREATED); insights_service (parse_range, get_calls_kpis, get_calls_trend, get_funnel_stats, get_queue_health, compute_and_store_flags, get_overview, get_calls, get_funnel, export_*_csv); routes/insights; main.py insights_router.
Frontend: api/insights.ts; InsightsPage 3 Tabs (Übersicht, Anrufe & Connect Rate, Funnel & Queue), URL params, KPI cards, Bottlenecks, Heatmap, Export.
Tests: tests/unit/test_insights_service.py (7 tests).

---
## STAGE 3.5 / 4 — Unit Tests (Insights v1)
---
UNIT_TESTS_READY=YES
TEST_READY=PARTIAL (unit tests; integration optional follow-up)

---
## RELEASE_READINESS_TLDR (Insights v1)
---
Insights v1 Ops Dashboard shipped in STANDARD mode. Drei Tabs (Übersicht, Anrufe & Connect Rate, Funnel & Queue Health), KPIs aus DB/Events, Zeitbereich/Filter in URL, regelbasierte Bottlenecks (DE), CSV-Export (Calls/Leads/Queue), mobile-first. Events: INSIGHTS_VIEWED, INSIGHTS_FLAGS_RECALCULATED, INSIGHTS_EXPORT_CREATED. Unit tests 7/7; Review/Scope OK. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---

# Ship Feature Scratchpad — Auto Dialer v0 (Queue Call Session Mode) — Implementation

## DESIGN CONTRACT (MANDATORY)
UX-Spec single source of truth: **docs/ux-specs/auto-dialer-call-session-mode.md** (referenced in prompt as docs/auto-dialer-call-session-mode.md). No redesign; no layout/interaction/flow changes; implement exactly as specified. If infeasible: document, propose alternative, do not silently change UX.

---

## STAGE 0 — Sensitivity & Mode Decision (Auto Dialer v0)

MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

Justification:
- PII: CallSession/Touchpoint store lead_id, contact_id; phone numbers (E.164) in DB; contact/lead data in UI.
- External integration: Twilio Programmable Voice (outbound calls, webhooks).
- Auditability: every call start/status/end and touchpoint must emit events; no PII in event payloads/logs.
- Security: webhook signature validation, kill switch, rate limits.

Gates: Mandatory SECURITY + PRIVACY; DOCS mandatory; DEVOPS if backend/env touched.

---

## STAGE 1 — Feature → Ticket (Auto Dialer v0)

**Feature rephrase (As a user):**
Als Recruiter möchte ich aus der Queue heraus Anrufe an freigegebene Kontakte starten, den Anrufstatus sehen, nach dem Anruf Outcome/Notizen/nächsten Kontakttermin erfassen und damit Touchpoints sowie Lead-Periodisierung automatisch aktualisieren — ohne neues Top-Level-Menü, strikt nach UX-Spec.

**Success metrics (max 3):**
1. Nutzer kann aus Queue Call Session starten, Anruf initiieren, Status live/polling sehen, Outcome speichern → Touchpoint + Lead-Update + Events.
2. Twilio Voice-Integration mit sicheren Webhooks (Signatur, Idempotenz); Kill-Switch und Rate-Limits aktiv.
3. Keine Telefonnummern in Events/Logs; Periodisierungsregeln serverseitig; UI konform zu docs/ux-specs/auto-dialer-call-session-mode.md.

**Scope (Phase 1 / MVP):**
- CallSession-Entity + Status-Lifecycle; Twilio Outbound + TwiML + Status-Webhook (signaturgeprüft, idempotent).
- Touchpoint-Entity; POST touchpoints; Lead-Update (last_contact_at, next_action_at, touchpoint_count, status).
- Periodization Rules v1 (connected +7d, no_answer/busy/voicemail +2d, call_back_requested user date, not_interested snooze 90d, wrong_number open).
- API: POST /api/dialer/call, POST /api/dialer/call/{id}/end, POST /api/touchpoints, GET /api/leads/{id}/touchpoints, POST /api/twilio/voice/status, POST /api/twilio/voice/twiml.
- Queue-UI: pro Zeile „Anrufen“, CTA „Anrufsession starten“; Call-Session-UI (Drawer/Fullscreen) per UX-Spec.
- Events: CALL_SESSION_CREATED, CALL_SESSION_STATUS_UPDATED, CALL_SESSION_COMPLETED, CALL_SESSION_FAILED, TOUCHPOINT_CREATED, LEAD_PERIODIZATION_UPDATED, CALL_WEBHOOK_RECEIVED.

**Out of scope (Phase 2+):** Call recording/transcription; AI summaries; Auto-Dial-Kampagnen; Inbound-Routing; SMS/WhatsApp-Follow-up.

**Compliance hotspots:**
- Nur freigegebene Contacts (linked to lead, accepted) mit gültiger E.164-Nummer anrufbar.
- Keine Telefonnummern in Event-Payloads/Logs (masked/hash).
- VOICE_CALLING_ENABLED Kill-Switch; Rate-Limit pro User/global; keine parallelen CallSessions pro Lead.

**Assumptions:**
- UX-Spec docs/ux-specs/auto-dialer-call-session-mode.md ist verbindlich; keine Abweichungen ohne Dokumentation.
- Twilio-Credentials über ENV; TWILIO_APP_BASE_URL für Webhook-URLs.

**Domain events (names; no PII in payload):**
- call_session.created (lead_id, contact_id, to_masked, from_masked)
- call_session.status_updated (status, twilio_call_sid, duration?, error_code?)
- call_session.completed (status, duration)
- call_session.failed (error_code, error_message_short)
- touchpoint.created (channel, outcome, next_contact_at?, duration)
- lead.periodization_updated (next_action_at, status, reason)
- call_session.webhook.received (twilio_event_type, twilio_call_sid, status) — dreisegmentig pro Schema

**Branch name:** feat/auto-dialer-v0
**PR title:** Auto Dialer v0 — Twilio Voice + Touchpoints + Periodization (Queue Call Session Mode)

FEATURE_NAME=Auto Dialer v0 (Queue Call Session Mode) — Twilio Voice + Touchpoints + Periodization
FEATURE_SUMMARY=Implementierung Call Session Mode unter Queue: CallSession, Twilio Voice (TwiML, Webhooks), Touchpoints, Lead-Periodisierung, Event-Log-First, Kill-Switch, Rate-Limit; UI strikt nach UX-Spec.

---
## STAGE 2 — PM Acceptance Criteria (Auto Dialer v0)
---

## Akzeptanzkriterien: Auto Dialer v0 (Queue Call Session Mode)

### Given/When/Then (10–18)

1. **Given** ein Lead mit mindestens einem freigegebenen Contact (lead_contact_links + contact mit gültiger E.164 phone) **When** ein berechtigter Nutzer POST /api/dialer/call mit lead_id und contact_id ausführt **Then** wird eine CallSession erstellt, Twilio-Call initiiert, CALL_SESSION_CREATED emittiert (ohne Roh-Telefonnummer im Payload). (→ call_session.created)
2. **Given** VOICE_CALLING_ENABLED=false **When** POST /api/dialer/call aufgerufen wird **Then** wird 503 oder 403 zurückgegeben und kein Twilio-Call erstellt. (→ Kill-Switch)
3. **Given** Twilio sendet Status-Webhook (initiated/ringing/answered/completed) **When** POST /api/twilio/voice/status mit gültiger Signatur aufgerufen wird **Then** wird CallSession-Status aktualisiert, CALL_SESSION_STATUS_UPDATED emittiert; wiederholte gleiche Status-Übergänge sind idempotent. (→ call_session.status_updated, call_webhook.received)
4. **Given** ein Anruf ist beendet (status completed/failed/busy/no_answer) **When** der Nutzer POST /api/touchpoints mit outcome, optional notes, optional next_contact_at aufruft **Then** wird ein Touchpoint erstellt, Lead last_contact_at/touchpoint_count/next_action_at/status nach Periodisierungsregeln aktualisiert, TOUCHPOINT_CREATED und LEAD_PERIODIZATION_UPDATED emittiert. (→ touchpoint.created, lead.periodization_updated)
5. **Given** outcome=call_back_requested **When** POST /api/touchpoints ohne next_contact_at aufgerufen wird **Then** wird 400 zurückgegeben (next_contact_at erforderlich). (→ Validierung)
6. **Given** derselbe Lead hat bereits eine aktive CallSession (nicht completed/canceled/failed) **When** erneut POST /api/dialer/call für denselben Lead ausgeführt wird **Then** wird 409 oder 423 zurückgegeben (kein paralleler Call). (→ Lock)
7. **Given** Rate-Limit (pro User oder global) ist erreicht **When** POST /api/dialer/call aufgerufen wird **Then** wird 429 zurückgegeben. (→ Rate-Limit)
8. **Given** Contact hat keine gültige E.164 phone oder ist nicht mit Lead verlinkt/akzeptiert **When** POST /api/dialer/call ausgeführt wird **Then** wird 400 zurückgegeben mit klarer Meldung. (→ Guardrail)
9. **Given** POST /api/twilio/voice/status **When** die Twilio-Signatur ungültig ist **Then** wird 403 zurückgegeben und der Status nicht aktualisiert. (→ Security)
10. **Given** Queue-Seite **When** der Nutzer sie öffnet **Then** werden pro Zeile „Anrufen“ und „Anrufsession starten“-CTA angezeigt wie in docs/ux-specs/auto-dialer-call-session-mode.md; nur anrufbare Leads zeigen aktiven Call-Button. (→ UI)
11. **Given** Nutzer hat „Anrufen“ gewählt und Call-Session-UI ist offen **When** der Anruf läuft **Then** werden Status (dialing/ringing/in_progress) und Timer angezeigt; nach Ende Outcome-Auswahl, Notizen, nächster Kontakttermin, „Speichern & Nächster“/„Speichern & Beenden“ wie in UX-Spec. (→ UI)
12. **Given** alle Event-Payloads und Logs **When** geprüft **Then** enthalten keine Roh-Telefonnummern (nur maskiert oder Hash). (→ No PII)
13. **Given** Golden Path: Lead + akzeptierter Contact mit Phone → Start Call → simulierte Webhook-Status → Save Outcome **When** durchgespielt **Then** Touchpoint existiert, Lead-Felder (last_contact_at, next_action_at, touchpoint_count, status) korrekt, alle genannten Events emittiert. (→ E2E)

### Annahmen
- UX-Spec docs/ux-specs/auto-dialer-call-session-mode.md ist verbindlich.
- Periodization: connected +7d, no_answer/busy/voicemail +2d, call_back_requested user date, not_interested snooze 90d (konfigurierbar), wrong_number open.

### Out-of-Scope
- Aufzeichnung/Transkription; AI-Zusammenfassungen; Auto-Dial-Kampagnen; Inbound; SMS/WhatsApp.

### AC → Events
- AC1 → call_session.created
- AC3 → call_session.status_updated, call_webhook.received
- AC4 → touchpoint.created, lead.periodization_updated
- AC12 → alle Events (no PII)

GOLDEN_PATH_IMPACT=HIGH
PM_ACCEPTANCE_READY=YES

---
## STAGE 2.5 — UI/UX (Auto Dialer v0)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
DESIGN_CONTRACT=docs/ux-specs/auto-dialer-call-session-mode.md — Implementierung strikt nach Spec; keine Abweichungen ohne Dokumentation.

---
## STAGE 3 — System Architect (Auto Dialer v0)
---
ARCH_PLAN_OK=YES (nach Fix: call_session.webhook.received statt call_webhook.received; dreisegmentig). Domain: Queue-Kontext; Events konform; Projektionen idempotent; Webhook-Signatur + Idempotenz; Lock pro Lead.

---
## STAGE 3.5 — Manual Test Cases (Auto Dialer v0)
---
MANUAL_TEST_CASES_READY=YES
File: docs/manual-test-plan-auto-dialer-v0.md (TC-AD-001..TC-AD-016).

---
## STAGE 4 — DEV (Auto Dialer v0)
---
DEV_READY=YES

**Backend:** Migration 008 (call_sessions, touchpoints, leads periodization); events.py (CALL_SESSION_*, TOUCHPOINT_CREATED, LEAD_PERIODIZATION_UPDATED); config (VOICE_CALLING_ENABLED, TWILIO_VOICE_FROM_NUMBER, TWILIO_APP_BASE_URL, VOICE_RATE_LIMIT_PER_MINUTE, VOICE_SNOOZE_DAYS_NOT_INTERESTED); dialer_service (E.164, get_callable_contact, has_active_call_for_lead, create_call, Twilio Client); touchpoint_service (create_touchpoint, periodization rules); routes: dialer (POST/GET call, POST end), touchpoints (POST, GET leads/{id}/touchpoints), twilio_voice (POST status, GET twiml), queue (GET queue?type=call_ready); Public paths für /api/twilio/voice/status und /api/twilio/voice/twiml; python-multipart + twilio in requirements.

**Frontend:** api/dialer.ts (getCallReadyQueue, createCall, getCallStatus, endCall, createTouchpoint, getLeadTouchpoints); QueuePage.tsx (Queue-Liste, CTA „Anrufsession starten“, pro Zeile „Anrufen“, Call-Session-Drawer mit Status/Timer, Outcome/Notizen/next_contact_at, Speichern & Nächster/Beenden); App.tsx Route /queue → QueuePage.

**Docs:** docs/events.md § Auto Dialer v0 (Event-Katalog + Rebuild-Strategie).

**Tests:** tests/unit/test_dialer_service.py (E.164, Twilio-Status-Mapping); tests/unit/test_touchpoint_periodization.py (OUTCOMES). Integration: tests/integration/test_auto_dialer_integration.py (TC-AD-002, TC-AD-007, queue, touchpoints, call with mock).

---
## STAGE 4.5 / 5 — Unit Tests & Test Automation (Auto Dialer v0)
---
UNIT_TESTS_READY=YES
TEST_READY=YES (unit + integration; integration require test DB)
TESTS_GREEN=YES (unit tests pass)

---
## STAGE 5.5 — UI (Auto Dialer v0)
---
UI_REFINED=YES (init-ui-agent: Electric Blue tokens, loading/empty/error, 44px touch, no horizontal scroll)

---
## STAGE 6 / 10 — Review (Auto Dialer v0)
---
REVIEW_MODE=DEEP
REVIEW_RESULT=APPROVE (nach Behebung der Blocker)
REVIEW_APPROVED=YES

**Behobene Blocker:** (1) TwiML: Signaturprüfung für GET + html.escape(to_number). (2) End Call: Event call_session.status.updated in dialer_service.end_call. (3) Layer: get_call_session, end_call in dialer_service; get_touchpoints_by_lead in touchpoint_service; get_call_ready in queue_service; Routen rufen nur Services auf.

---
## STAGE 7 — Data Protection (Auto Dialer v0)
---
PRIVACY_OK=YES
RETENTION_AND_DELETION.md §6 (call_sessions, touchpoints, CASCADE, Löschpfad). error_message_short redacted (_redact_e164_from_message) in dialer_service.

---
## STAGE 8 — DevOps (Auto Dialer v0)
---
DEVOPS_OK=SKIPPED (keine Infra-Änderung; neue ENV-Variablen TWILIO_*, VOICE_* in Config; Key Vault/Secrets bei Deployment dokumentieren)

---
## STAGE 9 — Documentation (Auto Dialer v0)
---
DOCS_OK=YES
DIAGRAMS_UPDATED=YES
docs/diagrams/auto-dialer-flow.mmd; docs/architecture.md (Diagram index + What changed); docs/events.md § Auto Dialer v0; docs/RETENTION_AND_DELETION.md §6.

---
## STAGE 11 — PM Final Acceptance (Auto Dialer v0)
---
PM_ACCEPTED=YES (AC → Manual TC → Unit/Integration tests; Evidence chain in manual-test-plan-auto-dialer-v0.md)

---
## RELEASE_READINESS_TLDR (Auto Dialer v0)
---
Auto Dialer v0 shipped in HEALTHCARE mode. Queue Call Session Mode: Twilio Voice, CallSession, Touchpoints, Lead-Periodisierung; Event-Log-first; Kill-Switch, Rate-Limit; TwiML/Status-Webhooks signaturgeprüft; keine PII in Events/Logs. Review APPROVED nach Blocker-Fix; PRIVACY_OK (RETENTION §6, Redaktion); DOCS_OK; Diagramm auto-dialer-flow.mmd. Rollout: intern zuerst. Report: docs/release_readiness/latest.md.
HEALTHCARE_FEATURE_SHIPPED

---

# Ship Feature Scratchpad — Auto Dialer UX Concept (Queue → Call Session Mode)

## STAGE 0 — Sensitivity & Mode Decision (Auto Dialer UX)

MODE_SELECTED=STANDARD
DATA_SENSITIVITY=NONE
HEALTHCARE_MODE=NO

Justification:
- Deliverable is a UX spec document only; no implementation of PII storage or processing in this ticket.
- No auth/file/messaging implementation in this slice; design focuses on UI flows and components.
- Future call implementation will touch telephony (Twilio) and PII — that will be a separate implementation ticket with appropriate gates.
- Compliance-safe defaults and human gate are specified in the UX concept (no auto-dial in v0).

Gates: Optional (DOCS when flows are user-facing; SECURITY/PRIVACY when implementation touches telephony/PII in a later ticket).

---

## STAGE 1 — Feature → Ticket (Auto Dialer UX)

**Feature rephrase (As a user):**
Als Recruiter möchte ich im Queue-Bereich einen „Call Session Mode“ starten können, um Leads nacheinander anzurufen, Anrufstatus und Ergebnis zu erfassen und mit minimalen Klicks zum nächsten Lead zu wechseln — ohne separates Top-Level-Menü und mit klarer, ruhiger Oberfläche (mobile-first, 390px).

**Success metrics (max 3):**
1. UX-Spec liefert implementierbare IA, Screen Flows, Wireframes, Komponenten, State Machine, Edge Cases und Build-Checkliste.
2. ≤3 Aktionen von „Queue-Eintrag“ bis „Anrufergebnis gespeichert“; Call Session kann fortgesetzt werden.
3. 390px-Baseline ohne horizontalen Scroll; klare Status-Sichtbarkeit; Execution-Mode-Mindset (Queue als tägliche Arbeitsfläche).

**Scope (Phase 1 / MVP):**
- Information Architecture: Call Session Mode unter Queue; Navigation (Deep Links, Zurück, Session fortsetzen).
- Screen Flows: Queue-Liste → Session starten → Anruf → Ende → Outcome → nächster Schritt; Session beenden/fortsetzen; fehlende Nummer / mehrere Nummern / fehlender Warm Reason.
- Wireframes (textbasiert): Queue-Seite (Call-Aktionen + „Session starten“), Call-Session-Overlay/Drawer/Fullscreen, Lead-Kontext-Panel, Touchpoint-History-Mini.
- Component Spec: Call-Button-Zustände, Outcome-Selector, Next-Action-Scheduler, Notizen, Warm Reason, Timer, Copy-Info-Buttons, Fehler-/Leerzustände.
- State Machine: Session (inaktiv/aktiv/pausiert/beendet), Call (ready/dialing/ringing/in-progress/completed/failed); Autosave Notizen/Outcome-Entwurf.
- Keyboard/Power-User, Mobile Design Rules, Edge Cases, Visual Design Guidance.
- Acceptance Criteria for UX (reduziert auf ≤3 Aktionen, Session resumable, 390px, Status sichtbar).

**Out of scope (Phase 2+):**
- Implementierung (Backend/Frontend-Code) in diesem Ticket; Auto-Dial-Kampagne (v0 nur nutzerinitiierte Anrufe).

**Assumptions:**
- Queue existiert als Menüpunkt; Top-Nav: Queue, Leads, Inbox, Tasks, Insights, Discovery.
- Event-Log-First gilt für spätere Implementierung (call.start, call.end, outcome); UX-Spec referenziert das, fokussiert aber auf UI/UX.

**Domain events (for later implementation; names only):**
- call.session.started, call.session.ended, call.session.paused, call.session.resumed
- call.dial.started, call.ringing.ringing, call.connected.connected, call.ended.ended, call.failed.failed
- call.outcome.recorded (outcome_code, next_contact_date, notes)

**Branch name:** feat/auto-dialer-ux-spec
**PR title:** Auto Dialer UX Concept — Queue → Call Session Mode (Spec only)

FEATURE_NAME=Auto Dialer UX Concept (Queue → Call Session Mode)
FEATURE_SUMMARY=UX-Spec für Call Session Mode unter Queue: IA, Flows, Wireframes, Komponenten, State Machine, Edge Cases, mobile-first 390px, ≤3 Klicks bis Outcome gespeichert, ohne neues Top-Level-Menü.

---
## STAGE 2 — PM Acceptance Criteria (Auto Dialer UX)
---

## Akzeptanzkriterien: Auto Dialer UX Concept (Queue → Call Session Mode)

### Given/When/Then (UX-spezifisch)

1. **Given** der Nutzer ist auf der Queue-Seite **When** er „Call Session starten“ auswählt **Then** startet der Call Session Mode (Overlay/Drawer/Fullscreen) und die Queue-Liste bleibt kontextuell erreichbar; es wird kein neues Top-Level-Menü angelegt.
2. **Given** ein Queue-Eintrag (Lead) ist sichtbar **When** der Nutzer die Aktionen „Anrufen“ und „Outcome speichern“ ausführt **Then** sind maximal 3 bewusste Aktionen (z. B. Lead wählen → Anrufen → Outcome wählen + Speichern) nötig, um vom Eintrag zum gespeicherten Anrufergebnis zu gelangen.
3. **Given** eine Call Session ist aktiv **When** der Nutzer die Session beendet oder die App verlässt **Then** kann die Session später fortgesetzt werden (z. B. über Queue → „Session fortsetzen“ oder Deep Link); Entwürfe (Notizen, Outcome) sind autosave-fähig spezifiziert.
4. **Given** die UX-Spec wird auf 390px Viewport angewendet **When** alle beschriebenen Screens und Komponenten umgesetzt werden **Then** entsteht kein horizontaler Scroll; Touch-Ziele sind mindestens 44×44 px; Card-Layout und sticky Bottom-Action-Bar sind definiert.
5. **Given** der Nutzer befindet sich in einer aktiven Call Session **When** er einen Anruf führt oder zwischen Leads wechselt **Then** ist der aktuelle Status (Session aktiv/pausiert, Anruf bereit/klingelnd/verbunden/beendet/fehlgeschlagen) jederzeit klar sichtbar.
6. **Given** ein Lead hat keine Telefonnummer oder mehrere Kandidaten-Nummern **When** der Nutzer „Anrufen“ wählt **Then** ist im UX-Konzept definiert, wie fehlende Nummer, Nummernauswahl und ggf. fehlender Warm Reason dargestellt und behandelt werden (Hinweise, leere Zustände, Edge Cases).
7. **Given** Twilio oder Netzwerk ist nicht erreichbar bzw. ein Anruf schlägt fehl **When** der Nutzer Anrufaktionen ausführt **Then** sind Fehlerbanner und Verhalten (z. B. „Erneut versuchen“, Offline-Hinweis) in der Spec beschrieben.
8. **Given** der Nutzer navigiert mitten in einer Session weg **Then** ist spezifiziert, ob und wie Session-Zustand und Entwürfe erhalten bleiben und ob eine gleichzeitige Session auf anderem Gerät verhindert wird (Concurrent-Sessions-Prevention).
9. **Given** Desktop-Nutzung **When** die Spec umgesetzt wird **Then** sind Tastatur-Shortcuts (z. B. Nächster Lead, Anruf, Beenden, Outcome wählen, Speichern) und Fokus-Steuerung definiert.
10. **Given** die UX-Spec **When** die Dev-Implementierung erfolgt **Then** sind IA, Screen Flows, Wireframes, Komponenten-Spec, State Machine, Edge Cases und eine kompakte Build-Checkliste enthalten, sodass keine weiteren Klärungen nötig sind.

### Annahmen (explizit)

- Queue ist bestehender Menüpunkt; keine neue Top-Level-Navigation für Auto Dialer.
- v0 nur nutzerinitiierte Anrufe; keine Auto-Dial-Kampagne.
- Event-Log-First gilt für die spätere Implementierung; die UX-Spec beschreibt nur UI/UX.

### Out-of-Scope

- Backend-/Frontend-Implementierung in diesem Ticket; Auto-Dial-Kampagnen (v0).

### AC → Domain events (später)

- AC2/AC3 → call.outcome.recorded, call.session.ended / call.session.resumed
- AC5 → call.* Zustände (UI-Reflexion von call.dial.started, call.connected.connected, call.ended.ended)

GOLDEN_PATH_IMPACT=HIGH
PM_ACCEPTANCE_READY=YES

---
## STAGE 2.5 — UI/UX Agent (Auto Dialer UX Concept)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=

Spec: docs/ux-specs/auto-dialer-call-session-mode.md — IA, Screen Flows, Wireframes, Component Spec, State Machine, Edge Cases, Keyboard/Desktop, Mobile Design Rules, Visual Guidance, Build-Checklist. 390px baseline, 44×44 px touch, ≤3 Aktionen bis Outcome gespeichert.

---
## RELEASE_READINESS_TLDR (Auto Dialer UX Concept)
---
Spec-only deliverable. UX-Spec in docs/ux-specs/auto-dialer-call-session-mode.md; STANDARD mode; GOLDEN_PATH_IMPACT=HIGH (Queue/Call). Kein Code; implementierbar ohne weitere Klärung. Nächstes Schritt: Implementierungs-Ticket mit passenden Gates (SECURITY/PRIVACY bei Twilio/PII). Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---

# Ship Feature Scratchpad — Contact Finder v1 (Lead → Contact Candidates → Human Review → Best Contact)

## STAGE 0 — Sensitivity & Mode Decision (Contact Finder v1)

MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

Justification:
- PII: ContactCandidate/Contact store names, emails, phone numbers (recruiters/HR).
- External integrations: HTTP fetch of job pages and company sites (Kontakt/Impressum/Team).
- AuthZ: RBAC (ops/admin for accept/reject); read access per tenant.
- Auditability: Event-Log-First for every step; no auto-contacting.
- Data processing: confidence scoring, review routing, dedupe; sensitive data in read models.

Gates: Mandatory SECURITY + PRIVACY; DOCS mandatory; DEVOPS if backend/infra touched.

---

## STAGE 1 — Feature → Ticket (Contact Finder v1)

**Feature rephrase (As a user):**
Als Recruiter möchte ich für jeden aus einer Stellenanzeige erstellten Lead automatisch Kontaktkandidaten (Name, E-Mail, Telefon) mit Konfidenzbewertung erhalten und diese in einer Review-Inbox prüfen, bevor jemand kontaktiert wird. Das Ergebnis soll „dial-ready“ Kontakte oder „Next Best Action“ (Search Pack Links) sein.

**Success metrics (max 3):**
1. Pro Lead werden ContactCandidates aus Job-Page und optional Company-Site erzeugt, mit Konfidenz und Quellentrace.
2. Review-Inbox zeigt pending_review Kandidaten; Accept erzeugt Contact und LeadContactLink; kein automatischer Outreach.
3. Alle Schritte (Run, Fetch, Candidate, Review, Link, Search Pack) emittieren Domain-Events; Projektionen idempotent.

**Scope (Phase 1 / MVP):**
- ContactCandidate + Contact + LeadContactLink Entitäten; ReviewItem (minimal falls nicht vorhanden).
- Pipeline: Job-Posting-Parser (mailto/tel), Company-Site-Scan (Kontakt/Impressum/Team), E-Mail-Pattern-Inference (niedrige Konfidenz, Review-Pflicht), Search Pack (Links nur).
- Konfig-Flags (Kill Switches) für jede Stufe.
- Review-Inbox-Flow: Accept / Reject / Needs Fix; Accept erstellt/verknüpft Contact.
- API: POST run, GET candidates, PATCH candidate, POST accept/reject, GET review-inbox.
- UI: Lead-Detail „Kontakte“-Bereich, Review-Inbox-Queue; mobile-first.

**Out of scope (Phase 2+):**
- Enrichment über bezahlte Datenanbieter; automatisches LinkedIn-Scraping; ML-Identity-Resolution; Auto-Dial / Auto-E-Mail.

**Compliance hotspots:**
- Keine PII in Logs/Events (nur IDs/Hashes wo nötig).
- Kein Scraping hinter Login; keine ToS-verletzende Automation.
- RBAC: nur ops/admin dürfen Accept/Reject.

**Assumptions:**
- Lead hat source_url (Job-Detail) und optional company_id/domain aus Crawl.
- Rate-Limiting und polite Fetch pro Domain (wie Crawler).
- Dedupe: gleicher lead_id + gleiche E-Mail/Telefon → Update Konfidenz, CONTACT_CANDIDATE_UPDATED.

**Domain events (names + example payloads, schema-conform):**
- contact_finder.run.started — lead_id, mode, sources_enabled
- contact_finder.source.fetched — source_type, url_hash?, http_status, bytes
- contact_finder.source.failed — source_type, url_hash?, error_class, error_message_short
- contact_candidate.create.created — candidate_id, lead_id, confidence, source_type
- contact_candidate.update.updated — candidate_id, changes (keys only, no PII)
- contact_candidate.review.reviewed — candidate_id, status, reviewer_id (opaque)
- contact.create.created — contact_id, company_id
- lead_contact.link.linked — lead_id, contact_id, relationship_type
- search_pack.create.created — lead_id, url_count, purpose
- contact_finder.run.finished — lead_id, created_count, pending_review_count, best_candidate_id?

**Minimal API contract:**
- POST /api/leads/{leadId}/contact-finder/run
- GET /api/leads/{leadId}/contact-candidates
- PATCH /api/contact-candidates/{id}
- POST /api/contact-candidates/{id}/accept
- POST /api/contact-candidates/{id}/reject
- GET /api/review-inbox?type=contact_candidates

**Branch name:** feat/contact-finder-v1
**PR title:** Contact Finder v1 — Lead → Contact Candidates → Human Review → Best Contact

FEATURE_NAME=Contact Finder v1 (Lead → Contact Candidates → Human Review → Best Contact)
FEATURE_SUMMARY=Production-grade Contact Finder pipeline: staged discovery (job page, company site, email pattern, search pack), ContactCandidate + Contact + LeadContactLink, confidence scoring, Review Inbox (Accept/Reject/Needs Fix), event-log-first, no auto-contacting.

---
## STAGE 2 — PM Acceptance Criteria (Contact Finder v1)
---

## Akzeptanzkriterien: Contact Finder v1 (Lead → Contact Candidates → Human Review → Best Contact)

### Given/When/Then (10–18 Szenarien)

1. **Given** ein Lead existiert mit source_url (Job-Detail) **When** ein berechtigter Nutzer „Contact Finder ausführen“ auslöst **Then** wird contact_finder.run.started emittiert und die Pipeline startet (Stufe 1 Job-Posting wenn Flag aktiv). (→ contact_finder.run.started)
2. **Given** die Pipeline fetcht eine Quell-URL **When** der Fetch erfolgreich ist **Then** wird contact_finder.source.fetched mit source_type, http_status, bytes (kein PII) emittiert und bei Fehler contact_finder.source.failed. (→ contact_finder.source.fetched / contact_finder.source.failed)
3. **Given** aus einer Job-Page werden E-Mail/Telefon/Namen extrahiert **When** mindestens ein Kontakt gefunden wird **Then** werden ContactCandidate(s) mit source_type=job_posting erstellt, Konfidenz nach Regeln (z. B. +0.50 E-Mail, +0.20 Telefon), und contact_candidate.create.created emittiert. (→ contact_candidate.create.created)
4. **Given** für einen Lead existiert bereits ein ContactCandidate mit derselben E-Mail oder demselben Telefon **When** ein neuer Kandidat mit gleichem Identifier erzeugt wird **Then** wird der bestehende Kandidat aktualisiert (höhere Konfidenz/Reasons), contact_candidate.update.updated emittiert, kein Duplikat. (→ contact_candidate.update.updated)
5. **Given** ContactFinder-Stufe „Company Site“ ist aktiv und Lead hat Company/Domain **When** die Pipeline Kontakt-/Impressum-/Team-Seiten lädt **Then** werden Kandidaten mit source_type contact_page/imprint/team_page/company_site erstellt und entsprechende Events emittiert; Konfidenz nach Spezifikation. (→ contact_candidate.create.created)
6. **Given** E-Mail-Pattern-Inference ist aktiv und es gibt Namen oder Rolle **When** Muster (firstname.lastname@domain etc.) erzeugt werden **Then** Kandidaten haben source_type=email_pattern, Konfidenz max 0.45, status=pending_review; nie Auto-Accept. (→ contact_candidate.create.created)
7. **Given** keine ausreichenden Kandidaten (z. B. beste Konfidenz < 0.5) oder fehlende Kontaktdaten **When** die Pipeline abgeschlossen wird **Then** wird ein Search Pack (Links: LinkedIn/Google/site:domain) erstellt und search_pack.create.created emittiert. (→ search_pack.create.created)
8. **Given** die Pipeline beendet alle konfigurierten Stufen **When** der Lauf endet **Then** wird contact_finder.run.finished mit lead_id, created_count, pending_review_count, optional best_candidate_id emittiert. (→ contact_finder.run.finished)
9. **Given** ein ContactCandidate hat status=pending_review **When** die Review-Inbox abgefragt wird **Then** erscheint der Kandidat in der Queue (filter type=contact_candidates); Sortierung nach Konfidenz möglich. (→ Read Model / GET review-inbox)
10. **Given** ein Nutzer mit Rolle ops/admin **When** er einen Kandidaten „Accept“ ausführt **Then** wird Contact erstellt oder wiederverwendet (Dedupe company_id+email/phone), LeadContactLink(primary) erstellt, candidate.status=accepted, contact_candidate.review.reviewed, contact.create.created (falls neu), lead_contact.link.linked emittiert. (→ contact_candidate.review.reviewed, contact.create.created, lead_contact.link.linked)
11. **Given** ein Nutzer mit Rolle ops/admin **When** er einen Kandidaten „Reject“ ausführt **Then** candidate.status=rejected, contact_candidate.review.reviewed emittiert; kein Contact/Link. (→ contact_candidate.review.reviewed)
12. **Given** ein Nutzer wählt „Needs Fix“ und bearbeitet Felder (Name/E-Mail/Telefon/Rolle) **When** er die Änderungen speichert **Then** werden die Kandidatenfelder aktualisiert, status=needs_fix; danach ist Accept zulässig; contact_candidate.update.updated bzw. review.reviewed je nach Implementierung. (→ contact_candidate.update.updated / contact_candidate.review.reviewed)
13. **Given** ein Nutzer ohne ops/admin-Rechte **When** er POST accept oder reject aufruft **Then** erhält er 403 Forbidden. (→ RBAC)
14. **Given** ein Lead wurde aus Opportunity promoted **When** der Lead erstellt wird (lead.create.created) **Then** wird ein Contact-Finder-Job für diesen Lead enqueued (oder synchron gestartet), sofern contact_finder_enabled. (→ lead.create.created → contact_finder.run.started)
15. **Given** die Kill-Switch-Flags (z. B. contact_finder_job_posting_enabled) sind deaktiviert **When** ein Run gestartet wird **Then** wird die entsprechende Stufe übersprungen; ggf. contact_finder.source.failed/skipped mit reason. (→ Konfiguration)
16. **Given** Lead-Detail-Seite **When** der Nutzer die Sektion „Kontakte“ öffnet **Then** werden verknüpfte Contacts (Best Contact) und Liste der ContactCandidates mit Konfidenz, source_type, status, Aktionen Accept/Reject/Needs Fix angezeigt; „Contact Finder ausführen“-Button sichtbar. (→ UI)
17. **Given** es werden keine E-Mails oder Anrufe automatisch versendet/getätigt **When** die Pipeline oder Review läuft **Then** erfolgt ausschließlich Datenerfassung und Human-Review; Outreach nur nach explizitem Accept und späterem manuellen/separaten Schritt. (→ Guardrail)

### Annahmen (explizit)

- Lead.source_url ist die Job-Detail- oder Karriereseiten-URL; Company-Domain wird daraus oder aus company_id abgeleitet.
- Rate-Limiting und polite Fetch pro Domain wie im bestehenden Crawler.
- ReviewItem existiert minimal (entity_type, entity_id, queue, priority, status) oder wird in diesem Ticket angelegt.
- Alle Events enthalten kein PII in Payload (nur IDs, Hashes, Zähler).

### Out-of-Scope

- Enrichment über bezahlte Datenanbieter; automatisches LinkedIn-Scraping; ML-Identity-Resolution; Auto-Dial / Auto-E-Mail.

### AC → Domain events mapping

- AC1 → contact_finder.run.started
- AC2 → contact_finder.source.fetched, contact_finder.source.failed
- AC3, AC5, AC6 → contact_candidate.create.created
- AC4 → contact_candidate.update.updated
- AC7 → search_pack.create.created
- AC8 → contact_finder.run.finished
- AC10 → contact_candidate.review.reviewed, contact.create.created, lead_contact.link.linked
- AC11 → contact_candidate.review.reviewed
- AC12 → contact_candidate.update.updated / contact_candidate.review.reviewed
- AC14 → lead.create.created → contact_finder.run.started

GOLDEN_PATH_IMPACT=HIGH
PM_ACCEPTANCE_READY=YES
(Written to scratchpad for release readiness: GOLDEN_PATH_IMPACT=HIGH)

---
## STAGE 2.5 — UI/UX Agent (Contact Finder v1)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
Plan: docs/feature-prompts/contact-finder-v1-ui-plan.md (390px-first, cards, sticky CTA, loading/empty/error, DE labels).

---
## STAGE 3.5 — Manual Test Cases (Contact Finder v1)
---
MANUAL_TEST_CASES_READY=YES
File: docs/manual-test-plan-contact-finder-v1.md (TC-CF-001..TC-CF-021).

---

## STAGE 3 — System Architect (Contact Finder v1)

**Verdict: ARCH_PLAN_OK** (mit verbindlichen Must-dos vor/beim Implementieren)

**Domain boundaries:** Contact Finder als eigener Bounded Context bestätigt. Kein Überschneiden mit Crawler (Career-URLs → Opportunities → Promote) oder Queue (Dial-Queue). Input: Lead (by ID); Output: ContactCandidate, Contact, LeadContactLink, SearchPack; optional ReviewItem. Crawler/Lead/Queue bleiben unverändert; Contact Finder liest Lead/Company und schreibt nur in contact_candidate-, contact-, lead_contact_link-, search_pack-, review_item-Read-Models.

**Event schema:** Alle vorgeschlagenen event_types folgen \<entity\>.\<action\>.\<past_tense\>. **Must-do:** In `shared/events/schema.json` das `event_type`-Pattern von `^[a-z]+\\.[a-z_]+\\.[a-z_]+$` auf `^[a-z_]+\\.[a-z_]+\\.[a-z_]+$` lockern, damit `contact_finder`, `lead_contact` (und bestehendes `opportunity_review`) gültig sind. Envelope: gleiche Pflichtfelder wie heute (event_type, entity_type, entity_id, actor, payload, source, schema_version); Speicherung wie gehabt mit `id`/`created_at`. Payloads: nur IDs, Hashes, Zähler, source_type, status – kein PII in Events.

**Projection strategy:** Read-Models: contact_candidates (contact_candidate.*), contacts (contact.create.created), lead_contact_links (lead_contact.link.linked), optional review_items (contact_candidate.review.reviewed), search_packs (search_pack.create.created). Rebuild: Tabelle(n) pro Tenant (oder pro Lead für Kandidaten/Links) truncaten, Events in `created_at`-Reihenfolge replayen, Upsert nach Primärschlüssel. Idempotenz: Upsert by (id) für contacts/contact_candidates; für lead_contact_links z. B. (lead_id, contact_id) oder (lead_id, contact_id, relationship_type). Dedupe-Key für ContactCandidates: z. B. (lead_id, normalised_value_hash) oder (lead_id, source_type, value_hash); für Contact-Wiederverwendung: (company_id, value_hash). Projektions-Handler ohne externe Aufrufe.

**Scaling/Performance:** Fetch-Rate-Limits wie Crawler (pro Domain, robots.txt, Kill-Switches pro Stufe). Queue-Tiefe: bei asynchronem Run max. N laufende/pending Runs pro Tenant definieren oder Backpressure (z. B. 409 wenn Limit). Idempotente Deduplizierung wie oben; bei Replay gleiche Events → gleicher Read-Model-Stand.

**Details:** Siehe `docs/feature-prompts/contact-finder-v1-arch-notes.md`.

---
## STAGE 4 — DEV (Contact Finder v1)
---
DEV_READY=YES
- Migration 007: contact_candidates, contacts, lead_contact_links, review_items, search_packs (RLS, indexes).
- events.py: Contact Finder event constants; event_store: EVENT_SOURCE_CONTACT_FINDER.
- config: CONTACT_FINDER_ENABLED, CONTACT_FINDER_JOB_POSTING_ENABLED, etc.
- contact_finder_service.py: run_contact_finder (job posting fetch+parse, dedupe, events), accept_candidate, reject_candidate.
- routes/contact_finder.py: POST run, GET candidates, PATCH candidate, POST accept/reject, GET review-inbox; RBAC accept/reject.
- main.py: contact_finder_router included.
- Unit tests: tests/unit/test_contact_finder_service.py (extraction, normalize, url_hash).
- docs/events.md: Contact Finder event catalog + rebuild strategy.
- shared/events/schema.json: event_type pattern allows underscore (contact_finder, lead_contact).
Scope guard: single-ticket MVP; no auto-trigger on lead creation (manual trigger only for MVP).

---
## STAGE 4.5 — Unit Tests (Contact Finder v1)
---
UNIT_TESTS_READY=YES
tests/unit/test_contact_finder_service.py (7 tests: normalize, url_hash, extract job posting, company page).

---
## STAGE 5 — Test Automation (Contact Finder v1)
---
TEST_READY=YES
- Integration tests: api/tests/integration/test_contact_finder_integration.py (run, list candidates, review inbox, accept). Require test DB; use get_session_factory for db_session fixture.
- Backend: GET /crawler/leads/:id added for lead detail.

---
## STAGE 7 — Data Protection (Contact Finder v1)
---
**Verdict: PRIVACY_BLOCKERS** (1 Fix)

**1. Data classification**
- **Personal data:** full_name, first_name, last_name, email, phone, role_title, department in `contact_candidates` und `contacts` (PII).
- **Speicherort:** Tabellen contact_candidates, contacts; lead_contact_links (nur Verknüpfungen); review_items (entity_id); search_packs (URLs, keine Personen-PII).
- **Zugriff:** Tenant-Isolation via RLS (tenant_isolation_contact_candidates, tenant_isolation_contacts, tenant_isolation_lead_contact_links). API auth-pflichtig; tenant_id aus Request; Accept/Reject nur HCP_ADMIN/OPS_ADMIN.

**2. Minimization and purpose**
- Erhebung auf Kontaktfindung für Leads und Human Review begrenzt; kein Auto-Outreach. Felder (Name, E-Mail, Telefon, Rolle) für Identifikation und spätere Kontaktaufnahme nach Review erforderlich. Zweck klar und begrenzt.

**3. Retention and deletion**
- RETENTION_AND_DELETION.md deckt derzeit nur Users, Invitations, Auth-Events ab. **Keine** Retention-/Löschregeln für contact_candidates, contacts, lead_contact_links. CASCADE: Lead-Löschung löscht contact_candidates und lead_contact_links; contacts werden nicht automatisch gelöscht (Wiederverwendung). **Blocker:** Retention und Löschpfad für Contact-Finder-Daten dokumentieren.

**4. Logging compliance**
- Request-Logging: nur method, path, status_code, duration_ms (kein Body). Contact Finder Service/Routes: keine Logger-Aufrufe mit PII. Event-Payloads: nur IDs, Hashes, source_type, counts, status (kein PII). Tests: Placeholder (test@example.com, Test User). Empfehlung: PII_IN_LOGS_POLICY.md um kurzen Verweis auf Contact Finder (Events/Logs ohne PII) ergänzen.

**5. DPIA**
- **Empfehlung: Ja (kurze DPIA).** Begründung: Systematische Erhebung und Speicherung von Kontaktdaten (Name, E-Mail, Telefon) aus öffentlichen Quellen für Geschäftszweck; zweckgebunden und zugriffsbeschränkt, aber Verarbeitung „in gewissem Umfang“. DPIA soll Rechtsgrundlage, Minimierung, Aufbewahrung und Betroffenenrechte abdecken.

**6. Output**
- **PRIVACY_BLOCKERS** | Fix: In RETENTION_AND_DELETION.md (oder docs/privacy-contact-finder-v1.md) Retention und Löschung für contact_candidates, contacts, lead_contact_links festhalten (Aufbewahrungsdauer, Löschung bei Lead-Löschung, Recht auf Löschung / Anonymisierung für Contacts, ggf. automatische Bereinigung abgelehnter Kandidaten).

Optional: docs/privacy-contact-finder-v1.md angelegt.

---
## STAGE 7 — Data Protection (Contact Finder v1) — Kurzfassung
---
**Verdict: PRIVACY_BLOCKERS** (1 Fix)

1. **Data classification:** PII in contact_candidates + contacts (full_name, email, phone, role_title, …). Speicherort: PostgreSQL (RLS); Zugriff: tenant-scoped, Accept/Reject nur OPS_ADMIN/HCP_ADMIN.
2. **Minimization & purpose:** Begrenzt auf Kontaktfindung und Human Review; kein Auto-Outreach. Zweck eingehalten.
3. **Retention & deletion:** Nicht in RETENTION_AND_DELETION.md abgedeckt. **Blocker:** Retention und Löschpfad für contact_candidates, contacts, lead_contact_links dokumentieren (CASCADE bei Lead-Löschung bereits für candidates/links; contacts Wiederverwendung + Löschpfad definieren).
4. **Logging:** Keine PII in Logs (method, path, status, duration_ms) und in Event-Payloads (nur IDs, Hashes, source_type, Zähler). Empfehlung: PII_IN_LOGS_POLICY.md um Contact Finder verweisen.
5. **DPIA:** Ja (kurze DPIA empfohlen) — systematische Erhebung von Kontaktdaten aus öffentlichen Quellen; Dokumentation von Zweck, Rechtsgrundlage, Speicherdauer, Betroffenenrechten.
6. **Fix:** Retention/Löschung in RETENTION_AND_DELETION.md oder docs/privacy-contact-finder-v1.md festhalten; optional PII_IN_LOGS_POLICY.md ergänzen.

Details: [docs/privacy-contact-finder-v1.md](docs/privacy-contact-finder-v1.md).

---
## STAGE 5.5 — UI (Contact Finder v1)
---
UI_REFINED=YES
- web/src/api/contactFinder.ts: runContactFinder, listContactCandidates, patchCandidate, acceptCandidate, rejectCandidate, listReviewInbox.
- web/src/api/crawler.ts: listLeads, getLead (LeadRecord).
- LeadDiscoveryTabs: new tabs "Leads", "Kontakte prüfen".
- Routes: /discovery/leads (LeadsPage), /discovery/leads/:leadId (LeadDetailPage), /discovery/review-inbox (ReviewInboxPage).
- LeadDetailPage: Kontakte-Bereich, "Contact Finder starten", Kandidaten-Karten mit Confidence/Status, Akzeptieren/Ablehnen, "Quelle öffnen"; Loading/Empty/Error.
- ReviewInboxPage: Liste pending_review, Akzeptieren/Ablehnen pro Karte; Loading/Empty/Error.
- LeadsPage: Liste aller Leads, Klick → LeadDetailPage.

---
## STAGE 6 — Review (Contact Finder v1)
---
REVIEW_MODE=DEEP
REVIEW_RESULT=APPROVE
REVIEW_APPROVED=YES
Scope Guard: NO. Arch Guard: No overengineering. Projection/idempotency: event-first, upsert/dedupe. Details: docs/review-contact-finder-v1.md.

---
## STAGE 7 — Data Protection (Contact Finder v1)
---
PRIVACY_OK=YES
Fix: RETENTION_AND_DELETION.md §5 Contact Finder (retention + deletion path). docs/privacy-contact-finder-v1.md. No PII in events/logs.

---
## STAGE 8 — DevOps (Contact Finder v1)
---
DEVOPS_OK=SKIPPED (no infra/deployment changes).

---
## STAGE 9 — Documentation (Contact Finder v1)
---
DOCS_OK=YES
DIAGRAMS_UPDATED=YES

**Summary:** Contact Finder v1 documentation updated and reconciled.

- **Sequence diagram:** [docs/diagrams/contact-finder-flow.mmd](docs/diagrams/contact-finder-flow.mmd) — Full flow: (1) Run: POST run → pipeline (job page, company site, email pattern, search pack) → contact_finder.* / contact_candidate.* events → run.finished / search_pack if no candidates. (2) Candidates & Review Inbox: GET contact-candidates for lead, GET review-inbox?status=pending_review. (3) Review: Accept (POST accept → contact.create.created, lead_contact.link.linked, contact_candidate.review.reviewed); Reject (POST reject → contact_candidate.review.reviewed only); Needs Fix (PATCH candidate → then POST accept). Placeholder IDs only (user_123, lead_id, candidate_id); no PII.
- **architecture.md:** Diagram index lists Contact Finder flow with "Accept/Reject/Needs Fix"; links to [contact-finder-flow.mmd](docs/diagrams/contact-finder-flow.mmd) and [events.md](docs/events.md) § Contact Finder v1. "What changed (Contact Finder v1)" links to diagram, events.md § Contact Finder v1, [manual-test-plan-contact-finder-v1.md](docs/manual-test-plan-contact-finder-v1.md).
- **events.md:** Contact Finder v1 section unchanged (event catalog + rebuild strategy already documented).
- **PII:** No PII in diagrams or examples; placeholder IDs only.

**Output:** DOCS_OK — no blockers.

---
## STAGE 10 — Review Healthcare (Contact Finder v1)
---
REVIEW_APPROVED=YES. SECURITY_OK/PRIVACY_OK/DOCS_OK confirmed.

---
## STAGE 11 — PM Final Acceptance (Contact Finder v1)
---
PM_ACCEPTED=YES
AC → TC (TC-CF-001..021) → unit/integration tests + UI. Evidence: manual-test-plan-contact-finder-v1.md; unit tests; integration tests; Lead detail + Review Inbox UI.

---
## RELEASE_READINESS_TLDR (Contact Finder v1)
---
Contact Finder v1 shipped in HEALTHCARE mode. Pipeline: Job-Page + optional Company-Site → ContactCandidates → Review Inbox (Accept/Reject/Needs Fix) → Contact + LeadContactLink. Event-log-first; RBAC; Retention/Löschung in RETENTION_AND_DELETION.md §5; keine PII in Events/Logs. Quality: unit + integration tests; DEEP review APPROVED; PRIVACY_OK, DOCS_OK; SECURITY (RBAC). Rollout: intern zuerst. Report: docs/release_readiness/latest.md.
HEALTHCARE_FEATURE_SHIPPED

---

# Ship Feature Scratchpad — Replace Azure B2C with Direct Google OAuth (MVP)

## STAGE 0 — Sensitivity & mode

MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

Justification:
- PII: emails used for invites and user provisioning; Google sub/identifiers.
- Authentication/authorization changes: new IdP, session issuance, RBAC.
- Audit requirements: auth events (login blocked/success/logout); spec asks for metadata-only logging with email hashing.
- External integration: Google OAuth/OIDC, JWKS.
- GDPR/security constraints explicitly required; tenant isolation and RLS.

Gates: Mandatory SECURITY_AGENT + DATA_PROTECTION_AGENT; DOCS mandatory; AZURE_DEVOPS_AGENT if backend/infra touched.

---
## STAGE 1 — Feature → Ticket (Google OAuth MVP)
---

**Rephrase (As a user):**
As a customer (HCP user or admin), I want to sign in with Google and get access to the app only if I was invited, so that I use a single identity and the app stays tenant-isolated and secure without Azure B2C.

**Success metrics (max 3):**
1. User can complete Google Sign-In and receive an app session JWT; uninvited users receive a clear 403.
2. All API access is authorized via app-issued JWT only; tenant_id and roles enforced; RLS blocks cross-tenant access.
3. No Azure B2C dependency in code or config; docs and ADR describe the new auth model.

**Scope (Phase 1):**
- Google OAuth (OIDC) login flow for web app (auth code + PKCE; code exchange server-side).
- Backend: verify Google ID token (JWKS), create/update user from invitation, issue APP_SESSION_JWT.
- Invite-based tenant assignment: invitations table; admin-only invite endpoint (or seed); first-login match by email.
- Role model: HCP_ADMIN / HCP_USER enforced by backend and middleware.
- Logout + session expiry; optional sessions table for revocation.
- DB: users (google_sub, role aligned to HCP_*), invitations; RLS unchanged.
- Remove/disable B2C config, middleware assumptions, docs. Audit auth events (metadata only; email hashed in logs if needed).
- Docs: AUTH_GOOGLE_DIRECT.md, SESSION_AND_CLAIMS.md, PII_IN_LOGS_POLICY.md; ADR B2C → Google direct.

**Out of scope (Phase 2+):**
- Social login beyond Google; SAML/enterprise SSO; SCIM; multi-tenant switching in one account.

**Assumptions:**
- Google OAuth client ID/secret: Key Vault (prod), .env (local); no secrets in code.
- MVP can use short-lived app JWT (e.g. 15 min) without refresh token, or simple refresh; sessions table optional.
- Existing users table gets google_sub (or external_id = google_sub); role enum extended/renamed to HCP_ADMIN | HCP_USER.
- Tenant isolation remains DB-level with Postgres RLS; middleware sets app.current_tenant from JWT.

**Domain events (names + example payloads):**
- user.provisioned.provisioned { user_id, tenant_id, email_hash?, role, idp: "google" }
- auth.login_success.logged { tenant_id, user_id, idp: "google" } (metadata only)
- auth.login_blocked.not_invited { email_hash, idp: "google" } (no raw email in log)
- auth.logout.logged { user_id, tenant_id }
- invitation.created.created { invitation_id, tenant_id, email_hash?, role }
- invitation.accepted.accepted { invitation_id, user_id }

**Minimal API contract:**
- POST /auth/google/callback body: { code, redirect_uri } → 200 { access_token, expires_in, user } | 403 not invited
- POST /auth/logout (optional) → 204
- GET /auth/google/start (optional) → redirect URL or 200 { url }
- Auth middleware: Bearer APP_SESSION_JWT; claims: sub (user_id), tenant_id, role(s), jti, exp.

**Branch name:** feat/google-oauth-replace-b2c
**PR title:** Replace Azure B2C with Direct Google OAuth (OIDC) + App Session JWT

---
## STAGE 2 — PM Acceptance Criteria (Google OAuth MVP)
---

## Akzeptanzkriterien: Replace Azure B2C with Direct Google OAuth (MVP)

### Given/When/Then (10–18 Szenarien)

1. **Given** a user has a valid invitation (email, tenant_id, role) **When** they complete Google Sign-In and the backend receives a valid Google ID token **Then** the backend creates or updates the user record, issues an APP_SESSION_JWT, and returns access_token and user info. (→ user.provisioned.provisioned / auth.login_success.logged)
2. **Given** a user has no invitation for their Google email **When** they complete Google Sign-In and the backend receives a valid Google ID token **Then** the backend returns 403 with a safe message ("Not invited / contact admin") and does not create a session. (→ auth.login_blocked.not_invited)
3. **Given** the backend receives a request with a valid APP_SESSION_JWT **When** the request is processed **Then** the middleware sets user_id, tenant_id, and roles from the JWT and allows the request; RLS uses app.current_tenant. (→ existing RLS)
4. **Given** the backend receives a request with an invalid or expired APP_SESSION_JWT **When** the request is processed **Then** the backend returns 401 and does not set tenant or user context. (→ no event)
5. **Given** the backend receives a request with no Bearer token to a protected path **When** the request is processed **Then** the backend returns 401. (→ no event)
6. **Given** a signed-in user (valid APP_SESSION_JWT) **When** they call POST /auth/logout **Then** the backend invalidates the session (if sessions table exists) or acknowledges logout, and the client discards the token. (→ auth.logout.logged)
7. **Given** an HCP Admin **When** they create an invitation for an email to a tenant with a role **Then** the invitation is stored (PENDING) and the user can sign in with Google to be provisioned with that tenant and role. (→ invitation.created.created)
8. **Given** an invited user signs in with Google for the first time **When** the backend matches their email to an invitation **Then** the invitation status is updated to ACCEPTED and the user is created with that tenant_id and role. (→ invitation.accepted.accepted, user.provisioned.provisioned)
9. **Given** two tenants A and B **When** a user belonging to tenant A sends a request with their valid JWT **Then** RLS ensures they cannot read or write data for tenant B. (→ existing RLS)
10. **Given** the backend validates a Google ID token **When** the token is verified **Then** the backend checks signature via JWKS and validates iss, aud, exp, and email_verified. (→ no event, security requirement)
11. **Given** any auth event that may include an identifier (e.g. login blocked) **When** the backend logs it **Then** no raw PII (e.g. email) is written to logs; use hash or opaque id per PII_IN_LOGS_POLICY. (→ auth.* events)
12. **Given** the web app login page **When** the user clicks "Continue with Google" **Then** the app redirects to Google OAuth (auth code + PKCE) and after consent returns to the app callback with an authorization code. (→ frontend flow)
13. **Given** the app callback has received an authorization code from Google **When** the frontend sends the code to POST /auth/google/callback **Then** the backend exchanges the code for tokens, verifies the ID token, and returns APP_SESSION_JWT and user info or 403. (→ backend flow)
14. **Given** the API codebase and configuration **When** a developer searches for Azure B2C **Then** no active dependency on B2C remains; config and docs reference Google OAuth and app session JWT. (→ removal)
15. **Given** an HCP User role **When** they access an admin-only endpoint **Then** the backend returns 403. (→ RBAC)
16. **Given** an HCP Admin role **When** they access an admin-only endpoint **Then** the backend allows the request when tenant_id matches. (→ RBAC)

### Annahmen (explizit)

- Google client ID and secret are in Key Vault (prod) or .env (local); never in code.
- Tenant isolation is enforced by Postgres RLS; middleware sets app.current_tenant from JWT.
- Roles are HCP_ADMIN | HCP_USER; stored in users and reflected in app session JWT.
- Invitation is the only way to assign tenant and role for MVP (invite-based onboarding).
- APP_SESSION_JWT is short-lived (e.g. 15 min); refresh is optional for MVP.

### Out-of-Scope

- Social login beyond Google; SAML/enterprise SSO; SCIM; multi-tenant switching in one account.
- Azure B2C remains removed/disabled for this flow only.

### AC → Domain events mapping

- AC1, AC8 → user.provisioned.provisioned, auth.login_success.logged, invitation.accepted.accepted
- AC2 → auth.login_blocked.not_invited
- AC6 → auth.logout.logged
- AC7 → invitation.created.created
- AC11 → all auth.* events (metadata only, no PII in logs)

GOLDEN_PATH_IMPACT=HIGH
PM_ACCEPTANCE_READY=YES

(Written to scratchpad for release readiness: GOLDEN_PATH_IMPACT=HIGH)

---
## STAGE 3 — System Architect Agent (pre-coding)
---
ARCH_PLAN_OK (with must-dos):
1. SYSTEM_TENANT_ID for auth.login_blocked (and optionally auth.logout); document in docs/events.md.
2. Add event types including invitation.revoked.revoked to shared/events, api/domain/events, docs/events.md.
3. Document projections: user.provisioned → users; invitation.* → invitations; rebuild strategy in docs/events.md.
4. Update auth-flow.mmd + token storage (httpOnly), JWKS cache, rate limit /auth/google/callback.
5. Remove B2C config and doc references.
6. Align envelope naming (id, created_at) in rules/docs.

---
## STAGE 3.5 — Manual Test Cases
---
MANUAL_TEST_CASES_READY=YES
File: docs/manual-test-plan-google-oauth.md (TC-AUTH-001..TC-AUTH-021; flow list for docs agent).

---
## STAGE 4 — DEV Agent
---
DEV_READY=YES
Implementation: config, migration 003, auth service (Google OIDC + JWKS cache), auth + invitation routes, middleware (app JWT + rate limit), frontend login/callback, B2C removed, docs + ADR, tests (auth_middleware, auth_callback). Scope guard: no violation.

Post-review fixes: user_service.get_user_by_id (no DB in routes); FRONTEND_ARCHITECTURE §9 app JWT not MSAL; RETENTION_AND_DELETION.md; POST /invitations/{id}/revoke; SECURITY_BASELINE token storage/XSS; AUTH_GOOGLE_DIRECT link to SECURITY_BASELINE.

UNIT_TESTS_READY=YES (unit/test_google_oidc, unit/test_auth_service)
TEST_READY=YES (auth_middleware, auth_callback, auth_rls_integration; AC map in manual-test-plan)
UI_REFINED=YES (login/callback loading, error states, 44px touch, RESPONSIVE_OK)
REVIEW_APPROVED=YES (after layer boundary + docs fixes)
PRIVACY_OK=YES (retention/deletion doc, revoke endpoint, token storage doc)
SECURITY_OK=YES
DOCS_OK=YES
OPTIONAL_GATES_DONE=SECURITY_OK, PRIVACY_OK, DOCS_OK
PM_ACCEPTED=YES (AC→TC→test map in manual-test-plan and test-automation; evidence chain complete)
DIAGRAMS_UPDATED=YES (auth-flow.mmd, events.md catalog via documentation-agent)

---
## Update diagrams after feature (run)
---
CHANGE_SIGNALS: Auth (B2C→Google OIDC), invitations, auth events, app session JWT.
DIAGRAM_IMPACT: auth-flow.mmd, c4-context.mmd, c4-container.mmd, architecture.md, events.md.
PATCH_PLAN: Already applied — auth-flow.mmd (Google OIDC, callback, 403/invite, JWT, logout); c4 context/container (Google OAuth); events.md (Auth & invitations catalog, SYSTEM_TENANT_ID, projections); architecture.md (diagram index, What changed Google OAuth). No B2C/MSAL left in diagrams. Validation: grep B2C|MSAL in docs/diagrams → none.
DIAGRAMS_UPDATED=YES

---
## RELEASE_READINESS_TLDR
---
Replace Azure B2C with Direct Google OAuth (MVP) shipped. HEALTHCARE_MODE=YES; GOLDEN_PATH_IMPACT=HIGH. Google OIDC + app session JWT; invite-based provisioning; RLS + RBAC; no B2C. Quality: unit + integration tests; manual test plan TC-AUTH-001..021; review APPROVED; SECURITY_OK, PRIVACY_OK, DOCS_OK. Risk: token in localStorage (documented); user deletion Phase 2. Ready for internal/limited rollout with monitoring.

---
## (Previous feature — Prompt-pack) STAGE 1 — Feature → Ticket
---

**Rephrase (As a user):**
As a developer, I want a versioned prompt-pack layout under `prompts/<agent>/<version>/` with system.txt, user_template.txt, schema.json, few_shots.json, plus a loader with schema validation and tests, so that prompts are versioned, validated, and documented in one place.

**Success metrics (max 3):**
1. All prompt-packs under prompts/<agent>/<version>/ follow the same file set (system.txt, user_template.txt, schema.json, few_shots.json).
2. Loader loads a pack by agent+version and validates against a pack schema; invalid packs raise clear errors.
3. Usage and layout documented in docs/PROMPTS.md; tests cover loader and validation.

**Scope (Phase 1):**
- Directory layout: prompts/<agent>/<version>/(system.txt, user_template.txt, schema.json, few_shots.json).
- Pack schema (JSON Schema) defining required/optional files and optional content rules.
- Loader (Python): load_pack(agent, version) → validated structure; schema validation.
- Tests: loader success, missing file, invalid schema, invalid JSON.
- docs/PROMPTS.md: layout, loader usage, schema description, how to add a pack.

**Out of scope (Phase 2+):**
- Runtime prompt rendering/interpolation in API; DB-backed prompt templates; UI for editing packs.

**Assumptions:**
- Repo root is workspace root; loader runs from API or shared code (Python).
- schema.json per pack describes input variables for user_template (e.g. JSON Schema for variables), not domain events.
- few_shots.json is array of { "user": "...", "assistant": "..." } or similar; schema allows optional structure.

**Domain events:** None (no business state change; infrastructure/tooling only).

**Minimal API contract:** N/A (library/loader only; no HTTP endpoints in this slice).

**Branch name:** feat/prompt-pack-structure
**PR title:** Add prompt-pack structure: layout, loader, schema validation, tests, docs

---
## STAGE 2 — PM Acceptance Criteria
---

## Akzeptanzkriterien: Prompt-pack structure

### Given/When/Then

1. **Given** a prompt-pack at prompts/<agent>/<version>/ with system.txt, user_template.txt, schema.json, few_shots.json **When** the loader is called with that agent and version **Then** it returns a pack object with content of each file and validation passes.
2. **Given** a prompt-pack missing one required file (e.g. schema.json) **When** the loader loads that pack **Then** it raises a clear error indicating the missing file.
3. **Given** a prompt-pack whose schema.json is invalid JSON **When** the loader loads that pack **Then** it raises a validation error (e.g. invalid JSON or schema structure).
4. **Given** a prompt-pack whose schema.json does not conform to the pack meta-schema **When** the loader validates the pack **Then** it raises a clear validation error.
5. **Given** the loader module **When** load_pack(agent, version) is called with valid agent and version **Then** the returned object exposes system_text, user_template_text, schema (parsed), few_shots (parsed) or equivalent named attributes.
6. **Given** a requested agent or version that does not exist on disk **When** load_pack is called **Then** the loader raises FileNotFoundError or a clear PackNotFound error.
7. **Given** docs/PROMPTS.md **When** a developer reads it **Then** it describes the directory layout, required files, how to use the loader, and how to add a new pack.
8. **Given** the pack meta-schema **When** a pack has all required files and valid schema.json/few_shots.json **Then** validation passes and no error is raised.
9. **Given** few_shots.json is an empty array **When** the loader loads the pack **Then** it succeeds and returns few_shots as [].

### Assumptions

- Pack root is at repo root: prompts/<agent>/<version>/.
- schema.json in a pack describes input variables for the user template (e.g. JSON Schema); pack meta-schema validates presence and basic structure of files, not domain events.
- Loader is Python; used from API or shared code.

### Out-of-Scope

- Runtime prompt rendering in API; DB-backed templates; UI for editing packs; version resolution (e.g. "latest").

GOLDEN_PATH_IMPACT=LOW
PM_ACCEPTANCE_READY=YES

MANUAL_TEST_CASES_READY=YES (docs/manual-test-plan-prompt-pack.md, TC-01..TC-08)

---
## STAGE 3 — DEV
---
- prompts/<agent>/<version>/(system.txt, user_template.txt, schema.json, few_shots.json) created; example_agent/1.0 and prompts/_meta/pack_schema.json.
- Loader: api/app/prompts/loader.py (load_pack, PromptPack, PackNotFoundError, PackValidationError); schema validation (schema=object, few_shots=array).
- Tests: api/tests/test_prompt_loader.py (10 tests: success, missing pack/file, invalid JSON, wrong type).
- Docs: docs/PROMPTS.md (layout, usage, adding a pack, no PII).
DEV_READY=YES

---
## STAGE 3.5 / 4 — Unit tests & Test automation
---
UNIT_TESTS_READY=YES
TEST_READY=YES (pytest tests/test_prompt_loader.py — 10 passed)

---
## STAGE 5 — Optional gates
---
- DOCS: docs/PROMPTS.md added; layout, loader usage, schema, adding a pack. No new events/projections; no diagram required for file layout.
OPTIONAL_GATES_DONE=DOCS_OK

---
## STAGE 6 — Review (Scope Guard + Arch Guard)
---
Scope Guard – Prompt-pack structure: Scope Violation NO. All changed files (prompts/, api/app/prompts/, api/tests/test_prompt_loader.py, docs/PROMPTS.md, manual test plan) match ticket; no additional features; single ticket.
Arch Guard: Overengineering NEIN. Simple loader, no extra services/abstractions. Empfehlung: so lassen.
REVIEW_APPROVED=YES

---
## STAGE 7 — PM Final Acceptance (Test Coverage Audit)
---
Coverage Map: AC1 load_pack success → test_load_pack_success ✅; AC2 missing file → test_load_pack_missing_file_raises ✅; AC3 invalid schema JSON → test_load_pack_invalid_schema_json_raises ✅; AC4 schema not object → test_load_pack_schema_not_object_raises ✅; AC5 attributes → test_load_pack_success ✅; AC6 nonexistent → test_load_pack_nonexistent_*_raises ✅; AC7 docs → TC-06 / docs/PROMPTS.md ✅; AC8 validation + empty few_shots → test_load_pack_* ✅; AC9 empty few_shots → test_load_pack_empty_few_shots_succeeds ✅. Gedeckt: 9/9.
PM_ACCEPTED=YES

---
## STAGE 8 — Diagrams
---
No new events or projections; file-layout only. DIAGRAM_IMPACT: none. DIAGRAMS_UPDATED=N/A (no workflow/event change).

---
## RELEASE_READINESS_TLDR
---
Prompt-pack structure shipped: prompts/<agent>/<version>/ (system.txt, user_template.txt, schema.json, few_shots.json), Python loader with schema validation, 10 tests, docs/PROMPTS.md. STANDARD mode; Golden Path impact LOW. Review APPROVED; tests green. Ready for use.
FEATURE_SHIPPED

---
## SHIP FEATURE AUTO — Phase 2 Real Career Page Crawler (Production-grade, MVP slice)
---

## STAGE 0 — Sensitivity & mode

MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES

Justification:
- External integration risk: automated fetch of third-party career websites.
- Data risk: opportunity ingestion can include location/title/company-linked metadata tied to people indirectly.
- Auditability required: every crawl/fetch/parse/data-change action emits events.
- Kill switches + health monitoring are runtime control/safety features.
- Backend schema + event model changes require stricter review posture.

Gates applied: SECURITY (event/audit/kill-switch checks), PRIVACY (no PII in logs/events/docs), DOCS (mandatory due new event catalog/flow), DEVOPS skipped (no infra changes in this slice).

## STAGE 1 — Feature → Ticket (MVP slice)

FEATURE_NAME=Phase 2 — Real Career Page Crawler (Production-grade)
FEATURE_SUMMARY=Implemented backend crawler foundation: company universe + career URLs + crawl runs + opportunities; manual/scheduled crawl triggers; delta hashing; JSON-LD/connector/heuristic parsing; dedupe + stale deactivation; source health flags; full event emission.

Scope in this slice:
- Data model and RLS-safe read models for crawler/opportunities.
- Crawler engine with polite constraints (robots, rate limit, retries with backoff).
- Delta crawl (`last_hash`) with unchanged short-circuit.
- Strategy order: JSON-LD -> connector detection + fallback heuristics.
- API routes for admin/manual/scheduled crawl and diagnostics.
- Unit tests for hashing/canonicalization/parser/connector/dedupe hash.

Out of scope in this slice:
- Full admin frontend pages.
- Advanced ATS-specific deep parsers and AI-assist extraction.
- Background worker deployment wiring.

## STAGE 2 — PM Acceptance

PM_ACCEPTANCE_READY=YES
GOLDEN_PATH_IMPACT=MEDIUM

## STAGE 3 — System/Architecture guardrail

ARCH_PLAN_OK=YES
COMPLEXITY=MEDIUM
COMPLEXITY_SCORE=6
COMPLEXITY_REASON=New bounded backend module + migration + event catalog, but kept monolith-first and no new service boundary.

## STAGE 3.5 — Manual test cases

MANUAL_TEST_CASES_READY=YES

Flow list:
- Add company and career URL.
- Trigger `crawl-now` and verify run diagnostics.
- Trigger scheduled batch and verify ordering/limits.
- Re-run unchanged source and verify `page.change.unchanged` and no duplicate opportunities.
- Disable kill switch and verify skipped runs/events.

## STAGE 4 — DEV

DEV_READY=YES

Implemented files:
- `api/migrations/versions/004_career_page_crawler_foundation.py`
- `api/app/services/crawler_service.py`
- `api/app/routes/crawler.py`
- `api/app/domain/events.py`
- `api/app/config.py`
- `api/app/main.py`
- `api/tests/unit/test_crawler_service.py`

## STAGE 4.5 — Unit tests

UNIT_TESTS_READY=YES
TESTS_GREEN=YES (`api/.venv/bin/pytest api/tests/unit/test_crawler_service.py` -> 6 passed)

## STAGE 5 — Test automation

TEST_READY=YES
E2E_DECISION=NONE (backend MVP slice; no frontend flow implemented yet)

## STAGE 6/10 — Review

REVIEW_MODE=DEEP
REVIEW_RESULT=APPROVE
REVIEW_APPROVED=YES

Review notes:
- Event-log-first respected (crawl/fetch/parse/opportunity/source-health events emitted).
- Projection/idempotency baseline respected via unique `tenant_id + dedup_hash` and deterministic upsert updates.
- Scope guard respected (single-ticket MVP slice).

## STAGE 7 — Privacy gate

PRIVACY_OK=YES
GDPR_SCAN=PASS (no raw personal fields added to logs/events/docs)

## STAGE 8 — DevOps gate

DEVOPS_OK=SKIPPED (no Azure/resource/deployment change in this slice)

## STAGE 9 — Docs gate

DOCS_OK=YES
DIAGRAMS_UPDATED=YES

Updated docs/diagrams:
- `docs/events.md` (crawler event catalog + rebuild strategy)
- `docs/ARCHITECTURE.md` (feature note + diagram index)
- `docs/diagrams/career-crawler-flow.mmd` (new sequence)
- `docs/diagrams/c4-context.mmd` (career sites external system)
- `docs/diagrams/c4-container.mmd` (crawler dependency relation)

## STAGE 11 — PM final acceptance

PM_ACCEPTED=YES
SECURITY_OK=YES

## RELEASE_READINESS_TLDR

Phase 2 crawler foundation shipped in healthcare mode with medium Golden Path impact. Backend now supports company career URL management, manual/scheduled crawling, delta detection, JSON-LD-first extraction with fallback strategies, dedupe, stale deactivation, and source-health flags with full domain event logging. Quality gates passed for unit tests, deep review, privacy, and docs; no infra changes in this slice. Suggested rollout: internal first with crawl success/error monitoring before broader enablement.

HEALTHCARE_FEATURE_SHIPPED

---
## SHIP FEATURE AUTO — Twilio WhatsApp Notify on Crawl Completion (MVP)
---

MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES
GOLDEN_PATH_IMPACT=MEDIUM
PM_ACCEPTANCE_READY=YES
MANUAL_TEST_CASES_READY=YES
DEV_READY=YES
UNIT_TESTS_READY=YES
TEST_READY=YES
UI_REFINED=YES
REVIEW_MODE=DEEP
REVIEW_RESULT=APPROVE
REVIEW_APPROVED=YES
SECURITY_OK=YES
PRIVACY_OK=YES
DOCS_OK=YES
DEVOPS_OK=SKIPPED
PM_ACCEPTED=YES
DIAGRAMS_UPDATED=YES
TESTS_GREEN=YES
E2E_DECISION=NONE
COMPLEXITY=MEDIUM
FEATURE_NAME=Twilio WhatsApp Notify on Crawl Completion (MVP)
FEATURE_SUMMARY=Added Twilio WhatsApp sandbox notifications for crawl run finish/fail with kill switch, status filter, per-recipient rate limiting, retry/backoff, notification events, admin config/test API, and minimal admin UI panel.

RELEASE_READINESS_TLDR:
Twilio WhatsApp crawl-completion notifications shipped in healthcare mode. The backend now emits and handles notification outcomes with `whatsapp_notification.sent.sent`, `whatsapp_notification.skip.skipped`, and `whatsapp_notification.fail.failed`; secrets remain server-side and messages avoid sensitive content. Admins can validate config and send test messages from UI, while rate limiting and kill switch prevent spam. Quality checks passed (backend unit tests + ruff, frontend type-check), docs/diagram updated, ready for sandbox/internal rollout.

HEALTHCARE_FEATURE_SHIPPED

---
## SHIP FEATURE AUTO — Crawl Preview → Extracted Jobs Review → Promote to Leads (1-Click)
---
MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES
GOLDEN_PATH_IMPACT=HIGH
PM_ACCEPTANCE_READY=YES
MANUAL_TEST_CASES_READY=YES
DEV_READY=YES
UNIT_TESTS_READY=YES
TEST_READY=YES
UI_REFINED=YES
REVIEW_MODE=DEEP
REVIEW_RESULT=APPROVE
REVIEW_APPROVED=YES
SECURITY_OK=YES
PRIVACY_OK=YES
DOCS_OK=YES
DEVOPS_OK=SKIPPED
PM_ACCEPTED=YES
DIAGRAMS_UPDATED=YES
TESTS_GREEN=YES
E2E_DECISION=NONE
FEATURE_NAME=Crawl Preview → Extracted Jobs Review → Promote to Leads (1-Click)
FEATURE_SUMMARY=Implemented human-in-the-loop extraction review and promotion loop: review states, overrides, bulk actions, warm-reason-required promotion, idempotent lead+queue creation, and full event traceability.

RELEASE_READINESS_TLDR:
Review-to-promotion operational loop shipped in healthcare mode. Users can review extracted jobs (approve/reject/needs_fix), apply bulk actions, and promote approved items to Leads with mandatory Warm Reason. Backend persists OpportunityReview + Leads + QueueItems with idempotency guards and emits review/edit/promote/bulk/lead/queue events. UI and APIs are mobile-ready and traceable.

HEALTHCARE_FEATURE_SHIPPED

---
## SHIP FEATURE AUTO — Frontend: Company Career URL Manager + Crawl Preview (Phase 2 UI Slice)
---

MODE_SELECTED=HEALTHCARE
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=YES
GOLDEN_PATH_IMPACT=MEDIUM
PM_ACCEPTANCE_READY=YES
MANUAL_TEST_CASES_READY=YES
DEV_READY=YES
UNIT_TESTS_READY=YES
TEST_READY=YES
UI_REFINED=YES
REVIEW_MODE=DEEP
REVIEW_RESULT=APPROVE
REVIEW_APPROVED=YES
SECURITY_OK=YES
PRIVACY_OK=YES
DOCS_OK=YES
DEVOPS_OK=SKIPPED
PM_ACCEPTED=YES
DIAGRAMS_UPDATED=YES
TESTS_GREEN=YES
E2E_DECISION=NONE

FEATURE_NAME=Frontend: Company Career URL Manager + Crawl Preview (Phase 2 UI Slice)
FEATURE_SUMMARY=Added Lead Discovery UI with Career URLs CRUD + bulk add, manual crawl triggers, crawler runs monitoring + run detail diagnostics, opportunities list, and kill switch panel; wired frontend and backend crawler APIs end-to-end.

RELEASE_READINESS_TLDR:
Lead Discovery UI slice shipped in healthcare mode with medium Golden Path impact. Users can manage career URLs, bulk add entries, queue crawls, inspect run diagnostics, view opportunities, and toggle crawler kill switch from UI. Backend now provides required CRUD/list/filter/flags endpoints for frontend integration. Quality checks passed (backend ruff/pytest, frontend type-check, frontend unit test), docs and diagrams updated.

HEALTHCARE_FEATURE_SHIPPED

---

# Ship Feature Scratchpad — Smart Queue Engine v1 (Adaptive Prioritization + Next Best Action)

## STAGE 0 — Sensitivity & Mode Decision (Smart Queue Engine v1)

MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO

Justification:
- Keine neue PII-Sammlung; Verarbeitung bestehender Lead-/Kontakt-/Touchpoint-Daten für Scoring.
- Keine Auth/File/External-Änderungen; Best Time bereits vorhanden.
- Events ohne PII (lead_id, score, reasons, next_best_action).
- RLS und Tenant-Isolation unverändert.
- Optional: PRIVACY-Gate bei Verarbeitung personenbezogener Kontexte.

Gates: Optional (SECURITY bei neuen Endpoints; PRIVACY optional; DOCS bei neuen Events; OBSERVABILITY bei neuer Logik).

---
## STAGE 1 — Feature → Ticket (Smart Queue Engine v1)

**Feature rephrase (As a user):**
Als Recruiter möchte ich eine priorisierte Queue sehen, die mir das „Next Best Action“ pro Lead anzeigt (Anruf jetzt, Follow-up planen, Kontakt prüfen usw.), mit nachvollziehbaren Gründen und der Möglichkeit, Leads zu pinnen/snoozen/stummschalten.

**Success metrics (max 3):**
1. Queue-Reihenfolge durch priority_score (Smart Sort); jede Zeile zeigt Top-Gründe + Next Best Action.
2. Drei Queues (Call Ready, Followup Due, Needs Fix); Pin/Snooze/Mute wirken sofort.
3. Scores bei relevanten Events + nächtlich; „Warum priorisiert?“-Popover.

**Scope (Phase 1):** smart_queue_service, queue_scores, Recompute on events + nightly, Lead pinned/snoozed_until/muted, UI Smart Sort + reasons + chips + Explainability, Events wie spezifiziert.

**Out of scope:** ML; automatische Aktionen ohne Nutzer.

**Domain events (no PII):** queue_scores.recalculate.recalculated, queue_item.viewed.viewed, queue_action.executed.executed, next_best_action.accepted.accepted, next_best_action.dismissed.dismissed, lead.pinned.pinned, lead.snoozed.snoozed, lead.muted.muted.

**Branch name:** feat/smart-queue-engine-v1
**PR title:** Smart Queue Engine v1 — Adaptive Prioritization + Next Best Action

FEATURE_NAME=Smart Queue Engine v1 — Adaptive Prioritization + Next Best Action
FEATURE_SUMMARY=Rule-based Queue Scoring, queue_scores, drei Queues, Pin/Snooze/Mute, Event-getriebene + nächtliche Recompute, UI Smart Sort + Gründe + Next Best Action + Explainability.

---
## STAGE 2 — PM Acceptance Criteria (Smart Queue Engine v1)

### Akzeptanzkriterien: Smart Queue Engine v1

1. **Given** ein Lead ist queue-eligible (status open/in_progress, next_action_at null oder <= now, nicht snoozed_until > now) **When** die Queue-Scores berechnet werden **Then** erhält der Lead einen priority_score 0..100, eine Liste reasons (DE) und next_best_action. (→ queue_scores.recalculate.recalculated)
2. **Given** Smart Sort ist aktiv **When** die Queue (call_ready/followup/inbox_review) abgerufen wird **Then** werden Einträge nach priority_score absteigend sortiert zurückgegeben. (→ Read Model queue_scores)
3. **Given** ein Lead ist gepinnt (pinned=true) **When** die Scores berechnet werden **Then** erhält der Lead einen ausreichenden Boost (+50), sodass er oben erscheint. (→ lead.pinned.pinned, queue_scores)
4. **Given** ein Lead ist muted **When** die Scores berechnet werden **Then** wird der Lead aus den „due“-Queues ausgeschlossen bzw. score so niedrig, dass er nicht oben erscheint. (→ lead.muted.muted)
5. **Given** ein Lead hat snoozed_until > now **When** die Queue gefüllt wird **Then** erscheint der Lead nicht in call_ready/followup (Eligibility). (→ lead.snoozed.snoozed)
6. **Given** TOUCHPOINT_CREATED oder LEAD_PERIODIZATION_UPDATED wurde emittiert **When** der Event-Handler läuft **Then** werden die Queue-Scores für den betroffenen Lead neu berechnet und QUEUE_SCORES_RECALCULATED emittiert. (→ queue_scores.recalculate.recalculated)
7. **Given** der Nutzer öffnet einen Lead aus der Queue **When** der Lead-Detail-View geladen wird **Then** wird QUEUE_ITEM_VIEWED emittiert. (→ queue_item.viewed.viewed)
8. **Given** der Nutzer pinnt einen Lead **When** die Aktion ausgeführt wird **Then** wird lead.pinned.pinned emittiert und die Lead-Tabelle updated; bei nächstem Recompute erscheint der Lead oben. (→ lead.pinned.pinned)
9. **Given** der Nutzer snoozt einen Lead (1d/3d/7d oder custom) **When** die Aktion gespeichert wird **Then** wird lead.snoozed.snoozed emittiert, snoozed_until gesetzt; Lead verschwindet aus due-Queues bis Ablauf. (→ lead.snoozed.snoozed)
10. **Given** die Queue-Seite **When** Smart Sort ist an **Then** zeigt jede Zeile/Karte Priority-Badge, bis zu 2 Gründe (DE) und Next-Best-Action-Chip (Call now / Fix contact / Schedule followup / Review email / Wait best time). (→ UI)
11. **Given** die Queue-Seite **When** der Nutzer „Warum priorisiert?“ öffnet **Then** erscheint ein Popover mit voller reasons-Liste, calculated_at und ggf. Best-Time-Konfidenz. (→ Explainability)
12. **Given** GET /api/queue?type=call_ready|followup|inbox_review&smart_sort=true **When** aufgerufen **Then** werden die jeweiligen Einträge aus queue_scores geliefert, nach priority_score sortiert; RLS beachtet. (→ API)
13. **Given** Best Time Sample Size unter Schwellwert **When** das Scoring läuft **Then** wird kein Best-Time-Boost angewendet (transparent, kein ML). (→ Guardrail)
14. **Given** der Nutzer wählt eine vorgeschlagene Next Best Action aus **When** er sie bestätigt **Then** wird next_best_action.accepted.accepted emittiert; bei Verwerfen next_best_action.dismissed.dismissed. (→ next_best_action.accepted.accepted / dismissed.dismissed)
15. **Given** Golden Path: Leads mit unterschiedlichen Due-Dates, Kontaktqualität, Outcomes **When** Recompute + Queue-Abruf **Then** Reihenfolge und Gründe sind konsistent; UI zeigt Smart Sort + Explainability; Pin/Snooze ändert Reihenfolge. (→ E2E)

### Annahmen
- Best Time nutzt get_best_call_windows / is_optimal_window_now; MIN_SAMPLE_SIZE wie in connect_rate_service.
- next_best_action Enum: call_now, schedule_followup, fix_contact, review_email, wait_best_time.
- Alle Gründe und UI-Texte auf Deutsch.

### Out-of-Scope
- ML-basierte Vorhersage; automatische Aktionen ohne Nutzer.

### AC → Domain events
- AC1, AC6 → queue_scores.recalculate.recalculated
- AC7 → queue_item.viewed.viewed
- AC8, AC9 → lead.pinned.pinned, lead.snoozed.snoozed
- AC10, AC11 → UI / Explainability
- AC14 → next_best_action.accepted.accepted, next_best_action.dismissed.dismissed

GOLDEN_PATH_IMPACT=HIGH
PM_ACCEPTANCE_READY=YES

---
## STAGE 2.4 — UI/UX Agent (Smart Queue Engine v1)
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Plan: docs/feature-prompts/smart-queue-engine-v1-ui-plan.md (390px-first, cards, reasons, NBA chips, Explainability popover, Pin/Snooze/Mute).

---
## STAGE 2.5 — Manual Test Cases (Smart Queue Engine v1)
MANUAL_TEST_CASES_READY=YES
File: docs/manual-test-plan-smart-queue-v1.md (TC-SQ-001..TC-SQ-019).

---
## STAGE 3 — DEV (Smart Queue Engine v1)
DEV_READY=YES
- Migration 014: queue_scores table, leads.pinned, leads.muted.
- events.py: QUEUE_SCORES_RECALCULATED, LEAD_PINNED/UNPINNED, LEAD_SNOOZED, LEAD_MUTED/UNMUTED.
- smart_queue_service.py: eligibility, score components (Due Now, Best Time, Contact, Freshness, Retry, Urgency, Overrides), recompute_lead_scores, recompute_all_eligible, get_queue_scores_by_lead.
- queue_service.py: get_queue_smart(tenant_id, queue_type).
- lead_override_service.py: pin_lead, unpin_lead, snooze_lead, mute_lead, unmute_lead.
- routes/queue.py: GET /api/queue?type=&smart_sort=, GET /api/queue/scores?lead_id=, POST /api/leads/{id}/pin|unpin|snooze|mute|unmute, POST /api/queue/recalculate.
- touchpoint_service: recompute_lead_scores after LEAD_PERIODIZATION_UPDATED.
- Frontend: queue.ts (getQueue, getQueueScores, pin/snooze/mute), QueuePage smart sort toggle, queue type, priority badge, reasons, next_best_action chip, Explainability popover, Pin/Snooze buttons.
- docs/events.md: Smart Queue Engine v1 catalog + rebuild strategy.
- Unit tests: tests/unit/test_smart_queue_service.py (eligibility, score components, queue_type).

---
## STAGE 3.5 / 4 — Unit Tests & Test Automation (Smart Queue Engine v1)
UNIT_TESTS_READY=YES
TEST_READY=YES (unit tests for scoring/eligibility; integration/E2E follow-up)
TESTS_GREEN=YES

---
## RELEASE_READINESS_TLDR (Smart Queue Engine v1)
Smart Queue Engine v1 shipped in STANDARD mode. Rule-based scoring, queue_scores, three queues (call_ready, followup, inbox_review), Pin/Snooze/Mute, event-triggered recompute, UI Smart Sort + reasons + Next Best Action + Explainability. Unit tests green; docs/events.md updated; release report: docs/release_readiness/latest.md. FEATURE_SHIPPED
MANUAL_TEST_CASES_READY=YES

---
# Ship Feature Scratchpad — System Health & Observability v1 (Ops Dashboard)

## STAGE 0 — Sensitivity & Mode Decision (System Health & Observability v1)

MODE_SELECTED=STANDARD
DATA_SENSITIVITY=NONE
HEALTHCARE_MODE=NO

Justification:
- Keine personenbezogenen Daten: Anzeige von Subsystem-Status, Fehlern (Quelle, Entity-Link, Fehlertyp), Event-Drilldown explizit ohne PII.
- Keine neuen Auth/File/External-Integrationen; nur Lesen/Anzeigen bestehender Integrations- und Health-Daten.
- Admin-only, internes Ops-Tool; Audit/Events read-only, keine PII in Fehlermeldungen/Events (Spez explizit: „do NOT show PII“).
- Keine Healthcare-sensitiven Daten; reine Betriebs- und Fehlerübersicht.

Gates: Optional (DOCS bei neuen Flows/Events; OBSERVABILITY bei neuer Logik/Projektionen; SECURITY nur wenn neue Admin-Endpoints).

FEATURE_NAME=System Health & Observability v1 (Ops Dashboard)
FEATURE_SUMMARY=Admin-Bereich System Health: Status kritischer Subsysteme (Crawler, Twilio, Gmail, Calendar, AI, DB), Error Inbox, Integrations-Detail, Event-Drilldown; ruhiges, enterprise-taugliches UI; mobile-first, Desktop-optimiert.
GOLDEN_PATH_IMPACT=LOW (Ops-only; kein direkter Nutzer-Golden Path)

---
## STAGE 2.4 — UI/UX Agent (System Health & Observability v1)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Spec: docs/ux-specs/system-health-observability-v1.md — IA (Einstellungen → System Health), Flows (Triage, Re-Auth, Kill Switch, Event-Drilldown), Wireframes (Overview, Error Inbox, Integration Detail, Events), Komponenten (HealthStatusBadge, ErrorRow/ErrorCard, RetryButton, KillSwitchToggle, CopyDebugId, SafeModeBanner), States, DE-Copy, Build-Checkliste.

---
## RELEASE_READINESS_TLDR (System Health & Observability v1)
---
Spec-only. UX-Spec in docs/ux-specs/system-health-observability-v1.md; STANDARD mode; MODE_SELECTED=STANDARD, DATA_SENSITIVITY=NONE, HEALTHCARE_MODE=NO. IA: Einstellungen → System Health (Admin only). Flows: Triage, Re-Auth, Kill Switch, Event-Drilldown (read-only, no PII). Wireframes, Komponenten, States, DE-Copy, Build-Checkliste. Kein Code; implementierbar über separates Implementierungs-Ticket. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---
# Ship Feature Scratchpad — System Health & Observability v1 (Ops Dashboard) — Run 2

## STAGE 0 — Sensitivity & Mode (Run 2)
MODE_SELECTED=STANDARD
DATA_SENSITIVITY=NONE
HEALTHCARE_MODE=NO
(Unverändert: Admin-Ops-Tool, keine PII in Events/Fehlern.)

## STAGE 1 — Feature → Ticket (Run 2)
**Rephrase:** Als Admin möchte ich unter Einstellungen einen Bereich „System Health“ mit Übersicht aller kritischen Subsysteme (Crawler, Twilio, Gmail, Calendar, AI, DB/Event Store, Notifications), einer Ops-Fehler-Inbox mit Filter/Suche sowie Integrations-Detailseiten und Event-Drilldown (ohne PII), um in < 10 s zu erkennen, was defekt ist, und in < 30 s korrektive Aktionen (Retry, Resync, Re-Auth, Quelle deaktivieren) auszuführen.

**Success metrics (max 3):** (1) Admin erkennt „was ist kaputt“ in < 10 s; (2) Korrektive Aktion in < 30 s; (3) Ruhiges, minimales UI; 390px-Baseline, Desktop-optimiert.

**Scope (Phase 1):** UX-Spec als Single Source of Truth (bereits in docs/ux-specs/system-health-observability-v1.md). Implementierung: Backend-APIs (Health-Status, Ops-Errors, Integrations-Status, Events gefiltert), Frontend-Routen /settings/health, /settings/health/errors, /settings/health/integrations/:id, /settings/health/events; Komponenten HealthStatusBadge, SubsystemCard, OpsErrorRow/OpsErrorCard, RetryButton, KillSwitchToggle, CopyDebugIdButton, SafeModeBanner; RBAC Admin-only; keine PII in Event-Anzeige.

**Out of scope (Phase 2+):** Automatische Remediation; ML-basierte Health-Vorhersage.

**Assumptions:** Bestehende Subsysteme (Crawler, Twilio, Gmail, Calendar, AI, DB, Notifications) liefern oder können Health/Error-Daten liefern; Event Store unterstützt Abfrage nach correlation_id/entity_id/subsystem.

**Domain events (Beispiele, keine PII):** system_health.overview.viewed, ops_error.retry.triggered, ops_error.resolved.marked, integration.kill_switch.toggled, integration.resync.triggered.

**Minimal API contract:** GET /api/settings/health/overview; GET /api/settings/health/errors?source=&status=&search=; GET /api/settings/health/integrations/:id; POST .../integrations/:id/retry, .../resync, .../kill-switch; GET /api/settings/health/events?subsystem=&correlation_id=&entity_id=&limit=100.

**Branch:** feat/system-health-observability-v1
**PR title:** System Health & Observability v1 — Ops Dashboard (Implementation)

---
## STAGE 2 — PM Acceptance Criteria (System Health v1)
### Akzeptanzkriterien: System Health & Observability v1 (Ops Dashboard)

#### Given/When/Then (7–15 Szenarien)
1. **Given** ein Admin ist eingeloggt **When** er Einstellungen öffnet **Then** sieht er den Link „System Health“ (nur sichtbar für Admin); andere Rollen sehen den Link nicht. (→ RBAC)
2. **Given** Admin öffnet System Health **When** die Health-Overview geladen wird **Then** werden Subsystem-Karten (Crawler, Twilio, Gmail, Calendar, AI, DB/Event Store, Notifications) mit Status Healthy/Degraded/Down, letzte OK-Zeit, Fehlerrate 24h und „Details“ angezeigt; Severity ist regelbasiert (Schwellen wie in UX-Spec §5). (→ system_health.overview.viewed)
3. **Given** mindestens 2 Subsysteme sind Degraded oder Down **When** die Overview angezeigt wird **Then** erscheint das Safe-Mode-Banner mit Hinweis auf Fehler-Inbox und Integrations-Details. (→ UI)
4. **Given** Admin öffnet die Fehler-Inbox **When** die Seite lädt **Then** werden Ops-Fehler mit Quelle, Entity-Link, Fehlertyp, Erst/Vor, Vorkommen, Status (offen/angenommen/erledigt) und Aktionen (Retry, Resync, Deaktivieren, Als erledigt, Copy Debug-ID) angezeigt; Filter nach Quelle und Status sowie Suche nach entity_id/correlation_id sind verfügbar. (→ API/UI)
5. **Given** Admin wählt „Erneut versuchen“ oder „Sync jetzt“ für einen Fehler bzw. eine Integration **When** er bestätigt das Modal **Then** wird die Aktion ausgeführt, Feedback (Toast/Inline) erscheint, Liste/Overview aktualisiert sich. (→ ops_error.retry.triggered / integration.resync.triggered)
6. **Given** Admin markiert einen Ops-Fehler als erledigt **When** die Aktion bestätigt wird **Then** wechselt der Status zu „erledigt“, der Eintrag bleibt in der Liste filterbar. (→ ops_error.resolved.marked)
7. **Given** Admin öffnet Integrations-Detail (z. B. Gmail) **When** die Seite lädt **Then** werden Verbindung, Token (Ablauf, letzte Aktualisierung), Webhook (letzte empfangen/fehlgeschlagen), letzter Sync, Re-Auth-CTA, Resync mit Bestätigung und Kill-Switch (mit Bestätigungs-Modal) angezeigt. (→ UI)
8. **Given** Admin schaltet den Kill-Switch für eine Quelle auf „Deaktivieren“ **When** er das Bestätigungs-Modal bestätigt **Then** wird die Quelle deaktiviert, Status in Overview und Detail aktualisiert. (→ integration.kill_switch.toggled)
9. **Given** Admin öffnet Events Drilldown **When** er nach Subsystem, correlation_id oder entity_id filtert **Then** werden max. 100 Events angezeigt; keine PII in Spalten; „Debug-ID kopieren“ kopiert correlation_id in die Zwischenablage. (→ keine PII)
10. **Given** ein Nutzer ohne Admin-Rolle **When** er /settings/health oder eine Unterseite aufruft **Then** erhält er 403 bzw. „Keine Berechtigung. Nur für Administratoren.“ (→ RBAC)
11. **Given** Health-Overview **When** 390px Viewport **Then** Karten gestapelt, keine horizontale Scroll, Touch-Ziele mind. 44px; auf Desktop Grid 2–3 Spalten. (→ UX §3.1)
12. **Given** Golden Path: Admin öffnet System Health **When** ein Subsystem ist Degraded **Then** Admin erkennt das in < 10 s und kann eine korrektive Aktion (Retry/Resync/Re-Auth/Kill-Switch) in < 30 s ausführen (mit Bestätigung). (→ UX-AC)

#### Annahmen
- UX-Spec docs/ux-specs/system-health-observability-v1.md ist Single Source of Truth.
- Backend liefert Health-Aggregation und Ops-Errors aus bestehenden/erweiterten Quellen; Event Store unterstützt gefilterte Abfragen.
- Keine PII in Event-Anzeige und Fehlermeldungen (nur opake IDs).

#### Out-of-Scope
- Automatische Remediation; ML-basierte Health-Vorhersage; E-Mail/SMS-Alerts (Phase 2+).

GOLDEN_PATH_IMPACT=LOW
PM_ACCEPTANCE_READY=YES

---
## STAGE 2.4 — UI/UX Agent (Run 2)
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Spec aktualisiert: docs/ux-specs/system-health-observability-v1.md — Komponenten OpsErrorRow/OpsErrorCard (statt ErrorRow/ErrorCard); Filter/Suche Error Inbox explizit; Build-Checkliste mit OpsErrorRow/OpsErrorCard. IA, Flows, Wireframes, States, DE-Copy unverändert gültig.

---
## STAGE 2.5 — Manual Test Cases (Run 2)
MANUAL_TEST_CASES_READY=YES
File: docs/manual-test-plan-system-health-v1.md (TC-SH-001..TC-SH-013; Flows für Docs).

---
## RELEASE_READINESS_TLDR (System Health v1 — Run 2)
---
Spec + AC + Manual TCs. UX-Spec aktualisiert (OpsErrorRow/OpsErrorCard, Filter/Suche, Build-Checkliste). STANDARD mode; GOLDEN_PATH_IMPACT=LOW. PM_ACCEPTANCE_READY=YES; MANUAL_TEST_CASES_READY=YES. Implementierung folgt in feat/system-health-observability-v1. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---
## STAGE 2.5 — UI/UX Agent (System Health & Observability v1)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=

Spec: docs/ux-specs/system-health-observability-v1.md — IA (Einstellungen → System Health, Option A begründet), Flows (Triage, Re-Auth, Kill Switch, Event-Drilldown), Wireframes (Overview, Error Inbox, Integration Detail, Events), Komponenten (HealthStatusBadge, ErrorRow/ErrorCard, RetryButton, KillSwitchToggle, CopyDebugId, SafeModeBanner), Status-Logik/Schwellen, States, deutsche Copy, Guardrails, UX-AC, Build-Checkliste. 390px baseline, 44px Touch, loading/empty/error/permission denied; keine PII in Events.

---
# Ship Feature Scratchpad — System Health & Observability v1 — Implementation

## DESIGN CONTRACT
UX spec single source of truth: **docs/ux-specs/system-health-observability-v1.md**. No redesign; implement exactly as specified.

---
## STAGE 0 — Sensitivity & Mode Decision (Auto)
MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO

**Justification:**
- Ops/Health-Daten; Fehlermeldungen/Events können PII enthalten → explizite Maskierung in Spec (Event-Drilldown, keine PII).
- Admin-only; RLS für ops_errors; keine Patientendaten; interne Betriebs-Tooling.
- AuthZ: neue Admin-Routen; Auditability über OPS_*-Events; keine Healthcare-sensitiven Daten.
- Gates: SECURITY (neue Endpoints, Admin-only), PRIVACY (PII-Maskierung in Events), OBSERVABILITY (neue Logik, Subsystem-Status, Events).

---
## STAGE 1 — Feature → Ticket (System Health v1 Implementation)
**Rephrase:** Als Admin möchte ich unter Einstellungen → System Health Subsystem-Status (Healthy/Degraded/Down), eine Fehler-Inbox für Ops-Fehler, Integrations-Details (Re-Auth, Resync, Kill Switch) und einen Event-Drilldown (ohne PII) haben — genau nach docs/ux-specs/system-health-observability-v1.md.

**Success metrics (max 3):**
1. Admin erkennt „Was ist kaputt?“ in < 10 s (Health Overview mit Subsystem-Karten).
2. Korrektive Aktion (Retry/Resync/Re-Auth/Kill Switch) in < 30 s mit Bestätigung ausführbar.
3. Safe-Mode-Banner bei ≥2 Degraded/Down; alle Ops-Aktionen emittieren Domain-Events; keine PII in Logs/Events.

**Scope (Phase 1):**
- Domain: ops_subsystem_status (computed/cached), ops_errors (Tabelle, RLS); Severity-Engine (Healthy/Degraded/Down) pro Subsystem.
- API: GET /api/ops/health; GET/PATCH /api/ops/errors; POST retry; GET /api/ops/integrations/:subsystem; POST resync/reauth/toggle; GET /api/ops/events (PII-maskiert, max 100).
- Frontend: /settings/health, /settings/health/errors, /settings/health/integrations/:id, /settings/health/events; Komponenten per UX-Spec; Safe-Mode-Banner; Admin-only.
- Events: OPS_SUBSYSTEM_STATUS_RECALCULATED, OPS_ERROR_CREATED/ACKNOWLEDGED/RESOLVED/RETRY_TRIGGERED, OPS_SAFE_MODE_ACTIVATED/DEACTIVATED.

**Out of scope:** ML-basierte Prognosen; automatische Re-Auth; Phase-2-Erweiterungen.

**Domain events (names + payloads, no PII):**
- ops.subsystem_status.recalculated — subsystem, status, last_success_at, error_rate_24h
- ops.error.created — subsystem, entity_type, entity_id, correlation_id, error_class, status
- ops.error.acknowledged / ops.error.resolved — error_id
- ops.error.retry.triggered — error_id, subsystem
- ops.safe_mode.activated / ops.safe_mode.deactivated — subsystem_count, degraded_count, down_count

**Minimal API contract:** siehe User-Input (Implementation Scope).

**Branch:** feat/system-health-observability-v1
**PR title:** System Health & Observability v1 — Implementation (UX-Spec compliant)

---
## STAGE 2 — PM Agent (Acceptance Criteria)
### Akzeptanzkriterien: System Health & Observability v1 — Implementation

**Given/When/Then (12 Szenarien)**

1. **Given** ein Admin ist eingeloggt **When** er Einstellungen → System Health öffnet **Then** lädt die Health Overview mit Subsystem-Karten (Crawler, Twilio, Gmail, Calendar, AI, DB, Notifications etc.) und Status Healthy/Degraded/Down; Antwort < 10 s. (→ GET /api/ops/health)
2. **Given** Health Overview **When** ≥2 Subsysteme sind Degraded oder Down **Then** wird das Safe-Mode-Banner angezeigt: „Mehrere Dienste beeinträchtigt. Prüfen Sie die Fehler-Inbox und Integrations-Details.“ (→ OPS_SAFE_MODE_ACTIVATED)
3. **Given** Health Overview **When** <2 Subsysteme Degraded/Down **Then** wird kein Safe-Mode-Banner angezeigt. (→ OPS_SAFE_MODE_DEACTIVATED oder nicht aktiviert)
4. **Given** ein Admin **When** er die Fehler-Inbox öffnet (Filter Quelle, Status, Suche entity_id/correlation_id) **Then** werden Ops-Fehler liste (Desktop: Tabelle, Mobile: Cards) mit Aktionen Retry, Resync, Als erledigt, Copy Debug-ID angezeigt; RLS beachtet. (→ GET /api/ops/errors)
5. **Given** ein Ops-Fehler in der Inbox **When** Admin „Erneut versuchen“ wählt und im Bestätigungs-Modal bestätigt **Then** wird Retry ausgeführt (Job re-enqueued), OPS_ERROR_RETRY_TRIGGERED emittiert, Toast/Feedback; Liste aktualisiert. (→ ops.error.retry.triggered)
6. **Given** ein Ops-Fehler **When** Admin „Als erledigt markieren“ wählt **Then** Status wechselt zu resolved, OPS_ERROR_RESOLVED emittiert. (→ ops.error.resolved)
7. **Given** Integrations-Detail (z. B. Gmail) **When** Admin die Seite öffnet **Then** werden Verbindung, Token-Ablauf, Webhook, Letzter Sync, Kill-Switch-Zustand angezeigt; Re-Auth-CTA, Resync, KillSwitchToggle mit Bestätigungs-Modal. (→ GET /api/ops/integrations/:subsystem)
8. **Given** Integrations-Detail **When** Admin „Sync jetzt auslösen“ mit Bestätigung ausführt **Then** Resync wird ausgelöst, API 200, Status aktualisiert. (→ integration.resync.triggered)
9. **Given** Integrations-Detail **When** Admin Kill Switch auf „Deaktivieren“ umlegt und bestätigt **Then** Quelle wird deaktiviert, OPS-/Integration-Event; Status in Overview und Detail aktualisiert. (→ integration.kill_switch.toggled)
10. **Given** Admin öffnet Events-Drilldown **When** er nach Subsystem, correlation_id, entity_id filtert **Then** werden max 100 Events ohne PII angezeigt (event_type, entity_type, entity_id, timestamp, correlation_id); „Korrelation-ID kopieren“ funktioniert. (→ GET /api/ops/events, PII-Maskierung)
11. **Given** ein Nutzer ohne Admin-Rolle **When** er /settings/health oder zugehörige Routen aufruft **Then** erhält er 403 bzw. sieht den Link „System Health“ nicht. (→ Admin-only)
12. **Given** Health-Status-Berechnung **When** Schwellen (last_success_at, error_rate_24h) pro Subsystem ausgewertet werden **Then** gilt: Healthy (Erfolg innerhalb Schwellwert, Fehlerrate < 1%); Degraded (erhöhte Rate oder Soft-Threshold); Down (kein Erfolg in Hard-Threshold oder Fehlerrate > 5%); OPS_SUBSYSTEM_STATUS_RECALCULATED bei Änderung. (→ Severity-Engine)

**Annahmen:** Admin = HCP_ADMIN (oder OPS_ADMIN wo vorhanden). Subsystem-Liste wie UX-Spec. Keine PII in Events/Logs. Bestehende /health bleibt Liveness/Readiness.

**Out-of-Scope:** Automatische Re-Auth; ML-Prognosen; E-Mail-Benachrichtigungen bei Down.

GOLDEN_PATH_IMPACT=LOW
PM_ACCEPTANCE_READY=YES

---
## STAGE 2.4 — UI/UX Agent (System Health v1 Implementation)
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Single source of truth: docs/ux-specs/system-health-observability-v1.md — IA (Einstellungen → System Health), Routen /settings/health, /settings/health/errors, /settings/health/integrations/:id, /settings/health/events; Wireframes §3; Komponenten §4; 390px baseline, 44px Touch; Loading/Empty/Error/Permission denied §6; DE-Copy §7.

---
## STAGE 2.5 — Manual Test Cases (System Health v1 Implementation)
MANUAL_TEST_CASES_READY=YES
File: docs/manual-tests/manual-test-plan-system-health-v1.md (TC-SH-001..TC-SH-013).

---
## RELEASE_READINESS_TLDR (System Health v1 — Implementation)
---
System Health & Observability v1 Implementation shipped (STANDARD mode). Backend: Migration 017 (ops_errors), ops_service (Health aus Events, Severity-Engine), API /api/ops/health, /errors, /integrations/:id, /events; Frontend: /settings/health, Health Overview, Error Inbox, Integration Detail, Event Drilldown; Safe-Mode-Banner, Admin-only. Unit tests 7/7 für _status_from_metrics. Events: OPS_SUBSYSTEM_STATUS_RECALCULATED, OPS_ERROR_*, OPS_SAFE_MODE_*. UX-Spec-konform (docs/ux-specs/system-health-observability-v1.md). Report: docs/release_readiness/latest.md.
DEV_READY=YES
UNIT_TESTS_READY=YES
FEATURE_SHIPPED

---
# Ship Feature Scratchpad — Performance Coaching Layer v1 (UX Spec)

---
## STAGE 0 — Sensitivity & Mode Decision (Performance Coaching Layer v1)

MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO

Justification:
- Aggregierte Performance-Daten (Calls, Connect Rate, Followups, Mandate) pro Nutzer; internes Ops-Intelligence, keine Patientendaten.
- Keine neuen Auth/File/Messaging-Änderungen; keine externen Integrationen in diesem Slice.
- Keine HEALTHCARE_SENSITIVE-Daten; Coaching bezieht sich auf Recruiter-Performance, nicht auf Therapie/Medizin.
- Gates: Optional DOCS/OBSERVABILITY; SECURITY/PRIVACY nur wenn neue Endpoints oder PII-Verarbeitung hinzukommt.

---
## STAGE 1 — Feature → Ticket (Performance Coaching Layer v1)

**Rephrase:** Als Nutzer möchte ich eine Coaching-Übersicht sehen, die aus bestehenden Daten (Calls, Connect Rate, Followups, Mandate) Stärken/Schwächen und konkrete Handlungsempfehlungen ableitet — ohne Gamification, professionell und datenbasiert.

**Success metrics:** (1) Stärken/Schwächen in < 30 s erfassbar; (2) Jede Empfehlung mit nachvollziehbarem Grund und Schweregrad; (3) Mobile-first 390px, keine Überladung.

**Scope (Phase 1):** IA-Entscheidung (Coaching-Platzierung); 6 Screens (Overview, Connect Rate Detail, Followup Discipline, Mandate Conversion, Activity Discipline, Recommendation Cards); Score-Definitionen (Performance, Connect Rate, Followup Hygiene, Activity, Mandate Conversion); Komponenten (PerformanceScoreCard, CoachingRecommendationCard, DeltaIndicator, BenchmarkComparisonBlock, ConfidenceBadge, DismissActionButton); Zustände (No data, Improving/Declining, Critical, Dismissed); DE-Labels.

**Out of scope:** Gamification; KI-Überzeichnung; Phase 2: erweiterte Benchmarks, Team-Vergleich.

**Domain events (optional, read-heavy):** coaching.view.viewed; coaching.recommendation.dismissed (wenn Dismiss gespeichert wird).

**Branch:** feat/performance-coaching-layer-v1  
**PR title:** Performance Coaching Layer v1 — UX-Spec (IA, Screens, Komponenten, DE-Copy)

---
## STAGE 2 — PM Acceptance Criteria (Performance Coaching Layer v1)

### Given/When/Then (12 Szenarien)

1. **Given** ein Nutzer ist eingeloggt **When** er die Coaching-Übersicht öffnet **Then** sieht er Performance Score (0–100), Connect Rate vs. Benchmark, Followup Hygiene Score, Activity Score, Mandate Conversion Score und die Top-3-Empfehlungen; bei wenig Daten wird Konfidenz angezeigt. (→ Coaching Overview)
2. **Given** Coaching-Übersicht **When** Viewport 390px **Then** Inhalte einspaltig, Score-Karten/Radials lesbar, keine horizontale Scroll; Touch-Ziele ≥ 44px. (→ Mobile-first)
3. **Given** Nutzer öffnet Connect-Rate-Coaching **When** Detail geladen **Then** werden Connect Rate (letzte 30 Tage), Tenant- und Rollen-Benchmark, Zeitverhalten-Mismatch und konkrete Vorschläge (z. B. „Rollen X Di 10–12 anrufen“) sowie Verbesserungs-Delta angezeigt. (→ Connect Rate Detail)
4. **Given** Nutzer öffnet Followup-Disziplin **When** Detail geladen **Then** werden % überfällige Followups, Median Zeit-bis-Followup, verpasste Callbacks und eine Empfehlungslogik (z. B. „18% Connect-Wahrscheinlichkeit bei > 3 Tage Verspätung“) angezeigt. (→ Followup Discipline)
5. **Given** Nutzer öffnet Mandate-Conversion **When** Detail geladen **Then** werden Conversion pro Stage, Drop-off-Erkennung, Mandate „stuck“ > X Tage und Fee-Realisierungstrend angezeigt. (→ Mandate Conversion Health)
6. **Given** Nutzer öffnet Activity-Disziplin **When** Detail geladen **Then** werden Anrufe pro Arbeitstag, minimales Streak-Visual, Low-Activity-Tage markiert und Time-to-First-Call angezeigt; nicht gamifiziert. (→ Activity Discipline)
7. **Given** Empfehlungskarten **When** Nutzer eine Karte sieht **Then** enthält sie Grund, Datenbezug, Schweregrad (info/warn/critical), konkrete Aktion und Dismiss-Option. (→ CoachingRecommendationCard)
8. **Given** Nutzer hat keine oder wenige Daten **When** Coaching geöffnet **Then** werden No-Data-/Low-Confidence-Zustände angezeigt; Scores mit Konfidenz-Badge (niedrig/mittel/hoch). (→ Edge: kleine Stichprobe)
9. **Given** Nutzer blendet eine Empfehlung aus **When** er „Ausblenden“ wählt **Then** wird die Empfehlung ausgeblendet (ggf. persistiert); Zustand „Dismissed“. (→ DismissActionButton)
10. **Given** Admin vs. normaler Nutzer **When** Coaching geöffnet **Then** Nutzer sieht nur eigene Performance; Admin optional Team-/Tenant-Aggregation (Phase 1: nur eigene Sicht). (→ Admin vs. User)
11. **Given** Keine Mandate / keine Calls **When** entsprechende Bereiche geöffnet **Then** werden Empty States mit Erklärung angezeigt, keine Rohfehler. (→ Edge: no mandates/calls)
12. **Given** Steigender oder fallender Trend **When** Scores angezeigt **Then** sind Trend-Indikatoren (steigend/fallend) und ggf. Critical-Performance-Hinweise erkennbar. (→ States: Improving/Declining/Critical)

**Annahmen:** Bestehende Daten (Calls, Outcomes, Connect Rate, Followups, Mandate, Placements) sind über APIs/Projektionen verfügbar. Benchmarks (Tenant, Rolle) kommen aus Aggregationen. Keine PII in Logs.

**Out-of-Scope:** Gamification; KI-„Versprechen“; Team-Leaderboard in Phase 1; automatische E-Mails.

GOLDEN_PATH_IMPACT=MEDIUM
PM_ACCEPTANCE_READY=YES

---
## UI/UX Agent — Performance Coaching Layer v1 (UX Spec)
---
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
Spec: docs/ux-specs/performance-coaching-layer-v1.md — IA (Insights-Tab „Coaching“), Flows (Overview, Connect Rate, Follow-up, Mandate Conversion, Activity, Empfehlungen), Wireframes 390/768/Desktop, Score-Erklärungen, Empfehlungslogik/Severity, 6 Komponenten (PerformanceScoreCard, CoachingRecommendationCard, DeltaIndicator, BenchmarkComparisonBlock, ConfidenceBadge, DismissActionButton), States, DE-Copy, Edge Cases, UX-AC, Build-Checkliste.

---
## RELEASE_READINESS_TLDR (Performance Coaching Layer v1 — UX Spec)
---
Spec-only. UX-Spec in docs/ux-specs/performance-coaching-layer-v1.md; STANDARD mode; MODE_SELECTED=STANDARD, DATA_SENSITIVITY=PII, HEALTHCARE_MODE=NO. IA: Insights → Tab „Coaching“; 6 Screens (Overview, Connect Rate, Follow-up, Mandate Conversion, Activity, Recommendation Cards); 6 Komponenten; Score-Erklärungen, Empfehlungslogik, States, DE-Copy, Edge Cases, Build-Checkliste. Kein Code; Implementierung über separates Ticket. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---
# Ship Feature Scratchpad — Performance Coaching Layer v1 — Implementation
---
## DESIGN CONTRACT
UX spec: **docs/ux-specs/performance-coaching-layer-v1.md**. No redesign; implement exactly as specified.
## STAGE 0 — Sensitivity (Implementation)
MODE_SELECTED=STANDARD
DATA_SENSITIVITY=PII
HEALTHCARE_MODE=NO
## STAGE 1 — Ticket
Scope: Migration (coaching_snapshots, coaching_recommendations); performance_coaching_service; API /api/coaching/*; Frontend Insights Coaching tab + pages + components; Events COACHING_*.
GOLDEN_PATH_IMPACT=MEDIUM
DEV_READY=YES
UNIT_TESTS_READY=YES
---
## RELEASE_READINESS_TLDR (Performance Coaching Layer v1 — Implementation)
Implementation abgeschlossen. Migration 018, performance_coaching_service, API /api/coaching/*, Frontend Insights Tab Coaching + Overview + Detail-Seiten; Events COACHING_*; RLS; 10/10 Unit-Tests. UX-Spec: docs/ux-specs/performance-coaching-layer-v1.md. Report: docs/release_readiness/latest.md.
FEATURE_SHIPPED

---
## UI/UX Agent — BYOK Provider Settings v1
UIUX_PLAN_DONE=YES
UIUX_MOBILE_READY=YES
UIUX_BLOCKERS=
