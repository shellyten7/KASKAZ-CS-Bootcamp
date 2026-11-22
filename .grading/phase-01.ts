export type Phase1Experiment =
  | "experimentA"
  | "experimentB"
  | "experimentC"
  | "experimentD"
  | "final";

export interface CheckResult {
  id: string;
  passed: boolean;
  message: string;
}

export interface ForbiddenViolation {
  abstraction: string;
  detail: string;
}

export interface Phase1GradeReport {
  phase: 1;
  experiment: Phase1Experiment;
  passed: boolean;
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

const STRUCTURAL_ELEMENTS = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "ul",
  "ol",
  "li",
  "div",
  "section",
  "article",
  "header",
  "main",
  "footer",
  "blockquote",
  "pre",
  "dl",
  "dt",
  "dd",
  "br",
  "hr",
]);

const STANDARD_HTML_TAGS = new Set([
  "html",
  "head",
  "title",
  "base",
  "link",
  "meta",
  "style",
  "body",
  "article",
  "section",
  "nav",
  "aside",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hgroup",
  "header",
  "footer",
  "address",
  "p",
  "hr",
  "pre",
  "blockquote",
  "ol",
  "ul",
  "menu",
  "li",
  "dl",
  "dt",
  "dd",
  "figure",
  "figcaption",
  "main",
  "search",
  "div",
  "a",
  "em",
  "strong",
  "small",
  "s",
  "cite",
  "q",
  "dfn",
  "abbr",
  "ruby",
  "rt",
  "rp",
  "data",
  "time",
  "code",
  "var",
  "samp",
  "kbd",
  "sub",
  "sup",
  "i",
  "b",
  "u",
  "mark",
  "bdi",
  "bdo",
  "span",
  "br",
  "wbr",
  "ins",
  "del",
  "img",
  "picture",
  "source",
  "iframe",
  "embed",
  "object",
  "video",
  "audio",
  "track",
  "map",
  "area",
  "table",
  "caption",
  "colgroup",
  "col",
  "tbody",
  "thead",
  "tfoot",
  "tr",
  "td",
  "th",
  "form",
  "label",
  "input",
  "button",
  "select",
  "datalist",
  "optgroup",
  "option",
  "textarea",
  "output",
  "progress",
  "meter",
  "fieldset",
  "legend",
  "details",
  "summary",
  "dialog",
  "script",
  "noscript",
  "template",
  "slot",
  "canvas",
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

function extractComments(html: string): string[] {
  const matches = html.matchAll(/<!--([\s\S]*?)-->/g);
  const comments: string[] = [];
  for (const match of matches) {
    comments.push((match[1] ?? "").trim());
  }
  return comments;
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
        detail: "Found a <style> tag, which is locked during Phase 1.",
      });
    }

    if (token.name === "script") {
      violations.push({
        abstraction: "<script> tags / JavaScript",
        detail: "Found a <script> tag, which is locked during Phase 1.",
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
        detail: "Found a stylesheet <link>, which is locked during Phase 1.",
      });
    }

    if (/\bstyle\s*=/i.test(token.rawAttrs)) {
      violations.push({
        abstraction: "style attributes / CSS",
        detail: `Found inline style attribute on <${token.name}>, which is locked during Phase 1.`,
      });
    }

    if (/\bon[a-z]+\s*=/i.test(token.rawAttrs)) {
      violations.push({
        abstraction: "JavaScript event attributes",
        detail: `Found inline event attribute on <${token.name}>, which is locked during Phase 1.`,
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

function hasUtf8CharsetMeta(tokens: TagToken[]): boolean {
  return tokens.some(
    (t) =>
      !t.isClosing &&
      t.name === "meta" &&
      /\bcharset\s*=\s*(?:"utf-8"|'utf-8'|utf-8(?=\s|$))/i.test(t.rawAttrs)
  );
}

function extractSection(htmlWithoutComments: string, tagName: string): string | null {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = htmlWithoutComments.match(regex);
  return match ? (match[1] ?? "") : null;
}

export async function gradePhase1Html(
  rawHtml: string,
  experiment: Phase1Experiment = "final"
): Promise<Phase1GradeReport> {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripComments(normalized);
  const tokens = scanTags(withoutComments);
  const comments = extractComments(normalized);
  const forbiddenViolations = detectForbiddenAbstractions(tokens);

  const checks: CheckResult[] = [];

  // Use Bun's native HTMLRewriter to inspect parsed elements & text cleanly
  let parsedStructuralCount = 0;
  let parsedVisibleText = "";
  let inTitleOrHead = false;

  const rewriter = new HTMLRewriter()
    .on("head", {
      element(el) {
        inTitleOrHead = true;
        el.onEndTag(() => {
          inTitleOrHead = false;
        });
      },
    })
    .on("*", {
      element(el) {
        if (STRUCTURAL_ELEMENTS.has(el.tagName.toLowerCase())) {
          parsedStructuralCount++;
        }
      },
    })
    .onDocument({
      text(chunk) {
        if (!inTitleOrHead) {
          parsedVisibleText += chunk.text;
        }
      },
    });

  await rewriter.transform(new Response(withoutComments)).text();

  // Experiment A checks
  const hasVisibleText = parsedVisibleText.trim().length > 0;
  checks.push({
    id: "file_non_empty",
    passed: hasVisibleText,
    message: hasVisibleText
      ? "Document contains visible text content."
      : "card.html has no visible text content yet.",
  });

  const hasStructuralElements = parsedStructuralCount >= 2;
  checks.push({
    id: "structural_tags",
    passed: hasStructuralElements,
    message: hasStructuralElements
      ? `Found ${parsedStructuralCount} structural elements separating document content.`
      : "Expected at least 2 structural HTML elements (e.g., headings/paragraphs) separating lines of text.",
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
    experiment === "experimentD" ||
    experiment === "final";

  if (needsB) {
    const hasEscapedBrackets = /&lt;[^&<>]+&gt;/i.test(withoutComments);
    checks.push({
      id: "escaped_angle_brackets",
      passed: hasEscapedBrackets,
      message: hasEscapedBrackets
        ? "Literal angle brackets are properly escaped using HTML entities (&lt; and &gt;)."
        : "Expected literal angle-bracketed text escaped with &lt; and &gt; entities.",
    });

    const unknownTags = tokens
      .filter((t) => !t.isClosing && !STANDARD_HTML_TAGS.has(t.name))
      .map((t) => `<${t.name}>`);
    checks.push({
      id: "no_unescaped_unknown_tags",
      passed: unknownTags.length === 0,
      message:
        unknownTags.length === 0
          ? "No unrecognized raw <...> delimiters swallowing text."
          : `Found unrecognized tag(s) that may be unescaped text: ${unknownTags.join(", ")}.`,
    });

    const hasUtf8 = hasUtf8CharsetMeta(tokens);
    checks.push({
      id: "utf8_meta",
      passed: hasUtf8,
      message: hasUtf8
        ? 'UTF-8 character encoding declared via <meta charset="UTF-8">.'
        : 'Missing <meta charset="UTF-8"> declaration.',
    });
  }

  const needsC =
    experiment === "experimentC" ||
    experiment === "experimentD" ||
    experiment === "final";

  if (needsC) {
    const hasDoctype = /^\s*<!DOCTYPE\s+html>/i.test(normalized);
    checks.push({
      id: "doctype_declared",
      passed: hasDoctype,
      message: hasDoctype
        ? "<!DOCTYPE html> declared at the top of the file."
        : "Missing <!DOCTYPE html> declaration at the very start of card.html.",
    });

    const headContent = extractSection(withoutComments, "head");
    const bodyContent = extractSection(withoutComments, "body");
    const titleContent = headContent ? extractSection(headContent, "title") : null;
    const hasHtmlTag = tokens.some((t) => !t.isClosing && t.name === "html");

    const hasSkeleton =
      hasHtmlTag &&
      headContent !== null &&
      bodyContent !== null &&
      titleContent !== null &&
      titleContent.trim().length > 0;

    checks.push({
      id: "document_skeleton",
      passed: hasSkeleton,
      message: hasSkeleton
        ? "Document includes <html>, <head> with non-empty <title>, and <body>."
        : "Document needs complete <html>, <head> (with a non-empty <title>), and <body> structure.",
    });

    const utf8InHead =
      headContent !== null && hasUtf8CharsetMeta(scanTags(headContent));
    checks.push({
      id: "utf8_inside_head",
      passed: utf8InHead,
      message: utf8InHead
        ? '<meta charset="UTF-8"> is located inside <head>.'
        : 'Place <meta charset="UTF-8"> inside the <head> element.',
    });

    const hasNonEmptyComment = comments.some((c) => c.length > 0);
    checks.push({
      id: "html_comment",
      passed: hasNonEmptyComment,
      message: hasNonEmptyComment
        ? "Found non-empty HTML comment hidden from rendered output."
        : "Expected at least one HTML comment (<!-- ... -->) containing a private note.",
    });
  }

  const passed =
    forbiddenViolations.length === 0 && checks.every((check) => check.passed);

  return {
    phase: 1,
    experiment,
    passed,
    forbiddenViolations,
    checks,
  };
}
