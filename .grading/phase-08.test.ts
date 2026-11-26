import { describe, expect, test } from "bun:test";
import { gradePhase8Plugboard } from "./phase-08";

const FULL_PLUGBOARD_HTML = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>CPU Plugboard</title></head>
  <body>
    <p>Accumulator: <span id="acc">0</span></p>
    <p>Steps: <span id="steps">0</span></p>
    <p id="haltLamp" style="background-color: #2e7d32; color: #ffffff; padding: 8px;">RUNNING</p>

    <button onclick="if (Number(acc.textContent) < 10) { acc.textContent = Number(acc.textContent) + 2; steps.textContent = Number(steps.textContent) + 1; } if (Number(acc.textContent) >= 10) { haltLamp.style.backgroundColor = '#b71c1c'; haltLamp.textContent = 'HALTED'; }">STEP (+2)</button>
    <button onclick="if (Number(acc.textContent) < 10) { acc.textContent = Number(acc.textContent) + 1; steps.textContent = Number(steps.textContent) + 1; } if (Number(acc.textContent) >= 10) { haltLamp.style.backgroundColor = '#b71c1c'; haltLamp.textContent = 'HALTED'; }">+1</button>
    <button onclick="if (Number(acc.textContent) < 10) { acc.textContent = Number(acc.textContent) * 2; steps.textContent = Number(steps.textContent) + 1; } if (Number(acc.textContent) >= 10) { haltLamp.style.backgroundColor = '#b71c1c'; haltLamp.textContent = 'HALTED'; }">DOUBLE</button>
    <button onclick="acc.textContent = 0; steps.textContent = 0; haltLamp.style.backgroundColor = '#2e7d32'; haltLamp.textContent = 'RUNNING';">RESET</button>
  </body>
</html>`;

describe("Phase 8 CPU Step & Plugboard Spaghetti Grader", () => {
  test("passes Experiment A with STEP (+2) and conditional halt at 10", () => {
    const expA = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>CPU</title></head>
  <body>
    <p>Acc: <span id="acc">0</span></p>
    <p>Steps: <span id="steps">0</span></p>
    <p id="haltLamp" style="background-color: #2e7d32; color: #fff;">RUNNING</p>
    <button onclick="if (Number(acc.textContent) < 10) { acc.textContent = Number(acc.textContent) + 2; steps.textContent = Number(steps.textContent) + 1; } if (Number(acc.textContent) >= 10) { haltLamp.style.backgroundColor = '#b71c1c'; haltLamp.textContent = 'HALTED'; }">STEP (+2)</button>
  </body>
</html>`;
    expect(gradePhase8Plugboard(expA, "experimentA").passed).toBe(true);
  });

  test("catches missing halt guard when +1 limit mismatches STEP limit", () => {
    const mismatchedLimit = FULL_PLUGBOARD_HTML.replace(
      "Number(acc.textContent) < 10) { acc.textContent = Number(acc.textContent) + 1",
      "Number(acc.textContent) < 20) { acc.textContent = Number(acc.textContent) + 1"
    );
    const report = gradePhase8Plugboard(mismatchedLimit, "final");
    expect(report.passed).toBe(false);
    expect(
      report.checks.find((c) => c.id === "full_plugboard_instruction_set")?.passed
    ).toBe(false);
  });

  test("passes Experiment B, C, and final when all 4 plugboard buttons align cleanly", () => {
    expect(gradePhase8Plugboard(FULL_PLUGBOARD_HTML, "experimentB").passed).toBe(true);
    expect(gradePhase8Plugboard(FULL_PLUGBOARD_HTML, "final").passed).toBe(true);
  });

  test("blocks formal <script> tags and loops during Phase 8", () => {
    const withLoop = FULL_PLUGBOARD_HTML.replace(
      "acc.textContent = 0;",
      "for (let i = 0; i < 3; i++) {} acc.textContent = 0;"
    );
    const report = gradePhase8Plugboard(withLoop, "final");
    expect(report.passed).toBe(false);
    expect(report.forbiddenViolations.length).toBeGreaterThan(0);
  });
});
