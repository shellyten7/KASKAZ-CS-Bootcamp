import { describe, expect, test } from "bun:test";
import { gradePhase1Html } from "./phase-01";

describe("Phase 1 HTML Grader", () => {
  test("fails on a blank card.html", async () => {
    const report = await gradePhase1Html("", "experimentA");
    expect(report.passed).toBe(false);
    expect(report.checks.find((c) => c.id === "file_non_empty")?.passed).toBe(false);
  });

  test("fails Experiment A when lines are raw un-tagged plain text", async () => {
    const rawText = "Ada Lovelace\nMathematician and writer\nLoves analytical engines";
    const report = await gradePhase1Html(rawText, "experimentA");
    expect(report.passed).toBe(false);
    expect(report.checks.find((c) => c.id === "file_non_empty")?.passed).toBe(true);
    expect(report.checks.find((c) => c.id === "structural_tags")?.passed).toBe(false);
  });

  test("passes Experiment A with minimal structural tags (no DOCTYPE required yet)", async () => {
    const html = "<h1>Ada Lovelace</h1>\n<p>Mathematician and writer.</p>\n<p>Loves engines.</p>";
    const report = await gradePhase1Html(html, "experimentA");
    expect(report.passed).toBe(true);
    expect(report.forbiddenViolations).toHaveLength(0);
  });

  test("catches unescaped <Nickname> in Experiment B", async () => {
    const html = `
      <meta charset="UTF-8">
      <h1>Ada</h1>
      <p>Handle: <AdaTheFirst> 🚀</p>
    `;
    const report = await gradePhase1Html(html, "experimentB");
    expect(report.passed).toBe(false);
    expect(report.checks.find((c) => c.id === "escaped_angle_brackets")?.passed).toBe(false);
    expect(report.checks.find((c) => c.id === "no_unescaped_unknown_tags")?.passed).toBe(false);
  });

  test("passes Experiment B with escaped entities and UTF-8 meta", async () => {
    const html = `
      <meta charset="UTF-8">
      <h1>Ada</h1>
      <p>Handle: &lt;AdaTheFirst&gt; 🚀</p>
    `;
    const report = await gradePhase1Html(html, "experimentB");
    expect(report.passed).toBe(true);
  });

  test("passes Experiment C and final with full document skeleton, comment, and balanced tags", async () => {
    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Ada's Punch Card</title>
  </head>
  <body>
    <!-- Note to self: remember that <tags> inside comments are ignored! -->
    <h1>Ada Lovelace</h1>
    <p>Handle: &lt;AdaTheFirst&gt; — café &amp; rockets 🚀</p>
    <p>Building from raw bytes upward.</p>
  </body>
</html>`;
    const reportC = await gradePhase1Html(html, "experimentC");
    const reportFinal = await gradePhase1Html(html, "final");
    expect(reportC.passed).toBe(true);
    expect(reportFinal.passed).toBe(true);
  });

  test("catches unclosed closing tag left over from Experiment D", async () => {
    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <title>Ada's Card</title>
  </head>
  <body>
    <!-- hidden note -->
    <h1>Ada</h1>
    <p>Handle: &lt;Ada&gt;
  </body>
</html>`;
    const report = await gradePhase1Html(html, "final");
    expect(report.passed).toBe(false);
    expect(report.checks.find((c) => c.id === "balanced_tags")?.passed).toBe(false);
  });

  test("blocks forbidden Phase 1 abstractions (<style>, style=, stylesheet, <script>, onclick)", async () => {
    const withStyleTag = `<h1>Ada</h1><style>h1 { color: red; }</style><p>Bio</p>`;
    const withInlineStyle = `<h1 style="color: red">Ada</h1><p>Bio</p>`;
    const withStylesheet = `<link rel="stylesheet" href="app.css"><h1>Ada</h1><p>Bio</p>`;
    const withScript = `<h1>Ada</h1><p>Bio</p><script>console.log("hi")</script>`;
    const withInlineEvent = `<h1 onclick="alert(1)">Ada</h1><p>Bio</p>`;

    for (const sample of [
      withStyleTag,
      withInlineStyle,
      withStylesheet,
      withScript,
      withInlineEvent,
    ]) {
      const report = await gradePhase1Html(sample, "experimentA");
      expect(report.passed).toBe(false);
      expect(report.forbiddenViolations.length).toBeGreaterThan(0);
    }
  });
});
