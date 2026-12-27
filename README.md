<div align="center">
  <img src="https://raw.githubusercontent.com/ali-master/pingu/master/assets/logo.svg" width="104" height="104" alt="Pingu penguin with two signal waves">
  <h1>Pingu</h1>
  <p><strong>Watch latency and packet loss live in your terminal.</strong><br>
  See each reply, spot a spike, and save the whole session as JSON.</p>

  <a href="https://www.npmjs.com/package/@usex/pingu"><img alt="npm version" src="https://img.shields.io/npm/v/@usex/pingu?style=flat-square&amp;label=npm&amp;color=50f7bc&amp;labelColor=102438"></a>
  <a href="https://github.com/ali-master/pingu/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/ali-master/pingu?style=flat-square&amp;label=binaries&amp;color=52caff&amp;labelColor=102438"></a>
  <a href="https://github.com/ali-master/pingu/blob/master/LICENCE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-ad9aff?style=flat-square&amp;labelColor=102438"></a>

  <p><a href="#quick-start">Quick start</a> · <a href="#commands">Commands</a> · <a href="https://github.com/ali-master/pingu/blob/master/docs/cli.md">CLI guide</a> · <a href="https://github.com/ali-master/pingu/blob/master/docs/reports.md">JSON reports</a> · <a href="https://github.com/ali-master/pingu/blob/master/docs/development.md">Contribute</a></p>
</div>

![Pingu showing 36 probes, a latency spike at 42 ms and one lost packet in a simulated session](https://raw.githubusercontent.com/ali-master/pingu/master/assets/terminal.svg)

## Quick start

Run a 20-packet check without a global install. Replace `1.1.1.1` with your host, or use `127.0.0.1` to try it locally.

```sh
npx --yes @usex/pingu --chart -c 20 1.1.1.1
```

For regular use, install the CLI once.

```sh
npm install --global @usex/pingu
pingu --chart 1.1.1.1
```

Press **Ctrl+C** to stop. Add `--export` before you start to save a JSON report when you stop.

| Choose a build | What you need |
| --- | --- |
| [npm](https://www.npmjs.com/package/@usex/pingu) | Node.js 18.3+ and the system `ping` command. Zero runtime npm dependencies. |
| [Standalone download](https://github.com/ali-master/pingu/releases/latest) | The system `ping` command. Available for macOS and Linux on x64 and ARM64, and Windows on x64. |

[Install, upgrade, verify downloads, or enable shell completions →](https://github.com/ali-master/pingu/blob/master/docs/installation.md)

## Commands

```text
pingu [options] <host>
pingu completion <bash|zsh|fish>
```

| What you want to do | Run |
| --- | --- |
| Watch a connection until you stop it | `pingu example.com` |
| Plot 30 probes with a four-row feed | `pingu -c 30 --chart -d 4 1.1.1.1` |
| Check a slow link every two seconds on Unix | `pingu -i 2 -t 10 -s 128 example.com` |
| Keep a report for later | `pingu -c 60 --export 1.1.1.1` |
| Write plain text to a log | `pingu -c 10 127.0.0.1 > ping.log` |

<details>
<summary><strong>All flags and defaults</strong></summary>

| Flag | Purpose | Default |
| --- | --- | --- |
| `-c`, `--count N` | Stop after N probes | Continuous |
| `-ch`, `--chart` | Plot round-trip times and losses | Off |
| `-d`, `--display N` | Request up to N packet rows | 8 |
| `-i`, `--interval SEC` | Seconds between probes on Unix | 1 |
| `-t`, `--timeout SEC` | Reply timeout in seconds | 5 |
| `-s`, `--size BYTES` | Payload size | 56 |
| `-e`, `--export` | Save the full session as JSON | Off |
| `-h`, `--help` | Print usage | — |
| `-v`, `--version` | Print the installed version | — |

</details>

## Read the signal

**Start with the timeline.** History reads left to right. In chart mode, bar height shows round-trip time and `×` marks a loss. Check the peak in milliseconds before comparing two charts. Each plot scales to its visible samples.

**Look up a packet.** The feed runs in the opposite direction, with the newest reply first. Widen your terminal for the analysis column and latency distribution. Set `NO_COLOR=1` to disable color.

**Check the time window.** Received counts and loss cover the whole run. Live latency, jitter, quality, and streaks use the latest **256 packets**. This keeps memory bounded during continuous monitoring. With `--export`, Pingu retains every entry in memory and calculates the final report over the entire run.

## Use the results

```sh
pingu -c 3 --chart --export 127.0.0.1
```

Pingu prints the path to `pingu-127-0-0-1-<timestamp>.json` in your working directory. With `jq`, inspect all matching reports in that directory. Use the exact filename to read just one run.

```sh
jq '{host, loss: .analysis.packetLoss, jitter: .analysis.jitter}' pingu-127-0-0-1-*.json
```

For automated checks, test the report’s packet loss explicitly. A completed run can exit successfully even if replies were lost. [See the CI example and full report schema](https://github.com/ali-master/pingu/blob/master/docs/reports.md).

## Develop locally

```sh
git clone https://github.com/ali-master/pingu.git
cd pingu
bun install --frozen-lockfile
bun run dev --chart 127.0.0.1
```

Use Bun 1.5+ and Node.js 24.15+ for development. Run `bun run typecheck`, `bun run test`, and `bun run build` before submitting changes.

| Guide | What's inside |
| --- | --- |
| [Installation](https://github.com/ali-master/pingu/blob/master/docs/installation.md) | Platform downloads, checksums, Bash, Zsh, Fish, upgrades and removal |
| [CLI and dashboard](https://github.com/ali-master/pingu/blob/master/docs/cli.md) | Flags, terminal modes, examples, exit behavior and troubleshooting |
| [Reports and metrics](https://github.com/ali-master/pingu/blob/master/docs/reports.md) | JSON fields, scoring, stability rules and automation |
| [Development](https://github.com/ali-master/pingu/blob/master/docs/development.md) | Code map, test commands, builds and release checks |
| [Brand assets](https://github.com/ali-master/pingu/blob/master/docs/brand.md) | Logo, social preview and terminal illustration |

[Report a bug](https://github.com/ali-master/pingu/issues/new) · [Release notes](https://github.com/ali-master/pingu/releases) · [MIT license](https://github.com/ali-master/pingu/blob/master/LICENCE) · [Ali Torki](https://github.com/ali-master)
