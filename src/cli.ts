#!/usr/bin/env node
import { parseArgs } from "node:util";
import { domainToASCII } from "node:url";
import { isIP } from "node:net";
import { version } from "../package.json";
import { generateCompletion, printCompletionHelp } from "./utils/completions";
import { runPing } from "./run-ping";

const help = `PINGU  /  live network monitor

Usage
  pingu [options] <host>
  pingu completion <bash|zsh|fish>

Options
  -c,  --count N       Stop after N packets (default: unlimited)
  -ch, --chart         Plot latency and packet loss
  -d,  --display N     Show the last N packets (default: 8)
  -i,  --interval SEC  Seconds between packets (default: 1, Unix)
  -t,  --timeout SEC   Reply timeout (default: 5)
  -s,  --size BYTES    Payload size (default: 56)
  -e,  --export        Save a JSON report on completion or Ctrl+C
  -h,  --help          Show this help
  -v,  --version       Show the installed version

Examples
  pingu -c 20 --chart 1.1.1.1
  pingu -e -i 2 example.com`;

function numeric(name: string, value: string, minimum: number, integer = true) {
  const number = Number(value);
  if (
    !/^\d+(?:\.\d+)?$/.test(value) ||
    !Number.isFinite(number) ||
    number < minimum ||
    (integer && !Number.isSafeInteger(number))
  ) {
    throw new Error(
      `Invalid --${name}: expected ${integer ? "an integer" : "a number"} >= ${minimum}`,
    );
  }
  return number;
}

async function main() {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2).map((arg) => (arg === "-ch" ? "--chart" : arg)),
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
      chart: { type: "boolean" },
      export: { type: "boolean", short: "e" },
      count: { type: "string", short: "c" },
      display: { type: "string", short: "d" },
      interval: { type: "string", short: "i" },
      timeout: { type: "string", short: "t" },
      size: { type: "string", short: "s" },
    },
  });
  const [target, shell] = positionals;
  if (values.version) return console.log(version);
  if (values.help || !target) return console.log(help);
  if (target === "completion") {
    if (!shell) return printCompletionHelp();
    return console.log(generateCompletion(shell));
  }
  const host = /[^\x00-\x7f]/.test(target) ? domainToASCII(target) : target;
  if (
    positionals.length !== 1 ||
    !host ||
    host.startsWith("-") ||
    (!isIP(host) && !/^[\p{L}\p{M}\d._-]+$/u.test(target))
  ) {
    throw new Error("Provide a single hostname or IP address");
  }
  await runPing(host, {
    count: values.count === undefined ? undefined : numeric("count", values.count, 1),
    interval: numeric("interval", values.interval ?? "1", 0.001, false),
    timeout: numeric("timeout", values.timeout ?? "5", 0.001, false),
    size: numeric("size", values.size ?? "56", 0),
    display: numeric("display", values.display ?? "8", 1),
    chart: !!values.chart,
    export: !!values.export,
  });
}

main().catch((error: Error) => {
  console.error("pingu:", error.message);
  process.exitCode = 1;
});
