import { describe, expect, test } from "bun:test";
import { gradePhase4Switches } from "./phase-04";

describe("Phase 4 Switches & Inline Style Grader", () => {
  test("passes Experiment A with full document shell and 3 inline style rules", () => {
    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Switches Lab</title>
  </head>
  <body>
    <h1>Control Panel</h1>
    <p id="lamp" style="background-color: #333333; color: #ffffff; padding: 12px;">LAMP: OFF</p>
  </body>
</html>`;
    const report = gradePhase4Switches(html, "experimentA");
    expect(report.passed).toBe(true);
    expect(report.forbiddenViolations).toHaveLength(0);
  });

  test("requires 2 labeled checkboxes and 2 inline-styled boxes in Experiment B", () => {
    const incomplete = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Switches</title></head>
  <body>
    <input type="checkbox" id="switchA">
    <p id="lamp" style="background-color: #333; color: #fff; padding: 8px;">OFF</p>
  </body>
</html>`;
    expect(gradePhase4Switches(incomplete, "experimentB").passed).toBe(false);

    const validB = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Switches</title></head>
  <body>
    <input type="checkbox" id="switchA" checked>
    <label for="switchA">Switch A</label>
    <input type="checkbox" id="switchB">
    <label for="switchB">Switch B</label>
    <p id="lampA" style="background-color: #333; color: #fff; padding: 8px;">LAMP A</p>
    <p id="lampB" style="background-color: #222; color: #ccc; border: 1px solid #666;">LAMP B</p>
  </body>
</html>`;
    expect(gradePhase4Switches(validB, "experimentB").passed).toBe(true);
    expect(gradePhase4Switches(validB, "final").passed).toBe(true);
  });

  test("fails final if a switch is left disabled and blocks CSS classes, <style>, or onclick", () => {
    const leftDisabled = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Switches</title></head>
  <body>
    <input type="checkbox" id="switchA"><label for="switchA">A</label>
    <input type="checkbox" id="switchB" disabled><label for="switchB">B</label>
    <p style="background-color: #333; color: #fff; padding: 8px;">L1</p>
    <p style="background-color: #333; color: #fff; padding: 8px;">L2</p>
  </body>
</html>`;
    expect(gradePhase4Switches(leftDisabled, "final").passed).toBe(false);

    const withClass = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Switches</title></head>
  <body><p class="lamp" style="background-color: #333; color: #fff; padding: 8px;">L1</p></body>
</html>`;
    const withOnclick = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Switches</title></head>
  <body>
    <input type="checkbox" id="a" onchange="lamp.style.color='red'">
    <p id="lamp" style="background-color: #333; color: #fff; padding: 8px;">L1</p>
  </body>
</html>`;
    expect(gradePhase4Switches(withClass, "experimentA").forbiddenViolations.length).toBeGreaterThan(0);
    expect(gradePhase4Switches(withOnclick, "experimentA").forbiddenViolations.length).toBeGreaterThan(0);
  });
});
