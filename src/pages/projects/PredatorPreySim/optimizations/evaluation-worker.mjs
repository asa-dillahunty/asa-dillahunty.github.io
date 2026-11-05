import { parentPort } from "node:worker_threads";
import { evaluateConfiguration } from "./evaluateConfiguration.ts";

parentPort.on("message", ({ config, settings }) => {
  try {
    const report = evaluateConfiguration(config, { ...settings, runs: 1 });
    parentPort.postMessage({ result: report.results[0] });
  } catch (error) {
    parentPort.postMessage({ error: error.message });
  }
});
