# Configuration evaluation

Use Node.js 22.18 or newer to run the TypeScript simulation directly. No browser,
build step, or additional dependencies are required.

From this directory:

```sh
node evaluate-predator-prey.mjs predator-prey.example.json
node evaluate-predator-prey.mjs predator-prey.example.json results.json
node predator-prey.test.mjs
```

From the repository root, use the full relative path:

```sh
node src/pages/projects/PredatorPreySim/optimizations/evaluate-predator-prey.mjs
```

The first argument is an optional JSON input containing `config` overrides,
evaluation `options`, and `maxWorkers` (defaults to 8; accepts integers 1–8).
The second argument optionally saves the report. Paths
are relative to the working directory. Without input, the original simulation
configuration is evaluated with the default limits. The example disables the
last-ghost protection rule; the evaluator itself does not silently change rules.

## Worker threads

The CLI uses `EvaluationWorkerPool.mjs` to run independent trials concurrently.
The pool creates workers as needed, up to the smaller of `maxWorkers` and Node's
available CPU parallelism. Five trials need at most five workers, even when the
limit is eight. Each worker advances one simulation sequentially; simulation
state is never shared between threads. Each worker has its own population limit,
so total memory usage grows with worker count.

Use `maxWorkers: 1` to restrict execution to one background worker. Short trials
may be slower with multiple workers because of startup and messaging overhead.
Workers are reused for queued trials and subsequent evaluations on the same pool:

```js
import { EvaluationWorkerPool } from "./EvaluationWorkerPool.mjs";

const pool = new EvaluationWorkerPool(8);
try {
  const report = await pool.evaluate(config, { runs: 20, maxSteps: 10000 });
  // Further calls can evaluate other candidate configurations on this pool.
} finally {
  await pool.close();
}
```

Always close the pool when finished so idle workers do not keep Node running.
Closing rejects unfinished evaluations. A worker error also closes the pool,
rejects outstanding work, and terminates its workers. The CLI handles cleanup
automatically. `evaluateConfiguration.ts` remains available as a synchronous
evaluator; both paths use the same trial logic and summary calculation. Results
are returned in submitted trial order, regardless of completion order.

## How evaluation works

`evaluateConfiguration.ts` runs a configuration several times with independent
random placement. Every run uses the same dimensions and limits, with no rendering
or automatic reset. Defaults are five runs at 1280 by 720 pixels, a 10,000-step
horizon, and a 10,000-entity population ceiling.

Each run stops when a species dies out, the step limit is reached, or the combined
population exceeds the ceiling. A completed step that causes extinction counts
toward the number of steps until reset. Extinction or excessive population on
the final allowed step takes priority over reaching the horizon. Initially absent
species stop at step zero. Oversized initial populations fail before allocation.
The ceiling is checked after each complete step, so a reproduction step can
briefly exceed it before the run stops.

The score is the number of steps executed, except population-limit failures score
zero. Rank candidates by `medianScore`, with `worstScore` as a tie-breaker. The
report also includes the fraction of trials reaching the horizon, number of
population-limit failures, and each run's termination reason, ending populations,
and peak population. Reaching the horizon is evidence of survival over that test,
not proof of permanent balance. Random trials make scores noisy; use more runs
and a longer horizon when comparing promising configurations.

`createPopulatedArcade.ts` shares sprite sizing, initial counts, and placement
between the browser and evaluator. `predator-prey.test.mjs` checks scoring and
termination boundaries using configurations whose outcomes do not depend on
random placement. Parameter search will build on this evaluator separately.
