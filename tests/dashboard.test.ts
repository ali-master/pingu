import { stripVTControlCharacters } from "node:util";
import { expect, test } from "vitest";
import { dashboard, summaryLine } from "../src/dashboard";
import { Session, sampleSize } from "../src/session";
import { parsePingLine } from "../src/helpers/parse-line";
import { analyzePingResult } from "../src/analyzer";

function session(chart = true) {
  return new Session("example.test", { chart, display: 3, export: false });
}
const success = parsePingLine("64 bytes from 127.0.0.1: icmp_seq=22 ttl=56 time=0.123 ms")!;
const lost = parsePingLine("Request timed out.")!;

test("distinguishes no data, successful probes, and complete loss", () => {
  const s = session();
  const view = () => dashboard(s, 110, 25, false, false).join("\n");
  expect(view()).toContain("Waiting");
  expect(view()).not.toContain("NaN");
  s.add(lost);
  expect(view()).toContain("100.0% loss");
  expect(view()).toContain("Critical");
  expect(view()).toContain("×");
  s.add(success);
  expect(view()).toContain("0.123 ms");
  expect(view()).toContain("50.0% loss");
  expect(view()).toContain("Timeouts");
  expect(view()).toContain("RTT MIX");
  expect(view()).toContain("ttl 56");
});

test.each([true, false])("adapts to terminal width and height with chart=%s", (chart) => {
  const s = session(chart);
  for (let i = 0; i < 80; i++) s.add(i % 4 ? success : lost);
  for (const columns of [2, 12, 24, 40, 59, 60, 61, 72, 73, 80, 100, 120, 160]) {
    for (const rows of [2, 6, 12, 18, 24, 42]) {
      const frame = dashboard(s, columns, rows, true, false);
      expect(frame.length).toBeLessThan(rows);
      const mono = dashboard(s, columns, rows, false, false);
      expect(frame.map((line) => stripVTControlCharacters(line).trimEnd())).toEqual(mono);
      expect(mono.every((l) => l.length < columns && !l.includes("\x1b"))).toBe(true);
    }
  }
});

test("shows newest replies first, respects display, and has a plain text summary", () => {
  const s = session(false);
  for (let i = 1; i <= 5; i++) s.add({ ...success, sequenceNumber: i });
  const view = dashboard(s, 80, 24, false, true).join("\n");
  expect(view).toContain("HISTORY");
  expect(view).not.toContain("LATENCY");
  expect(view).toContain("DONE");
  expect(view.match(/#\d/g)).toEqual(["#5", "#4", "#3"]);
  expect(summaryLine(s)).toContain("5/5 received");
});

test("bounds retained history while preserving lifetime counts", () => {
  const s = session();
  s.add(lost);
  for (let i = 0; i < sampleSize; i++) s.add(success);
  expect(s.entries.length).toBe(sampleSize);
  expect(s.analysis.packetLoss).toBe(0);
  expect(s.loss).toBeGreaterThan(0);
  expect(summaryLine(s)).toContain("256/257 received");
  expect(summaryLine(s)).toContain("last 256");
  expect(s.analysis).toBe(s.analysis);
});

test("ignores Linux summary duration and parses Windows timeouts", () => {
  const result = analyzePingResult(
    "Request timed out.\n1 packets transmitted, 0 received, 100% packet loss, time 10ms",
  );
  expect(result.totalPackets).toBe(1);
  expect(result.timeouts).toBe(1);
  expect(result.packetLoss).toBe(100);
  expect(analyzePingResult("").networkQualityScore).toBe(0);
});

test("keeps all samples for export and rejects mismatched summary counts", () => {
  const s = new Session("example.test", { chart: false, display: 8, export: true });
  for (let i = 0; i <= sampleSize; i++) s.add(success);
  s.reconcile(300, 0);
  expect(s.entries.length).toBe(sampleSize + 1);
  expect(s.analysis.totalPackets).toBe(sampleSize);
});

test("displays loss even when an IPv6 address fills the header", () => {
  const s = session();
  s.add({ ...success, sourceIp: "2001:0db8:0000:0000:0000:0000:0000:1234" });
  expect(dashboard(s, 61, 24, false, false).join("\n")).toContain("0.0% loss");
});
