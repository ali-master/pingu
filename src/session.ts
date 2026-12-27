import { writeFileSync } from "node:fs";
import { analyzeEntries } from "./analyzer";
import type { PingEntry } from "./types/entry";
import type { PingOptions } from "./utils/ping-command";
import { formatDuration } from "./utils/format-duration";

export const sampleSize = 256;

export interface Options extends PingOptions {
  display: number;
  chart: boolean;
  export: boolean;
}

export class Session {
  readonly started = new Date();
  readonly entries: PingEntry[] = [];
  total = 0;
  received = 0;
  private cached?: ReturnType<typeof analyzeEntries>;

  get analysis() {
    return (this.cached ??= analyzeEntries(this.entries.slice(-sampleSize)));
  }

  get loss() {
    return this.total ? ((this.total - this.received) * 100) / this.total : 0;
  }

  constructor(
    readonly host: string,
    readonly options: Options,
  ) {}

  add(entry: PingEntry) {
    this.total++;
    if (entry.isSuccess) this.received++;
    this.entries.push(entry);
    if (!this.options.export && this.entries.length > Math.max(sampleSize, this.options.display)) {
      this.entries.shift();
    }
    this.cached = undefined;
  }

  reconcile(sent: number, received: number) {
    // Unix ping can report silent losses only in its final summary.
    if (
      received !== this.received ||
      sent <= this.total ||
      sent > (this.options.count ?? 0xffffffff)
    )
      return;
    if (!this.options.export) {
      this.total = Math.max(this.total, sent - Math.max(sampleSize, this.options.display));
    }
    while (this.total < sent) {
      this.add({
        sequenceNumber: null,
        responseTime: null,
        ttl: null,
        sourceIp: null,
        isSuccess: false,
        errorType: "timeout",
      });
    }
  }

  save() {
    const { host, entries, started, options } = this;
    const { count, interval, timeout, size } = options;
    const analysis = analyzeEntries(entries);
    const { totalPackets, successfulPackets, failedPackets, successRate } = analysis;
    const report = {
      host,
      timestamp: new Date().toISOString(),
      duration: formatDuration(started),
      options: { count, interval, timeout, size },
      summary: { totalPackets, successfulPackets, failedPackets, successRate },
      analysis: { ...analysis, timeDistribution: Object.fromEntries(analysis.timeDistribution) },
      entries,
    };
    const file = `pingu-${host.replace(/[^a-z0-9]/gi, "-").slice(0, 128)}-${Date.now()}.json`;
    writeFileSync(file, JSON.stringify(report, null, 2), { flag: "wx" });
    return file;
  }
}
