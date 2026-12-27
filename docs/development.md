[Pingu](../README.md) / Development

# Develop Pingu

You need Git, the system `ping` command, Bun 1.5+ and Node.js for the development tools. Node.js 24.15+ within the 24.x line is a good starting point. The distributed npm CLI itself supports Node.js 18.3+.

```sh
git clone https://github.com/ali-master/pingu.git
cd pingu
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run dev --chart 127.0.0.1
```

`dev` runs the TypeScript entry point with Bun’s file watcher. Press Ctrl+C to stop. For a single finite run without a watcher, use `bun src/cli.ts -c 3 127.0.0.1`.

## Follow one packet

1. [CLI](../src/cli.ts) parses arguments with `node:util`, validates the host and numbers, and handles help, version and completions.
2. [Platform adapter](../src/utils/ping-command.ts) maps options to the native flags. [Process runner](../src/run-ping.ts) spawns `ping` with an argument array and reads both output streams line by line.
3. [Line parser](../src/helpers/parse-line.ts) returns a [PingEntry](../src/types/entry.ts) or `null`. The runner also checks the Unix summary for silent losses.
4. [Session](../src/session.ts) updates counters, retains history and invalidates the cached live analysis. The next reader computes a fresh snapshot over up to 256 packets.
5. [Analyzer](../src/analyzer.ts) calculates timing, streaks, error counts, consistency and quality. [Dashboard](../src/dashboard.ts) formats a bounded terminal frame or a plain packet line and summary.
6. On process close, the runner renders a final summary. If requested, the session calculates a separate full-history analysis and serializes the report. The runner removes its timer and signal handlers.

### Choose the right entry point

| Change | Start here | Check |
| --- | --- | --- |
| New CLI flag or default | [CLI](../src/cli.ts), [completions](../src/utils/completions.ts) | [CLI tests](../tests/cli.test.ts), README and [flag reference](cli.md#command-reference) |
| Platform-specific arguments | [Ping command](../src/utils/ping-command.ts) | [Argument tests](../tests/utils/ping-command.test.ts) |
| New reply or failure format | [Line parser](../src/helpers/parse-line.ts), [IP extraction](../src/helpers/source-ip.ts) | [Parser fixtures](../tests/helpers/parse-line.test.ts) |
| Metric, scoring or JSON change | [Analyzer](../src/analyzer.ts), [result type](../src/types/analysis-result.ts), [session](../src/session.ts) | [Analyzer tests](../tests/analyzer.test.ts), [report schema](reports.md) and [example](example-report.json) |
| Layout, colors or history | [Dashboard](../src/dashboard.ts), [duration](../src/utils/format-duration.ts) | [Dashboard tests](../tests/dashboard.test.ts), [duration tests](../tests/utils/format-duration.test.ts) and terminal preview |

The analyzer is internal. `analyzePingResult(text)` parses a string, while `analyzeEntries(entries)` accepts structured packets. The live runner performs summary reconciliation separately. Raw text analysis alone can miss losses reported only in a final summary.

The default internal `jitterThreshold` is 50 ms and `stabilityThreshold` is 95 percent. The options type also declares `timeoutThreshold`, which currently has no effect on analysis. The CLI’s `--timeout` configures the native process. The npm package ships a command-line executable without a public TypeScript API.

## Test and format

| Command | Purpose |
| --- | --- |
| `bun run typecheck` | Check source, tests and Vitest configuration without emitting JavaScript |
| `bun run test` | Run the Vitest suite once |
| `bun run test tests/dashboard.test.ts` | Run one test file |
| `bun run test:watch` | Rerun tests on changes |
| `bun run test:coverage` | Collect V8 coverage and write reports to `coverage/` |
| `bun run test:ui` | Open Vitest UI with coverage |
| `bun run test:debug`, `bun run test:debug:watch` | Wait for a debugger with file parallelism off |
| `bun run test:bench` | Start Vitest benchmark mode when benchmark files are present |
| `bun run format` | Rewrite source and tests with Prettier |

For a dashboard change, check a wide terminal and a narrow split. Try a monochrome run, resize while receiving packets, interrupt an export with Ctrl+C, and inspect a redirected log. Keep fixtures independent of public hosts. The Unix process tests substitute a temporary `ping` executable and are skipped on Windows.

## Build and smoke-test

```sh
bun run build
node dist/pingu.js --version
./dist/pingu -c 3 --chart 127.0.0.1
npm pack --dry-run
```

| Script | Output |
| --- | --- |
| `bun run build:cli` | Minified Node.js executable at `dist/pingu.js` |
| `bun run build:binary` | Current platform executable at `dist/pingu` or `dist/pingu.exe` using Bun’s experimental `--trim` |
| `bun run build` | Both outputs |

The `prepack` script rebuilds the portable CLI. Inspect the package contents before release. The archive should contain `dist/pingu.js`, `assets/logo.svg`, `package.json`, `README.md` and `LICENCE`. Keep standalone runtimes, screenshots, documentation files and build maps out of the npm tarball.

### Release paths for maintainers

- The [manual GitHub workflow](../.github/workflows/release.yml) runs checks and builds release downloads and checksums. On a branch dispatch it derives a patch tag from Git history. Check that the selected version matches `package.json` and the built CLI before using it.
- `bun run release` invokes [release-it](../.release-it.json), configured to commit, tag, push and publish to GitHub and npm. It can overlap with a manually created release.
- `bun run publish:next` and `bun run publish:npm` publish publicly to npm using the `next` and default distribution tags respectively.

These are publishing actions. For local validation use `npm pack --dry-run`. After publication compare the Git tag, GitHub release, npm version and installed `pingu --version`. Verify each download against the published SHA-256 manifest.

## Send a change

Open a focused pull request with the observed behavior, expected result and test commands. Include sanitized native output for parser changes. For UI changes include terminal dimensions and a preview. Remove private hostnames, addresses and paths from logs and screenshots.

[Report an issue](https://github.com/ali-master/pingu/issues/new) · [Brand assets](brand.md) · [MIT license](../LICENCE)
