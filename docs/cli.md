[Pingu](../README.md) / CLI and dashboard

# Run a check

Start with loopback to verify the local setup. Then use a host you expect to answer ICMP echo requests.

```sh
pingu -c 3 127.0.0.1
pingu --chart -c 20 1.1.1.1
```

Pingu delegates probes to the local `ping` executable. A missed ICMP reply alone cannot tell you whether an HTTP service is down.

## Command reference

```text
pingu [options] <host>
pingu completion [bash|zsh|fish]
pingu --help
pingu --version
```

Pass one hostname or IP address. Options can appear before or after it. Use `example.com` without a scheme, port, or path. Pingu converts internationalized hostnames to ASCII. IPv6 works where the system’s `ping` accepts an IPv6 literal. Pingu does not switch to a separate `ping6` program.

| Short | Long | Accepted value | Default | Effect |
| --- | --- | --- | --- | --- |
| `-c` | `--count` | Integer ≥ 1 | Unlimited | Ask the OS to send this many probes |
| `-ch` | `--chart` | Switch | Off | Plot latency and mark losses |
| `-d` | `--display` | Integer ≥ 1 | 8 | Limit visible packet rows when space permits |
| `-i` | `--interval` | Seconds ≥ 0.001 | 1 | Set the Unix interval between sends |
| `-t` | `--timeout` | Seconds ≥ 0.001 | 5 | Set the reply timeout |
| `-s` | `--size` | Integer ≥ 0 | 56 | Set data bytes per probe, excluding protocol headers |
| `-e` | `--export` | Switch | Off | Write a [full-session JSON report](reports.md) on completion |
| `-h` | `--help` | Switch | — | Print usage and examples |
| `-v` | `--version` | Switch | — | Print the installed version |

Use `-ch` as a separate argument. For fractional seconds write `0.5`. The OS may impose stricter limits on intervals, timeout precision, and payload sizes. `--timeout` applies to the native ping operation. Use `--count` to bound the number of probes.

Running `pingu` alone prints help. `pingu completion` prints setup instructions. A shell name emits the corresponding script on stdout. See [shell setup](installation.md#shell-completions).

## Choose a workflow

```sh
# Follow the connection until Ctrl+C
pingu --chart example.com

# Show fewer recent packets in a split terminal
pingu -d 3 -c 10 1.1.1.1

# Ask for two samples per second on Unix
pingu --interval 0.5 --count 30 127.0.0.1

# Try a larger payload with a longer timeout
pingu --size 1200 --timeout 8 -c 5 example.com

# Keep a full report for comparison after a network change
pingu --export -c 60 1.1.1.1
```

### Platform differences

| Option | Linux | macOS | Windows |
| --- | --- | --- | --- |
| Count | `-c` | `-c` | `-n` or `-t` for continuous operation |
| Interval | `-i` in seconds | `-i` in seconds | Ignored by the Windows adapter |
| Timeout | `-W` in seconds | `-W` in milliseconds | `-w` in milliseconds |
| Payload | `-s` | `-s` | `-l` |

These are the arguments passed to the OS. Use the Pingu flags in the command reference on every platform. The report records requested settings, including the requested interval on Windows.

## Read the dashboard

![Pingu showing an example session with one timeout](../assets/terminal.svg)

| Area | How to read it |
| --- | --- |
| Header | Target, source address when available, elapsed time, session status, replies received and loss |
| Latest | Most recent round-trip time (RTT) or failure type |
| Mean RTT and jitter | Average successful RTT and average change between consecutive successful RTTs |
| Quality | Weighted score out of 100 and a label. [See the calculation](reports.md#quality-and-stability). |
| History | Older packets on the left, newest on the right. A cross marks a failure. |
| Latency | `--chart` replaces the history strip with bars relative to the visible peak. A cross represents a failed probe. |
| Packets | Newest first. Shows sequence number or local index, RTT or error, and available IP and TTL details. |
| Analysis | Timing statistics, consistency, streaks and error counts |
| RTT mix | Successful replies grouped by latency |
| Footer | Stop or save hint and stability assessment |

Packet loss and received counts span the session. The live analysis uses up to 256 recent packets. A dash means a value is unavailable. For example, jitter needs two successful replies. The number of bars depends on the available width. The chart and the analysis can cover different numbers of packets.

The dashboard reacts to resizing. Below 61 columns or 18 rows it favors a compact summary. With enough height the analysis column appears at 73 columns, and the RTT distribution can appear at 101 columns. Additional height makes room for more rows. `--display` changes the feed limit, not the number of probes sent.

## Logs and automation

For monochrome output, set a nonempty `NO_COLOR` value. To turn off live redraws, pipe the output, redirect it, or use `TERM=dumb`.

```sh
NO_COLOR=1 pingu -c 5 127.0.0.1
pingu -c 3 --chart 127.0.0.1 > ping.log
```

This example comes from a macOS loopback run. Timings vary.

```text
#0  0.077 ms  ttl 64  127.0.0.1
#1  0.050 ms  ttl 64  127.0.0.1
#2  0.096 ms  ttl 64  127.0.0.1
127.0.0.1  3/3 received  0.0% loss  ·  avg 0.074 ms  jitter 0.036 ms  Excellent
Latency  ▇▅█
```

Plain mode emits each recognized packet as it arrives, followed by a summary when there are results. `--chart` adds a one-line plot of up to 60 recent entries. `--export` adds a `Saved …` line. Use the JSON file for machine-readable data.

### Stopping and exit behavior

- **Ctrl+C** or **SIGTERM** asks the child process to stop. Pingu finalizes the session on close and exports any collected entries if requested.
- Help, version, completions, normal completion and handled interruptions ordinarily exit with code `0`. A run with packet loss can also exit with `0`.
- Invalid arguments, an unsupported completion shell, a missing executable, an uninterrupted run with no recognized results, and export write errors can exit with code `1`. Diagnostics go to stderr.
- A forced process kill can prevent export. With zero entries Pingu writes no report.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `ping` cannot start | Confirm `ping` is on PATH inside the same shell or container. Test loopback with [the native command](installation.md). |
| No packet results | Inspect native ping output. Pingu requests the C locale and recognizes common English Unix and Windows formats. Localized or unusual output can be missed. |
| Host resolution fails | Pass a bare host or IP. Compare an address and a DNS name separately. |
| Permission or option error | Run the equivalent native command. Check the OS or container’s ICMP policy and try the default interval and payload. |
| Loss appears only at the end | Some Unix implementations report silent drops only in the summary. See [loss reconciliation](reports.md#packet-entries). |
| Only text appears | Check whether stdout is an interactive terminal and `TERM` is not `dumb`. Use a UTF-8 terminal with a font that includes block characters. |
| No JSON file | Start with `--export`, wait for an entry, and check the current working directory for the filename printed on exit. |

[Installation](installation.md) · [Reports and metrics](reports.md) · [Development](development.md)
