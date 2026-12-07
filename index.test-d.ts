import { expectError, expectType } from "tsd";
import type { MemorySnapshot } from "./index.js";
import MemoryMonitor, { getMemorySnapshot } from "./index.js";

// GetMemorySnapshot
const snapshot = getMemorySnapshot();
expectType<MemorySnapshot>(snapshot);
expectType<number>(snapshot.rss);
expectType<number>(snapshot.heapTotal);
expectType<number>(snapshot.heapUsed);
expectType<number>(snapshot.external);
expectType<number>(snapshot.arrayBuffers);
expectType<number>(snapshot.heapUsedRatio);

// MemoryMonitor constructor
const monitor = new MemoryMonitor();
expectType<MemoryMonitor>(monitor);

const monitor2 = new MemoryMonitor({ threshold: 0.9 });
expectType<MemoryMonitor>(monitor2);

const monitor3 = new MemoryMonitor({ interval: 1000 });
expectType<MemoryMonitor>(monitor3);

const monitor4 = new MemoryMonitor({ interval: 2000, threshold: 0.8 });
expectType<MemoryMonitor>(monitor4);

// Start/stop return this
expectType<MemoryMonitor>(monitor.start());
expectType<MemoryMonitor>(monitor.stop());

// Invalid usage
expectError(new MemoryMonitor({ threshold: "high" }));
expectError(new MemoryMonitor({ interval: "fast" }));

monitor.addEventListener("pressure", (event) => {
  expectType<MemorySnapshot>(event.detail);
  expectType<number>(event.detail.heapUsedRatio);
});
monitor.removeEventListener("pressure", (event) => {
  expectType<MemorySnapshot>(event.detail);
});
monitor.addEventListener("pressure", {
  handleEvent(event) {
    expectType<MemorySnapshot>(event.detail);
  },
});
monitor.removeEventListener("pressure", {
  handleEvent(event) {
    expectType<MemorySnapshot>(event.detail);
  },
});
monitor.addEventListener("custom", (event) => {
  expectType<Event>(event);
});
monitor.addEventListener("custom", {
  handleEvent(event) {
    expectType<Event>(event);
  },
});
