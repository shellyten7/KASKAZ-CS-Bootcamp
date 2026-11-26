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

export type Phase8Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase8GradeReport {
  phase: 8;
  experiment: Phase8Experiment;
  passed: boolean;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

interface DetectedStepMachine {
  stepBtnIdx: number;
  accIdx: number;
  stepsIdx: number;
  lampIdx: number;
  stepDelta: number;
  haltLimit: number;
}

function findNonControlElements(els: SimElement[]): SimElement[] {
  return els.filter((el) => el.tagName !== "button" && el.tagName !== "input");
}

function findStepMachine(rawHtml: string): {
  machine: DetectedStepMachine | null;
  runtimeErrors: string[];
} {
  const probe = createInlineDom(rawHtml);
  for (let b = 0; b < probe.buttons.length; b++) {
    const doc = createInlineDom(rawHtml);
    const btn = doc.buttons[b]!;
    const targets = findNonControlElements(doc.bodyElements);
    const initTexts = targets.map((el) => el.textContent.trim());
    const initSnaps = targets.map((el) => snapshotElementVisual(el));

    const accHistory: number[][] = [
      initTexts.map((t) => (/^-?\d+$/.test(t) ? Number(t) : Number.NaN)),
    ];
    const snapHistory: string[][] = [initSnaps];

    for (let click = 0; click < 15; click++) {
      doc.clickButton(btn);
      accHistory.push(
        targets.map((el) => {
          const t = el.textContent.trim();
          return /^-?\d+$/.test(t) ? Number(t) : Number.NaN;
        })
      );
      snapHistory.push(targets.map((el) => snapshotElementVisual(el)));
    }

    if (doc.runtimeErrors.length > 0) {
      return { machine: null, runtimeErrors: doc.runtimeErrors };
    }

    // Look for (accIdx, stepsIdx, lampIdx)
    for (let a = 0; a < targets.length; a++) {
      if (accHistory[0]![a] !== 0) continue;
      const delta = accHistory[1]![a]! - 0;
      if (!Number.isFinite(delta) || delta < 2) continue;

      // Find exact step where acc stops climbing
      let haltClick = -1;
      for (let c = 1; c < accHistory.length; c++) {
        if (accHistory[c]![a] === accHistory[c - 1]![a]) {
          haltClick = c - 1;
          break;
        }
      }
      if (haltClick < 2) continue;

      const haltLimit = accHistory[haltClick]![a]!;
      const stayedHalted = accHistory
        .slice(haltClick)
        .every((row) => row[a] === haltLimit);
      if (!stayedHalted) continue;

      // Find steps register (starts 0, increments by 1 up to haltClick, then freezes)
      const stepsIdx = targets.findIndex((_, s) => {
        if (s === a || accHistory[0]![s] !== 0) return false;
        for (let c = 1; c <= haltClick; c++) {
          if (accHistory[c]![s] !== c) return false;
        }
        return accHistory
          .slice(haltClick)
          .every((row) => row[s] === haltClick);
      });
      if (stepsIdx === -1) continue;

      // Find halt lamp (stays running before haltClick, flips at haltClick, stays flipped)
      const lampIdx = targets.findIndex((_, l) => {
        if (l === a || l === stepsIdx) return false;
        const initSnap = snapHistory[0]![l]!;
        const haltSnap = snapHistory[haltClick]![l]!;
        if (haltSnap === initSnap) return false;
        const preConsistent = snapHistory
          .slice(0, haltClick)
          .every((row) => row[l] === initSnap);
        const postConsistent = snapHistory
          .slice(haltClick)
          .every((row) => row[l] === haltSnap);
        return preConsistent && postConsistent;
      });
      if (lampIdx === -1) continue;

      return {
        machine: {
          stepBtnIdx: b,
          accIdx: a,
          stepsIdx,
          lampIdx,
          stepDelta: delta,
          haltLimit,
        },
        runtimeErrors: [],
      };
    }
  }

  return { machine: null, runtimeErrors: probe.runtimeErrors };
}

function verifyFullPlugboardDesk(
  rawHtml: string,
  machine: DetectedStepMachine
): { ok: boolean; detail: string } {
  const probe = createInlineDom(rawHtml);
  const btnCount = probe.buttons.length;

  let incBtnIdx = -1;
  let doubleBtnIdx = -1;
  let resetBtnIdx = -1;

  // Identify +1 button
  for (let b = 0; b < btnCount; b++) {
    if (b === machine.stepBtnIdx) continue;
    const doc = createInlineDom(rawHtml);
    doc.clickButton(doc.buttons[b]!);
    const targets = findNonControlElements(doc.bodyElements);
    if (
      targets[machine.accIdx]?.textContent.trim() === "1" &&
      targets[machine.stepsIdx]?.textContent.trim() === "1"
    ) {
      incBtnIdx = b;
      break;
    }
  }
  if (incBtnIdx === -1) {
    return {
      ok: false,
      detail: "Expected a +1 button that adds 1 to the accumulator and increments steps by 1.",
    };
  }

  // Verify +1 also halts at haltLimit
  {
    const doc = createInlineDom(rawHtml);
    const targets = findNonControlElements(doc.bodyElements);
    const initLamp = snapshotElementVisual(targets[machine.lampIdx]!);
    for (let i = 0; i < machine.haltLimit + 3; i++) {
      doc.clickButton(doc.buttons[incBtnIdx]!);
    }
    const accVal = Number(targets[machine.accIdx]!.textContent.trim());
    const lampVal = snapshotElementVisual(targets[machine.lampIdx]!);
    if (accVal !== machine.haltLimit || lampVal === initLamp) {
      return {
        ok: false,
        detail: `The +1 button should stop at the shared limit (${machine.haltLimit}) and trigger HALTED just like STEP.`,
      };
    }
  }

  // Identify DOUBLE (x2) button: after +1 twice (acc = 2), DOUBLE -> 4
  const initialProbeTargets = findNonControlElements(probe.bodyElements);
  const initLampSnap = snapshotElementVisual(initialProbeTargets[machine.lampIdx]!);

  for (let b = 0; b < btnCount; b++) {
    if (b === machine.stepBtnIdx || b === incBtnIdx) continue;
    const doc = createInlineDom(rawHtml);
    doc.clickButton(doc.buttons[incBtnIdx]!);
    doc.clickButton(doc.buttons[incBtnIdx]!);
    doc.clickButton(doc.buttons[b]!);
    const targets = findNonControlElements(doc.bodyElements);
    if (
      targets[machine.accIdx]?.textContent.trim() === "4" &&
      targets[machine.stepsIdx]?.textContent.trim() === "3"
    ) {
      // Also check DOUBLE halts once reaching/exceeding haltLimit
      for (let i = 0; i < 6; i++) {
        doc.clickButton(doc.buttons[b]!);
      }
      const afterMulti = Number(targets[machine.accIdx]!.textContent.trim());
      doc.clickButton(doc.buttons[b]!);
      const afterExtra = Number(targets[machine.accIdx]!.textContent.trim());
      if (
        afterMulti >= machine.haltLimit &&
        afterExtra === afterMulti &&
        snapshotElementVisual(targets[machine.lampIdx]!) !== initLampSnap
      ) {
        doubleBtnIdx = b;
        break;
      }
    }
  }
  if (doubleBtnIdx === -1) {
    return {
      ok: false,
      detail: "Expected a DOUBLE (x2) button that doubles the accumulator while below the halt limit, increments steps, and halts once the limit is reached.",
    };
  }

  // Identify RESET button
  for (let b = 0; b < btnCount; b++) {
    if (b === machine.stepBtnIdx || b === incBtnIdx || b === doubleBtnIdx) continue;
    const doc = createInlineDom(rawHtml);
    const targets = findNonControlElements(doc.bodyElements);
    const initLamp = snapshotElementVisual(targets[machine.lampIdx]!);

    // Run until halted
    for (let i = 0; i < 12; i++) doc.clickButton(doc.buttons[machine.stepBtnIdx]!);
    doc.clickButton(doc.buttons[b]!);

    if (
      targets[machine.accIdx]?.textContent.trim() === "0" &&
      targets[machine.stepsIdx]?.textContent.trim() === "0" &&
      snapshotElementVisual(targets[machine.lampIdx]!) === initLamp
    ) {
      // Confirm STEP works again after RESET
      doc.clickButton(doc.buttons[machine.stepBtnIdx]!);
      if (Number(targets[machine.accIdx]?.textContent.trim()) === machine.stepDelta) {
        resetBtnIdx = b;
        break;
      }
    }
  }
  if (resetBtnIdx === -1) {
    return {
      ok: false,
      detail: "Expected a RESET button that clears both accumulator and steps to 0 and restores the HALT lamp back to RUNNING.",
    };
  }

  return {
    ok: true,
    detail: `All four plugboard operations (STEP +${machine.stepDelta}, +1, DOUBLE, RESET) share limit ${machine.haltLimit} cleanly.`,
  };
}

export function gradePhase8Plugboard(
  rawHtml: string,
  experiment: Phase8Experiment = "final"
): Phase8GradeReport {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripHtmlComments(normalized);
  const tokens = scanHtmlTokens(withoutComments);
  const forbiddenViolations = detectInlinePhaseViolations(tokens, 8);
  const checks: CheckResult[] = [];

  checks.push(checkDocumentShell(normalized, withoutComments, tokens, "plugboard.html"));

  const balance = checkBalancedHtmlTags(tokens);
  checks.push({
    id: "balanced_tags",
    passed: balance.ok,
    message: balance.detail,
  });

  const { machine, runtimeErrors } = findStepMachine(normalized);
  checks.push({
    id: "cpu_step_conditional_halt",
    passed: machine !== null && runtimeErrors.length === 0,
    message:
      runtimeErrors.length > 0
        ? `Inline wire error: ${runtimeErrors[0]}`
        : machine !== null
          ? `STEP (+${machine.stepDelta}) ticks accumulator and steps cleanly until halting at ${machine.haltLimit}.`
          : "Expected accumulator (0), step counter (0), running/halted lamp, and a STEP (+2) button that stops climbing and lights HALTED at the limit.",
  });

  const needsB =
    experiment === "experimentB" ||
    experiment === "experimentC" ||
    experiment === "final";

  if (needsB) {
    const desk =
      machine !== null
        ? verifyFullPlugboardDesk(normalized, machine)
        : {
            ok: false,
            detail: "Fix STEP (+2) and conditional halt first before testing +1, DOUBLE, and RESET.",
          };

    checks.push({
      id: "full_plugboard_instruction_set",
      passed: desk.ok,
      message: desk.detail,
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 8,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
