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

test.serial("start, stop and dispose manage exactly one polling timer", (t) => {
  const {
    setInterval: originalSetInterval,
    clearInterval: originalClearInterval,
  } = globalThis;
  const scheduled = [];
  const cleared = [];
  const unreferenced = [];
  const monitor = new MemoryMonitor({ interval: 250 });

  globalThis.setInterval = (callback, delay) => {
    const timer = {
      unref() {
        unreferenced.push(timer);
      },
    };
    scheduled.push({ callback, delay, timer });
    return timer;
  };
  globalThis.clearInterval = (timer) => {
    cleared.push(timer);
  };

  try {
    monitor.stop();
    monitor.start().start();
    t.is(scheduled.length, 1);
    t.is(scheduled[0].delay, 250);
    t.deepEqual(unreferenced, [scheduled[0].timer]);
    t.deepEqual(cleared, []);

    monitor.stop().stop();
    t.deepEqual(cleared, [scheduled[0].timer]);

    monitor.start();
    t.is(scheduled.length, 2);
    t.not(scheduled[0].timer, scheduled[1].timer);
    t.deepEqual(unreferenced, [scheduled[0].timer, scheduled[1].timer]);

    monitor[Symbol.dispose]();
    monitor[Symbol.dispose]();
    t.deepEqual(cleared, [scheduled[0].timer, scheduled[1].timer]);
  } finally {
    monitor.stop();
    globalThis.setInterval = originalSetInterval;
    globalThis.clearInterval = originalClearInterval;
  }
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
