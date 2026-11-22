import { describe, expect, test } from "bun:test";
import { formatByteInspection, inspectBytes } from "./inspect-bytes";
import { gradePhase2Bytes } from "./phase-02";

const enc = (text: string) => new TextEncoder().encode(text);

describe("Phase 2 Byte Inspector & Grader", () => {
  test("inspectBytes reveals 1-byte ASCII vs 2-byte é vs 4-byte 🚀 and Windows-1252 mojibake", () => {
    const raw = enc("A café 🚀");
    const summary = inspectBytes(raw);
    expect(summary.charLength).toBe(8);
    expect(summary.byteLength).toBe(12); // A(1) _(1) c(1) a(1) f(1) é(2) _(1) 🚀(4)
    expect(summary.hasMultibyteChars).toBe(true);
    expect(summary.utf8Text).toBe("A café 🚀");
    expect(summary.win1252Text).toBe("A cafÃ© ðŸš€");

    const rendered = formatByteInspection(raw, "encoding-lab.html");
    expect(rendered).toContain("U+1F680");
    expect(rendered).toContain("F0 9F 9A 80");
    expect(rendered).toContain("Decoded as Windows-1252");
  });

  test("fails Experiment A on blank file and passes with ASCII elements", async () => {
    const empty = await gradePhase2Bytes(enc(""), "experimentA");
    expect(empty.passed).toBe(false);

    const validA = await gradePhase2Bytes(
      enc("<h1>Hi</h1>\n<p>Plain ASCII text.</p>"),
      "experimentA"
    );
    expect(validA.passed).toBe(true);
  });

  test("fails Experiment B while windows-1252 mojibake charset is still active", async () => {
    const brokenCharset = await gradePhase2Bytes(
      enc('<meta charset="windows-1252">\n<h1>Hi</h1>\n<p>A café 🚀</p>'),
      "experimentB"
    );
    expect(brokenCharset.passed).toBe(false);
    expect(
      brokenCharset.checks.find((c) => c.id === "has_multibyte_utf8")?.passed
    ).toBe(true);
    expect(
      brokenCharset.checks.find((c) => c.id === "no_mismatched_charset")?.passed
    ).toBe(false);
  });

  test("passes Experiment B once charset is fixed to UTF-8", async () => {
    const fixed = await gradePhase2Bytes(
      enc('<meta charset="UTF-8">\n<h1>Hi</h1>\n<p>A café 🚀</p>'),
      "experimentB"
    );
    expect(fixed.passed).toBe(true);
  });

  test("passes Experiment C and final with decimal & hex numeric character references", async () => {
    const complete = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <title>Encoding Lab</title>
  </head>
  <body>
    <h1>Hi</h1>
    <p>A café 🚀</p>
    <p>From numbers: &#60;hello&#62; &#x1F680;</p>
  </body>
</html>`;
    const report = await gradePhase2Bytes(enc(complete), "final");
    expect(report.passed).toBe(true);
    expect(report.forbiddenViolations).toHaveLength(0);
  });

  test("blocks forbidden CSS and JavaScript in Phase 2", async () => {
    const withStyle = await gradePhase2Bytes(
      enc('<h1 style="color: blue">Hi</h1><p>Test</p>'),
      "experimentA"
    );
    const withScript = await gradePhase2Bytes(
      enc("<h1>Hi</h1><p>Test</p><script>1+1</script>"),
      "experimentA"
    );
    expect(withStyle.passed).toBe(false);
    expect(withStyle.forbiddenViolations.length).toBeGreaterThan(0);
    expect(withScript.passed).toBe(false);
    expect(withScript.forbiddenViolations.length).toBeGreaterThan(0);
  });
});
