import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import {
  prepareEvaluation,
  summarizeEvaluation,
} from "./evaluateConfiguration.ts";

/** Reuse a bounded pool across configurations; each task is one independent run. */
export class EvaluationWorkerPool {
  #workers = [];
  #queue = [];
  #closed = false;
  #closing;
  #limit;

  constructor(maxWorkers = 8) {
    if (!Number.isInteger(maxWorkers) || maxWorkers < 1 || maxWorkers > 8) {
      throw new RangeError("maxWorkers must be an integer from 1 to 8");
    }
    this.#limit = Math.min(maxWorkers, availableParallelism());
  }

  get maxWorkers() {
    return this.#limit;
  }
  get workerCount() {
    return this.#workers.length;
  }

  async evaluate(config = {}, options = {}) {
    if (this.#closed) throw new Error("Worker pool is closed");
    const prepared = prepareEvaluation(config, options);
    const results = await Promise.all(
      Array.from({ length: prepared.settings.runs }, () =>
        this.#submit(prepared),
      ),
    );
    return summarizeEvaluation(prepared.config, prepared.settings, results);
  }

  #submit(input) {
    return new Promise((resolve, reject) => {
      if (this.#closed) {
        reject(new Error("Worker pool is closed"));
        return;
      }
      this.#queue.push({ input, resolve, reject });
      this.#dispatch();
    });
  }

  #dispatch() {
    if (this.#closed) return;
    while (this.#queue.length) {
      let slot = this.#workers.find((slot) => slot.task === null);
      if (!slot) {
        if (this.#workers.length >= this.#limit) return;
        try {
          const worker = new Worker(
            new URL("./evaluation-worker.mjs", import.meta.url),
          );
          slot = { worker, task: null };
          this.#workers.push(slot);
          const current = slot;
          worker.on("message", (message) => {
            if (this.#closed) return;
            if (message.error) {
              void this.close(new Error(message.error));
              return;
            }
            current.task.resolve(message.result);
            current.task = null;
            this.#dispatch();
          });
          worker.on("error", (error) => {
            void this.close(error);
          });
          worker.on("exit", (code) => {
            if (!this.#closed)
              void this.close(
                new Error(`Evaluation worker exited unexpectedly (${code})`),
              );
          });
        } catch (error) {
          void this.close(error);
          return;
        }
      }
      slot.task = this.#queue.shift();
      try {
        slot.worker.postMessage(slot.task.input);
      } catch (error) {
        void this.close(error);
        return;
      }
    }
  }

  /** Reject unfinished work and terminate all workers, including after an error. */
  close(reason = new Error("Worker pool is closed")) {
    if (this.#closing) return this.#closing;
    this.#closed = true;
    for (const task of this.#queue.splice(0)) task.reject(reason);
    for (const slot of this.#workers) {
      slot.task?.reject(reason);
      slot.task = null;
    }
    this.#closing = Promise.allSettled(
      this.#workers.map((slot) => slot.worker.terminate()),
    ).then(() => {});
    return this.#closing;
  }
}
