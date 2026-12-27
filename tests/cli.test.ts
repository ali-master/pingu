import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { afterAll, expect, test } from "vitest";
import { version } from "../package.json";

const cwd = mkdtempSync(join(tmpdir(), "pingu-test-"));
afterAll(() => rmSync(cwd, { force: true, recursive: true }));

function cli(...args: string[]) {
  return spawnSync("bun", [resolve("src/cli.ts"), ...args], {
    cwd,
    encoding: "utf8",
    timeout: 5000,
    env: { ...process.env, PATH: cwd + delimiter + process.env.PATH },
  });
}

test("prints help and the package version without spawning ping", () => {
  expect(cli().stdout).toContain("Usage");
  expect(cli("-h").stdout).toContain("--chart");
  expect(cli("--version").stdout.trim()).toBe(version);
});

test.each(["bash", "zsh", "fish"])("generates %s completions", (shell) => {
  const result = cli("completion", shell);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("pingu");
});

test.each([
  ["completion", "unknown"],
  ["-c", "0", "local"],
  ["--display=1.5", "local"],
  ["--timeout=NaN", "local"],
  ["--size=-1", "local"],
  ["-i", "0", "local"],
  ["--", "-f"],
  ["a", "b"],
  ["bad\nhost"],
  ["--bogus"],
])("rejects invalid arguments %s", (...args) => {
  const result = cli(...args);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("pingu:");
});

test.skipIf(process.platform === "win32")(
  "streams split replies and exports a reconciled report",
  () => {
    writeFileSync(
      join(cwd, "ping"),
      `#!/bin/sh
printf '64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 ti'
sleep 0.02
echo 'me=1.25 ms'
echo '3 packets transmitted, 1 received, 66% packet loss, time 2002ms'
exit 1
`,
      { mode: 0o755 },
    );
    const result = cli("127.0.0.1", "-ch", "-e", "-c3", "-i", "0.5", "-t", "2", "-s", "32");
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("1/3 received");
    expect(result.stdout).toContain("Latency");
    expect(result.stdout).not.toContain("\x1b");
    const file = readdirSync(cwd).find((f) => f.endsWith(".json"))!;
    const report = JSON.parse(readFileSync(join(cwd, file), "utf8"));
    expect(report.options).toEqual({ count: 3, interval: 0.5, timeout: 2, size: 32 });
    expect(report.summary).toMatchObject({
      totalPackets: 3,
      successfulPackets: 1,
      failedPackets: 2,
    });
    expect(report.entries).toHaveLength(3);
    expect(report.analysis.timeDistribution["0-50ms"]).toBe(1);
  },
);

test.skipIf(process.platform === "win32")("handles fatal ping errors", () => {
  writeFileSync(join(cwd, "ping"), "#!/bin/sh\necho 'unknown host' >&2\nexit 2\n", { mode: 0o755 });
  const result = cli("invalid.local");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("unknown host");
});
