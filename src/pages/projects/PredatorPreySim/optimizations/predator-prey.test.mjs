import test from "node:test";
import assert from "node:assert/strict";
import { evaluateConfiguration } from "./evaluateConfiguration.ts";
import { EvaluationWorkerPool } from "./EvaluationWorkerPool.mjs";

// Guaranteed outcomes without relying on any particular random placement.
const config = {
  arcade: { spriteAreaDivisor: 100, initialPacmanScale: 1, ghostsPerPacman: 2 },
  pacman: {
    startingEnergy: 0,
    energyCostPerStep: 0,
    eatingRadiusMultiplier: 0,
    speedMultiplier: 0,
  },
  ghost: {
    reproductionThreshold: 1000,
    initialReproductionProgressRange: 0,
    protectLastGhost: false,
    speedMultiplier: 0,
  },
};
const options = {
  width: 10,
  height: 10,
  runs: 2,
  maxSteps: 3,
  maxPopulation: 10,
};

test("worker pool matches synchronous scoring, reuses workers, and bounds concurrency", async () => {
  const pool = new EvaluationWorkerPool(2);
  try {
    const settings = { ...options, runs: 12 };
    const report = await pool.evaluate(config, settings);
    assert.deepEqual(report, evaluateConfiguration(config, settings));
    const count = pool.workerCount;
    assert.equal(count, pool.maxWorkers);
    assert.ok(count <= 2);
    const extinct = {
      ...config,
      pacman: { ...config.pacman, energyCostPerStep: 1 },
    };
    const [aliveReport, extinctReport] = await Promise.all([
      pool.evaluate(config, options),
      pool.evaluate(extinct, options),
    ]);
    assert.deepEqual(aliveReport, evaluateConfiguration(config, options));
    assert.deepEqual(extinctReport, evaluateConfiguration(extinct, options));
    assert.equal(pool.workerCount, count);
  } finally {
    await pool.close();
  }
});

test("closing a pool rejects active, queued, and future evaluations", async () => {
  const pool = new EvaluationWorkerPool(1);
  const rejection = assert.rejects(
    pool.evaluate(config, { ...options, runs: 4 }),
    /closed/,
  );
  await pool.close();
  await rejection;
  await assert.rejects(pool.evaluate(config, options), /closed/);
  await pool.close();
});

test("invalid worker settings and inputs fail without starting workers", async () => {
  for (const value of [0, 9, 1.5, NaN]) {
    assert.throws(() => new EvaluationWorkerPool(value), RangeError);
  }
  const pool = new EvaluationWorkerPool();
  try {
    assert.ok(pool.maxWorkers <= 8);
    await assert.rejects(pool.evaluate(config, { runs: 0 }), RangeError);
    assert.equal(pool.workerCount, 0);
  } finally {
    await pool.close();
  }
});

test("worker failures reject evaluation and close the pool", async () => {
  const pool = new EvaluationWorkerPool(2);
  // Finite inputs whose derived initial population overflows inside the worker.
  await assert.rejects(
    pool.evaluate(
      {
        arcade: {
          initialPacmanScale: Number.MAX_VALUE,
          ghostsPerPacman: Number.MAX_VALUE,
        },
      },
      options,
    ),
    /finite/,
  );
  await pool.close();
  await assert.rejects(pool.evaluate(config, options), /closed/);
});

test("surviving both populations reaches the horizon and aggregates scores", () => {
  const report = evaluateConfiguration(config, options);
  assert.deepEqual(report.summary, {
    medianScore: 3,
    worstScore: 3,
    stepLimitRate: 1,
    populationLimitFailures: 0,
  });
  assert.equal(report.results.length, 2);
  for (const run of report.results) {
    assert.equal(run.stopReason, "step-limit");
    assert.equal(run.finalPredators, 1);
    assert.equal(run.finalPrey, 2);
  }
});

test("extinction on the final allowed step is not a successful horizon", () => {
  const report = evaluateConfiguration(
    {
      ...config,
      pacman: { ...config.pacman, startingEnergy: 2, energyCostPerStep: 1 },
    },
    options,
  );
  assert.equal(report.summary.stepLimitRate, 0);
  assert.equal(report.summary.medianScore, 3);
  assert.equal(report.results[0].stopReason, "predators-extinct");
});

test("population growth past the cap fails with zero score", () => {
  const report = evaluateConfiguration(
    { ...config, ghost: { ...config.ghost, reproductionThreshold: 0 } },
    { ...options, maxPopulation: 4 },
  );
  assert.equal(report.summary.medianScore, 0);
  assert.equal(report.summary.populationLimitFailures, 2);
  assert.equal(report.results[0].steps, 1);
  assert.equal(report.results[0].peakPopulation, 5);
});

test("oversized initial populations fail before allocating sprites", () => {
  const report = evaluateConfiguration(config, {
    ...options,
    maxPopulation: 2,
  });
  assert.equal(report.results[0].stopReason, "population-limit");
  assert.equal(report.results[0].steps, 0);
});

test("an initially absent species is reported at step zero", () => {
  const report = evaluateConfiguration(
    { ...config, arcade: { ...config.arcade, ghostsPerPacman: 0 } },
    options,
  );
  assert.equal(report.results[0].stopReason, "prey-extinct");
  assert.equal(report.results[0].steps, 0);
  const empty = evaluateConfiguration(
    { arcade: { initialPacmanScale: 0 } },
    options,
  );
  assert.equal(empty.results[0].stopReason, "both-extinct");
});

test("invalid limits and configuration fail promptly", () => {
  assert.throws(() => evaluateConfiguration(config, { runs: 0 }), RangeError);
  assert.throws(
    () => evaluateConfiguration(config, { maxSteps: NaN }),
    RangeError,
  );
  assert.throws(
    () => evaluateConfiguration({ arcade: { spriteAreaDivisor: 0 } }),
    RangeError,
  );
  assert.throws(
    () => evaluateConfiguration({ pacman: { startingEnergy: -1 } }),
    RangeError,
  );
});
