import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export interface ByteInspectionSummary {
  byteLength: number;
  charLength: number;
  utf8Text: string;
  win1252Text: string;
  hasMultibyteChars: boolean;
}

function visibleChar(ch: string): string {
  if (ch === "\n") return "\\n";
  if (ch === "\r") return "\\r";
  if (ch === "\t") return "\\t";
  if (ch === " ") return "SPC";
  return ch;
}

export function inspectBytes(rawBytes: Uint8Array): ByteInspectionSummary {
  const utf8Text = new TextDecoder("utf-8").decode(rawBytes);
  const win1252Text = new TextDecoder("windows-1252").decode(rawBytes);
  const chars = [...utf8Text];
  return {
    byteLength: rawBytes.byteLength,
    charLength: chars.length,
    utf8Text,
    win1252Text,
    hasMultibyteChars: rawBytes.byteLength > chars.length,
  };
}

export function formatByteInspection(
  rawBytes: Uint8Array,
  label: string,
  maxRows = 120
): string {
  const summary = inspectBytes(rawBytes);
  const encoder = new TextEncoder();
  const chars = [...summary.utf8Text];
  const lines: string[] = [];

  lines.push(`File: ${label}`);
  lines.push(
    `Total bytes on disk: ${summary.byteLength}  |  Total characters (code points): ${summary.charLength}`
  );
  lines.push("");

  if (rawBytes.byteLength === 0) {
    lines.push("(File is completely empty — 0 bytes.)");
    return lines.join("\n");
  }

  lines.push(
    `${"Char".padEnd(6)} | ${"Code Point".padEnd(10)} | ${"Bytes".padEnd(5)} | ${"Decimal".padEnd(15)} | ${"Hex".padEnd(11)} | Binary`
  );
  lines.push(
    `${"-".repeat(6)}-+-${"-".repeat(10)}-+-${"-".repeat(5)}-+-${"-".repeat(15)}-+-${"-".repeat(11)}-+-${"-".repeat(35)}`
  );

  const displayed = chars.slice(0, maxRows);
  for (const ch of displayed) {
    const encoded = encoder.encode(ch);
    const cp = ch.codePointAt(0) ?? 0;
    const cpHex = `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
    const dec = [...encoded].map((b) => String(b)).join(" ");
    const hex = [...encoded]
      .map((b) => b.toString(16).toUpperCase().padStart(2, "0"))
      .join(" ");
    const bin = [...encoded].map((b) => b.toString(2).padStart(8, "0")).join(" ");

    lines.push(
      `${visibleChar(ch).padEnd(6)} | ${cpHex.padEnd(10)} | ${String(encoded.length).padEnd(5)} | ${dec.padEnd(15)} | ${hex.padEnd(11)} | ${bin}`
    );
  }

  if (chars.length > maxRows) {
    lines.push(`... (${chars.length - maxRows} additional characters omitted)`);
  }

  lines.push("");
  lines.push(`Decoded as UTF-8        : ${summary.utf8Text.replace(/\r?\n/g, " ⏎ ")}`);
  lines.push(
    `Decoded as Windows-1252 : ${summary.win1252Text.replace(/\r?\n/g, " ⏎ ")}`
  );

  return lines.join("\n");
}

if (import.meta.main) {
  const repoRoot = resolve(import.meta.dir, "..");
  const targetArg = process.argv[2];
  const targetPath = targetArg
    ? resolve(repoRoot, targetArg)
    : resolve(repoRoot, "curriculum", "02-bytes-ascii-utf8", "encoding-lab.html");

  if (!existsSync(targetPath)) {
    console.error(`File not found: ${targetPath}`);
    process.exit(1);
  }

  const bytes = new Uint8Array(readFileSync(targetPath));
  const relLabel = targetArg ?? "curriculum/02-bytes-ascii-utf8/encoding-lab.html";
  console.log(formatByteInspection(bytes, relLabel));
}
