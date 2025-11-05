/**
 * Service Disclaimer
 * Minimal AS IS disclaimer for aggregator platform
 * No data storage - all data processed by partner providers
 */

export const SERVICE_DISCLAIMER = `
SERVICE PROVIDED "AS IS"

This platform is an aggregating index connecting wallet holders to partner providers.
We do not store, collect, or process any user data.

All data processing occurs between you and the partner providers you connect to.
Each partner provider has its own terms, privacy policy, and data practices.

USE AT YOUR OWN RISK. NO WARRANTIES PROVIDED.
`;

export const CRYPTO_RISK_WARNING = `
CRYPTOCURRENCY RISKS - PLEASE READ CAREFULLY

This platform involves cryptocurrencies and blockchain technology. By using this service, you acknowledge and understand the following risks:

1. VOLATILITY RISK
   • Cryptocurrency prices are highly volatile and can fluctuate dramatically
   • You may lose all or a substantial portion of your investment
   • Past performance does not guarantee future results

2. REGULATORY RISK
   • Cryptocurrency regulations vary by jurisdiction and may change
   • Regulatory actions could affect the value or availability of cryptocurrencies
   • You are responsible for complying with local laws and regulations

3. TECHNICAL RISK
   • Blockchain networks may experience delays, congestion, or failures
   • Smart contracts may contain bugs or vulnerabilities
   • Private keys lost or stolen cannot be recovered
   • Transactions are irreversible once confirmed on the blockchain

4. SECURITY RISK
   • Cryptocurrency wallets and exchanges are targets for hackers
   • You are solely responsible for securing your private keys and seed phrases
   • We do not custody your assets - you maintain full control and responsibility
   • Phishing, social engineering, and other attacks are common

5. LIQUIDITY RISK
   • Some cryptocurrencies may have limited liquidity
   • You may not be able to buy or sell at desired prices
   • Market conditions can change rapidly

6. THIRD-PARTY RISK
   • This platform aggregates connections to third-party services
   • We do not control partner providers, exchanges, or DEXs
   • Each partner has its own terms, security practices, and risks
   • You use third-party services at your own risk

7. NO GUARANTEES
   • Cryptocurrencies are not insured by any government or institution
   • We provide no warranties, guarantees, or assurances
   • All transactions and investments are at your own risk
   • We are not responsible for losses or damages

8. NOT FINANCIAL ADVICE
   • This platform does not provide financial, investment, or tax advice
   • Consult qualified professionals before making financial decisions
   • Do not invest more than you can afford to lose

ACKNOWLEDGMENT

By using this platform, you acknowledge that:
• You understand these risks
• You are solely responsible for your cryptocurrency activities
• You will not hold us liable for any losses or damages
• You comply with all applicable laws in your jurisdiction

This platform aims to legitimize the cryptocurrency industry through transparent aggregation and indexing of internet services.
`;

export const PARTNER_PROVIDER_NOTICE = `
PARTNER PROVIDER DATA PROCESSING

This platform connects you to partner providers (OAuth providers, exchanges, DEXs, cloud services, etc.).

IMPORTANT:
• All data processing occurs between you and the partner provider
• We do not store, collect, or process your data
• Each partner provider has its own:
  - Terms of Service
  - Privacy Policy
  - Data practices and security measures
• You must review and accept each provider's terms when connecting
• We comply with OAuth 2.0 and industry standards
• Signal verification and cloud services verify location/identity as required by providers

VERIFICATION SERVICES:
• Signal: Used for location/identity verification (processed by partner providers)
• Cloud Services: Used for verification and infrastructure (data remains with cloud provider)

We function as an aggregating index only - facilitating connections without data storage.
`;

export const DISCLAIMER_FULL = {
  service: SERVICE_DISCLAIMER,
  cryptoRisks: CRYPTO_RISK_WARNING,
  partnerProviders: PARTNER_PROVIDER_NOTICE,
};

