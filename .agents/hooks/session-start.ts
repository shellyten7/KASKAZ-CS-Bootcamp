import { readFileSync } from "node:fs";
import { resolve } from "node:path";

interface ProgressState {
  currentPhase: number;
  activeExperiment: string | null;
  experimentStage: string;
  unlockedTerms: string[];
  completedExperiments: string[];
  completedPhases: number[];
  codeReviewPassed: boolean;
}

interface VocabularyGateEntry {
  trigger: string;
  unlockTerms: string[];
}

interface PhaseDefinition {
  phase: number;
  title: string;
  status: string;
  allowedPrimitives: string[];
  forbiddenEarlyAbstractions: string[];
  vocabularyGate?: Record<string, VocabularyGateEntry>;
  devtoolsFocus?: string[];
}

interface Syllabus {
  phases: PhaseDefinition[];
}

function main(): void {
  try {
    // hooks.json runs with cwd set to .agents/
    const repoRoot = resolve(process.cwd(), "..");
    const progressPath = resolve(repoRoot, "progress.json");
    const syllabusPath = resolve(repoRoot, "curriculum", "syllabus.json");

    const progress = JSON.parse(readFileSync(progressPath, "utf8")) as ProgressState;
    const syllabus = JSON.parse(readFileSync(syllabusPath, "utf8")) as Syllabus;
    const activePhase = syllabus.phases.find((p) => p.phase === progress.currentPhase);

    if (!activePhase) {
      console.log(JSON.stringify({}));
      return;
    }

    const unlockedSet = new Set(progress.unlockedTerms.map((t) => t.toLowerCase()));
    const lockedTerms: string[] = [];
    for (const gate of Object.values(activePhase.vocabularyGate ?? {})) {
      for (const term of gate.unlockTerms) {
        if (!unlockedSet.has(term.toLowerCase())) {
          lockedTerms.push(term);
        }
      }
    }

    const lines = [
      `[KASKAZ Bootcamp Phase Gate — Active Session Snapshot]`,
      `Phase ${activePhase.phase}: ${activePhase.title} (status: ${activePhase.status})`,
      `Active Experiment: ${progress.activeExperiment ?? "none"} (stage: ${progress.experimentStage})`,
      `Completed Experiments: ${progress.completedExperiments.length ? progress.completedExperiments.join(", ") : "none"}`,
      `Unlocked Vocabulary: ${progress.unlockedTerms.length ? progress.unlockedTerms.join(", ") : "(none yet)"}`,
      `LOCKED Vocabulary (DO NOT DEFINE OR NAME YET): ${lockedTerms.length ? lockedTerms.join(", ") : "(none)"}`,
      `Allowed Primitives: ${activePhase.allowedPrimitives.join("; ")}`,
      `FORBIDDEN Early Abstractions (DO NOT TEACH OR SUGGEST): ${activePhase.forbiddenEarlyAbstractions.join("; ")}`,
      `Allowed DevTools Surfaces: ${(activePhase.devtoolsFocus ?? []).join(", ") || "none"}`,
      `Reminder: Re-read progress.json whenever the learner advances mid-session. Never edit files in curriculum/ or reveal .grading/ internals.`
    ];

    console.log(
      JSON.stringify({
        injectSteps: [
          {
            systemMessage: {
              systemMessage: lines.join("\n"),
            },
          },
        ],
      })
    );
  } catch {
    console.log(JSON.stringify({}));
  }
}

main();
