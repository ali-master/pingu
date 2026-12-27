import type { PingEntry } from "./types/entry";
import type { PingAnalysisOptions } from "./types/options";
import type { PingAnalysisResult } from "./types/analysis-result";
import { calculateTimeStatistics } from "./helpers/calculate-time-statistics";
import { categorizeErrors } from "./helpers/errors";
import { analyzeStreaks } from "./helpers/streaks";
import { calculateJitter } from "./helpers/jitter";
import { calculateConsistency } from "./helpers/consistency";
import { createTimeDistribution } from "./helpers/time-distribution";
import { calculateNetworkQuality, getNetworkQualityText } from "./helpers/network-quality";
import { generateRecommendation } from "./helpers/recommendations";
import { formatTimeHuman } from "./helpers/format-time";
import { parsePingOutput } from "./helpers/parse-output";

export function analyzePingResult(
  output: string,
  options?: PingAnalysisOptions,
): PingAnalysisResult {
  return analyzeEntries(parsePingOutput(output), options);
}

export function analyzeEntries(
  entries: PingEntry[],
  options: PingAnalysisOptions = {},
): PingAnalysisResult {
  const { jitterThreshold = 50, stabilityThreshold = 95 } = options;
  const responseTimes: number[] = [];
  const sequenceNumbers: number[] = [];
  for (const entry of entries) {
    if (entry.isSuccess && entry.responseTime !== null) responseTimes.push(entry.responseTime);
    if (entry.sequenceNumber !== null) sequenceNumbers.push(entry.sequenceNumber);
  }

  // Calculate basic metrics
  const totalPackets = entries.length;
  const successfulPackets = responseTimes.length;
  const failedPackets = totalPackets - successfulPackets;

  // Response time statistics
  const timeStats = calculateTimeStatistics(responseTimes);

  // Error categorization
  const errorStats = categorizeErrors(entries);

  // Streak analysis
  const streakStats = analyzeStreaks(entries);

  // Advanced metrics
  const jitter = calculateJitter(responseTimes);
  const consistency = successfulPackets ? calculateConsistency(jitter, jitterThreshold) : 0;
  const timeDistribution = createTimeDistribution(responseTimes);

  // Calculate specific rates
  const successRate = totalPackets > 0 ? (successfulPackets / totalPackets) * 100 : 0;
  const failureRate = totalPackets > 0 ? (failedPackets / totalPackets) * 100 : 0;
  const timeoutRate = totalPackets > 0 ? (errorStats.timeouts / totalPackets) * 100 : 0;
  const unreachableRate = totalPackets > 0 ? (errorStats.unreachable / totalPackets) * 100 : 0;

  // Performance scoring
  const networkQualityScore =
    successfulPackets === 0
      ? 0
      : calculateNetworkQuality(successRate, timeStats.avg, jitter, consistency);

  const networkQualityText = getNetworkQualityText(networkQualityScore);

  // Improved stability calculation considering multiple factors
  const isStable =
    successRate >= stabilityThreshold &&
    (consistency >= 60 || (jitter !== null && jitter <= 100)) && // Reasonable consistency OR low jitter
    streakStats.longestFailure <= Math.max(2, totalPackets * 0.1); // Failure streaks are short

  const recommendedAction = generateRecommendation(networkQualityScore, isStable, errorStats);

  return {
    totalPackets,
    successfulPackets,
    failedPackets,
    minSuccessTime: timeStats.min,
    minSuccessTimeHuman: formatTimeHuman(timeStats.min),
    maxSuccessTime: timeStats.max,
    maxSuccessTimeHuman: formatTimeHuman(timeStats.max),
    avgSuccessTime: timeStats.avg,
    medianSuccessTime: timeStats.median,
    responseTimeStdDev: timeStats.stdDev,
    successRate,
    failureRate,
    timeoutRate,
    unreachableRate,
    packetLoss: failureRate,
    jitter,
    consistency,
    longestSuccessStreak: streakStats.longestSuccess,
    longestFailureStreak: streakStats.longestFailure,
    currentStreak: streakStats.current,
    timeouts: errorStats.timeouts,
    unreachableHosts: errorStats.unreachable,
    otherErrors: errorStats.other,
    responseTimes: Object.freeze(responseTimes),
    sequenceNumbers: Object.freeze(sequenceNumbers),
    timeDistribution,
    networkQualityScore,
    networkQualityText,
    isStable,
    recommendedAction,
  };
}
