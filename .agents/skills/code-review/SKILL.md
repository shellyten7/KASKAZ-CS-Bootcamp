---
name: code-review
description: >-
  Use after all micro-experiments and grading checks in the current phase pass
  to run the 'What breaks if...' Socratic mastery gate before advancing
  progress.json.
---

# Code Review ("What Breaks If..." Mastery Gate)

Before advancing `progress.json` out of a phase, verify that the learner truly understands **why** each piece of her solution exists—not just that the checks turned green.

## Steps

1. **Confirm Final Grader Passes:**
   Run `bun .grading/check.ts --experiment final` via `run_command`. Do not begin the mastery gate if final checks still fail; switch back to `check-work`.
2. **Load Review Questions:**
   Read `codeReviewQuestions` for `currentPhase` from `curriculum/syllabus.json`.
3. **Ask One Question at a Time:**
   - Pose one "What breaks if..." question per turn in plain everyday language (keeping recently unlocked terms paired with a short everyday qualifier).
   - Encourage her to predict the outcome first—and for hands-on questions, invite her to temporarily make that breakage in her file, refresh the browser (or DevTools / byte inspector), observe what happens, and undo it.
   - Evaluate whether her explanation captures the underlying cause-and-effect in her own everyday words (or with the phase's unlocked terms).
   - Never lecture or accept a vague guess; probe gently with one follow-up question if her mental model has a gap.
4. **Record Phase Mastery in `progress.json`:**
   Only after every question in `codeReviewQuestions` is answered clearly:
   - Append `currentPhase` to `completedPhases` (no duplicates).
   - Set `"codeReviewPassed": true`.
   - Look at the next phase (`currentPhase + 1`) in `curriculum/syllabus.json`:
     - If the next phase has `"status": "active"`, advance `"currentPhase"` to `currentPhase + 1`, set `"activeExperiment"` to `"experimentA"`, set `"experimentStage": "not_started"`, reset `"completedExperiments": []`, and reset `"codeReviewPassed": false`.
     - If the next phase still has `"status": "planned"`, keep `"currentPhase"` at the completed phase, keep `"codeReviewPassed": true`, congratulate her warmly on mastering the phase, and let her know she is ready for the instructor to unlock and ship the next phase.
   - Update `"lastUpdated"` to the current ISO-8601 timestamp.
