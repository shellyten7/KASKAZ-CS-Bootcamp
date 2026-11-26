import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gradePhase1Html, type Phase1Experiment } from "./phase-01";
import { gradePhase2Bytes, type Phase2Experiment } from "./phase-02";
import { gradePhase3Files, type Phase3Experiment } from "./phase-03";
import { gradePhase4Switches, type Phase4Experiment } from "./phase-04";
import { gradePhase5Gates, type Phase5Experiment } from "./phase-05";
import { gradePhase6Alu, type Phase6Experiment } from "./phase-06";
import { gradePhase7Memory, type Phase7Experiment } from "./phase-07";
import { gradePhase8Plugboard, type Phase8Experiment } from "./phase-08";

interface ProgressState {
  currentPhase: number;
  activeExperiment: string | null;
}

function parseArgs(argv: string[]): { phase?: number; experiment?: string } {
  const result: { phase?: number; experiment?: string } = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--phase" && argv[i + 1]) {
      result.phase = Number(argv[++i]);
    } else if (arg === "--experiment" && argv[i + 1]) {
      result.experiment = argv[++i];
    }
  }
  return result;
}

function normalizePhase1Experiment(value?: string | null): Phase1Experiment {
  switch (value) {
    case "A":
    case "experimentA":
      return "experimentA";
    case "B":
    case "experimentB":
      return "experimentB";
    case "C":
    case "experimentC":
      return "experimentC";
    case "D":
    case "experimentD":
      return "experimentD";
    case "final":
    default:
      return "final";
  }
}

function normalizeABCExperiment(
  value?: string | null
): Phase2Experiment &
  Phase3Experiment &
  Phase4Experiment &
  Phase5Experiment &
  Phase6Experiment &
  Phase7Experiment &
  Phase8Experiment {
  switch (value) {
    case "A":
    case "experimentA":
      return "experimentA";
    case "B":
    case "experimentB":
      return "experimentB";
    case "C":
    case "experimentC":
      return "experimentC";
    case "final":
    default:
      return "final";
  }
}

interface SingleHtmlGraderEntry {
  dir: string;
  file: string;
  grade: (
    rawHtml: string,
    exp: "experimentA" | "experimentB" | "experimentC" | "final"
  ) => { passed: boolean };
}

const SINGLE_HTML_GRADERS: Record<number, SingleHtmlGraderEntry> = {
  4: { dir: "04-switches-inline-style", file: "switches.html", grade: gradePhase4Switches },
  5: { dir: "05-logic-gates-inline", file: "gates.html", grade: gradePhase5Gates },
  6: { dir: "06-alu-inline-math", file: "alu.html", grade: gradePhase6Alu },
  7: { dir: "07-memory-volatile-ram", file: "memory.html", grade: gradePhase7Memory },
  8: { dir: "08-cpu-plugboard-spaghetti", file: "plugboard.html", grade: gradePhase8Plugboard },
};

function readOptionalFile(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

async function main(): Promise<void> {
  const repoRoot = resolve(import.meta.dir, "..");
  const progressPath = resolve(repoRoot, "progress.json");
  const args = parseArgs(process.argv.slice(2));

  let progress: ProgressState = { currentPhase: 1, activeExperiment: "experimentA" };
  if (existsSync(progressPath)) {
    progress = JSON.parse(readFileSync(progressPath, "utf8")) as ProgressState;
  }

  const phase = args.phase ?? progress.currentPhase;

  if (phase === 1) {
    const cardPath = resolve(repoRoot, "curriculum", "01-punch-card-html", "card.html");
    if (!existsSync(cardPath)) {
      console.log(
        JSON.stringify(
          {
            phase: 1,
            passed: false,
            error: "curriculum/01-punch-card-html/card.html does not exist.",
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    const experiment = normalizePhase1Experiment(
      args.experiment ?? progress.activeExperiment
    );
    const rawHtml = readFileSync(cardPath, "utf8");
    const report = await gradePhase1Html(rawHtml, experiment);

    console.log(JSON.stringify(report, null, 2));
    process.exit(report.passed ? 0 : 1);
  }

  if (phase === 2) {
    const labPath = resolve(
      repoRoot,
      "curriculum",
      "02-bytes-ascii-utf8",
      "encoding-lab.html"
    );
    if (!existsSync(labPath)) {
      console.log(
        JSON.stringify(
          {
            phase: 2,
            passed: false,
            error: "curriculum/02-bytes-ascii-utf8/encoding-lab.html does not exist.",
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    const experiment = normalizeABCExperiment(
      args.experiment ?? progress.activeExperiment
    );
    const rawBytes = new Uint8Array(readFileSync(labPath));
    const report = await gradePhase2Bytes(rawBytes, experiment);

    console.log(JSON.stringify(report, null, 2));
    process.exit(report.passed ? 0 : 1);
  }

  if (phase === 3) {
    const phase3Dir = resolve(repoRoot, "curriculum", "03-xml-document-model");
    const experiment = normalizeABCExperiment(
      args.experiment ?? progress.activeExperiment
    );
    const report = gradePhase3Files(
      {
        brokenTreeHtml: readOptionalFile(resolve(phase3Dir, "broken-tree.html")),
        strictCardXml: readOptionalFile(resolve(phase3Dir, "strict-card.xml")),
        profileHtml: readOptionalFile(resolve(phase3Dir, "profile.html")),
      },
      experiment
    );

    console.log(JSON.stringify(report, null, 2));
    process.exit(report.passed ? 0 : 1);
  }

  const inlineGrader = SINGLE_HTML_GRADERS[phase];
  if (inlineGrader) {
    const filePath = resolve(repoRoot, "curriculum", inlineGrader.dir, inlineGrader.file);
    if (!existsSync(filePath)) {
      console.log(
        JSON.stringify(
          {
            phase,
            passed: false,
            error: `curriculum/${inlineGrader.dir}/${inlineGrader.file} does not exist.`,
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    const experiment = normalizeABCExperiment(
      args.experiment ?? progress.activeExperiment
    );
    const rawHtml = readFileSync(filePath, "utf8");
    const report = inlineGrader.grade(rawHtml, experiment);
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.passed ? 0 : 1);
  }

  console.log(
    JSON.stringify(
      {
        phase,
        passed: false,
        error: `Grader for Phase ${phase} has not been shipped yet. Complete and review Phases 1–8 first.`,
      },
      null,
      2
    )
  );
  process.exit(1);
}

main();
