import { stripVTControlCharacters as plain } from "node:util";
import type { PingEntry } from "./types/entry";
import { sampleSize, type Session } from "./session";
import { formatDuration } from "./utils/format-duration";

function ms(time: number | null) {
  return time === null ? "—" : `${time.toFixed(time < 1 ? 3 : 1)} ms`;
}

function fit(text: string, width: number) {
  const clean = plain(text);
  if (clean.length > width) return clean.slice(0, width - 1) + "…";
  return text + " ".repeat(width - clean.length);
}

function pair(left: string, right: string, width: number) {
  const room = width - plain(right).length;
  return room > plain(left).length ? fit(left, room) + right : fit(left, width);
}

export function packetLine(entry: PingEntry, index: number) {
  const result = entry.isSuccess ? ms(entry.responseTime) : entry.errorType;
  const ttl = entry.ttl === null ? "" : `  ttl ${entry.ttl}`;
  return `#${entry.sequenceNumber ?? index}  ${result}${ttl}  ${entry.sourceIp ?? ""}`.trimEnd();
}

export function summaryLine(session: Session) {
  const { analysis: a, total, received, host, options } = session;
  const scope = total > sampleSize ? `last ${sampleSize} · ` : "";
  const result = `${host}  ${received}/${total} received  ${session.loss.toFixed(1)}% loss  ·  ${scope}avg ${ms(a.avgSuccessTime)}  jitter ${ms(a.jitter)}  ${a.networkQualityText}`;
  if (!options.chart) return result;
  const peak = a.maxSuccessTime || 1;
  const chart = session.entries
    .slice(-60)
    .map(({ responseTime: t }) => (t === null ? "×" : "▁▂▃▄▅▆▇█"[Math.round((7 * t) / peak)]))
    .join("");
  return result + `\nLatency  ${chart}`;
}

const palette = {
  mint: "1;38;5;49",
  ice: "1;38;5;81",
  lilac: "38;5;141",
  muted: "38;5;245",
  amber: "38;5;215",
  coral: "1;38;5;204",
  bold: "1",
};

type Paint = (tone: keyof typeof palette, text: string) => string;

function latencyChart(entries: PingEntry[], w: number, height: number, paint: Paint) {
  const dim = (text: string) => paint("muted", text);
  const points = entries.slice(-Math.floor(w / 2));
  const peak = Math.max(0, ...points.map((p) => p.responseTime ?? 0));
  const step = Math.min(4, Math.floor(w / Math.max(1, points.length)));
  const pad = w - points.length * step;
  const lines = [
    pair(
      paint("ice", "LATENCY") + dim(`  /  ${points.length} samples`),
      dim(`peak ${ms(points.some((p) => p.isSuccess) ? peak : null)}   × lost`),
      w,
    ),
  ];
  for (let row = height - 1; row >= 0; row--) {
    let line = row ? " ".repeat(pad) : dim("·".repeat(pad));
    for (const point of points) {
      const time = point.responseTime;
      const level = Math.max(1, Math.round(((time ?? 0) / (peak || 1)) * 8 * height));
      const units = Math.min(8, Math.max(0, level - row * 8));
      const block = " ▁▂▃▄▅▆▇█"[units];
      const tone = time === null ? "coral" : time >= 200 ? "amber" : row > 1 ? "ice" : "lilac";
      const mark = time === null ? fit(row ? " " : "×", step - 1) : block.repeat(step - 1);
      line += paint(tone, mark) + " ";
    }
    lines.push(line);
  }
  return lines;
}

export function dashboard(
  session: Session,
  columns: number,
  rows: number,
  color: boolean,
  done: boolean,
) {
  const { host, entries, total, received, options, analysis: a } = session;
  const paint: Paint = (tone, text) => (color ? `\x1b[${palette[tone]}m${text}\x1b[0m` : text);
  const dim = (text: string) => paint("muted", text);
  const w = Math.max(1, Math.min(140, columns - 1));
  const h = Math.max(1, rows - 1);
  const compact = w < 60 || h < 17;
  const last = entries.at(-1);
  const loss = session.loss;
  const quality = !total
    ? "Awaiting reply"
    : `${a.networkQualityText}  ${Math.round(a.networkQualityScore)}/100`;
  const accent = !total
    ? "ice"
    : a.networkQualityScore >= 75
      ? "mint"
      : a.networkQualityScore >= 50
        ? "amber"
        : "coral";
  const status = done ? "■ DONE" : `${["◜", "◝", "◞", "◟"][total % 4]} LIVE`;
  const clock = formatDuration(session.started);
  const count = `${received}/${total} received`;
  const lossLabel = paint(loss ? "coral" : "mint", `${loss.toFixed(1)}% loss`);
  const rtt = !last
    ? "Waiting"
    : last.isSuccess
      ? ms(last.responseTime)
      : last.errorType!.toUpperCase();
  const lines: string[] = [];
  if (compact) {
    lines.push(
      pair(paint("ice", "PINGU") + "  " + host, paint(accent, status), w),
      pair(lossLabel + "  " + count, clock, w),
      pair(paint(last && !last.isSuccess ? "coral" : "bold", rtt), paint(accent, quality), w),
      pair(`avg ${ms(a.avgSuccessTime)}`, `jitter ${ms(a.jitter)}`, w),
    );
    if (total > sampleSize) lines.push(dim(`Quality & RTT · last ${sampleSize}`));
  } else {
    const logo = [" ▄██▄ ", " █••█ ", "▀█▼▼█▀"];
    const progress = options.count ? `  ·  ${total} of ${options.count}` : "  ·  continuous";
    const totals = count + dim("  /  ") + lossLabel;
    const room = w - 10 - plain(totals).length;
    const address = last?.sourceIp ?? "ICMP";
    const header = [
      pair(
        paint("ice", "P I N G U") + dim("   /   NETWORK MONITOR"),
        paint(accent, status) + dim("  ·  ") + clock,
        w - 9,
      ),
      pair(paint("bold", host), total > sampleSize ? dim(`RTT · last ${sampleSize}`) : "", w - 9),
      room > 0
        ? pair(
            dim(
              fit(
                address + (address.length + progress.length <= room ? progress : ""),
                room,
              ).trimEnd(),
            ),
            totals,
            w - 9,
          )
        : lossLabel,
    ];
    header.forEach((line, i) =>
      lines.push(" " + paint(i === 2 ? "amber" : "ice", logo[i]) + "  " + line),
    );
    lines.push(dim("─".repeat(w)));
    const cell = Math.floor((w - 18) / 3);
    lines.push(
      ["LATEST", "MEAN RTT", "JITTER", total > sampleSize ? `QUALITY · ${sampleSize}` : "QUALITY"]
        .map((label, i) => dim(fit(label, i === 3 ? w - cell * 3 : cell)))
        .join(""),
      fit(paint(last && !last.isSuccess ? "coral" : "bold", rtt), cell) +
        fit(paint("ice", ms(a.avgSuccessTime)), cell) +
        fit(paint("lilac", ms(a.jitter)), cell) +
        paint(accent, quality),
    );
    const filled = Math.round(((w - 1) * a.networkQualityScore) / 100);
    lines.push(paint(accent, "━".repeat(filled)) + dim("┄".repeat(w - 1 - filled)));
  }

  if (!options.chart && !compact) {
    const track = entries.slice(-(w - 10));
    lines.push(
      dim("HISTORY   " + "·".repeat(w - 10 - track.length)) +
        track.map((p) => (p.isSuccess ? paint("mint", "▰") : paint("coral", "×"))).join(""),
    );
  }
  if (options.chart && w >= 2 && h - lines.length >= 4) {
    const height = compact ? 1 : Math.max(1, Math.min(5, h - lines.length - 9));
    lines.push(...latencyChart(entries, w, height, paint));
  }

  if (w >= 100 && a.timeDistribution.size && h - lines.length > 6) {
    const bands = Array.from(
      a.timeDistribution,
      ([range, n]) => dim(range) + " " + paint(n ? "ice" : "muted", String(n)),
    );
    lines.push(paint("lilac", "RTT MIX") + "   " + bands.join(dim("   /   ")));
  }
  lines.push(...packetTable(session, w, h - lines.length - 1, compact, paint));
  const action = done ? "Session complete" : "Ctrl+C  stop" + (options.export ? " & save" : "");
  lines.push(
    pair(dim(action), total ? paint(accent, a.isStable ? "◆ Stable" : "◇ Unstable") : "", w),
  );
  return lines.slice(0, h).map((line) => fit(line, w).trimEnd());
}

function packetTable(session: Session, w: number, height: number, compact: boolean, paint: Paint) {
  const { entries, total, options, analysis: a } = session;
  const dim = (text: string) => paint("muted", text);
  const lines: string[] = [];
  const details = [
    ["Low", ms(a.minSuccessTime)],
    ["Median", ms(a.medianSuccessTime)],
    ["High", ms(a.maxSuccessTime)],
    ["Std dev", ms(a.responseTimeStdDev)],
    ["Consistency", `${a.consistency.toFixed(1)}%`],
    ["Streak", `${a.currentStreak.count} ${a.currentStreak.type === "success" ? "ok" : "lost"}`],
    ["Best run", `${a.longestSuccessStreak} ok`],
    ["Worst run", `${a.longestFailureStreak} lost`],
  ];
  if (a.failedPackets)
    details.unshift(["Timeouts", String(a.timeouts)], ["Unreachable", String(a.unreachableHosts)]);
  const side = !compact && w >= 72 ? Math.min(38, Math.floor(w * 0.36)) : 0;
  const left = side ? w - side - 3 : w;
  const split = (l: string, r: string) => (side ? fit(l, left) + dim(" │ ") + r : l);
  const budget = Math.max(0, height - 1);
  const feed = entries
    .slice(entries.length - Math.min(options.display, budget, entries.length))
    .reverse();
  lines.push(
    split(
      pair(paint("ice", "PACKETS"), dim("newest first"), left),
      pair(
        paint("lilac", "ANALYSIS"),
        dim(total > sampleSize ? `last ${sampleSize}` : "session"),
        side || 1,
      ),
    ),
  );
  for (let i = 0; i < Math.min(budget, Math.max(feed.length, side ? details.length : 1)); i++) {
    const entry = feed[i];
    let row = !total && i === 0 ? dim("Waiting for first packet…") : "";
    if (entry) {
      const index = entry.sequenceNumber ?? total - i;
      const label = entry.isSuccess ? ms(entry.responseTime) : entry.errorType!;
      const indicator = entry.isSuccess ? paint("mint", "●") : paint("coral", "×");
      const ttl = entry.ttl === null ? "" : `ttl ${entry.ttl}`;
      const bar =
        left >= 62 ? Math.round(((entry.responseTime ?? 0) / (a.maxSuccessTime || 1)) * 10) : 0;
      const gauge =
        left >= 62
          ? paint("lilac", "━".repeat(Math.min(10, bar))) +
            dim("·".repeat(Math.max(0, 10 - bar))) +
            "   "
          : "";
      const source = left >= 52 ? fit(entry.sourceIp ?? "—", left - 34 - plain(gauge).length) : "";
      row = pair(
        indicator +
          " " +
          dim(fit("#" + index, 8)) +
          paint(entry.isSuccess ? "bold" : "coral", label),
        gauge + dim(source + ttl),
        left,
      );
    }
    const detail = details[i];
    lines.push(split(row, detail ? pair(dim(detail[0]), detail[1], side || 1) : ""));
  }
  return lines;
}
