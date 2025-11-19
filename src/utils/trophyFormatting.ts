/**
 * Trophy Number Formatting Utility
 * Formats trophy counts with abbreviated notation (1k, 1B, etc.)
 */

export function formatTrophyCount(count: number): string {
  if (count >= 1000000000) {
    return `${(count / 1000000000).toFixed(1)}B`;
  }
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return count.toString();
}

export function formatTrophyCountNoDecimal(count: number): string {
  if (count >= 1000000000) {
    return `${Math.round(count / 1000000000)}B`;
  }
  if (count >= 1000000) {
    return `${Math.round(count / 1000000)}M`;
  }
  if (count >= 1000) {
    return `${Math.round(count / 1000)}k`;
  }
  return count.toString();
}

