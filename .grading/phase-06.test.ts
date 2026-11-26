import { describe, expect, test } from "bun:test";
import { gradePhase6Alu } from "./phase-06";

const FULL_ALU_HTML = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>ALU Lab</title></head>
  <body>
    <p>HTML text prints literally: (19 + 23) * 2</p>
    <p id="mathAnswer" style="padding: 8px; border: 1px solid #333;">?</p>
    <button onclick="mathAnswer.textContent = (19 + 23) * 2">Calculate</button>

    <input type="number" id="numA" value="5">
    <input type="number" id="numB" value="3">
    <button onclick="sumOut.textContent = Number(numA.value) + Number(numB.value); if (Number(sumOut.textContent) === 0) { zeroLamp.style.backgroundColor = 'gold'; } else { zeroLamp.style.backgroundColor = '#333'; } if (Number(sumOut.textContent) > 255) { overflowLamp.style.backgroundColor = 'red'; } else { overflowLamp.style.backgroundColor = '#333'; }">Add</button>
    <span id="sumOut" style="padding: 6px;">?</span>
    <span id="zeroLamp" style="background-color: #333; color: #fff; padding: 6px;">ZERO</span>
    <span id="overflowLamp" style="background-color: #333; color: #fff; padding: 6px;">OVERFLOW</span>
  </body>
</html>`;

describe("Phase 6 ALU Inline Math Grader", () => {
  test("passes Experiment A with literal formula and evaluated onclick button", () => {
    const expA = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>ALU</title></head>
  <body>
    <p>Equation: (19 + 23) * 2</p>
    <p id="mathAnswer" style="padding: 6px;">?</p>
    <button onclick="mathAnswer.textContent = (19 + 23) * 2">Calculate</button>
  </body>
</html>`;
    expect(gradePhase6Alu(expA, "experimentA").passed).toBe(true);
  });

  test("catches the '5' + '3' = '53' string concatenation trap in Experiment B", () => {
    const stringConcatBug = FULL_ALU_HTML.replace(
      "Number(numA.value) + Number(numB.value)",
      "numA.value + numB.value"
    );
    const report = gradePhase6Alu(stringConcatBug, "experimentB");
    expect(report.passed).toBe(false);
    expect(
      report.checks.find((c) => c.id === "numeric_adder_no_concatenation")?.passed
    ).toBe(false);
  });

  test("passes Experiment C and final with real Number addition plus ZERO and OVERFLOW flags", () => {
    const report = gradePhase6Alu(FULL_ALU_HTML, "final");
    expect(report.passed).toBe(true);
    expect(report.forbiddenViolations).toHaveLength(0);
  });

  test("fails Experiment C if OVERFLOW flag never turns on for 200 + 100", () => {
    const missingOverflow = FULL_ALU_HTML.replace("> 255", "> 9999");
    const report = gradePhase6Alu(missingOverflow, "final");
    expect(report.passed).toBe(false);
    expect(
      report.checks.find((c) => c.id === "alu_zero_and_overflow_flags")?.passed
    ).toBe(false);
  });
});
