import { describe, expect, test } from "bun:test";
import { gradePhase5Gates } from "./phase-05";

const NOT_ONLY_HTML = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Logic Gates</title></head>
  <body>
    <input type="checkbox" id="notSwitch" onchange="if (!notSwitch.checked) { notLamp.style.backgroundColor = 'gold'; notLamp.style.color = 'black'; notLamp.textContent = 'NOT LAMP: ON'; } else { notLamp.style.backgroundColor = '#333333'; notLamp.style.color = '#ffffff'; notLamp.textContent = 'NOT LAMP: OFF'; }">
    <label for="notSwitch">NOT Switch</label>
    <p id="notLamp" style="background-color: gold; color: black; padding: 8px;">NOT LAMP: ON</p>
  </body>
</html>`;

const FULL_GATES_HTML = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Logic Gates</title></head>
  <body>
    <input type="checkbox" id="notSwitch" onchange="if (!notSwitch.checked) { notLamp.style.backgroundColor = 'gold'; notLamp.textContent = 'NOT: ON'; } else { notLamp.style.backgroundColor = '#333'; notLamp.textContent = 'NOT: OFF'; }">
    <label for="notSwitch">NOT Switch</label>
    <p id="notLamp" style="background-color: gold; padding: 6px;">NOT: ON</p>

    <input type="checkbox" id="switchA" onchange="if (switchA.checked && switchB.checked) { andLamp.style.backgroundColor = 'gold'; andLamp.textContent = 'AND: ON'; } else { andLamp.style.backgroundColor = '#333'; andLamp.textContent = 'AND: OFF'; } if (switchA.checked || switchB.checked) { orLamp.style.backgroundColor = 'gold'; orLamp.textContent = 'OR: ON'; } else { orLamp.style.backgroundColor = '#333'; orLamp.textContent = 'OR: OFF'; } if (switchA.checked !== switchB.checked) { xorLamp.style.backgroundColor = 'gold'; xorLamp.textContent = 'XOR: ON'; } else { xorLamp.style.backgroundColor = '#333'; xorLamp.textContent = 'XOR: OFF'; }">
    <label for="switchA">Switch A</label>

    <input type="checkbox" id="switchB" onchange="if (switchA.checked && switchB.checked) { andLamp.style.backgroundColor = 'gold'; andLamp.textContent = 'AND: ON'; } else { andLamp.style.backgroundColor = '#333'; andLamp.textContent = 'AND: OFF'; } if (switchA.checked || switchB.checked) { orLamp.style.backgroundColor = 'gold'; orLamp.textContent = 'OR: ON'; } else { orLamp.style.backgroundColor = '#333'; orLamp.textContent = 'OR: OFF'; } if (switchA.checked !== switchB.checked) { xorLamp.style.backgroundColor = 'gold'; xorLamp.textContent = 'XOR: ON'; } else { xorLamp.style.backgroundColor = '#333'; xorLamp.textContent = 'XOR: OFF'; }">
    <label for="switchB">Switch B</label>

    <p id="andLamp" style="background-color: #333; padding: 6px;">AND: OFF</p>
    <p id="orLamp" style="background-color: #333; padding: 6px;">OR: OFF</p>
    <p id="xorLamp" style="background-color: #333; padding: 6px;">XOR: OFF</p>
  </body>
</html>`;

describe("Phase 5 Logic Gates Inline Grader", () => {
  test("passes Experiment A with a live inverted NOT gate", () => {
    const report = gradePhase5Gates(NOT_ONLY_HTML, "experimentA");
    expect(report.passed).toBe(true);
  });

  test("catches one-sided switch wiring where switchB lacks onchange", () => {
    const oneSided = FULL_GATES_HTML.replace(
      /id="switchB" onchange="[^"]*"/,
      'id="switchB"'
    );
    const report = gradePhase5Gates(oneSided, "experimentB");
    expect(report.passed).toBe(false);
    expect(report.checks.find((c) => c.id === "and_or_xor_gates_live")?.passed).toBe(false);
  });

  test("passes Experiment B and final with NOT, AND, OR, XOR gates wired on both switches", () => {
    expect(gradePhase5Gates(FULL_GATES_HTML, "experimentB").passed).toBe(true);
    expect(gradePhase5Gates(FULL_GATES_HTML, "final").passed).toBe(true);
  });

  test("blocks <script>, CSS classes, and formal function/let keywords", () => {
    const withFunction = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Gates</title></head>
  <body>
    <input type="checkbox" id="a" onchange="const x = 1; function go(){}">
  </body>
</html>`;
    const report = gradePhase5Gates(withFunction, "experimentA");
    expect(report.passed).toBe(false);
    expect(report.forbiddenViolations.length).toBeGreaterThanOrEqual(2);
  });
});
