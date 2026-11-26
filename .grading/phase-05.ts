import type { CheckResult, ForbiddenViolation } from "./phase-01";
import {
  checkBalancedHtmlTags,
  checkDocumentShell,
  createInlineDom,
  detectInlinePhaseViolations,
  scanHtmlTokens,
  snapshotElementVisual,
  stripHtmlComments,
  type SimElement,
} from "./inline-dom-sim";

export type Phase5Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase5GradeReport {
  phase: 5;
  experiment: Phase5Experiment;
  passed: boolean;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

function getInlineHandlerBody(cb: SimElement): string {
  return `${cb.attrs.get("onchange") ?? ""} ${cb.attrs.get("onclick") ?? ""}`;
}

function detectNotGate(rawHtml: string): { ok: boolean; runtimeErrors: string[] } {
  const doc = createInlineDom(rawHtml);
  const candidates = doc.checkboxes;
  for (let idx = 0; idx < candidates.length; idx++) {
    const fresh = createInlineDom(rawHtml);
    const cb = fresh.checkboxes[idx]!;
    const handler = getInlineHandlerBody(cb);
    if (!handler.trim()) continue;

    const nonSwitches = fresh.bodyElements.filter((el) => el.tagName !== "input");
    const initChecked = cb.checked;
    const before = nonSwitches.map((el) => snapshotElementVisual(el));

    fresh.toggleCheckbox(cb, !initChecked);
    const flipped = nonSwitches.map((el) => snapshotElementVisual(el));

    fresh.toggleCheckbox(cb, initChecked);
    const restored = nonSwitches.map((el) => snapshotElementVisual(el));

    if (fresh.runtimeErrors.length > 0) {
      return { ok: false, runtimeErrors: fresh.runtimeErrors };
    }

    for (let i = 0; i < nonSwitches.length; i++) {
      const target = nonSwitches[i]!;
      const b = before[i]!;
      const f = flipped[i]!;
      const r = restored[i]!;
      if (b === f || b !== r) continue;

      const usesInversionSyntax = /!|===\s*false|!==\s*true/.test(handler);
      // Confirm target behaves like a NOT gate: OFF when cb is checked, ON when unchecked
      const offDoc = createInlineDom(rawHtml);
      const offCb = offDoc.checkboxes[idx]!;
      offDoc.toggleCheckbox(offCb, false);
      const whenUncheckedText = offDoc.bodyElements
        .filter((el) => el.tagName !== "input")[i]!
        .textContent.toLowerCase();

      offDoc.toggleCheckbox(offCb, true);
      const whenCheckedText = offDoc.bodyElements
        .filter((el) => el.tagName !== "input")[i]!
        .textContent.toLowerCase();

      const textMatchesNot =
        (/\bon\b/.test(whenUncheckedText) && /\boff\b/.test(whenCheckedText)) ||
        (!/\boff\b/.test(whenUncheckedText) && !/\bon\b/.test(whenCheckedText));

      if (usesInversionSyntax && textMatchesNot && target.styleMap.size + target.textContent.length > 0) {
        return { ok: true, runtimeErrors: [] };
      }
    }
  }
  return { ok: false, runtimeErrors: doc.runtimeErrors };
}

function detectTwoSwitchGates(rawHtml: string): {
  foundAnd: boolean;
  foundOr: boolean;
  foundXor: boolean;
  runtimeErrors: string[];
} {
  const probe = createInlineDom(rawHtml);
  const count = probe.checkboxes.length;
  const runtimeErrors: string[] = [];

  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      // Test order A->B starting from (false, false)
      const docA = createInlineDom(rawHtml);
      const cbA = docA.checkboxes[i]!;
      const cbB = docA.checkboxes[j]!;
      if (cbA.checked) docA.toggleCheckbox(cbA, false);
      if (cbB.checked) docA.toggleCheckbox(cbB, false);

      const targetsA = docA.bodyElements.filter((el) => el.tagName !== "input");
      const s00 = targetsA.map((el) => snapshotElementVisual(el));

      docA.toggleCheckbox(cbA, true);
      const s10 = targetsA.map((el) => snapshotElementVisual(el));

      docA.toggleCheckbox(cbB, true);
      const s11 = targetsA.map((el) => snapshotElementVisual(el));

      docA.toggleCheckbox(cbA, false);
      const s01 = targetsA.map((el) => snapshotElementVisual(el));

      docA.toggleCheckbox(cbB, false);
      const s00Reset = targetsA.map((el) => snapshotElementVisual(el));

      // Test order B->A to ensure cbB itself also drives all gate lamps
      const docB = createInlineDom(rawHtml);
      const cbA2 = docB.checkboxes[i]!;
      const cbB2 = docB.checkboxes[j]!;
      if (cbA2.checked) docB.toggleCheckbox(cbA2, false);
      if (cbB2.checked) docB.toggleCheckbox(cbB2, false);
      docB.toggleCheckbox(cbB2, true);
      const targetsB = docB.bodyElements.filter((el) => el.tagName !== "input");
      const s01FromBFirst = targetsB.map((el) => snapshotElementVisual(el));

      runtimeErrors.push(...docA.runtimeErrors, ...docB.runtimeErrors);

      let foundAnd = false;
      let foundOr = false;
      let foundXor = false;

      for (let k = 0; k < targetsA.length; k++) {
        const v00 = s00[k]!;
        const v10 = s10[k]!;
        const v01 = s01[k]!;
        const v11 = s11[k]!;
        const v00Back = s00Reset[k]!;
        const v01Direct = s01FromBFirst[k]!;

        if (v00 !== v00Back || v01 !== v01Direct) continue;

        if (v00 === v10 && v00 === v01 && v11 !== v00) {
          foundAnd = true;
        }
        if (v10 !== v00 && v01 !== v00 && v11 !== v00 && v10 === v01 && v01 === v11) {
          foundOr = true;
        }
        if (v10 !== v00 && v01 !== v00 && v11 === v00 && v10 === v01) {
          foundXor = true;
        }
      }

      if (foundAnd && foundOr && foundXor) {
        return { foundAnd, foundOr, foundXor, runtimeErrors };
      }
    }
  }

  return { foundAnd: false, foundOr: false, foundXor: false, runtimeErrors };
}

export function gradePhase5Gates(
  rawHtml: string,
  experiment: Phase5Experiment = "final"
): Phase5GradeReport {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripHtmlComments(normalized);
  const tokens = scanHtmlTokens(withoutComments);
  const forbiddenViolations = detectInlinePhaseViolations(tokens, 5);
  const checks: CheckResult[] = [];

  checks.push(checkDocumentShell(normalized, withoutComments, tokens, "gates.html"));

  const balance = checkBalancedHtmlTags(tokens);
  checks.push({
    id: "balanced_tags",
    passed: balance.ok,
    message: balance.detail,
  });

  const notResult = detectNotGate(normalized);
  checks.push({
    id: "not_gate_live",
    passed: notResult.ok && notResult.runtimeErrors.length === 0,
    message:
      notResult.runtimeErrors.length > 0
        ? `Inline wire error: ${notResult.runtimeErrors[0]}`
        : notResult.ok
          ? "NOT flipper gate toggles cleanly ON/OFF in reverse of its switch."
          : 'Expected a checkbox wired with onchange="..." using ! and if/else to flip a lamp ON when unchecked and OFF when checked.',
  });

  const needsB =
    experiment === "experimentB" ||
    experiment === "experimentC" ||
    experiment === "final";

  if (needsB) {
    const twoGateResult = detectTwoSwitchGates(normalized);
    checks.push({
      id: "and_or_xor_gates_live",
      passed:
        twoGateResult.foundAnd &&
        twoGateResult.foundOr &&
        twoGateResult.foundXor &&
        twoGateResult.runtimeErrors.length === 0,
      message:
        twoGateResult.runtimeErrors.length > 0
          ? `Inline wire error: ${twoGateResult.runtimeErrors[0]}`
          : twoGateResult.foundAnd && twoGateResult.foundOr && twoGateResult.foundXor
            ? "Two-switch AND (&&), OR (||), and XOR (!==) gates all pass all four input states from either switch."
            : "Expected two switches wired identically on BOTH checkboxes to drive working AND (&&), OR (||), and XOR (!==) lamps across all four combinations.",
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 5,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
