import type { CheckResult, ForbiddenViolation } from "./phase-01";

export type InlinePhaseNumber = 4 | 5 | 6 | 7 | 8;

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

const RESERVED_SCOPE_NAMES = new Set([
  "document",
  "window",
  "event",
  "this",
  "arguments",
  "Number",
  "String",
  "Boolean",
  "Math",
  "parseInt",
  "parseFloat",
  "isNaN",
  "undefined",
  "null",
  "true",
  "false",
]);

export interface HtmlToken {
  name: string;
  isClosing: boolean;
  isSelfClosing: boolean;
  rawAttrs: string;
  attrs: Map<string, string>;
}

export function stripHtmlComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, "");
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&");
}

export function parseRawAttrs(rawAttrs: string): Map<string, string> {
  const attrs = new Map<string, string>();
  const regex =
    /\b([A-Za-z_][A-Za-z0-9._:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of rawAttrs.matchAll(regex)) {
    const name = (match[1] ?? "").toLowerCase();
    const rawValue = match[2] ?? match[3] ?? match[4] ?? "";
    attrs.set(name, decodeHtmlEntities(rawValue));
  }
  return attrs;
}

function findTagCloseIndex(html: string, startCursor: number): number {
  let cursor = startCursor;
  let quote: '"' | "'" | null = null;
  while (cursor < html.length) {
    const ch = html[cursor]!;
    if (quote) {
      if (ch === quote) quote = null;
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === ">") return cursor;
    }
    cursor++;
  }
  return -1;
}

export function scanHtmlTokens(htmlWithoutComments: string): HtmlToken[] {
  const tokens: HtmlToken[] = [];
  let i = 0;

  while (i < htmlWithoutComments.length) {
    const lt = htmlWithoutComments.indexOf("<", i);
    if (lt === -1) break;

    const startMatch = htmlWithoutComments.slice(lt).match(/^<(\/?)([A-Za-z][A-Za-z0-9:-]*)/);
    if (!startMatch) {
      i = lt + 1;
      continue;
    }

    const cursor = findTagCloseIndex(htmlWithoutComments, lt + startMatch[0].length);
    if (cursor === -1) break;

    const isClosing = startMatch[1] === "/";
    const name = (startMatch[2] ?? "").toLowerCase();
    let rawAttrs = htmlWithoutComments.slice(lt + startMatch[0].length, cursor);
    const endsWithSlash = !isClosing && /\/\s*$/.test(rawAttrs);
    if (endsWithSlash) {
      rawAttrs = rawAttrs.replace(/\/\s*$/, "");
    }
    const isSelfClosing = endsWithSlash || VOID_ELEMENTS.has(name);
    const attrs = isClosing ? new Map<string, string>() : parseRawAttrs(rawAttrs);
    tokens.push({ name, isClosing, isSelfClosing, rawAttrs, attrs });
    i = cursor + 1;
  }

  return tokens;
}

export function checkBalancedHtmlTags(tokens: HtmlToken[]): {
  ok: boolean;
  detail: string;
} {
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

export function extractHtmlSection(
  htmlWithoutComments: string,
  tagName: string
): string | null {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = htmlWithoutComments.match(regex);
  return match ? (match[1] ?? "") : null;
}

export function checkDocumentShell(
  normalizedHtml: string,
  withoutComments: string,
  tokens: HtmlToken[],
  fileName: string
): CheckResult {
  const hasDoctype = /^\s*<!DOCTYPE\s+html>/i.test(normalizedHtml);
  const headContent = extractHtmlSection(withoutComments, "head");
  const bodyContent = extractHtmlSection(withoutComments, "body");
  const titleContent = headContent ? extractHtmlSection(headContent, "title") : null;
  const hasHtmlTag = tokens.some((t) => !t.isClosing && t.name === "html");
  const utf8InHead =
    headContent !== null &&
    scanHtmlTokens(headContent).some(
      (t) =>
        !t.isClosing &&
        t.name === "meta" &&
        (t.attrs.get("charset") ?? "").trim().toLowerCase() === "utf-8"
    );

  const passed =
    hasDoctype &&
    hasHtmlTag &&
    headContent !== null &&
    utf8InHead &&
    titleContent !== null &&
    titleContent.trim().length > 0 &&
    bodyContent !== null;

  return {
    id: "document_shell",
    passed,
    message: passed
      ? `${fileName} includes <!DOCTYPE html>, <html>, <head> (<meta charset="UTF-8"> + <title>), and <body>.`
      : `${fileName} needs <!DOCTYPE html>, <html>, <head> (<meta charset="UTF-8"> and non-empty <title>), and <body>.`,
  };
}

export function parseInlineStylePairs(styleAttr: string): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  for (const part of styleAttr.split(";")) {
    const colon = part.indexOf(":");
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (prop && val) pairs.push([prop, val]);
  }
  return pairs;
}

export function detectInlinePhaseViolations(
  tokens: HtmlToken[],
  phase: InlinePhaseNumber
): ForbiddenViolation[] {
  const violations: ForbiddenViolation[] = [];

  for (const token of tokens) {
    if (token.isClosing) continue;

    if (token.name === "style") {
      violations.push({
        abstraction: "<style> tags",
        detail: `Found a <style> tag, which stays locked during Phase ${phase} (use inline style="..." on individual tags instead).`,
      });
    }

    if (
      token.name === "link" &&
      /\brel\s*=\s*(?:"[^"]*stylesheet[^"]*"|'[^']*stylesheet[^']*'|stylesheet\b)/i.test(
        token.rawAttrs
      )
    ) {
      violations.push({
        abstraction: "external .css stylesheets",
        detail: `Found a stylesheet <link>, which stays locked during Phase ${phase}.`,
      });
    }

    if (token.attrs.has("class")) {
      violations.push({
        abstraction: 'CSS classes (class="...")',
        detail: `Found class="..." on <${token.name}>, which stays locked during Phase ${phase}.`,
      });
    }

    if (token.name === "script") {
      violations.push({
        abstraction: "<script> tags / external JS files",
        detail: `Found a <script> tag, which stays locked during Phase ${phase}.`,
      });
    }

    for (const [attrName, attrVal] of token.attrs.entries()) {
      if (!/^on[a-z]+$/i.test(attrName)) continue;

      if (phase === 4) {
        violations.push({
          abstraction: "inline action attributes (onclick/onchange)",
          detail: `Found ${attrName}="..." on <${token.name}>, which stays locked during Phase 4.`,
        });
        continue;
      }

      if (/\bfunction\b|=>/.test(attrVal)) {
        violations.push({
          abstraction: "formal function definitions",
          detail: `Found a function definition inside ${attrName} on <${token.name}>, which unlocks in Lesson 9.`,
        });
      }

      if (/\b(?:var|let|const)\b/.test(attrVal)) {
        violations.push({
          abstraction: "formal variable keywords (var/let/const)",
          detail: `Found var/let/const inside ${attrName} on <${token.name}>, which unlocks in Lesson 9.`,
        });
      }

      if (/\b(?:for|while|do)\b\s*\(/.test(attrVal)) {
        violations.push({
          abstraction: "for / while loops",
          detail: `Found a loop inside ${attrName} on <${token.name}>, which unlocks in Lesson 9.`,
        });
      }

      if (/\baddEventListener\b/.test(attrVal)) {
        violations.push({
          abstraction: "addEventListener",
          detail: `Found addEventListener inside ${attrName} on <${token.name}>, which unlocks in Lesson 9.`,
        });
      }

      if (/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/.test(attrVal)) {
        violations.push({
          abstraction: "browser storage / cookies",
          detail: `Found persistent browser storage inside ${attrName} on <${token.name}>, which is locked in Phase ${phase}.`,
        });
      }
    }
  }

  return violations;
}

export type SimNode = SimElement | SimText;

export interface SimText {
  kind: "text";
  text: string;
}

function toKebabCase(prop: string): string {
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export class SimElement {
  readonly kind = "element" as const;
  readonly tagName: string;
  readonly attrs: Map<string, string>;
  readonly children: SimNode[] = [];
  readonly styleMap = new Map<string, string>();
  readonly style: Record<string, string>;
  checked: boolean;
  disabled: boolean;
  hidden: boolean;
  value: string;

  constructor(tagName: string, attrs: Map<string, string>) {
    this.tagName = tagName;
    this.attrs = attrs;
    this.checked = attrs.has("checked");
    this.disabled = attrs.has("disabled");
    this.hidden = attrs.has("hidden");
    this.value = attrs.get("value") ?? "";

    const rawStyle = attrs.get("style");
    if (rawStyle) {
      for (const [prop, val] of parseInlineStylePairs(rawStyle)) {
        this.styleMap.set(prop, val);
      }
    }

    this.style = new Proxy({} as Record<string, string>, {
      get: (_target, prop) => {
        if (typeof prop !== "string") return undefined;
        if (prop === "cssText") {
          return [...this.styleMap.entries()]
            .map(([k, v]) => `${k}: ${v};`)
            .join(" ");
        }
        return this.styleMap.get(toKebabCase(prop)) ?? "";
      },
      set: (_target, prop, val) => {
        if (typeof prop !== "string") return true;
        const strVal = String(val ?? "").trim();
        if (prop === "cssText") {
          this.styleMap.clear();
          for (const [k, v] of parseInlineStylePairs(strVal)) {
            this.styleMap.set(k, v);
          }
          return true;
        }
        const kebab = toKebabCase(prop);
        if (strVal === "") {
          this.styleMap.delete(kebab);
        } else {
          this.styleMap.set(kebab, strVal);
          if (kebab === "background") {
            this.styleMap.set("background-color", strVal);
          }
        }
        return true;
      },
    });
  }

  get id(): string {
    return this.attrs.get("id") ?? "";
  }

  get type(): string {
    if (this.tagName === "input") {
      return (this.attrs.get("type") ?? "text").toLowerCase();
    }
    return (this.attrs.get("type") ?? "").toLowerCase();
  }

  get textContent(): string {
    let out = "";
    for (const child of this.children) {
      out += child.kind === "text" ? child.text : child.textContent;
    }
    return out;
  }

  set textContent(val: unknown) {
    this.children.length = 0;
    this.children.push({ kind: "text", text: String(val ?? "") });
  }

  get innerText(): string {
    return this.textContent;
  }

  set innerText(val: unknown) {
    this.textContent = val;
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name.toLowerCase()) ?? null;
  }

  setAttribute(name: string, val: string): void {
    const key = name.toLowerCase();
    this.attrs.set(key, String(val));
    if (key === "style") {
      this.styleMap.clear();
      for (const [k, v] of parseInlineStylePairs(String(val))) {
        this.styleMap.set(k, v);
      }
    } else if (key === "hidden") {
      this.hidden = true;
    } else if (key === "disabled") {
      this.disabled = true;
    } else if (key === "checked") {
      this.checked = true;
    } else if (key === "value") {
      this.value = String(val);
    }
  }

  removeAttribute(name: string): void {
    const key = name.toLowerCase();
    this.attrs.delete(key);
    if (key === "hidden") this.hidden = false;
    if (key === "disabled") this.disabled = false;
    if (key === "checked") this.checked = false;
  }
}

export class SimDocument {
  readonly allElements: SimElement[] = [];
  readonly idMap = new Map<string, SimElement>();
  readonly runtimeErrors: string[] = [];

  get checkboxes(): SimElement[] {
    return this.allElements.filter(
      (el) => el.tagName === "input" && el.type === "checkbox"
    );
  }

  get numberInputs(): SimElement[] {
    return this.allElements.filter(
      (el) => el.tagName === "input" && el.type === "number"
    );
  }

  get buttons(): SimElement[] {
    return this.allElements.filter((el) => el.tagName === "button");
  }

  get bodyElements(): SimElement[] {
    const nonBodyContainers = new Set(["html", "head", "title", "meta"]);
    return this.allElements.filter((el) => !nonBodyContainers.has(el.tagName));
  }

  getElementById(id: string): SimElement | null {
    return this.idMap.get(id) ?? null;
  }

  querySelector(selector: string): SimElement | null {
    const trimmed = selector.trim();
    if (trimmed.startsWith("#")) {
      return this.getElementById(trimmed.slice(1));
    }
    return this.allElements.find((el) => el.tagName === trimmed.toLowerCase()) ?? null;
  }

  private runHandler(el: SimElement, attrName: string): void {
    const code = el.attrs.get(attrName);
    if (!code || !code.trim()) return;

    const paramNames: string[] = ["document", "event"];
    const paramValues: unknown[] = [
      {
        getElementById: (id: string) => this.getElementById(id),
        querySelector: (sel: string) => this.querySelector(sel),
      },
      { target: el, currentTarget: el, type: attrName.slice(2) },
    ];

    for (const [id, targetEl] of this.idMap.entries()) {
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(id) && !RESERVED_SCOPE_NAMES.has(id)) {
        paramNames.push(id);
        paramValues.push(targetEl);
      }
    }

    try {
      const fn = new Function(...paramNames, code);
      fn.apply(el, paramValues);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.runtimeErrors.push(`${el.tagName}#${el.id || "(no-id)"} ${attrName}: ${msg}`);
    }
  }

  toggleCheckbox(cb: SimElement, nextChecked?: boolean): void {
    if (cb.disabled) return;
    cb.checked = nextChecked !== undefined ? nextChecked : !cb.checked;
    this.runHandler(cb, "onclick");
    this.runHandler(cb, "oninput");
    this.runHandler(cb, "onchange");
  }

  setNumberInput(input: SimElement, value: string | number): void {
    if (input.disabled) return;
    input.value = String(value);
    this.runHandler(input, "oninput");
    this.runHandler(input, "onchange");
  }

  clickButton(btn: SimElement): void {
    if (btn.disabled) return;
    this.runHandler(btn, "onclick");
  }
}

export function createInlineDom(rawHtml: string): SimDocument {
  const normalized = rawHtml.replace(/^\uFEFF/, "");
  const withoutComments = stripHtmlComments(normalized);
  const doc = new SimDocument();
  const root = new SimElement("#root", new Map());
  const stack: SimElement[] = [root];

  let i = 0;
  while (i < withoutComments.length) {
    const lt = withoutComments.indexOf("<", i);
    if (lt === -1) {
      const tail = decodeHtmlEntities(withoutComments.slice(i));
      stack[stack.length - 1]!.children.push({ kind: "text", text: tail });
      break;
    }

    if (lt > i) {
      const text = decodeHtmlEntities(withoutComments.slice(i, lt));
      stack[stack.length - 1]!.children.push({ kind: "text", text });
    }

    const startMatch = withoutComments.slice(lt).match(/^<(\/?)([A-Za-z][A-Za-z0-9:-]*)/);
    if (!startMatch) {
      stack[stack.length - 1]!.children.push({ kind: "text", text: "<" });
      i = lt + 1;
      continue;
    }

    const cursor = findTagCloseIndex(withoutComments, lt + startMatch[0].length);
    if (cursor === -1) break;

    const isClosing = startMatch[1] === "/";
    const name = (startMatch[2] ?? "").toLowerCase();
    let rawAttrs = withoutComments.slice(lt + startMatch[0].length, cursor);
    const endsWithSlash = !isClosing && /\/\s*$/.test(rawAttrs);
    if (endsWithSlash) {
      rawAttrs = rawAttrs.replace(/\/\s*$/, "");
    }
    const isSelfClosing = endsWithSlash || VOID_ELEMENTS.has(name);

    if (isClosing) {
      if (!VOID_ELEMENTS.has(name)) {
        for (let idx = stack.length - 1; idx >= 1; idx--) {
          if (stack[idx]!.tagName === name) {
            stack.length = idx;
            break;
          }
        }
      }
      i = cursor + 1;
      continue;
    }

    const attrs = parseRawAttrs(rawAttrs);
    const el = new SimElement(name, attrs);
    stack[stack.length - 1]!.children.push(el);
    doc.allElements.push(el);
    if (el.id && !doc.idMap.has(el.id)) {
      doc.idMap.set(el.id, el);
    }

    if (!isSelfClosing) {
      stack.push(el);
    }
    i = cursor + 1;
  }

  return doc;
}

export function snapshotElementVisual(el: SimElement): string {
  const styleEntries = [...el.styleMap.entries()]
    .map(([k, v]) => [k, v.toLowerCase().replace(/\s+/g, " ").trim()] as const)
    .sort((a, b) => a[0].localeCompare(b[0]));

  return JSON.stringify({
    hidden: el.hidden,
    text: el.textContent.trim(),
    style: styleEntries,
  });
}

export function snapshotElementStyle(el: SimElement): string {
  const styleEntries = [...el.styleMap.entries()]
    .map(([k, v]) => [k, v.toLowerCase().replace(/\s+/g, " ").trim()] as const)
    .sort((a, b) => a[0].localeCompare(b[0]));

  return JSON.stringify({
    hidden: el.hidden,
    style: styleEntries,
  });
}
