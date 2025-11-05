/**
 * Privacy-first transaction context capture
 * Only captures referrer domain at transaction time (no cookies)
 * Data is stored in on-chain transaction metadata for aggregation
 */

export interface TransactionContext {
  referrerDomain?: string; // Only captured at transaction time
  walletType: string;
  chain: string;
  timestamp: string;
}

export class TransactionContextCapture {
  /**
   * Capture transaction context (no cookies, no persistent tracking)
   * Only reads browser API at transaction time
   */
  static captureContext(
    walletType: string,
    chain: string
  ): TransactionContext {
    let referrerDomain: string | undefined;

    // Only capture if we're in a browser context
    if (typeof window !== 'undefined') {
      try {
        // Capture referrer at transaction time (not stored in cookies)
        if (document.referrer) {
          const referrerUrl = new URL(document.referrer);
          referrerDomain = referrerUrl.hostname;
        } else if (window.location.hostname) {
          // Fallback to current domain (for extension usage)
          referrerDomain = window.location.hostname;
        }
      } catch (e) {
        // Privacy-first: Fail silently if we can't capture
        console.log('Could not capture referrer domain');
      }
    }

    return {
      referrerDomain,
      walletType,
      chain,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Format context for on-chain metadata
   * Only includes aggregated-friendly data
   */
  static formatForOnChainMetadata(context: TransactionContext): Record<string, any> {
    return {
      walletType: context.walletType,
      chain: context.chain,
      // Only include domain if available (for aggregation, not personal tracking)
      ...(context.referrerDomain && { sourceDomain: context.referrerDomain }),
      timestamp: context.timestamp,
    };
  }
}

