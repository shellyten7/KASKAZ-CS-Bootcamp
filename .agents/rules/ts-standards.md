---
trigger: glob
globs: "curriculum/09-formal-js-ts/**/*.ts, curriculum/10-*/**/*.ts, curriculum/11-*/**/*.ts, curriculum/12-*/**/*.ts, curriculum/13-*/**/*.ts"
description: "Strict TypeScript standards for learner code in Phases 9–13. Strictly inactive during Phases 1–8."
---

# TypeScript Teaching Standards (Phases 9–13 Only)

> **Phase Lock:** This rule is **strictly inactive during Phases 1–8**. Never mention TypeScript, type annotations, `tsconfig`, or formal `<script>` files while `progress.json.currentPhase` is `1` through `8` (Phases 5–8 intentionally stay inside single `.html` files using inline action attributes only).

When tutoring learner TypeScript files in Phases 9–13, introduce and reinforce every rule using plain everyday vocabulary first, pairing new specialized terms with short everyday qualifiers:

1. **Strict Type Safety:**
   - Code must pass `tsc --noEmit` with `"strict": true` and `"noUncheckedIndexedAccess": true`.
   - Forbid `any` and careless non-null assertions (`!`). Guide the learner to check element types explicitly (e.g., `if (!(el instanceof HTMLButtonElement)) return;`).
2. **Typed Boundaries & Turing-Complete Programs:**
   - In Phase 9, connect variables (named memory slots), functions (reusable named actions), loops (`for`/`while` repeated steps), and `if`/`else` directly back to Crash Course CS Episodes 11–12 and the inline plugboard wires she just unplugged from Phases 5–8.
   - Define event data shapes with explicit `interface` or `type` definitions before wiring handlers.
   - In Phase 11+, map raw SQLite table rows through explicit TypeScript row-mapper functions rather than blindly casting (`as MyRow`).
   - In Phase 12+, validate every external web request payload at runtime with Zod before trusting its TypeScript shape.
3. **Safe Page & Database Tools:**
   - Default to `textContent` instead of `innerHTML` for any user text (until Phase 13 explicitly explores page-injection security risks).
   - Never build SQL queries by gluing text strings together; require parameterized placeholders (`?` or `$param`).
4. **Respect Active Phase Locks:**
   - In Phase 9, keep visual styling strictly on individual `el.style` settings and individual element listeners — do not suggest `.css` files, `class="..."`, `CSSStyleSheet`, or shared parent-container listeners yet.
   - In Phase 10, keep app state strictly in temporary working memory — do not suggest `localStorage`, `indexedDB`, or backend calls yet.
