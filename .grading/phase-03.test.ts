import { describe, expect, test } from "bun:test";
import { gradePhase3Files, validateStrictXml } from "./phase-03";

describe("Phase 3 XML Strictness & Document Model Grader", () => {
  test("Experiment A catches overlapping tags in broken-tree.html and passes clean nesting", () => {
    const misnested = gradePhase3Files(
      { brokenTreeHtml: "<p><strong>Hello <em>world</strong>!</em></p>" },
      "experimentA"
    );
    expect(misnested.passed).toBe(false);
    expect(
      misnested.checks.find((c) => c.id === "broken_tree_well_formed_nesting")?.passed
    ).toBe(false);

    const fixed = gradePhase3Files(
      { brokenTreeHtml: "<p><strong>Hello <em>world</em></strong><em>!</em></p>" },
      "experimentA"
    );
    expect(fixed.passed).toBe(true);
  });

  test("Strict XML validator rejects case mismatch, unquoted attributes, raw &, HTML void tags, and multiple roots", () => {
    expect(validateStrictXml("<card><Name>Ada</name></card>").wellFormed).toBe(false);
    expect(validateStrictXml("<card lang=en><name>Ada</name></card>").wellFormed).toBe(
      false
    );
    expect(
      validateStrictXml('<card lang="en"><bio>Cats & Dogs</bio></card>').wellFormed
    ).toBe(false);
    expect(
      validateStrictXml('<card lang="en"><bio>Line 1<br>Line 2</bio></card>').wellFormed
    ).toBe(false);
    expect(validateStrictXml("<a/><b/>").wellFormed).toBe(false);
  });

  test("Experiment B passes well-formed strict-card.xml with quoted attribute, self-closing tag, and &amp;", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<card lang="en">
  <name>Ada Lovelace</name>
  <divider/>
  <bio>Math &amp; Analytical Engines</bio>
</card>`;
    const report = gradePhase3Files({ strictCardXml: xml }, "experimentB");
    expect(report.passed).toBe(true);
  });

  test("Experiment C catches duplicate ids and passes semantic profile.html", () => {
    const dupId = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Profile</title>
  </head>
  <body>
    <header id="top"><h1>Ada</h1></header>
    <main id="top"><section><p>Bio</p></section></main>
  </body>
</html>`;
    const dupReport = gradePhase3Files({ profileHtml: dupId }, "experimentC");
    expect(dupReport.passed).toBe(false);
    expect(
      dupReport.checks.find((c) => c.id === "profile_meaningful_attributes")?.passed
    ).toBe(false);

    const validProfile = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Ada's Document Model</title>
  </head>
  <body>
    <header id="card-header">
      <h1 title="Full Name">Ada Lovelace</h1>
    </header>
    <main id="card-body">
      <article>
        <section>
          <h2>Facts</h2>
          <dl>
            <dt>Interests</dt>
            <dd>Mathematics &amp; Computing</dd>
          </dl>
        </section>
      </article>
    </main>
  </body>
</html>`;
    const okReport = gradePhase3Files({ profileHtml: validProfile }, "experimentC");
    expect(okReport.passed).toBe(true);
  });

  test("Final Phase 3 check passes when all 3 files are clean and blocks CSS/JS leaks", () => {
    const validAll = gradePhase3Files(
      {
        brokenTreeHtml: "<p><strong>Hello <em>world</em></strong>!</p>",
        strictCardXml:
          '<card lang="en"><name>Ada</name><bio>Math &amp; Logic</bio></card>',
        profileHtml: `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>Ada</title></head>
  <body>
    <header id="hdr"><h1 title="Name">Ada</h1></header>
    <main><section><p>Hello</p></section></main>
  </body>
</html>`,
      },
      "final"
    );
    expect(validAll.passed).toBe(true);

    const leakyCss = gradePhase3Files(
      {
        brokenTreeHtml: '<p style="color:red"><strong>Hello</strong></p>',
      },
      "experimentA"
    );
    expect(leakyCss.passed).toBe(false);
    expect(leakyCss.forbiddenViolations.length).toBeGreaterThan(0);
  });
});
