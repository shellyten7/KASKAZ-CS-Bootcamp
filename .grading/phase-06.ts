import type { CheckResult, ForbiddenViolation } from "./phase-01";
import {
  checkBalancedHtmlTags,
  checkDocumentShell,
  createInlineDom,
  detectInlinePhaseViolations,
  scanHtmlTokens,
  snapshotElementVisual,
  stripHtmlComments,
  type SimDocument,
  type SimElement,
} from "./inline-dom-sim";

export type Phase6Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase6GradeReport {
  phase: 6;
  experiment: Phase6Experiment;
  passed: boolean;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

function getVisibleBodyText(rawHtml: string): string {
  const doc = createInlineDom(rawHtml);
  const body = doc.allElements.find((el) => el.tagName === "body");
  if (body) return body.textContent;
  return doc.bodyElements.map((el) => el.textContent).join(" ");
}

function triggerAdder(doc: SimDocument, aVal: number, bVal: number): void {
  const inputs = doc.numberInputs;
  if (inputs.length >= 2) {
    doc.setNumberInput(inputs[0]!, aVal);
    doc.setNumberInput(inputs[1]!, bVal);
  }
  for (const btn of doc.buttons) {
    const code = btn.attrs.get("onclick") ?? "";
    if (/\+|Number\s*\(/i.test(code)) {
      doc.clickButton(btn);
    }
  }
}

function evaluateStaticFormulaCheck(rawHtml: string): {
  passed: boolean;
  error?: string;
} {
  const doc = createInlineDom(rawHtml);
  for (let i = 0; i < doc.buttons.length; i++) {
    const fresh = createInlineDom(rawHtml);
    const btn = fresh.buttons[i]!;
    const code = btn.attrs.get("onclick") ?? "";
    if (!/[+\-*/]/.test(code) || !/\d/.test(code)) continue;

    const targets = fresh.bodyElements.filter(
      (el) => el.tagName !== "button" && el.tagName !== "input"
    );
    const before = targets.map((el) => el.textContent.trim());
    fresh.clickButton(btn);
    if (fresh.runtimeErrors.length > 0) {
      return { passed: false, error: fresh.runtimeErrors[0] };
    }
    const after = targets.map((el) => el.textContent.trim());
    for (let k = 0; k < targets.length; k++) {
      if (after[k] !== before[k] && /^-?\d+(?:\.\d+)?$/.test(after[k]!)) {
        return { passed: true };
      }
    }
  }
  return { passed: false };
}

function evaluateLiveAdderAndFlags(rawHtml: string): {
  adderPassed: boolean;
  sumIndex: number;
  zeroFlagPassed: boolean;
  overflowFlagPassed: boolean;
  runtimeError?: string;
} {
  const docNormal = createInlineDom(rawHtml);
  if (docNormal.numberInputs.length < 2) {
    return {
      adderPassed: false,
      sumIndex: -1,
      zeroFlagPassed: false,
      overflowFlagPassed: false,
    };
  }
  triggerAdder(docNormal, 5, 3);

  const docSecond = createInlineDom(rawHtml);
  triggerAdder(docSecond, 12, 7);

  const docZero = createInlineDom(rawHtml);
  triggerAdder(docZero, 0, 0);

  const docOverflow = createInlineDom(rawHtml);
  triggerAdder(docOverflow, 200, 100);

  const allErrors = [
    ...docNormal.runtimeErrors,
    ...docSecond.runtimeErrors,
    ...docZero.runtimeErrors,
    ...docOverflow.runtimeErrors,
  ];
  if (allErrors.length > 0) {
    return {
      adderPassed: false,
      sumIndex: -1,
      zeroFlagPassed: false,
      overflowFlagPassed: false,
      runtimeError: allErrors[0],
    };
  }

  const filterNonControl = (els: SimElement[]) =>
    els.filter((el) => el.tagName !== "input" && el.tagName !== "button");

  const nEls = filterNonControl(docNormal.bodyElements);
  const sEls = filterNonControl(docSecond.bodyElements);
  const zEls = filterNonControl(docZero.bodyElements);
  const oEls = filterNonControl(docOverflow.bodyElements);

  let sumIndex = -1;
  for (let i = 0; i < nEls.length; i++) {
    if (
      nEls[i]!.textContent.trim() === "8" &&
      sEls[i]!.textContent.trim() === "19" &&
      zEls[i]!.textContent.trim() === "0" &&
      oEls[i]!.textContent.trim() === "300"
    ) {
      sumIndex = i;
      break;
    }
  }

  if (sumIndex === -1) {
    return {
      adderPassed: false,
      sumIndex: -1,
      zeroFlagPassed: false,
      overflowFlagPassed: false,
    };
  }

  // Find distinct Zero and Overflow indicator lamps that react relative to (5, 3)
  let zeroIdx = -1;
  let overflowIdx = -1;

  for (let i = 0; i < nEls.length; i++) {
    if (i === sumIndex) continue;
    const normSnap = snapshotElementVisual(nEls[i]!);
    const zeroSnap = snapshotElementVisual(zEls[i]!);
    const overSnap = snapshotElementVisual(oEls[i]!);

    if (zeroSnap !== normSnap && overSnap === normSnap && zeroIdx === -1) {
      zeroIdx = i;
    } else if (overSnap !== normSnap && zeroSnap === normSnap && overflowIdx === -1) {
      overflowIdx = i;
    }
  }

  return {
    adderPassed: true,
    sumIndex,
    zeroFlagPassed: zeroIdx !== -1,
    overflowFlagPassed: overflowIdx !== -1,
  };
}

export function gradePhase6Alu(
  rawHtml: string,
  experiment: Phase6Experiment = "final"
): Phase6GradeReport {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripHtmlComments(normalized);
  const tokens = scanHtmlTokens(withoutComments);
  const forbiddenViolations = detectInlinePhaseViolations(tokens, 6);
  const checks: CheckResult[] = [];

  checks.push(checkDocumentShell(normalized, withoutComments, tokens, "alu.html"));

  const balance = checkBalancedHtmlTags(tokens);
  checks.push({
    id: "balanced_tags",
    passed: balance.ok,
    message: balance.detail,
  });

  const visibleText = getVisibleBodyText(normalized);
  const hasLiteralFormula = /\d+\s*[+\-*/]\s*\d+/.test(visibleText);
  checks.push({
    id: "literal_html_formula",
    passed: hasLiteralFormula,
    message: hasLiteralFormula
      ? "Found a literal uncalculated math formula printed in visible HTML text."
      : "Include a plain HTML paragraph displaying a literal math equation (such as `(19 + 23) * 2`) so you can compare text vs. calculation.",
  });

  const staticEval = evaluateStaticFormulaCheck(normalized);
  checks.push({
    id: "evaluated_formula_button",
    passed: staticEval.passed && !staticEval.error,
    message: staticEval.error
      ? `Inline wire error: ${staticEval.error}`
      : staticEval.passed
        ? "Clicking the calculate button evaluates the inline math formula into one single number."
        : "Expected a button with an inline onclick math formula that replaces a target element's text with one calculated number.",
  });

  const needsB =
    experiment === "experimentB" ||
    experiment === "experimentC" ||
    experiment === "final";

  if (needsB) {
    const adder = evaluateLiveAdderAndFlags(normalized);
    checks.push({
      id: "numeric_adder_no_concatenation",
      passed: adder.adderPassed && !adder.runtimeError,
      message: adder.runtimeError
        ? `Inline wire error: ${adder.runtimeError}`
        : adder.adderPassed
          ? "Two-input adder computes real numbers (`5 + 3 = 8`, `12 + 7 = 19`) using Number(...) conversion."
          : 'Expected 2 `<input type="number">` fields wired with `Number(...)` so adding 5 and 3 produces 8 (not "53").',
    });

    if (experiment === "experimentC" || experiment === "final") {
      checks.push({
        id: "alu_zero_and_overflow_flags",
        passed: adder.zeroFlagPassed && adder.overflowFlagPassed,
        message:
          adder.zeroFlagPassed && adder.overflowFlagPassed
            ? "Both ZERO (sum === 0) and 8-bit OVERFLOW (sum > 255) indicator lamps light up when triggered and dim on normal sums."
            : "Expected two separate inline-styled indicator lamps: a ZERO lamp lighting when sum === 0 and an OVERFLOW lamp lighting when sum > 255.",
      });
    }
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 6,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
