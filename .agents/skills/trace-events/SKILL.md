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
- **Phase 4 (Switches & Inline Look Settings — no stylesheets, no scripts):**
  1. Browser loads `switches.html` and paints any `style="..."` setting (`inline style` — the look-and-color rule right on the tag) onto that single element
  2. Clicking an HTML switch (`input control`) flips its built-in two-choice checkmark (`boolean state`), **but** there is no wire connecting that flip to any other element's `static attribute` (fixed setting)
- **Phase 5 (Logic Gate Wires — inline `onchange` + `style`, no `<script>` or `.css`):**
  1. User flips a switch → inline action wire (`onchange="..."`) fires directly on that tag
  2. Wire reads the switches' `checked` values (`true`/`false`), evaluates `if/else` with logic joins (`!`, `&&`, `||`, `!==`), and rewrites target lamps' inline `style` and text live
- **Phase 6 (Calculator Wires — inline math & ALU flags):**
  1. Browser reads `alu.html`: literal text inside `<p>` stays uncalculated text, while math inside an action wire (`onclick`/`oninput`) evaluates to one final number (`evaluation`)
  2. Text from number boxes (`.value`) converts via `Number(...)` before `+` so digits add mathematically instead of gluing side-by-side, then updates ZERO (`=== 0`) and OVERFLOW (`> 255`) status lamps
- **Phase 7 (Memory Latches & Temporary Storage — Refresh Test):**
  1. User clicks **SET** or **+1** → action wire reads the current text inside the visible memory slot (`register`), calculates the new state, and writes it back into live Elements
  2. Browser holds that changed state across clicks in temporary tab working memory (`RAM / volatile memory`)—until a refresh reloads the untouched file from disk and wipes it
- **Phase 8 (Clock Step, Conditional Halt & Plugboard Spaghetti):**
  1. One button click acts as one machine step (`clock cycle`): reads memory slot → checks halt limit (`conditional jump`) → either updates registers or turns on HALT lamp
  2. Every operation duplicates rules inside HTML tag attributes (`plugboard wiring`), showing why separating page structure from program code is needed
- **Phase 9 (Unplugging Wires into Formal JS / TypeScript):**
  `User click/input` → `target element` → `per-element addEventListener` → `named variables, functions & loops` → `typed TS check` → `el.style / textContent updates`
- **Phase 10 (Bubbling, Shared Listeners & Stylesheets):**
  `User action on child` → `event bubbles up parent boxes` → `single shared container listener (closest())` → `CustomEvent` → `class/state update` → `CSSOM cascade` → `Computed style`
- **Phase 11 (Bridge-Backed Permanent Tables):**
  `UI event` → `read-only bridge-server.ts RPC` → `src/event-store.ts parameterized SQL` → `SQLite file` → `full page reload re-hydrates rows via TS row-mapper`
- **Phase 12 (Explicit Network & Live Tab Sync):**
  `UI event` → `browser fetch() POST` → `Hono route` → `Zod schema validation` → `SQLite insert` → `SSE /stream push` → `EventSource updates all open tabs`
- **Phase 13 (Authenticated & Hardened Request):**
  `Browser request + HttpOnly/SameSite cookie` → `Hono auth middleware` → `Zod + parameterized SQL` → `escaped response + CSP (blocking unsafe inline wires)`

## Style

Ask the learner to predict the **next link** in the chain rather than reciting the entire pipeline at once. Confirm each step in 1–2 sentences and anchor it to something she can observe in her browser.
