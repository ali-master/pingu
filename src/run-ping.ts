import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { parsePingLine } from "./helpers/parse-line";
import { Session, type Options } from "./session";
import { buildPingArgs } from "./utils/ping-command";
import { dashboard, packetLine, summaryLine } from "./dashboard";

export async function runPing(host: string, options: Options) {
  const session = new Session(host, options);
  const out = process.stdout;
  const interactive = out.isTTY && process.env.TERM !== "dumb";
  const color = interactive && !process.env.NO_COLOR;
  let previousRows = 0;
  let stopped = false;
  let diagnostic = "";

  function draw(done = false) {
    const frame = dashboard(session, out.columns || 80, out.rows || 24, color, done);
    const rewind = previousRows ? `\r\x1b[${previousRows}A\x1b[J` : "";
    out.write(rewind + frame.join("\n") + "\n");
    previousRows = frame.length;
  }

  const child = spawn("ping", buildPingArgs(host, options), {
    env: { ...process.env, LC_ALL: "C" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stop = () => {
    stopped = true;
    child.kill("SIGINT");
  };
  const refresh = () => draw();
  const timer = interactive ? setInterval(refresh, 1000) : undefined;
  if (interactive) {
    out.on("resize", refresh);
    draw();
  }
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  function receive(line: string) {
    const entry = parsePingLine(line.trim());
    if (!entry) {
      const summary = /^(\d+) packets transmitted, (\d+) (?:packets )?received/.exec(line);
      if (summary) session.reconcile(Number(summary[1]), Number(summary[2]));
      return false;
    }
    session.add(entry);
    if (interactive) draw();
    else out.write(packetLine(entry, session.total) + "\n");
    return true;
  }

  createInterface({ input: child.stdout, crlfDelay: Infinity }).on("line", (line) => {
    if (!receive(line) && /^ping:|could not find host/i.test(line)) diagnostic = line;
  });
  createInterface({ input: child.stderr, crlfDelay: Infinity }).on("line", (line) => {
    if (!receive(line) && line.trim()) diagnostic = line;
  });

  try {
    const [code] = await once(child, "close");
    if (interactive) draw(true);
    else if (session.total) console.log(summaryLine(session));
    if (options.export && session.total) console.log(`Saved ${session.save()}`);
    if (!stopped && (!session.total || (code !== 0 && diagnostic))) {
      throw new Error(diagnostic || `ping exited with code ${code} without packet results`);
    }
  } finally {
    clearInterval(timer);
    out.off("resize", refresh);
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
  }
}
