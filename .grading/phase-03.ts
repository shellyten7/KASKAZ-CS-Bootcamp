import type { CheckResult, ForbiddenViolation } from "./phase-01";

export type Phase3Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "final";

export interface Phase3Files {
  brokenTreeHtml?: string;
  strictCardXml?: string;
  profileHtml?: string;
}

export interface Phase3GradeReport {
  phase: 3;
  experiment: Phase3Experiment;
  passed: boolean;
  forbiddenViolations: ForbiddenViolation[];
  checks: CheckResult[];
}

export interface XmlValidationResult {
  wellFormed: boolean;
  error?: string;
  rootTag?: string;
  elementCount: number;
  maxDepth: number;
  attributeCount: number;
  entityCount: number;
  forbiddenViolations: ForbiddenViolation[];
}

const HTML_VOID_ELEMENTS = new Set([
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

const SEMANTIC_CONTAINERS = new Set([
  "header",
  "main",
  "article",
  "section",
  "footer",
  "nav",
  "aside",
  "dl",
  "dt",
  "dd",
  "ul",
  "ol",
  "li",
  "figure",
  "figcaption",
]);

const XML_ENTITY_REGEX =
  /^&(amp|lt|gt|quot|apos|#[0-9]+|#x[0-9a-fA-F]+);/;

function validateXmlTextEntities(text: string): { ok: boolean; count: number; detail?: string } {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "&") {
      const rest = text.slice(i);
      const match = rest.match(XML_ENTITY_REGEX);
      if (!match) {
        return {
          ok: false,
          count,
          detail: "Found an unescaped '&' in XML content (use &amp; or a valid XML entity).",
        };
      }
      count++;
      i += match[0].length - 1;
    }
  }
  return { ok: true, count };
}

export function validateStrictXml(rawXml: string): XmlValidationResult {
  const input = rawXml.replace(/^\uFEFF/, "");
  const forbiddenViolations: ForbiddenViolation[] = [];
  const stack: string[] = [];

  let i = 0;
  let rootCount = 0;
  let rootTag: string | undefined;
  let elementCount = 0;
  let maxDepth = 0;
  let attributeCount = 0;
  let entityCount = 0;

  const fail = (error: string): XmlValidationResult => ({
    wellFormed: false,
    error,
    rootTag,
    elementCount,
    maxDepth,
    attributeCount,
    entityCount,
    forbiddenViolations,
  });

  // Skip leading whitespace
  while (i < input.length && /\s/.test(input[i]!)) i++;

  // Optional XML declaration <?xml ...?>
  if (input.startsWith("<?xml", i)) {
    const end = input.indexOf("?>", i + 5);
    if (end === -1) return fail("Unterminated XML declaration <?xml ...?>.");
    i = end + 2;
  }

  while (i < input.length) {
    if (input[i] === "<") {
      // Comment
      if (input.startsWith("<!--", i)) {
        const end = input.indexOf("-->", i + 4);
        if (end === -1) return fail("Unterminated XML comment.");
        const body = input.slice(i + 4, end);
        if (body.includes("--")) {
          return fail("XML comments cannot contain '--' inside the comment body.");
        }
        i = end + 3;
        continue;
      }

      // Closing tag </Name>
      if (input[i + 1] === "/") {
        const closeMatch = input.slice(i).match(/^<\/([A-Za-z_][A-Za-z0-9._:-]*)\s*>/);
        if (!closeMatch) {
          return fail(`Malformed closing tag near "${input.slice(i, i + 20)}".`);
        }
        const closeName = closeMatch[1]!;
        if (stack.length === 0) {
          return fail(`Unexpected closing tag </${closeName}> with no matching opening tag.`);
        }
        const expected = stack[stack.length - 1]!;
        if (expected !== closeName) {
          if (expected.toLowerCase() === closeName.toLowerCase()) {
            return fail(
              `Case mismatch: <${expected}> cannot be closed by </${closeName}> in XML.`
            );
          }
          return fail(`Mismatched closing tag: expected </${expected}> but found </${closeName}>.`);
        }
        stack.pop();
        i += closeMatch[0].length;
        continue;
      }

      // Opening or self-closing tag
      const nameMatch = input.slice(i).match(/^<([A-Za-z_][A-Za-z0-9._:-]*)/);
      if (!nameMatch) {
        return fail(`Invalid '<' or tag name near "${input.slice(i, i + 20)}".`);
      }

      const tagName = nameMatch[1]!;
      const lowerName = tagName.toLowerCase();
      if (lowerName === "style") {
        forbiddenViolations.push({
          abstraction: "<style> tags / CSS",
          detail: "Found <style> tag, which is locked during Phase 3.",
        });
      }
      if (lowerName === "script") {
        forbiddenViolations.push({
          abstraction: "<script> tags / JavaScript",
          detail: "Found <script> tag, which is locked during Phase 3.",
        });
      }

      if (stack.length === 0) {
        rootCount++;
        if (rootCount > 1) {
          return fail(
            `XML documents must have exactly one root element (found extra top-level <${tagName}>).`
          );
        }
        rootTag = tagName;
      }

      i += nameMatch[0].length;
      const seenAttrs = new Set<string>();
      let isSelfClosing = false;

      // Parse attributes strictly
      while (i < input.length) {
        const hadSpace = /\s/.test(input[i]!);
        while (i < input.length && /\s/.test(input[i]!)) i++;

        if (input.startsWith("/>", i)) {
          isSelfClosing = true;
          i += 2;
          break;
        }
        if (input[i] === ">") {
          i += 1;
          break;
        }
        if (!hadSpace) {
          return fail(`Missing whitespace before attribute inside <${tagName}>.`);
        }

        const attrNameMatch = input.slice(i).match(/^([A-Za-z_][A-Za-z0-9._:-]*)\s*=\s*/);
        if (!attrNameMatch) {
          return fail(
            `Invalid attribute syntax inside <${tagName}> near "${input.slice(i, i + 20)}".`
          );
        }
        const attrName = attrNameMatch[1]!;
        if (seenAttrs.has(attrName)) {
          return fail(`Duplicate attribute "${attrName}" on <${tagName}>.`);
        }
        seenAttrs.add(attrName);

        if (attrName.toLowerCase() === "style") {
          forbiddenViolations.push({
            abstraction: "style attributes / CSS",
            detail: `Found style attribute on <${tagName}>, which is locked during Phase 3.`,
          });
        }
        if (/^on[a-z]+$/i.test(attrName)) {
          forbiddenViolations.push({
            abstraction: "JavaScript event attributes",
            detail: `Found event attribute "${attrName}" on <${tagName}>, which is locked during Phase 3.`,
          });
        }

        i += attrNameMatch[0].length;
        const quote = input[i];
        if (quote !== '"' && quote !== "'") {
          return fail(
            `Attribute "${attrName}" on <${tagName}> must have a quoted value (e.g. ${attrName}="...").`
          );
        }
        i++;
        const closeQuoteIdx = input.indexOf(quote, i);
        if (closeQuoteIdx === -1) {
          return fail(`Unterminated attribute value for "${attrName}" on <${tagName}>.`);
        }
        const attrVal = input.slice(i, closeQuoteIdx);
        if (attrVal.includes("<")) {
          return fail(`Attribute "${attrName}" on <${tagName}> cannot contain a raw '<'.`);
        }
        const attrEnt = validateXmlTextEntities(attrVal);
        if (!attrEnt.ok) return fail(attrEnt.detail!);
        entityCount += attrEnt.count;
        attributeCount++;
        i = closeQuoteIdx + 1;
      }

      if (i > input.length) {
        return fail(`Unterminated opening tag <${tagName}>.`);
      }

      elementCount++;
      const depth = stack.length + 1;
      if (depth > maxDepth) maxDepth = depth;
      if (!isSelfClosing) {
        stack.push(tagName);
      }
      continue;
    }

    // Text node
    const nextLt = input.indexOf("<", i);
    const textSlice = nextLt === -1 ? input.slice(i) : input.slice(i, nextLt);
    if (stack.length === 0 && textSlice.trim().length > 0) {
      return fail("Unexpected text content outside the single XML root element.");
    }
    const textEnt = validateXmlTextEntities(textSlice);
    if (!textEnt.ok) return fail(textEnt.detail!);
    entityCount += textEnt.count;
    i = nextLt === -1 ? input.length : nextLt;
  }

  if (rootCount === 0) {
    return fail("XML file is empty or missing a root element.");
  }
  if (stack.length > 0) {
    return fail(
      `Unclosed XML tag(s) remaining: ${stack.map((t) => `<${t}>`).join(", ")}.`
    );
  }

  return {
    wellFormed: true,
    rootTag,
    elementCount,
    maxDepth,
    attributeCount,
    entityCount,
    forbiddenViolations,
  };
}

interface HtmlTagToken {
  name: string;
  isClosing: boolean;
  isSelfClosing: boolean;
  rawAttrs: string;
}

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, "");
}

function scanHtmlTags(htmlWithoutComments: string): HtmlTagToken[] {
  const tokens: HtmlTagToken[] = [];
  const tagRegex = /<(\/?)([A-Za-z][A-Za-z0-9:-]*)(\s[^<>]*?)?(\/?)>/g;
  for (const match of htmlWithoutComments.matchAll(tagRegex)) {
    const isClosing = match[1] === "/";
    const name = (match[2] ?? "").toLowerCase();
    const rawAttrs = match[3] ?? "";
    const isSelfClosing = match[4] === "/" || HTML_VOID_ELEMENTS.has(name);
    tokens.push({ name, isClosing, isSelfClosing, rawAttrs });
  }
  return tokens;
}

function detectHtmlForbidden(tokens: HtmlTagToken[]): ForbiddenViolation[] {
  const violations: ForbiddenViolation[] = [];
  for (const token of tokens) {
    if (token.isClosing) continue;
    if (token.name === "style") {
      violations.push({
        abstraction: "<style> tags / CSS",
        detail: "Found a <style> tag, which is locked during Phase 3.",
      });
    }
    if (token.name === "script") {
      violations.push({
        abstraction: "<script> tags / JavaScript",
        detail: "Found a <script> tag, which is locked during Phase 3.",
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
        detail: "Found a stylesheet <link>, which is locked during Phase 3.",
      });
    }
    if (/\bstyle\s*=/i.test(token.rawAttrs)) {
      violations.push({
        abstraction: "style attributes / CSS",
        detail: `Found inline style attribute on <${token.name}>, which is locked during Phase 3.`,
      });
    }
    if (/\bon[a-z]+\s*=/i.test(token.rawAttrs)) {
      violations.push({
        abstraction: "JavaScript event attributes",
        detail: `Found inline event attribute on <${token.name}>, which is locked during Phase 3.`,
      });
    }
  }
  return violations;
}

function checkHtmlNesting(tokens: HtmlTagToken[]): {
  ok: boolean;
  maxDepth: number;
  detail: string;
} {
  const stack: string[] = [];
  let maxDepth = 0;

  for (const token of tokens) {
    if (token.isClosing) {
      if (HTML_VOID_ELEMENTS.has(token.name)) continue;
      const top = stack[stack.length - 1];
      if (top !== token.name) {
        return {
          ok: false,
          maxDepth,
          detail: top
            ? `Overlapping/misnested tags: expected </${top}> before </${token.name}>.`
            : `Unexpected closing tag </${token.name}> without an opening tag.`,
        };
      }
      stack.pop();
    } else if (!token.isSelfClosing) {
      stack.push(token.name);
      if (stack.length > maxDepth) maxDepth = stack.length;
    }
  }

  if (stack.length > 0) {
    return {
      ok: false,
      maxDepth,
      detail: `Unclosed tag(s) remaining: ${stack.map((t) => `<${t}>`).join(", ")}.`,
    };
  }

  return {
    ok: true,
    maxDepth,
    detail: "All tags follow clean LIFO (well-formed) nesting.",
  };
}

function parseQuotedAttributes(rawAttrs: string): Array<{ name: string; value: string }> {
  const attrs: Array<{ name: string; value: string }> = [];
  const regex = /\b([A-Za-z_][A-Za-z0-9._:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const match of rawAttrs.matchAll(regex)) {
    attrs.push({
      name: (match[1] ?? "").toLowerCase(),
      value: match[2] ?? match[3] ?? "",
    });
  }
  return attrs;
}

function extractSection(htmlWithoutComments: string, tagName: string): string | null {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = htmlWithoutComments.match(regex);
  return match ? (match[1] ?? "") : null;
}

export function gradePhase3Files(
  files: Phase3Files,
  experiment: Phase3Experiment = "final"
): Phase3GradeReport {
  const forbiddenViolations: ForbiddenViolation[] = [];
  const checks: CheckResult[] = [];

  if (experiment === "experimentA" || experiment === "final") {
    const raw = (files.brokenTreeHtml ?? "").replace(/^\uFEFF/, "");
    const clean = stripComments(raw);
    const tokens = scanHtmlTags(clean);
    forbiddenViolations.push(...detectHtmlForbidden(tokens));

    const visibleText = clean.replace(/<[^>]+>/g, "").trim();
    checks.push({
      id: "broken_tree_non_empty",
      passed: visibleText.length > 0,
      message:
        visibleText.length > 0
          ? "broken-tree.html contains text content."
          : "broken-tree.html is still empty.",
    });

    const nesting = checkHtmlNesting(tokens);
    checks.push({
      id: "broken_tree_well_formed_nesting",
      passed: nesting.ok && nesting.maxDepth >= 2,
      message:
        nesting.ok && nesting.maxDepth >= 2
          ? `broken-tree.html has clean non-overlapping nested elements (depth ${nesting.maxDepth}).`
          : !nesting.ok
            ? nesting.detail
            : "Expected nested elements (at least 2 levels deep, e.g., formatting inside a paragraph) cleanly closed in order.",
    });
  }

  if (experiment === "experimentB" || experiment === "final") {
    const rawXml = files.strictCardXml ?? "";
    const xmlReport = validateStrictXml(rawXml);
    forbiddenViolations.push(...xmlReport.forbiddenViolations);

    checks.push({
      id: "xml_well_formed",
      passed: xmlReport.wellFormed,
      message: xmlReport.wellFormed
        ? `strict-card.xml is well-formed XML with root <${xmlReport.rootTag}>.`
        : xmlReport.error ?? "strict-card.xml is not well-formed XML.",
    });

    checks.push({
      id: "xml_nested_tree",
      passed: xmlReport.wellFormed && xmlReport.maxDepth >= 2,
      message:
        xmlReport.wellFormed && xmlReport.maxDepth >= 2
          ? `strict-card.xml forms a nested tree (${xmlReport.elementCount} elements, depth ${xmlReport.maxDepth}).`
          : "Expected strict-card.xml to have child elements nested inside a single root element.",
    });

    checks.push({
      id: "xml_quoted_attribute",
      passed: xmlReport.wellFormed && xmlReport.attributeCount >= 1,
      message:
        xmlReport.wellFormed && xmlReport.attributeCount >= 1
          ? `Found ${xmlReport.attributeCount} strictly quoted XML attribute(s).`
          : 'Expected at least one properly quoted attribute in strict-card.xml (e.g. lang="en").',
    });

    checks.push({
      id: "xml_escaped_entity",
      passed: xmlReport.wellFormed && xmlReport.entityCount >= 1,
      message:
        xmlReport.wellFormed && xmlReport.entityCount >= 1
          ? `Found ${xmlReport.entityCount} properly escaped XML entity/entities (e.g. &amp;).`
          : "Expected at least one escaped entity (such as &amp; or &lt;) in strict-card.xml.",
    });
  }

  if (experiment === "experimentC" || experiment === "final") {
    const rawProfile = (files.profileHtml ?? "").replace(/^\uFEFF/, "");
    const clean = stripComments(rawProfile);
    const tokens = scanHtmlTags(clean);
    forbiddenViolations.push(...detectHtmlForbidden(tokens));

    const hasDoctype = /^\s*<!DOCTYPE\s+html>/i.test(rawProfile);
    const headContent = extractSection(clean, "head");
    const bodyContent = extractSection(clean, "body");
    const titleContent = headContent ? extractSection(headContent, "title") : null;
    const htmlToken = tokens.find((t) => !t.isClosing && t.name === "html");
    const htmlAttrs = htmlToken ? parseQuotedAttributes(htmlToken.rawAttrs) : [];
    const hasLang = htmlAttrs.some((a) => a.name === "lang" && a.value.trim().length > 0);
    const hasUtf8InHead =
      headContent !== null &&
      scanHtmlTags(headContent).some(
        (t) =>
          !t.isClosing &&
          t.name === "meta" &&
          /\bcharset\s*=\s*(?:"utf-8"|'utf-8'|utf-8(?=\s|$))/i.test(t.rawAttrs)
      );

    const hasDocShell =
      hasDoctype &&
      htmlToken !== undefined &&
      hasLang &&
      headContent !== null &&
      hasUtf8InHead &&
      titleContent !== null &&
      titleContent.trim().length > 0 &&
      bodyContent !== null;

    checks.push({
      id: "profile_document_shell",
      passed: hasDocShell,
      message: hasDocShell
        ? 'profile.html has <!DOCTYPE html>, <html lang="...">, <head> with UTF-8 + <title>, and <body>.'
        : 'profile.html needs <!DOCTYPE html>, <html lang="...">, <head> (<meta charset="UTF-8"> and non-empty <title>), and <body>.',
    });

    const nesting = checkHtmlNesting(tokens);
    checks.push({
      id: "profile_well_formed_nesting",
      passed: nesting.ok,
      message: nesting.detail,
    });

    const semanticFound = new Set(
      tokens
        .filter((t) => !t.isClosing && SEMANTIC_CONTAINERS.has(t.name))
        .map((t) => t.name)
    );
    checks.push({
      id: "profile_semantic_structure",
      passed: semanticFound.size >= 2,
      message:
        semanticFound.size >= 2
          ? `Found semantic structure elements: ${[...semanticFound].join(", ")}.`
          : "Expected at least 2 distinct semantic elements (e.g., <header>, <main>, <article>, <section>, <dl>/<dt>/<dd>, <ul>/<li>).",
    });

    const distinctAttrNames = new Set<string>();
    const seenIds = new Set<string>();
    let duplicateId: string | null = null;

    for (const token of tokens) {
      if (token.isClosing) continue;
      for (const attr of parseQuotedAttributes(token.rawAttrs)) {
        if (attr.name !== "charset") {
          distinctAttrNames.add(attr.name);
        }
        if (attr.name === "id") {
          if (seenIds.has(attr.value)) duplicateId = attr.value;
          seenIds.add(attr.value);
        }
      }
    }

    checks.push({
      id: "profile_meaningful_attributes",
      passed: distinctAttrNames.size >= 2 && duplicateId === null,
      message:
        duplicateId !== null
          ? `Duplicate id="${duplicateId}" found; id attributes must be unique in a Document Model.`
          : distinctAttrNames.size >= 2
            ? `Found distinct quoted attributes (${[...distinctAttrNames].join(", ")}) with unique ids.`
            : 'Expected at least 2 distinct quoted attributes (such as lang, id, title, or data-*) on elements in profile.html.',
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((c) => c.passed);

  return {
    phase: 3,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
