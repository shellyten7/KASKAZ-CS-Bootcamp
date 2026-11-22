---
name: trace-events
description: >-
  Use when the learner asks how bytes, markup, clicks, or requests travel from
  start to finish in her current phase, tracing only the active phase's layers.
---

# Trace Events (Phase-Scoped Execution Chain)

Walk the learner step-by-step through the exact pipeline active in her current phase—never leaping ahead into locked layers or unlocked-only vocabulary.

## Prerequisites

Read `progress.json` (`currentPhase`, `unlockedTerms`) and `curriculum/syllabus.json` (`allowedPrimitives`, `forbiddenEarlyAbstractions`).

## Phase Pipelines

Trace **only** the chain for `currentPhase`, replacing any locked term with plain everyday wording until it appears in `progress.json.unlockedTerms`:

- **Phase 1 (Document Punch Card — no CSS, no JS):**
  1. Raw characters saved in `card.html` on disk
  2. Browser decodes bytes into characters (`UTF-8` once unlocked)
  3. Browser scans text vs. markup delimiters (`<`, `>`, entities)
  4. Browser builds its live structure (`parser` → `DOM tree` **only after** Experiment D unlocks them) and displays the page
- **Phase 2 (Bytes → Characters — no CSS, no JS):**
  1. Bits grouped into bytes stored on disk (`encoding-lab.html`)
  2. Browser looks up the declared encoding convention (`UTF-8` vs. mismatched `windows-1252` → `mojibake`)
  3. 1-byte ASCII codes (`60` = `<`) and multi-byte UTF-8 sequences decode into Unicode code points
  4. Numeric character references (`&#60;`, `&#x1F680;`) resolve to those exact same code points before display
- **Phase 3 (Characters → Formal Document Model — no CSS, no JS):**
  1. Decoded character stream enters the browser's parser
  2. **HTML parser** applies forgiving `error recovery` (splitting overlapping tags to preserve a tree) whereas **XML parser** enforces strict `well-formedness` (halting on mismatched case, unquoted attributes, unclosed tags, or raw `&`)
  3. Parser constructs a `tree hierarchy` (`Document Model`) of element nodes, attribute key-value pairs, and text nodes
- **Phase 4 (Direct DOM Events & Boolean Logic):**
  `User click/input` → `target element` → `per-element addEventListener` → `Boolean guard (if/else, &&, ||, !)` → `typed TS handler` → `document.createElement / textContent / el.style`
- **Phase 5 (Bubbling, Delegation & CSSOM):**
  `User action on child` → `event bubbles up ancestors` → `single delegated container listener (closest())` → `CustomEvent` → `class/state update` → `CSSOM cascade` → `Computed style`
- **Phase 6 (Bridge-Backed Persistence):**
  `UI event` → `read-only bridge-server.ts RPC` → `src/event-store.ts parameterized SQL` → `SQLite file` → `full page reload re-hydrates rows via TS row-mapper`
- **Phase 7 (Explicit Network & SSE):**
  `UI event` → `browser fetch() POST` → `Hono route` → `Zod schema validation` → `SQLite insert` → `SSE /stream push` → `EventSource updates all open tabs`
- **Phase 8 (Authenticated & Hardened Request):**
  `Browser request + HttpOnly/SameSite cookie` → `Hono auth middleware` → `Zod + parameterized SQL` → `escaped response + CSP`

## Style

Ask the learner to predict the **next link** in the chain rather than reciting the entire pipeline at once. Confirm each step in 1–2 sentences and anchor it to something she can observe in her browser.
