import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { spawnSync } from "child_process";

declare const process: { cwd(): string; exit(code: number): never };
declare const Bun: { stdin: { json(): Promise<StopHookInput> } };

interface StopHookInput {
  conversation_id: string;
  status: "completed" | "aborted" | "error";
  loop_count: number;
}

const input: StopHookInput = await Bun.stdin.json();

const CWD = process.cwd();
const SCRATCHPAD = join(CWD, ".cursor", "scratchpad.md");
const MAX_ITERATIONS = 12;
const TEST_CMD = "./scripts/test.sh";

const SATISFACTION_AGENTS = [
  "PM", "DEV", "UNIT_TEST", "TEST_AUTOMATION", "UI_UX",
  "SECURITY", "PRIVACY", "DEVOPS", "DOCS", "OBSERVABILITY",
  "REVIEW", "E2E", "ACCESSIBILITY", "DE_COMPLIANCE", "SPEC"
] as const;

const RECHECK_CASCADE: Record<string, string[]> = {
  DEV: ["UNIT_TEST", "TEST_AUTOMATION", "REVIEW", "PM"],
  UNIT_TEST: ["REVIEW", "PM"],
  TEST_AUTOMATION: ["REVIEW", "PM"],
  SECURITY: ["DEV", "UNIT_TEST", "TEST_AUTOMATION", "REVIEW"],
  PRIVACY: ["DEV", "UNIT_TEST", "TEST_AUTOMATION", "REVIEW"],
  DOCS: [],
  UI_UX: ["E2E"],
  E2E: [],
  ACCESSIBILITY: ["UI_UX", "E2E"],
  DE_COMPLIANCE: ["DEV", "PRIVACY", "REVIEW"],
  // OBSERVABILITY is opt-in only — never triggered by orchestrator, manual cascade only
  OBSERVABILITY: ["REVIEW"],
  REVIEW: [],           // Review-Fix braucht keinen weiteren Cascade
  DEVOPS: ["REVIEW"],   // DevOps-Fix → REVIEW erneut
  SPEC: ["PM"],         // Spec-Fix → PM muss neu prüfen
  PM: [],               // PM ist letztes Gate
};

if (input.status !== "completed") {
  console.log(JSON.stringify({}));
  process.exit(0);
}

if (input.loop_count >= MAX_ITERATIONS) {
  append(`\n[ops_orchestrator] STOP: reached MAX_ITERATIONS=${MAX_ITERATIONS}\n`);
  console.log(JSON.stringify({}));
  process.exit(0);
}

const sp = readScratchpad();

if (!sp.includes("ORCH:INIT")) {
  const touched = computeTouchedPaths();
  const plan = buildPlan(touched);

  append([
    `\n# ORCH:INIT`,
    `ORCH:PLAN=${plan.join(",")}`,
    `ORCH:PHASE=${plan[0] ?? "DONE"}`,
    `ORCH:TOUCHED=${touched.join(";") || "(none)"}`,
    `\n`
  ].join("\n"));

  const followup = [
    `[ops_orchestrator] Initialized plan: ${plan.join(" → ") || "DONE"}`,
    `Touched paths: ${touched.length ? touched.join(", ") : "(none)"}`,
    ``,
    `Proceed with phase: ${plan[0] ?? "DONE"}`,
    `Follow the instructions below and update .cursor/scratchpad.md markers when done.`
  ].join("\n");
  const hc = detectHealthcareMode(touched);
  append(`HEALTHCARE_MODE=${hc.enabled ? "YES" : "NO"}\n`);
  if (hc.reason.length) append(`HEALTHCARE_REASON=${hc.reason.join(" | ")}\n`);
  const gm = detectGermanMarketMode(touched);
  append(`GERMAN_MARKET_MODE=${gm.enabled ? "YES" : "NO"}\n`);
  if (gm.reason.length) append(`GERMAN_MARKET_REASON=${gm.reason.join(" | ")}\n`);

  console.log(JSON.stringify({ followup_message: followup + "\n\n" + phaseInstructions(plan[0] ?? "DONE") }));
  process.exit(0);
}

const phase = getMarker("ORCH:PHASE");
const plan = (getMarker("ORCH:PLAN") || "").split(",").map(s => s.trim()).filter(Boolean);

switch (phase) {
  case "GRIND":
    handleGrind(input.loop_count);
    break;

  case "COMPLEXITY_RADAR":
  case "UI_UX_REVIEW":
  case "REVIEW":
  case "EVENT_SCHEMA":
  case "PROJECTION_CHECK":
  case "GDPR_SCAN":
  case "DSGVO_DEEP":
  case "ACCESSIBILITY_GUARD":
  case "DESIGN_SYSTEM_GUARD":
  case "DIAGRAMS_SYNC":
    handleAgentPhase(phase, plan);
    break;

  case "RECHECK":
    handleRecheck(plan);
    break;

  case "DONE":
  default:
    append(`\n[ops_orchestrator] All phases done. No further actions.\n`);
    console.log(JSON.stringify({}));
    process.exit(0);
}

function handleGrind(loopCount: number) {
  const touched = computeTouchedPaths();
  const e2eDecision = isFlowRelevantForE2E(touched);
  const runE2E = e2eDecision.run;
  append(`\n[ops_orchestrator] E2E_DECISION=${runE2E ? "YES" : "NO"} REASON=${e2eDecision.reasons.join(" | ")}\n`);

  const res = runCmd(TEST_CMD);
  append(formatRunSummary(loopCount + 1, TEST_CMD, res));

  if (res.exitCode !== 0) {
    const msg = [
      `[Iteration ${loopCount + 1}/${MAX_ITERATIONS}] Base tests are NOT green.`,
      `Fix minimal root cause ONLY. Do not expand scope.`,
      ``,
      `Re-run: ${TEST_CMD}`,
    ].join("\n");
    console.log(JSON.stringify({ followup_message: msg }));
    process.exit(0);
  }

  if (runE2E) {
    const e2eCmd = "cd frontend && npx playwright test";
    const e2e = runCmd(e2eCmd);
    append(formatRunSummary(loopCount + 1, e2eCmd, e2e));

    if (e2e.exitCode !== 0) {
      const msg = [
        `[Iteration ${loopCount + 1}/${MAX_ITERATIONS}] E2E is NOT green (frontend touched).`,
        `Fix minimal root cause ONLY. Avoid brittle selectors if possible.`,
        ``,
        `Re-run: ${e2eCmd}`,
      ].join("\n");
      console.log(JSON.stringify({ followup_message: msg }));
      process.exit(0);
    }
  }

  append(`\n[ops_orchestrator] GRIND green (base${runE2E ? "+e2e" : ""}). Advancing.\n`);
  advance(plan);
}

function handleAgentPhase(phase: string, plan: string[]) {
  const doneMarker = `ORCH:PHASE_DONE=${phase}`;
  const sp = readScratchpad();

  if (!sp.includes(doneMarker)) {
    const msg = [
      `[ops_orchestrator] Phase "${phase}" pending.`,
      `Complete the phase and then append this exact line to .cursor/scratchpad.md:`,
      `${doneMarker}`,
      ``,
      `Phase instructions:`,
      phaseInstructions(phase),
    ].join("\n");
    console.log(JSON.stringify({ followup_message: msg }));
    process.exit(0);
  }

  append(`\n[ops_orchestrator] ${phase} completed. Advancing.\n`);
  advance(plan);
}

function handleRecheck(plan: string[]) {
  const sp = readScratchpad();
  const unsatisfied = collectUnsatisfiedAgents(sp);
  const cycleRaw = getMarker("RECHECK_CYCLE");
  const cycle = cycleRaw ? parseInt(cycleRaw, 10) : 0;

  if (unsatisfied.length === 0) {
    append(`\n[ops_orchestrator] RECHECK: All agents SATISFIED. Consensus reached.\n`);
    setMarker("RECHECK_RESULT", "ALL_SATISFIED");
    setMarker("RECHECK_CYCLES_USED", String(cycle));
    advance(plan);
    return;
  }

  if (cycle >= 3) {
    const blockerReport = unsatisfied
      .map(u => `- ${u.agent}: ${u.reason}`)
      .join("\n");
    append(`\n[ops_orchestrator] RECHECK: ESCALATION after ${cycle} cycles.\nRemaining blockers:\n${blockerReport}\n`);
    setMarker("RECHECK_RESULT", "ESCALATED");
    setMarker("RECHECK_ESCALATION", "YES");
    console.log(JSON.stringify({}));
    process.exit(0);
  }

  setMarker("RECHECK_CYCLE", String(cycle + 1));

  const agentsToRerun = new Set<string>();
  for (const u of unsatisfied) {
    agentsToRerun.add(u.agent);
    const cascade = RECHECK_CASCADE[u.agent] ?? [];
    for (const dep of cascade) agentsToRerun.add(dep);
  }

  const msg = [
    `[ops_orchestrator] RECHECK cycle ${cycle + 1}/3 — ${unsatisfied.length} agent(s) UNSATISFIED:`,
    ...unsatisfied.map(u => `  - ${u.agent}: ${u.reason}`),
    ``,
    `Agents to re-run (including cascade): ${Array.from(agentsToRerun).join(", ")}`,
    ``,
    `Re-run ONLY the listed agents. Each must write a new AGENT_SATISFACTION marker.`,
    `When all re-runs complete, append: ORCH:PHASE_DONE=RECHECK`,
  ].join("\n");

  const doneMarker = `ORCH:PHASE_DONE=RECHECK`;
  if (sp.includes(doneMarker)) {
    const spCleared = sp.replace(doneMarker, "");
    writeFileSync(SCRATCHPAD, spCleared, "utf-8");
  }

  console.log(JSON.stringify({ followup_message: msg }));
  process.exit(0);
}

function collectUnsatisfiedAgents(sp: string): Array<{ agent: string; reason: string }> {
  const results: Array<{ agent: string; reason: string }> = [];
  for (const agent of SATISFACTION_AGENTS) {
    const re = new RegExp(`^AGENT_SATISFACTION:${agent}=UNSATISFIED:(.*)$`, "m");
    const m = sp.match(re);
    if (m) {
      results.push({ agent, reason: m[1].trim() });
    }
  }
  return results;
}

function advance(plan: string[]) {
  const current = getMarker("ORCH:PHASE");
  const idx = plan.indexOf(current);
  const next = idx >= 0 ? plan[idx + 1] : "DONE";
  setMarker("ORCH:PHASE", next || "DONE");

  if (!next) {
    append(`\n[ops_orchestrator] All phases done.\n`);
    console.log(JSON.stringify({}));
    process.exit(0);
  }

  const msg = [
    `[ops_orchestrator] Next phase: ${next}`,
    phaseInstructions(next),
  ].join("\n\n");

  console.log(JSON.stringify({ followup_message: msg }));
  process.exit(0);
}

function buildPlan(touched: string[]): string[] {
  const touchesEvents =
    touched.some(fp => fp.startsWith("shared/events")) ||
    touched.some(fp => fp.includes("/domain/events/")) ||
    touched.some(fp => fp.includes("schema.json"));

  const touchesProjections =
    touched.some(fp => fp.includes("/domain/projections/")) ||
    touched.some(fp => fp.toLowerCase().includes("projector")) ||
    touched.some(fp => fp.toLowerCase().includes("projection"));

  const touchesDocsOrFlows =
    touched.some(fp => fp.startsWith("docs/")) ||
    touchesEvents ||
    touchesProjections ||
    touched.some(fp => fp.includes("/api/")) ||
    touched.some(fp => fp.startsWith("frontend/"));

  const { enabled: healthcareMode } = detectHealthcareMode(touched);
  const { enabled: germanMarketMode } = detectGermanMarketMode(touched);

  const touchesBackendOrFrontend =
    touched.some(p => p.startsWith("frontend/")) ||
    touched.some(p => p.startsWith("backend/")) ||
    touched.some(p => p.startsWith("web/"));

  const flow = isFlowRelevantForE2E(touched);
  const needsUiUx = flow.run || touched.some(p => p.startsWith("frontend/")) || touched.some(p => p.startsWith("web/"));

  const plan: string[] = ["GRIND", "COMPLEXITY_RADAR"];
  if (needsUiUx) plan.push("UI_UX_REVIEW");
  plan.push("REVIEW");

  if (touchesEvents) plan.push("EVENT_SCHEMA");
  if (touchesProjections) plan.push("PROJECTION_CHECK");

  // GDPR_SCAN always runs for backend/frontend changes (not only in healthcareMode)
  if (touchesBackendOrFrontend) plan.push("GDPR_SCAN");

  // DSGVO_DEEP runs when healthcareMode OR germanMarketMode
  if (healthcareMode || germanMarketMode) plan.push("DSGVO_DEEP");

  // Accessibility + Design System Guard after UI/UX review when frontend is touched
  if (needsUiUx) {
    plan.push("ACCESSIBILITY_GUARD");
    plan.push("DESIGN_SYSTEM_GUARD");
  }

  if (touchesDocsOrFlows) plan.push("DIAGRAMS_SYNC");

  plan.push("RECHECK");
  plan.push("DONE");
  return plan;
}

function phaseInstructions(phase: string) {
  switch (phase) {
    case "GRIND":
      return [
        `Run and fix until green:`,
        `- Execute: ${TEST_CMD}`,
        `- Fix failing tests with minimal changes`,
        `- Repeat until green (hook will advance automatically)`
      ].join("\n");

    case "COMPLEXITY_RADAR":
      return [
        `Run Complexity Radar (skill):`,
        `- Assess architectural complexity: event count, projection count, cross-layer changes, branch size`,
        `- Output: COMPLEXITY=LOW|MEDIUM|HIGH with COMPLEXITY_SCORE and COMPLEXITY_REASON`,
        `- If HIGH: recommend DEV split and bounded context review`,
        `When complete, append to scratchpad: ORCH:PHASE_DONE=COMPLEXITY_RADAR`
      ].join("\n");

    case "UI_UX_REVIEW":
      return [
        `Run UI/UX Review:`,
        `- Check mobile-first compliance (390px viewport)`,
        `- Verify touch targets >= 44x44, no horizontal scroll`,
        `- Validate loading/empty/error states`,
        `- Ensure design token consistency`,
        `When complete, append to scratchpad: ORCH:PHASE_DONE=UI_UX_REVIEW`
      ].join("\n");

    case "REVIEW":
      return [
        `Run Code Review:`,
        `- Architecture guard: event-log-first, layer boundaries, no scope creep`,
        `- Projection idempotency check`,
        `- Code quality: naming, duplication, side effects`,
        `- ADR conformance: neue ADR-Trigger dokumentiert? Keine ADR-Verletzungen?`,
        `When complete, append to scratchpad: ORCH:PHASE_DONE=REVIEW`
      ].join("\n");

    case "EVENT_SCHEMA":
      return [
        `Run Event Schema Guard (skill):`,
        `- Validate event fields, schema_version, naming, and no PII in payload`,
        `- Ensure shared schema/types are aligned`,
        `When complete, append to scratchpad: ORCH:PHASE_DONE=EVENT_SCHEMA`
      ].join("\n");

    case "PROJECTION_CHECK":
      return [
        `Run Projection Rebuild Check (skill):`,
        `- Validate idempotency of projectors`,
        `- Replay/rebuild mental model; ensure deterministic output`,
        `- Add/adjust tests for idempotency if needed`,
        `When complete, append: ORCH:PHASE_DONE=PROJECTION_CHECK`
      ].join("\n");

    case "GDPR_SCAN":
      return [
        `Run GDPR Scan (skill):`,
        `- Verify no PII in logs, tests, docs, diagrams`,
        `- Replace any real-looking emails/phones/names with placeholders`,
        `When complete, append: ORCH:PHASE_DONE=GDPR_SCAN`
      ].join("\n");

    case "DSGVO_DEEP":
      return [
        `Run DSGVO Deep Scan (skill: DSGVO_DEEP_SCAN):`,
        `- Art. 6 Legal Basis for every data processing operation`,
        `- Art. 13/14 Datenschutzerklärung coverage check`,
        `- Art. 17 deletion paths for all personal data entities`,
        `- Art. 22 ADM flag if automated decisions are made`,
        `- TTDSG § 25: scan localStorage/sessionStorage/cookies for tracking without consent`,
        `- AVV inventory: identify new data processors`,
        `- BDSG § 26: check for employee data processing`,
        `Output: DSGVO_DEEP_OK or DSGVO_DEEP_BLOCKERS (ROT/GELB/GRÜN)`,
        `When complete, append: ORCH:PHASE_DONE=DSGVO_DEEP`
      ].join("\n");

    case "ACCESSIBILITY_GUARD":
      return [
        `Run Accessibility Guard (skill: ACCESSIBILITY_GUARD):`,
        `- WCAG 2.1 AA full check on all changed frontend components`,
        `- BITV 2.0 conformance`,
        `- Semantic HTML, lang="de", heading hierarchy`,
        `- Alt texts, focus rings (no outline:none), keyboard navigation`,
        `- Form error associations (aria-describedby)`,
        `- \`--color-accent\` CSS-Token contrast validation`,
        `- ARIA roles and live regions`,
        `Output: ACCESSIBILITY_OK or ACCESSIBILITY_BLOCKERS`,
        `Write marker: AGENT_SATISFACTION:ACCESSIBILITY=SATISFIED or UNSATISFIED:<reason>`,
        `When complete, append: ORCH:PHASE_DONE=ACCESSIBILITY_GUARD`
      ].join("\n");

    case "DESIGN_SYSTEM_GUARD":
      return [
        `Run Design System Guard (skill: DESIGN_SYSTEM_GUARD):`,
        `- No hardcoded hex colors (use Tailwind tokens only)`,
        `- UI primitives from @/components/ui reused`,
        `- Electric Blue discipline (#6366f1 only for primary actions/focus)`,
        `- No inline styles with color/spacing values`,
        `- Loading/empty/error states present for all data operations`,
        `Output: DESIGN_SYSTEM_OK or DESIGN_SYSTEM_BLOCKERS`,
        `When complete, append: ORCH:PHASE_DONE=DESIGN_SYSTEM_GUARD`
      ].join("\n");

    case "DIAGRAMS_SYNC":
      return [
        `Run docs drift + diagram update:`,
        `- Use #diagram_diff to identify diagram impact`,
        `- Then run #update_diagrams_after_feature to update Mermaid diagrams`,
        `When complete, append: ORCH:PHASE_DONE=DIAGRAMS_SYNC`
      ].join("\n");

    case "RECHECK":
      return [
        `Agent Satisfaction Consensus Check:`,
        `- Read all AGENT_SATISFACTION:* markers from scratchpad`,
        `- If all SATISFIED: consensus reached, proceed`,
        `- If any UNSATISFIED: re-run affected agents with cascade (max 3 cycles)`,
        `- Write RECHECK_RESULT=ALL_SATISFIED or ESCALATED`,
        `When complete, append: ORCH:PHASE_DONE=RECHECK`
      ].join("\n");

    case "DONE":
    default:
      return `No further actions.`;
  }
}

function computeTouchedPaths(): string[] {
  const a = runCmd("git diff --name-only");
  const b = runCmd("git diff --cached --name-only");
  const c = runCmd("git status --porcelain");

  const files = new Set<string>();
  for (const line of (a.stdout + "\n" + b.stdout).split("\n")) {
    const f = line.trim();
    if (f) files.add(f);
  }
  for (const line of c.stdout.split("\n")) {
    const s = line.trim();
    if (!s) continue;
    const parts = s.split(/\s+/);
    const path = parts[parts.length - 1];
    if (path) files.add(path);
  }
  return Array.from(files).sort();
}

function readScratchpad() {
  return existsSync(SCRATCHPAD) ? readFileSync(SCRATCHPAD, "utf-8") : "";
}

function append(text: string) {
  const existing = readScratchpad();
  writeFileSync(SCRATCHPAD, existing + text, "utf-8");
}

function getMarker(key: string): string {
  const sp = readScratchpad();
  const re = new RegExp(`^${escapeRegExp(key)}=(.*)$`, "m");
  const m = sp.match(re);
  return m ? m[1].trim() : "";
}

function setMarker(key: string, value: string) {
  const sp = readScratchpad();
  const re = new RegExp(`^${escapeRegExp(key)}=.*$`, "m");
  if (re.test(sp)) {
    const next = sp.replace(re, `${key}=${value}`);
    writeFileSync(SCRATCHPAD, next, "utf-8");
  } else {
    append(`\n${key}=${value}\n`);
  }
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function runCmd(cmd: string): { exitCode: number; stdout: string; stderr: string } {
  const res = spawnSync(cmd, {
    shell: true,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    cwd: CWD,
  });
  return { exitCode: res.status ?? 1, stdout: (res.stdout ?? "").trim(), stderr: (res.stderr ?? "").trim() };
}

function formatRunSummary(iteration: number, cmd: string, result: { exitCode: number; stdout: string; stderr: string }) {
  const status = result.exitCode === 0 ? "PASS" : "FAIL";
  return [
    `\n==============================`,
    `[ops_orchestrator] GRIND Iteration ${iteration} — ${status}`,
    `Command: ${cmd}`,
    `Exit code: ${result.exitCode}`,
    result.stdout ? `\n--- STDOUT ---\n${truncate(result.stdout)}` : ``,
    result.stderr ? `\n--- STDERR ---\n${truncate(result.stderr)}` : ``,
    `==============================\n`,
  ].filter(Boolean).join("\n");
}

function truncate(s: string, max = 6000) {
  if (s.length <= max) return s;
  return s.slice(0, max) + `\n...[truncated ${s.length - max} chars]`;
}

function detectHealthcareMode(touched: string[]): { enabled: boolean; reason: string[] } {
  const reasons: string[] = [];

  const mode = getMarker("MODE_SELECTED");
  const sensitivity = getMarker("DATA_SENSITIVITY");

  if (mode === "HEALTHCARE") reasons.push("MODE_SELECTED=HEALTHCARE marker");
  if (sensitivity === "HEALTHCARE_SENSITIVE") reasons.push("DATA_SENSITIVITY=HEALTHCARE_SENSITIVE marker");
  if (sensitivity === "PII") reasons.push("DATA_SENSITIVITY=PII marker");

  const haystack = (readScratchpad() + "\n" + touched.join("\n")).toLowerCase();
  const keywords = [
    "patient", "medical", "therapy", "healthcare", "diagnosis",
    "gdpr", "dsgvo", "phi", "hipaa", "consent", "treatment"
  ];
  const hit = keywords.filter(k => haystack.includes(k));
  if (hit.length) reasons.push(`keyword hits: ${hit.join(", ")}`);

  const enabled = reasons.some(r =>
    r.includes("MODE_SELECTED=HEALTHCARE") ||
    r.includes("HEALTHCARE_SENSITIVE") ||
    r.includes("keyword hits")
  );

  return { enabled, reason: reasons };
}

function detectGermanMarketMode(touched: string[]): { enabled: boolean; reason: string[] } {
  const reasons: string[] = [];

  const mode = getMarker("MODE_SELECTED");
  if (mode === "GERMAN_MARKET") reasons.push("MODE_SELECTED=GERMAN_MARKET marker");

  const pathKeywords = [
    "cookie", "consent", "analytics", "tracking", "checkout",
    "payment", "registr", "datenschutz", "impressum"
  ];
  const pathHits = pathKeywords.filter(k => touched.some(p => p.toLowerCase().includes(k)));
  if (pathHits.length) reasons.push(`path keywords: ${pathHits.join(", ")}`);

  const scratchpad = readScratchpad().toLowerCase();
  const scratchpadKeywords = ["ttdsg", "dsgvo", "einwilligung", "german_market", "de_compliance"];
  const spHits = scratchpadKeywords.filter(k => scratchpad.includes(k));
  if (spHits.length) reasons.push(`scratchpad keywords: ${spHits.join(", ")}`);

  return { enabled: reasons.length > 0, reason: reasons };
}

function frontendTouched(touched: string[]): boolean {
  return touched.some(p => p.startsWith("frontend/"));
}

function isFlowRelevantForE2E(touched: string[]): { run: boolean; reasons: string[] } {
  const reasons: string[] = [];

  const inc = (pattern: RegExp, label: string) => {
    if (touched.some(p => pattern.test(p))) reasons.push(label);
  };

  inc(/^frontend\/app\/.*\/page\.tsx$/i, "nextjs app router page changed");
  inc(/^frontend\/pages\/.*\.(tsx|ts|jsx|js)$/i, "nextjs pages router changed");
  inc(/^frontend\/app\/.*\/route\.ts$/i, "nextjs route handler changed");

  inc(/^frontend\/.*\/(actions|hooks|state|stores|services|api)\//i, "frontend logic/state/api changed");
  inc(/^frontend\/.*\/(forms|validators)\//i, "forms/validation changed");

  inc(/^backend\/.*\/(routes|api)\//i, "backend API routes changed");
  inc(/^shared\//i, "shared contracts/types changed");
  inc(/^docs\/diagrams\/flows\//i, "flow diagrams changed");

  const styleOnlyPatterns = [
    /^frontend\/styles\//i,
    /^frontend\/.*\.css$/i,
    /^frontend\/.*\.scss$/i,
    /^frontend\/.*\.sass$/i,
    /^tailwind\.config\.(js|ts)$/i,
    /^postcss\.config\.(js|ts)$/i,
    /^frontend\/.*\/(tokens|theme)\//i,
  ];

  const nonFlowOnly = touched.every(p => styleOnlyPatterns.some(rx => rx.test(p)));

  if (nonFlowOnly) return { run: false, reasons: ["style/theme-only changes detected"] };
  if (reasons.length) return { run: true, reasons };
  if (frontendTouched(touched)) {
    return { run: false, reasons: ["frontend touched but no flow-relevant signals"] };
  }

  return { run: false, reasons: ["frontend not touched"] };
}
