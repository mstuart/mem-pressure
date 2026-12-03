import { execFile } from "node:child_process";
import process from "node:process";
import { promisify } from "node:util";
import test from "ava";
import MemoryMonitor from "./index.js";

const execute = promisify(execFile);

test("rejects intervals that would overflow into rapid polling", (t) => {
  t.throws(() => new MemoryMonitor({ interval: 2 ** 31 }), {
    instanceOf: RangeError,
  });
  const monitor = new MemoryMonitor({ interval: 2_147_483_647 });
  monitor.start();
  monitor.stop();
});

test("a running monitor does not keep a Node process alive", async (t) => {
  const moduleUrl = new URL("./index.js", import.meta.url).href;
  const { stdout } = await execute(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import MemoryMonitor from ${JSON.stringify(moduleUrl)};
       new MemoryMonitor().start();
       process.stdout.write("started");`,
    ],
    { timeout: 5000 }
  );
  t.is(stdout, "started");
});

test.serial(
  "threshold equality emits pressure on successive polls",
  async (t) => {
    const { memoryUsage: original } = process;
    const monitor = new MemoryMonitor({ interval: 10, threshold: 0.5 });
    const snapshots = [];
    process.memoryUsage = () => ({
      arrayBuffers: 0,
      external: 0,
      heapTotal: 100,
      heapUsed: 50,
      rss: 200,
    });
    try {
      await new Promise((resolve, reject) => {
        const deadline = setTimeout(
          () => reject(new Error("Missing pressure events")),
          2000
        );
        monitor.addEventListener("pressure", (event) => {
          snapshots.push(event.detail);
          if (snapshots.length === 2) {
            clearTimeout(deadline);
            resolve();
          }
        });
        monitor.start();
      });
      t.is(snapshots.length, 2);
      t.true(snapshots.every((snapshot) => snapshot.heapUsedRatio === 0.5));
    } finally {
      monitor.stop();
      process.memoryUsage = original;
    }
  }
);
