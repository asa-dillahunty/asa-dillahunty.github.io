import { readFile, writeFile } from "node:fs/promises";
import { EvaluationWorkerPool } from "./EvaluationWorkerPool.mjs";

// Optional input JSON: { "config": { ...overrides }, "options": { ...limits } }
const [inputPath, outputPath] = process.argv.slice(2);
let pool;
try {
  const input = inputPath ? JSON.parse(await readFile(inputPath, "utf8")) : {};
  pool = new EvaluationWorkerPool(input.maxWorkers ?? 8);
  const report = await pool.evaluate(input.config, input.options);
  const json = JSON.stringify(report, null, 2) + "\n";
  if (outputPath) await writeFile(outputPath, json);
  console.log(json);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool?.close();
}
