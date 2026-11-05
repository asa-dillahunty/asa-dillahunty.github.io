import {
  createPopulatedArcade,
  getInitialPopulation,
} from "../createPopulatedArcade.ts";
import { createSimulationConfig } from "../SimulationConfig.ts";
import type { SimulationConfigOverrides } from "../SimulationConfig.ts";

export interface EvaluationOptions {
  width: number;
  height: number;
  runs: number;
  maxSteps: number;
  maxPopulation: number;
}

export const defaultEvaluationOptions: Readonly<EvaluationOptions> = {
  width: 1280,
  height: 720,
  runs: 5,
  maxSteps: 10000,
  maxPopulation: 10000,
};

export type StopReason =
  | "predators-extinct"
  | "prey-extinct"
  | "both-extinct"
  | "step-limit"
  | "population-limit";

export interface RunResult {
  steps: number;
  /** Population-limit failures receive zero, regardless of time survived. */
  score: number;
  stopReason: StopReason;
  finalPredators: number;
  finalPrey: number;
  peakPopulation: number;
}

/** Validate and resolve inputs without starting a trial. */
export function prepareEvaluation(
  overrides: SimulationConfigOverrides = {},
  options: Partial<EvaluationOptions> = {},
) {
  const settings = { ...defaultEvaluationOptions, ...options };
  for (const [key, value] of Object.entries(settings)) {
    if (!Number.isFinite(value) || value <= 0 || !Number.isInteger(value)) {
      throw new RangeError(`${key} must be a positive finite integer`);
    }
  }
  const config = createSimulationConfig(overrides);
  for (const [section, values] of Object.entries(config)) {
    for (const [key, value] of Object.entries(values)) {
      if (key === "protectLastGhost") {
        if (typeof value !== "boolean")
          throw new TypeError("protectLastGhost must be boolean");
      } else if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0
      ) {
        throw new RangeError(
          `${section}.${key} must be a finite nonnegative number`,
        );
      }
    }
  }
  if (config.arcade.spriteAreaDivisor === 0)
    throw new RangeError("spriteAreaDivisor must be positive");

  return { config, settings };
}

/** Evaluate independent random trials; no drawing, timers, or automatic resets. */
export function evaluateConfiguration(
  overrides: SimulationConfigOverrides = {},
  options: Partial<EvaluationOptions> = {},
) {
  const { config, settings } = prepareEvaluation(overrides, options);
  const results: RunResult[] = [];
  const initial = getInitialPopulation(settings.width, settings.height, config);
  if (!Number.isFinite(initial.pacs + initial.ghosts)) {
    throw new RangeError("Initial population must be finite");
  }
  for (let run = 0; run < settings.runs; run++) {
    if (initial.pacs + initial.ghosts > settings.maxPopulation) {
      results.push({
        steps: 0,
        score: 0,
        stopReason: "population-limit",
        finalPredators: initial.pacs,
        finalPrey: initial.ghosts,
        peakPopulation: initial.pacs + initial.ghosts,
      });
      continue;
    }
    const arcade = createPopulatedArcade(
      settings.width,
      settings.height,
      config,
      settings.maxPopulation,
    );
    let steps = 0;
    let peakPopulation = arcade.pacs.length + arcade.ghosts.length;
    let stopReason: StopReason;
    while (true) {
      const predators = arcade.pacs.length;
      const prey = arcade.ghosts.length;
      peakPopulation = Math.max(peakPopulation, predators + prey);
      // Check failure before success, including on the final allowed step.
      if (predators + prey > settings.maxPopulation) {
        stopReason = "population-limit";
      } else if (predators === 0 && prey === 0) {
        stopReason = "both-extinct";
      } else if (predators === 0) {
        stopReason = "predators-extinct";
      } else if (prey === 0) {
        stopReason = "prey-extinct";
      } else if (steps >= settings.maxSteps) {
        stopReason = "step-limit";
      } else {
        arcade.step();
        steps++;
        continue;
      }
      break;
    }
    results.push({
      steps,
      score: stopReason === "population-limit" ? 0 : steps,
      stopReason,
      finalPredators: arcade.pacs.length,
      finalPrey: arcade.ghosts.length,
      peakPopulation,
    });
  }
  return summarizeEvaluation(config, settings, results);
}

/** Shared scoring for synchronous and worker-based evaluations. */
export function summarizeEvaluation(
  config: ReturnType<typeof createSimulationConfig>,
  settings: EvaluationOptions,
  results: RunResult[],
) {
  const scores = results.map((run) => run.score).sort((a, b) => a - b);
  const middle = Math.floor(scores.length / 2);
  return {
    config,
    settings,
    summary: {
      medianScore:
        scores.length % 2
          ? scores[middle]
          : (scores[middle - 1] + scores[middle]) / 2,
      worstScore: scores[0],
      stepLimitRate:
        results.filter((run) => run.stopReason === "step-limit").length /
        results.length,
      populationLimitFailures: results.filter(
        (run) => run.stopReason === "population-limit",
      ).length,
    },
    results,
  };
}
