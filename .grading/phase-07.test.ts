import { describe, expect, test } from "bun:test";
import { gradePhase7Memory } from "./phase-07";

const FULL_MEMORY_HTML = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Memory Lab</title></head>
  <body>
    <p id="latchLamp" style="background-color: #333333; color: #ffffff; padding: 8px;">MEMORY: OFF</p>
    <button onclick="latchLamp.style.backgroundColor = 'gold'; latchLamp.style.color = '#000000'; latchLamp.textContent = 'MEMORY: ON'">SET</button>
    <button onclick="latchLamp.style.backgroundColor = '#333333'; latchLamp.style.color = '#ffffff'; latchLamp.textContent = 'MEMORY: OFF'">RESET</button>

    <p style="padding: 8px; border: 1px solid #444;">Register: <span id="regValue">0</span></p>
    <button onclick="regValue.textContent = Number(regValue.textContent) + 1">+1</button>
    <button onclick="regValue.textContent = Number(regValue.textContent) + 5">+5</button>
    <button onclick="regValue.textContent = 0">Reset to 0</button>
  </body>
</html>`;

describe("Phase 7 Registers & Volatile RAM Grader", () => {
  test("passes Experiment A with SET/RESET memory latch", () => {
    const expA = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Memory</title></head>
  <body>
    <p id="latchLamp" style="background-color: #333333; color: #ffffff;">MEMORY: OFF</p>
    <button onclick="latchLamp.style.backgroundColor = 'gold'; latchLamp.textContent = 'MEMORY: ON'">SET</button>
    <button onclick="latchLamp.style.backgroundColor = '#333333'; latchLamp.textContent = 'MEMORY: OFF'">RESET</button>
  </body>
</html>`;
    expect(gradePhase7Memory(expA, "experimentA").passed).toBe(true);
  });

  test("catches missing Number(...) in counting register ('0111' bug)", () => {
    const concatReg = FULL_MEMORY_HTML.replace(
      "Number(regValue.textContent) + 1",
      "regValue.textContent + 1"
    );
    const report = gradePhase7Memory(concatReg, "experimentB");
    expect(report.passed).toBe(false);
    expect(
      report.checks.find((c) => c.id === "counting_register_read_modify_write")?.passed
    ).toBe(false);
  });

  test("passes Experiment B, C, and final with latch + read-modify-write register", () => {
    expect(gradePhase7Memory(FULL_MEMORY_HTML, "experimentB").passed).toBe(true);
    expect(gradePhase7Memory(FULL_MEMORY_HTML, "final").passed).toBe(true);
  });

  test("blocks localStorage or sessionStorage in Phase 7", () => {
    const withStorage = FULL_MEMORY_HTML.replace(
      "regValue.textContent = 0",
      "localStorage.setItem('v', '1'); regValue.textContent = 0"
    );
    const report = gradePhase7Memory(withStorage, "final");
    expect(report.passed).toBe(false);
    expect(report.forbiddenViolations.length).toBeGreaterThan(0);
  });
});
