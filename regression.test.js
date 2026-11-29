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
