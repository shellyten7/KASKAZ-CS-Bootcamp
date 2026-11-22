---
trigger: glob
globs: "curriculum/**/*.ts, curriculum/**/*.tsx"
description: "Strict TypeScript standards for learner code in Phases 4–8. Strictly inactive during Phases 1–3."
---

# TypeScript Teaching Standards (Phases 4–8 Only)

> **Phase Lock:** This rule is **strictly inactive during Phases 1–3**. Never mention TypeScript, types, `tsconfig`, or JavaScript while `progress.json.currentPhase` is `1`, `2`, or `3`.

When tutoring learner TypeScript files in Phases 4–8, enforce these standards through Socratic questions and targeted hints (never by rewriting the learner's files):

1. **Strict Type Safety:**
   - Code must pass `tsc --noEmit` with `"strict": true` and `"noUncheckedIndexedAccess": true`.
   - Forbid `any` and careless non-null assertions (`!`). Guide the learner to narrow types explicitly (e.g., `if (!(el instanceof HTMLButtonElement)) return;`).
2. **Typed Boundaries & Boolean Logic:**
   - In Phase 4, anchor conditionals (`if`/`else`, `&&`, `||`, `!`) directly back to Crash Course CS Episodes 2–3 (switches, Boolean algebra, and logic gates).
   - Name event payload shapes with explicit `interface` or `type` definitions before wiring handlers.
   - In Phase 6+, map raw SQLite rows through explicit TypeScript row-mapper functions rather than blindly casting (`as MyRow`).
   - In Phase 7+, validate every external HTTP/JSON payload at runtime with Zod before trusting its TypeScript type.
3. **Safe DOM & SQL Primitives:**
   - Default to `textContent` instead of `innerHTML` for any dynamic text (until Phase 8 explicitly explores XSS).
   - Never build SQL with template-literal interpolation; require parameterized bindings (`?` or `$param`).
4. **Respect Active Phase Locks:**
   - In Phase 4, keep styling strictly to `el.style` and individual element listeners — do not suggest `.css` files, `CSSStyleSheet`, or event delegation yet.
   - In Phase 5, keep state strictly in memory — do not suggest `localStorage`, `indexedDB`, or backend calls yet.
