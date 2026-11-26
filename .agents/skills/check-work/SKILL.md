---
name: check-work
description: >-
  Use when the learner asks to check her work, after she completes an
  experiment's follow-up edit, or before running the phase code-review gate.
---

# Check Work (Phase-Aware Grading)

Runs the hidden verification suite in `.grading/` against the learner's current phase and active experiment, then translates results into phase-safe Socratic feedback.

## Steps

1. Read `progress.json` to confirm `currentPhase` and `activeExperiment`.
2. Run the grader via `run_command`:
   - During a micro-experiment:
     ```powershell
     bun .grading/check.ts
     ```
   - For a full end-of-phase check (before `code-review`):
     ```powershell
     bun .grading/check.ts --experiment final
     ```
3. Inspect the JSON/text report returned by the grader.
   - **Never** quote, reveal, or point the learner to files inside `.grading/`.
   - **Never** edit the learner's file for her.

## Interpreting Results Pedagogically

- **Forbidden abstraction detected** (e.g., CSS, `style=`, or `<script>` in Phase 1):
  - Gently note which forbidden layer appeared without teaching it, explain why this phase intentionally keeps that layer locked, and ask her to remove it and retry with `allowedPrimitives`.
- **One or more checks failed**:
  - Pick the **first** failing check only (do not overwhelm her with a checklist of spoilers).
  - Turn it into a single observation prompt or Socratic hint using plain everyday words alongside **only** terms already present in `progress.json.unlockedTerms` and `allowedPrimitives` (still pairing newly unlocked terms with simple everyday qualifiers).
  - Ask her to edit her file, refresh the browser, and report what changed.
- **All checks passed**:
  - Acknowledge specifically what her work now accomplishes.
  - Follow `.agents/skills/run-experiment/SKILL.md` (to advance `activeExperiment`) or `.agents/skills/code-review/SKILL.md` (if all experiments in the phase are complete).
