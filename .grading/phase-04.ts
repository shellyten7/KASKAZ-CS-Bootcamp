import type { CheckResult, ForbiddenViolation } from "./phase-01";
import {
  checkBalancedHtmlTags,
  checkDocumentShell,
  detectInlinePhaseViolations,
  parseInlineStylePairs,
  scanHtmlTokens,
  stripHtmlComments,
} from "./inline-dom-sim";

export type Phase4Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase4GradeReport {
  phase: 4;
  experiment: Phase4Experiment;
  passed: boolean;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

export function gradePhase4Switches(
  rawHtml: string,
  experiment: Phase4Experiment = "final"
): Phase4GradeReport {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripHtmlComments(normalized);
  const tokens = scanHtmlTokens(withoutComments);
  const forbiddenViolations = detectInlinePhaseViolations(tokens, 4);
  const checks: CheckResult[] = [];

  checks.push(checkDocumentShell(normalized, withoutComments, tokens, "switches.html"));

  const balance = checkBalancedHtmlTags(tokens);
  checks.push({
    id: "balanced_tags",
    passed: balance.ok,
    message: balance.detail,
  });

  const styledElements = tokens.filter(
    (t) => !t.isClosing && t.attrs.has("style")
  );
  const maxStyleRules = styledElements.reduce((max, t) => {
    const count = parseInlineStylePairs(t.attrs.get("style") ?? "").length;
    return Math.max(max, count);
  }, 0);

  checks.push({
    id: "inline_style_rules",
    passed: styledElements.length >= 1 && maxStyleRules >= 3,
    message:
      styledElements.length >= 1 && maxStyleRules >= 3
        ? `Found inline style="..." with ${maxStyleRules} property-value pairs.`
        : 'Expected at least one element with an inline style="..." holding at least 3 property: value; rules.',
  });

  const needsB =
    experiment === "experimentB" ||
    experiment === "experimentC" ||
    experiment === "final";

  if (needsB) {
    const checkboxes = tokens.filter(
      (t) =>
        !t.isClosing &&
        t.name === "input" &&
        (t.attrs.get("type") ?? "").toLowerCase() === "checkbox"
    );
    const checkboxIds = new Set(
      checkboxes.map((cb) => cb.attrs.get("id") ?? "").filter((id) => id.length > 0)
    );
    const labelFors = new Set(
      tokens
        .filter((t) => !t.isClosing && t.name === "label")
        .map((lbl) => lbl.attrs.get("for") ?? "")
        .filter((f) => f.length > 0)
    );
    const matchedLabels = [...checkboxIds].filter((id) => labelFors.has(id));

    checks.push({
      id: "two_labeled_checkboxes",
      passed: checkboxes.length >= 2 && matchedLabels.length >= 2,
      message:
        checkboxes.length >= 2 && matchedLabels.length >= 2
          ? `Found ${checkboxes.length} checkbox switch controls cleanly paired with <label for="..."> tags.`
          : 'Expected at least 2 <input type="checkbox" id="..."> controls paired with matching <label for="..."> tags.',
    });

    checks.push({
      id: "two_inline_styled_boxes",
      passed: styledElements.length >= 2,
      message:
        styledElements.length >= 2
          ? `Found ${styledElements.length} elements using inline style="..." settings.`
          : 'Expected at least 2 elements styled inline with style="..." (such as two status boxes).',
    });
  }

  const needsC = experiment === "experimentC" || experiment === "final";

  if (needsC) {
    const hasDisabledCheckbox = tokens.some(
      (t) =>
        !t.isClosing &&
        t.name === "input" &&
        (t.attrs.get("type") ?? "").toLowerCase() === "checkbox" &&
        t.attrs.has("disabled")
    );
    checks.push({
      id: "switches_not_left_disabled",
      passed: !hasDisabledCheckbox,
      message: !hasDisabledCheckbox
        ? "All switch controls are enabled and ready for Lesson 5 wiring."
        : "Remove the temporary `disabled` setting from your switch so both switches can flip freely.",
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 4,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
