export interface MemorySnapshot {
  /**
	Memory allocated for `ArrayBuffer` and `SharedArrayBuffer` in bytes.
	*/
  arrayBuffers: number;

  /**
	Memory used by C++ objects bound to JavaScript objects in bytes.
	*/
  external: number;

  /**
	Total size of the allocated heap in bytes.
	*/
  heapTotal: number;

  /**
	Actual memory used during execution in bytes.
	*/
  heapUsed: number;

  /**
	Ratio of `heapUsed` to `heapTotal` (0-1).
	*/
  heapUsedRatio: number;
  /**
	Resident Set Size in bytes.
	*/
  rss: number;
}

export interface MemoryMonitorOptions {
  /**
	Polling interval in milliseconds.
	Must be at most 2147483647; larger intervals throw RangeError.

	@default 5000
	*/
  interval?: number;
  /**
	Heap usage ratio (0-1) at or above which every poll emits a `'pressure'` event.

	@default 0.85
	*/
  threshold?: number;
}

/**
A `CustomEvent` emitted when memory pressure is detected.
*/
export type MemoryPressureEvent = CustomEvent<MemorySnapshot>;

/**
Monitor Node.js memory usage and emit events when thresholds are exceeded.

@param options - Configuration options.

@example
```
import MemoryMonitor from 'mem-pressure';

const monitor = new MemoryMonitor({threshold: 0.9, interval: 10_000});

monitor.addEventListener('pressure', event => {
	console.log('Memory pressure!', event.detail.heapUsedRatio);
});

monitor.start();

// Later...
monitor.stop();
```
*/
export default class MemoryMonitor extends EventTarget {
  constructor(options?: MemoryMonitorOptions);

  addEventListener(
    type: "pressure",
    callback:
      | ((this: MemoryMonitor, event: MemoryPressureEvent) => void)
      | { handleEvent: (event: MemoryPressureEvent) => void }
      | null,
    options?: AddEventListenerOptions | boolean
  ): void;
  addEventListener(
    type: string,
    callback: EventListenerOrEventListenerObject | null,
    options?: AddEventListenerOptions | boolean
  ): void;

  removeEventListener(
    type: "pressure",
    callback:
      | ((this: MemoryMonitor, event: MemoryPressureEvent) => void)
      | { handleEvent: (event: MemoryPressureEvent) => void }
      | null,
    options?: EventListenerOptions | boolean
  ): void;
  removeEventListener(
    type: string,
    callback: EventListenerOrEventListenerObject | null,
    options?: EventListenerOptions | boolean
  ): void;

  /**
	Start monitoring memory usage.

	@returns The monitor instance for chaining.
	*/
  start(): this;

  /**
	Stop monitoring memory usage.

	@returns The monitor instance for chaining.
	*/
  stop(): this;

  /**
	Dispose of the monitor, stopping any active monitoring.
	*/
  [Symbol.dispose](): void;
}

/**
Get a snapshot of current memory usage.

@returns The memory snapshot.

@example
```
import {getMemorySnapshot} from 'mem-pressure';

const snapshot = getMemorySnapshot();
console.log(snapshot.heapUsedRatio);
//=> 0.42
```
*/
export function getMemorySnapshot(): MemorySnapshot;
