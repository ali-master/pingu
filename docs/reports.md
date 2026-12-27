[Pingu](../README.md) / Reports and metrics

# Work with a JSON report

```sh
pingu --export -c 10 127.0.0.1
```

After the run, look for `Saved pingu-127-0-0-1-<timestamp>.json`. The file is created in the working directory. Pingu replaces non-alphanumeric host characters with hyphens, keeps the first 128 characters, and appends the Unix time in milliseconds. It opens the file exclusively to avoid overwriting a report.

Try the following commands from the repository root with the [three-packet loopback report](example-report.json). Replace `report` with the path printed by your own run.

```sh
report=docs/example-report.json
jq '{host, duration, summary, loss: .analysis.packetLoss}' "$report"
jq '.entries[] | select(.isSuccess == false)' "$report"
jq -r '.entries[] | [.sequenceNumber, .responseTime, .errorType] | @csv' "$report"
```

The second query prints nothing for the sample because all three probes succeeded.

## Time windows

| Data | Live session | Exported file |
| --- | --- | --- |
| Counts and packet loss | Whole run | Whole run |
| Timing, streaks, quality and stability | Latest 256 packets | Whole run |
| Entry history | Up to the greater of 256 and `--display` by default | Every entry, in collection order |

The live chart shows only the samples that fit. With `--export`, Pingu retains all entries in memory, computes full statistics after the process closes and writes a single JSON file. Use `--count` to limit memory for long exports. There is no periodic checkpoint. An empty run produces no file.

## Top-level fields

| Field | Meaning |
| --- | --- |
| `host` | Target passed to the system command, with internationalized domain names converted to ASCII |
| `timestamp` | UTC time of export in ISO 8601 format |
| `duration` | Elapsed time in whole seconds, formatted with hours and minutes as needed |
| `options` | Requested `interval` and `timeout` in seconds, `size` in bytes and optional `count`. Continuous runs omit `count`. |
| `summary` | `totalPackets`, `successfulPackets`, `failedPackets` and percentage `successRate` |
| `analysis` | Statistics across all recorded entries |
| `entries` | One object per recorded packet result |

Review hostnames and IP addresses before sharing a report. A report contains timing data and addresses, without per-packet wall-clock timestamps.

## Packet entries

```json
{
  "sequenceNumber": 0,
  "responseTime": 0.077,
  "isSuccess": true,
  "errorType": null,
  "ttl": 64,
  "sourceIp": "127.0.0.1"
}
```

`responseTime` is in milliseconds. Failures use `null`. A successful entry has `errorType: null`. Failure categories are `timeout`, `unreachable` and `other`. The parser recognizes common timeout and unreachable messages. Unrecognized diagnostic lines may be omitted.

The sequence number, TTL and source address can each be `null` if the OS omits them. Windows replies often lack sequence numbers. A reported `time<1ms` is recorded as the numeric bound `1`.

Some Unix ping implementations omit individual timeout lines. If the final transmitted count exceeds the recorded total, the reported receive count matches observed successes and the count is within the requested limit, Pingu appends the missing timeouts. They have no sequence number, TTL, address or RTT. This corrects the count, but the original order of those losses is unknown. A trailing failure streak can therefore include inferred entries.

## Analysis fields

Rates are percentages from 0 to 100. Timings use milliseconds and exclude failed packets. The unrounded numbers in the JSON file are preferable to the rounded dashboard labels for comparisons.

| Fields in `analysis` | Meaning |
| --- | --- |
| `totalPackets`, `successfulPackets`, `failedPackets`, `successRate` | Same totals as `summary` |
| `failureRate`, `packetLoss` | Two names for the percentage of recorded packets that failed |
| `timeouts`, `unreachableHosts`, `otherErrors` | Failure counts by category |
| `timeoutRate`, `unreachableRate` | Category counts divided by all recorded packets, expressed as percentages |
| `minSuccessTime`, `maxSuccessTime` | Smallest and largest successful RTTs |
| `minSuccessTimeHuman`, `maxSuccessTimeHuman` | Readable descriptions of those extrema |
| `avgSuccessTime`, `medianSuccessTime` | Arithmetic mean and median successful RTTs |
| `responseTimeStdDev` | Population standard deviation of successful RTTs |
| `jitter` | Mean absolute difference between consecutive successful RTTs, skipping failures |
| `consistency` | Score based on jitter, from 0 to 100 |
| `longestSuccessStreak`, `longestFailureStreak` | Longest uninterrupted runs of each result |
| `currentStreak` | Final run as `{ type, count }`. The type is `success` or `failure`. |
| `responseTimes`, `sequenceNumbers` | Successful RTTs and all known sequence numbers in observation order. They can differ in length. Use `entries` to match them. |
| `timeDistribution` | Counts of successful replies by RTT band |
| `networkQualityScore`, `networkQualityText` | Weighted score and corresponding label |
| `isStable`, `recommendedAction` | Boolean stability check and a suggestion based on quality, stability and errors |

With no successful replies, timing statistics are `null`, the distribution is `{}`, and consistency and quality are zero. With one successful reply, jitter is `null` and consistency is 100.

### Latency bands

The labels use whole milliseconds. Fractional RTTs are classified by their actual value.

| JSON key | RTT interval |
| --- | --- |
| `0-50ms` | Up to and including 50 ms |
| `51-100ms` | Over 50 through 100 ms |
| `101-200ms` | Over 100 through 200 ms |
| `201-500ms` | Over 200 through 500 ms |
| `500ms+` | Over 500 ms |

## Quality and stability

The quality score combines four inputs. For a session with at least one successful reply, Pingu computes the weighted mean below and rounds it to two decimal places.

| Input | Weight | Score |
| --- | ---: | --- |
| Successful replies | 40% | `successRate` |
| Latency | 30% | `max(0, 100 − avgSuccessTime / 10)` |
| Jitter | 20% | `max(0, 100 − 2 × jitter)`, or 100 when unavailable |
| Consistency | 10% | `max(0, 100 − 100 × jitter / 50)` with the default 50 ms threshold |

Labels start at **90** for Excellent, **75** for Good, **60** for Fair and **40** for Poor. Lower scores are Critical.

Stability is a separate check. All three default conditions must hold.

1. At least 95% of packets succeeded.
2. Consistency is at least 60 **or** measured jitter is at most 100 ms.
3. The longest failure streak does not exceed the greater of two packets and 10% of the total.

For example, one lost packet in ten rules out stability even when the nine replies were fast enough to earn a high quality score.

## Fail a CI check on packet loss

Use a fresh directory so an old report cannot pass the check. This POSIX shell example requires Pingu on PATH and `jq`. It checks loopback by default. Change `PING_HOST` to a target that should answer ICMP from the runner.

```sh
(
  set -eu
  work=$(mktemp -d)
  cd "$work"
  pingu --count 5 --export "${PING_HOST:-127.0.0.1}"
  set -- pingu-*.json
  test "$#" -eq 1 && test -f "$1" || exit 1
  jq -e '.summary.totalPackets == 5 and .analysis.packetLoss == 0' "$1"
  printf 'Report saved in %s\n' "$work"
)
```

A missing report, an incomplete count or nonzero loss fails this check. Adjust the expression for your environment. The temporary directory remains available for artifact collection.

[CLI guide](cli.md) · [Analyzer source](../src/analyzer.ts) · [Development](development.md)
