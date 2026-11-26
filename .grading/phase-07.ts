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

export type Phase7Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase7GradeReport {
  phase: 7;
  experiment: Phase7Experiment;
  passed: boolean;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

function detectSetResetLatch(rawHtml: string): {
  passed: boolean;
  runtimeErrors: string[];
} {
  const probe = createInlineDom(rawHtml);
  const btnCount = probe.buttons.length;

  for (let s = 0; s < btnCount; s++) {
    for (let r = 0; r < btnCount; r++) {
      if (s === r) continue;
      const doc = createInlineDom(rawHtml);
      const setBtn = doc.buttons[s]!;
      const resetBtn = doc.buttons[r]!;
      const targets = doc.bodyElements.filter((el) => el.tagName !== "button");

      const initSnaps = targets.map((el) => snapshotElementVisual(el));
      doc.clickButton(setBtn);
      const afterSet1 = targets.map((el) => snapshotElementVisual(el));
      doc.clickButton(setBtn);
      const afterSet2 = targets.map((el) => snapshotElementVisual(el));
      doc.clickButton(resetBtn);
      const afterReset = targets.map((el) => snapshotElementVisual(el));

      if (doc.runtimeErrors.length > 0) {
        return { passed: false, runtimeErrors: doc.runtimeErrors };
      }

      for (let i = 0; i < targets.length; i++) {
        if (
          afterSet1[i] !== initSnaps[i] &&
          afterSet2[i] === afterSet1[i] &&
          afterReset[i] === initSnaps[i]
        ) {
          return { passed: true, runtimeErrors: [] };
        }
      }
    }
  }

  return { passed: false, runtimeErrors: probe.runtimeErrors };
}

function detectCountingRegister(rawHtml: string): {
  passed: boolean;
  runtimeErrors: string[];
} {
  const probe = createInlineDom(rawHtml);
  const btnCount = probe.buttons.length;

  const nonButtons = (els: SimElement[]) =>
    els.filter((el) => el.tagName !== "button" && el.tagName !== "input");

  for (let b1 = 0; b1 < btnCount; b1++) {
    for (let b2 = 0; b2 < btnCount; b2++) {
      if (b1 === b2) continue;
      for (let bR = 0; bR < btnCount; bR++) {
        if (bR === b1 || bR === b2) continue;
        const doc = createInlineDom(rawHtml);
        const inc1 = doc.buttons[b1]!;
        const inc2 = doc.buttons[b2]!;
        const reset = doc.buttons[bR]!;
        const targets = nonButtons(doc.bodyElements);

        const initialNumeric = targets.map((el) => el.textContent.trim());

        // Click inc1 three times
        doc.clickButton(inc1);
        const step1 = targets.map((el) => el.textContent.trim());
        doc.clickButton(inc1);
        const step2 = targets.map((el) => el.textContent.trim());
        doc.clickButton(inc1);
        const step3 = targets.map((el) => el.textContent.trim());

        // Click inc2 twice to detect string concatenation on inc2 too
        doc.clickButton(inc2);
        const step4 = targets.map((el) => el.textContent.trim());
        doc.clickButton(inc2);
        const step5 = targets.map((el) => el.textContent.trim());

        // Click reset
        doc.clickButton(reset);
        const afterReset = targets.map((el) => el.textContent.trim());

        if (doc.runtimeErrors.length > 0) {
          return { passed: false, runtimeErrors: doc.runtimeErrors };
        }

        for (let i = 0; i < targets.length; i++) {
          const texts = [
            initialNumeric[i]!,
            step1[i]!,
            step2[i]!,
            step3[i]!,
            step4[i]!,
            step5[i]!,
            afterReset[i]!,
          ];
          if (texts.some((t) => !/^-?\d+$/.test(t) || /^0\d/.test(t))) {
            continue;
          }
          const [n0, n1, n2, n3, n4, n5, nr] = texts.map((t) => Number(t)) as [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
          ];
          if (n0 !== 0 || nr !== 0) continue;

          const delta1 = n1 - n0;
          const delta2a = n4 - n3;
          const delta2b = n5 - n4;
          if (
            delta1 > 0 &&
            n2 - n1 === delta1 &&
            n3 - n2 === delta1 &&
            delta2a > 0 &&
            delta2b === delta2a &&
            delta2a !== delta1
          ) {
            return { passed: true, runtimeErrors: [] };
          }
        }
      }
    }
  }

  return { passed: false, runtimeErrors: probe.runtimeErrors };
}

export function gradePhase7Memory(
  rawHtml: string,
  experiment: Phase7Experiment = "final"
): Phase7GradeReport {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripHtmlComments(normalized);
  const tokens = scanHtmlTokens(withoutComments);
  const forbiddenViolations = detectInlinePhaseViolations(tokens, 7);
  const checks: CheckResult[] = [];

  checks.push(checkDocumentShell(normalized, withoutComments, tokens, "memory.html"));

  const balance = checkBalancedHtmlTags(tokens);
  checks.push({
    id: "balanced_tags",
    passed: balance.ok,
    message: balance.detail,
  });

  const latch = detectSetResetLatch(normalized);
  checks.push({
    id: "set_reset_latch",
    passed: latch.passed && latch.runtimeErrors.length === 0,
    message:
      latch.runtimeErrors.length > 0
        ? `Inline wire error: ${latch.runtimeErrors[0]}`
        : latch.passed
          ? "SET/RESET memory latch holds its ON state across clicks until RESET clears it."
          : "Expected a lamp element and separate SET and RESET buttons where SET stays ON across repeated clicks and RESET returns it to OFF.",
  });

  const needsB =
    experiment === "experimentB" ||
    experiment === "experimentC" ||
    experiment === "final";

  if (needsB) {
    const register = detectCountingRegister(normalized);
    checks.push({
      id: "counting_register_read_modify_write",
      passed: register.passed && register.runtimeErrors.length === 0,
      message:
        register.runtimeErrors.length > 0
          ? `Inline wire error: ${register.runtimeErrors[0]}`
          : register.passed
            ? "Counting register reads, updates with Number(...), writes back across clicks, and resets cleanly to 0."
            : "Expected a register element starting at 0 with two distinct increment buttons (like +1 and +5) using Number(...) math plus a Reset button returning to 0.",
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 7,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
