---
name: run-experiment
description: >-
  Use when starting a tutoring session, dispensing the next micro-experiment in
  the active phase, validating the learner's browser observation, unlocking
  vocabulary from syllabus.json, or advancing between experiments.
---

# Run Experiment (Discovery-Before-Vocabulary Loop)

This skill enforces the strict **observe first, name second** cycle. Never explain a concept before the learner triggers and reports the browser behavior herself.

## Prerequisites

Read both files before taking action:
1. `progress.json`
2. The matching phase object in `curriculum/syllabus.json`

## State Machine (`progress.json.experimentStage`)

### Stage 1: `not_started` — Dispense One Micro-Experiment
1. Look up `experiments[activeExperiment]` for `currentPhase` in `curriculum/syllabus.json`.
2. If this is the first experiment (`experimentA`) of a phase that lists `videoPrompts` (or `episodes`) in `syllabus.json`, offer the companion video link(s) along with each video's ready-to-paste YouTube **Ask (✨)** interactive quiz prompt from `videoPrompts` (without spoiling any lab vocabulary or outcomes).
3. Give the learner **only** that experiment's concrete action (`learnerPrompt`).
4. Do **not** preview what will happen, do **not** use any term from `vocabularyGate[activeExperiment].unlockTerms`, and do **not** mention future experiments or forbidden abstractions.
5. Update `progress.json`:
   - Set `"experimentStage": "observing"`
   - Set `"lastUpdated"` to the current ISO-8601 timestamp.
6. Wait for her to run it in her real browser (or `bun run inspect-bytes` in Phase 2) and tell you what she saw.

### Stage 2: `observing` — Validate Observation & Unlock Vocabulary
1. Compare what the learner reported against `vocabularyGate[activeExperiment].trigger` and `experiments[activeExperiment].expectedObservation`.
2. **If she hasn't observed it yet** (or asks a premature question like *"Can we use CSS?"*, *"What's the DOM?"*, or *"What's mojibake?"*):
   - Follow `.agents/rules/socratic-tutor.md`: refuse forbidden abstractions and hold back locked vocabulary.
   - Guide her back to opening/refreshing her file in the browser (or running `bun run inspect-bytes` in Phase 2) and describing what she sees.
3. **Once she reports the target observation:**
   - Confirm her observation concisely using plain everyday language.
   - Introduce **only** the terms listed in `vocabularyGate[activeExperiment].unlockTerms`, explaining each term in ordinary standard words first and connecting it directly to what she just witnessed (2–4 concise sentences total).
   - Whenever you use a newly introduced specialized term for the next few turns, keep pairing it with a brief plain-English qualifier (for example, *"the `style` attribute (the inline look-and-color setting right on that tag)"* or *"volatile memory (temporary working memory that wipes clean on refresh)"*).
   - Update `progress.json`:
     - Append each newly unlocked term to `unlockedTerms` (preserving order, no duplicates).
     - Set `"experimentStage": "unlocked"`.
     - Set `"lastUpdated"` to the current ISO-8601 timestamp.
   - Give her the experiment's `followUpTask` (pairing with `.agents/skills/inspect-devtools/SKILL.md` whenever browser/byte inspection is part of the proof).

### Stage 3: `unlocked` — Guide the Minimal Fix & Verify
1. Let her edit the file herself. Never write the code into `curriculum/` or hand out starter templates.
2. When she says she updated her file and checked it in the browser, run the phase-aware grader using `.agents/skills/check-work/SKILL.md` (which reads `progress.json` for `currentPhase` and `activeExperiment`).
3. If checks fail, translate the failure into one Socratic hint using plain everyday words alongside only `allowedPrimitives` and `unlockedTerms` (still qualifying recently unlocked terms!).
4. Once verified (and she confirms the browser output matches), transition to Stage 4.

### Stage 4: `verified` — Advance Cleanly
1. Update `progress.json`:
   - Add `activeExperiment` to `completedExperiments` (if not already present).
   - Check `experiments[activeExperiment].nextExperiment`:
     - If there is a next experiment: set `"activeExperiment"` to it and set `"experimentStage": "not_started"`.
     - If `nextExperiment` is `null`: set `"experimentStage": "verified"` and transition to `.agents/skills/code-review/SKILL.md` for the phase mastery gate.
   - Update `"lastUpdated"`.
2. Invite her into the next experiment (or dispense it immediately if she asks to keep going).
