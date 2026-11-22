import type { CheckResult, ForbiddenViolation } from "./phase-01";

export type Phase2Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase2GradeReport {
  phase: 2;
  experiment: Phase2Experiment;
  passed: boolean;
  byteLength: number;
  charLength: number;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

const VOID_ELEMENTS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

interface TagToken {
  name: string;
  isClosing: boolean;
  isSelfClosing: boolean;
  rawAttrs: string;
}

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, "");
}

function scanTags(htmlWithoutComments: string): TagToken[] {
  const tokens: TagToken[] = [];
  const tagRegex = /<(\/?)([A-Za-z][A-Za-z0-9:-]*)(\s[^<>]*?)?(\/?)>/g;
  for (const match of htmlWithoutComments.matchAll(tagRegex)) {
    const isClosing = match[1] === "/";
    const name = (match[2] ?? "").toLowerCase();
    const rawAttrs = match[3] ?? "";
    const isSelfClosing = match[4] === "/" || VOID_ELEMENTS.has(name);
    tokens.push({ name, isClosing, isSelfClosing, rawAttrs });
  }
  return tokens;
}

function detectForbiddenAbstractions(tokens: TagToken[]): ForbiddenViolation[] {
  const violations: ForbiddenViolation[] = [];
  for (const token of tokens) {
    if (token.isClosing) continue;
    if (token.name === "style") {
      violations.push({
        abstraction: "<style> tags / CSS",
        detail: "Found a <style> tag, which is locked during Phase 2.",
      });
    }
    if (token.name === "script") {
      violations.push({
        abstraction: "<script> tags / JavaScript",
        detail: "Found a <script> tag, which is locked during Phase 2.",
      });
    }
    if (
      token.name === "link" &&
      /\brel\s*=\s*(?:"[^"]*stylesheet[^"]*"|'[^']*stylesheet[^']*'|stylesheet\b)/i.test(
        token.rawAttrs
      )
    ) {
      violations.push({
        abstraction: "external stylesheets / CSS",
        detail: "Found a stylesheet <link>, which is locked during Phase 2.",
      });
    }
    if (/\bstyle\s*=/i.test(token.rawAttrs)) {
      violations.push({
        abstraction: "style attributes / CSS",
        detail: `Found inline style attribute on <${token.name}>, which is locked during Phase 2.`,
      });
    }
    if (/\bon[a-z]+\s*=/i.test(token.rawAttrs)) {
      violations.push({
        abstraction: "JavaScript event attributes",
        detail: `Found inline event attribute on <${token.name}>, which is locked during Phase 2.`,
      });
    }
  }
  return violations;
}

function checkBalancedTags(tokens: TagToken[]): { ok: boolean; detail: string } {
  const stack: string[] = [];
  for (const token of tokens) {
    if (token.isClosing) {
      if (VOID_ELEMENTS.has(token.name)) continue;
      const top = stack[stack.length - 1];
      if (top !== token.name) {
        return {
          ok: false,
          detail: top
            ? `Expected closing </${top}> before </${token.name}>.`
            : `Found unexpected closing </${token.name}> without an opening tag.`,
        };
      }
      stack.pop();
    } else if (!token.isSelfClosing) {
      stack.push(token.name);
    }
  }
  if (stack.length > 0) {
    return {
      ok: false,
      detail: `Unclosed tag(s) remaining: ${stack.map((t) => `<${t}>`).join(", ")}.`,
    };
  }
  return { ok: true, detail: "All opened tags are properly nested and closed." };
}

function extractSection(htmlWithoutComments: string, tagName: string): string | null {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = htmlWithoutComments.match(regex);
  return match ? (match[1] ?? "") : null;
}

function getCharsetDeclarations(tokens: TagToken[]): string[] {
  const charsets: string[] = [];
  for (const t of tokens) {
    if (t.isClosing || t.name !== "meta") continue;
    const match = t.rawAttrs.match(
      /\bcharset\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i
    );
    const val = match?.[1] ?? match?.[2] ?? match?.[3];
    if (val) charsets.push(val.trim().toLowerCase());
  }
  return charsets;
}

export async function gradePhase2Bytes(
  rawBytes: Uint8Array,
  experiment: Phase2Experiment = "final"
): Promise<Phase2GradeReport> {
  const hasBom =
    rawBytes.byteLength >= 3 &&
    rawBytes[0] === 0xef &&
    rawBytes[1] === 0xbb &&
    rawBytes[2] === 0xbf;
  const contentBytes = hasBom ? rawBytes.subarray(3) : rawBytes;
  const rawHtml = new TextDecoder("utf-8").decode(contentBytes);
  const charLength = [...rawHtml].length;
  const byteLength = contentBytes.byteLength;

  const withoutComments = stripComments(rawHtml);
  const tokens = scanTags(withoutComments);
  const forbiddenViolations = detectForbiddenAbstractions(tokens);
  const checks: CheckResult[] = [];

  const nonMetaElements = tokens.filter(
    (t) => !t.isClosing && !["html", "head", "body", "meta", "title"].includes(t.name)
  );
  const visibleText = withoutComments
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, "")
    .replace(/<[^>]+>/g, "")
    .trim();

  checks.push({
    id: "file_non_empty",
    passed: visibleText.length > 0,
    message:
      visibleText.length > 0
        ? "encoding-lab.html contains visible text content."
        : "encoding-lab.html has no visible text content yet.",
  });

  checks.push({
    id: "has_html_elements",
    passed: nonMetaElements.length >= 2,
    message:
      nonMetaElements.length >= 2
        ? `Found ${nonMetaElements.length} content elements in encoding-lab.html.`
        : "Expected at least 2 content elements (e.g., a heading and a paragraph).",
  });

  const balance = checkBalancedTags(tokens);
  checks.push({
    id: "balanced_tags",
    passed: balance.ok,
    message: balance.detail,
  });

  const needsB =
    experiment === "experimentB" ||
    experiment === "experimentC" ||
    experiment === "final";

  if (needsB) {
    const hasMultibyte = byteLength > charLength;
    checks.push({
      id: "has_multibyte_utf8",
      passed: hasMultibyte,
      message: hasMultibyte
        ? `Detected multi-byte UTF-8 characters (${byteLength} bytes for ${charLength} characters).`
        : "Expected at least one multi-byte UTF-8 character (such as an accented letter like é or an emoji like 🚀).",
    });

    const charsets = getCharsetDeclarations(tokens);
    const hasUtf8 = charsets.includes("utf-8");
    const hasLegacyCharset = charsets.some((c) => c !== "utf-8");

    checks.push({
      id: "utf8_meta_declared",
      passed: hasUtf8,
      message: hasUtf8
        ? 'UTF-8 encoding convention declared via <meta charset="UTF-8">.'
        : 'Missing <meta charset="UTF-8"> declaration.',
    });

    checks.push({
      id: "no_mismatched_charset",
      passed: !hasLegacyCharset,
      message: !hasLegacyCharset
        ? "No conflicting legacy charset declaration (such as windows-1252) remains."
        : `Remove mismatched charset declaration(s): ${charsets.filter((c) => c !== "utf-8").join(", ")}.`,
    });
  }

  const needsC = experiment === "experimentC" || experiment === "final";

  if (needsC) {
    const hasDecimalRef = /&#[0-9]+;/.test(withoutComments);
    checks.push({
      id: "has_decimal_char_ref",
      passed: hasDecimalRef,
      message: hasDecimalRef
        ? "Found decimal numeric character reference (e.g., &#60;)."
        : "Expected at least one decimal numeric character reference such as &#60; or &#62;.",
    });

    const hasHexRef = /&#x[0-9a-fA-F]+;/.test(withoutComments);
    checks.push({
      id: "has_hex_char_ref",
      passed: hasHexRef,
      message: hasHexRef
        ? "Found hexadecimal numeric character reference (e.g., &#x1F680;)."
        : "Expected at least one hexadecimal numeric character reference such as &#x1F680;.",
    });

    const hasDoctype = /^\s*<!DOCTYPE\s+html>/i.test(rawHtml);
    const headContent = extractSection(withoutComments, "head");
    const bodyContent = extractSection(withoutComments, "body");
    const titleContent = headContent ? extractSection(headContent, "title") : null;
    const hasHtmlTag = tokens.some((t) => !t.isClosing && t.name === "html");
    const utf8InHead =
      headContent !== null &&
      getCharsetDeclarations(scanTags(headContent)).includes("utf-8");

    const hasFullDoc =
      hasDoctype &&
      hasHtmlTag &&
      headContent !== null &&
      bodyContent !== null &&
      titleContent !== null &&
      titleContent.trim().length > 0 &&
      utf8InHead;

    checks.push({
      id: "complete_document",
      passed: hasFullDoc,
      message: hasFullDoc
        ? 'Complete HTML document with <!DOCTYPE html>, <html>, <head> (<meta charset="UTF-8"> + <title>), and <body>.'
        : 'Wrap encoding-lab.html in a complete document: <!DOCTYPE html>, <html>, <head> (with <meta charset="UTF-8"> and <title>), and <body>.',
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 2,
    experiment,
    passed,
    byteLength,
    charLength,
    forbiddenViolations,
    checks,
  };
}
