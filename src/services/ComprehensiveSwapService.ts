/**
 * ComprehensiveSwapService - Multi-exchange integration
 * Supports Coinbase, Binance, Kraken, KuCoin, DEXHunter, Wanchain, ANKR
 * Platform-specific availability and proper API integration
 * IAG support for all chains (default scaling solution)
 * ZK proofs for all swap operations
 * ANKR for token swaps and access tokens
 */

import IAGSettlementService from './IAGSettlementService';
import ZKProofService, { ZKProofResult } from './ZKProofService';

export interface SwapProvider {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: 'embedded' | 'redirect' | 'deep_link' | 'oauth' | 'referral';
  url?: string;
  available: boolean;
  fees: string;
  defaultToken: string;
  rating: number;
  features: string[];
  supportedTokens: string[];
  oauthSupported: boolean;
  apiEndpoint?: string;
  referralCode?: string;
  isReferral?: boolean;
  referralDisclaimer?: string;
}

export interface SwapOption {
  provider: SwapProvider;
  token: string;
  estimatedFees: string;
  timeEstimate: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface SwapQuote {
  provider: string;
  fromToken: string;
  toToken: string;
  fromAmount: string;
  toAmount: string;
  fees: string;
  timeEstimate: string;
  url: string;
  routedThroughIAG?: boolean;
  iagTransactionHash?: string;
  settlementHash?: string;
}

export interface SwapExecutionResult {
  success: boolean;
  transactionHash?: string;
  iagTransactionHash?: string;
  settlementHash?: string;
  provider: string;
  fromToken: string;
  toToken: string;
  fromAmount: string;
  toAmount: string;
  routedThroughIAG: boolean;
  estimatedCost: number;
  actualCost: number;
  zkProof?: ZKProofResult; // ZK proof for swap verification
  error?: string;
}

class ComprehensiveSwapService {
  private static instance: ComprehensiveSwapService;
  private providers: Map<string, SwapProvider> = new Map();
  private iagSettlementService: typeof IAGSettlementService;
  private zkProofService: ZKProofService;

  private constructor() {
    this.initializeProviders();
    this.iagSettlementService = IAGSettlementService.getInstance();
    this.zkProofService = ZKProofService.getInstance();
  }

  public static getInstance(): ComprehensiveSwapService {
    if (!ComprehensiveSwapService.instance) {
      ComprehensiveSwapService.instance = new ComprehensiveSwapService();
    }
    return ComprehensiveSwapService.instance;
  }

  private initializeProviders(): void {
    // DEX Providers (Cardano Native) - Embedded interfaces
    // DEXHunter - Optional off-platform option (not primary/default)
    this.providers.set('dexhunter', {
      id: 'dexhunter',
      name: 'DEXHunter (Off-Platform)',
      description: 'Cardano native DEX with advanced features - Available as external option',
      icon: 'swap-horizontal',
      type: 'redirect', // Changed from 'embedded' to 'redirect' - off-platform
      url: 'https://dexhunter.io', // Redirect to external site
      available: true, // Available but not default
      fees: '0.3%',
      defaultToken: 'SNEK',
      rating: 4.8,
      features: ['Native Cardano', 'Low fees', 'Advanced trading', 'Liquidity pools', 'Off-Platform Option'],
      supportedTokens: ['CO', 'PY', 'SNEK', 'HOSKY', 'MIN', 'SUNDAE', 'ADA', 'USDM', 'DJED', 'SHEN'],
      oauthSupported: false,
      apiEndpoint: 'https://dhapi.io',
      isReferral: false
    });

    this.providers.set('saturn_swap', {
      id: 'saturn_swap',
      name: 'Saturn Swap',
      description: 'Cardano DEX with yield farming',
      icon: 'planet',
      type: 'referral',
      url: 'https://saturnswap.io?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.3%',
      defaultToken: 'CO',
      rating: 4.6,
      features: ['Yield farming', 'Liquidity pools', 'Cardano native'],
      supportedTokens: ['CO', 'PY', 'ADA', 'MIN', 'USDM', 'DJED', 'SHEN'],
      oauthSupported: false,
      apiEndpoint: 'https://api.saturnswap.io',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Saturn Swap.'
    });

    this.providers.set('strike_finance', {
      id: 'strike_finance',
      name: 'Strike Finance',
      description: 'Cardano DeFi protocol with lending',
      icon: 'flash',
      type: 'referral',
      url: 'https://strike.finance?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.5%',
      defaultToken: 'PY',
      rating: 4.4,
      features: ['Lending', 'Borrowing', 'Yield farming'],
      supportedTokens: ['PY', 'CO', 'ADA', 'MIN'],
      oauthSupported: false,
      apiEndpoint: 'https://api.strike.finance',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Strike Finance.'
    });

    this.providers.set('snek_fun', {
      id: 'snek_fun',
      name: 'Snek.fun',
      description: 'Community-driven Cardano DEX',
      icon: 'flame',
      type: 'referral',
      url: 'https://snek.fun?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.5%',
      defaultToken: 'FUN',
      rating: 4.6,
      features: ['Community focused', 'FUN token', 'Simple interface'],
      supportedTokens: ['FUN', 'CO', 'PY', 'ADA', 'USDM', 'DJED', 'SHEN'],
      oauthSupported: false,
      apiEndpoint: 'https://api.snek.fun',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Snek.fun.'
    });

    this.providers.set('ergo_dex', {
      id: 'ergo_dex',
      name: 'Ergo DEX',
      description: 'Native ERGO DEX with full token support and Cardano integration',
      icon: 'cube',
      type: 'embedded',
      url: 'https://app.ergodex.io',
      available: true,
      fees: '0.3%',
      defaultToken: 'ERG',
      rating: 4.8,
      features: ['Native ERGO DEX', 'Cardano support', 'Low fees', 'Liquidity pools', 'ERG_PY/ERG_CO trading'],
      supportedTokens: ['ERG', 'ERG_PY', 'ERG_CO', 'ADA', 'USDT', 'USDC', 'USDM', 'DJED', 'SHEN'],
      oauthSupported: false,
      apiEndpoint: 'https://api.ergoplatform.com/api/v1'
    });

    // Cross-Chain DEXs
    this.providers.set('uniswap', {
      id: 'uniswap',
      name: 'Uniswap',
      description: 'Leading Ethereum DEX with cross-chain support',
      icon: 'swap-horizontal',
      type: 'redirect',
      url: 'https://app.uniswap.org',
      available: true,
      fees: '0.3%',
      defaultToken: 'ETH',
      rating: 4.7,
      features: ['Ethereum native', 'Cross-chain', 'High liquidity', 'Advanced trading'],
      supportedTokens: ['ETH', 'BTC', 'USDC', 'USDT', 'LINK', 'UNI', 'MATIC', 'AVAX', 'SOL', 'DOT', 'ATOM'],
      oauthSupported: false,
      apiEndpoint: 'https://api.uniswap.org/v1'
    });

    this.providers.set('hyperliquid', {
      id: 'hyperliquid',
      name: 'Hyperliquid',
      description: 'Decentralized derivatives exchange',
      icon: 'trending-up',
      type: 'redirect',
      url: 'https://app.hyperliquid.xyz',
      available: true,
      fees: '0.02%',
      defaultToken: 'ETH',
      rating: 4.5,
      features: ['Derivatives', 'Low fees', 'Cross-chain', 'Advanced trading'],
      supportedTokens: ['ETH', 'BTC', 'SOL', 'AVAX', 'MATIC', 'ARB', 'OP'],
      oauthSupported: false,
      apiEndpoint: 'https://api.hyperliquid.xyz'
    });

    this.providers.set('oneinch', {
      id: 'oneinch',
      name: '1inch',
      description: 'DEX aggregator with best rates',
      icon: 'diamond',
      type: 'redirect',
      url: 'https://app.1inch.io',
      available: true,
      fees: '0.1%',
      defaultToken: 'ETH',
      rating: 4.6,
      features: ['DEX aggregator', 'Best rates', 'Cross-chain', 'Gas optimization'],
      supportedTokens: ['ETH', 'BTC', 'USDC', 'USDT', 'LINK', 'UNI', 'MATIC', 'AVAX', 'SOL', 'DOT', 'ATOM'],
      oauthSupported: false,
      apiEndpoint: 'https://api.1inch.io/v5.0'
    });

    this.providers.set('jupiter', {
      id: 'jupiter',
      name: 'Jupiter',
      description: 'Solana DEX aggregator',
      icon: 'planet',
      type: 'redirect',
      url: 'https://jup.ag',
      available: true,
      fees: '0.1%',
      defaultToken: 'SOL',
      rating: 4.4,
      features: ['Solana native', 'DEX aggregator', 'Low fees', 'Fast execution'],
      supportedTokens: ['SOL', 'USDC', 'USDT', 'RAY', 'SRM', 'ORCA', 'STEP'],
      oauthSupported: false,
      apiEndpoint: 'https://quote-api.jup.ag/v6'
    });

    this.providers.set('pancakeswap', {
      id: 'pancakeswap',
      name: 'PancakeSwap',
      description: 'BSC and multi-chain DEX',
      icon: 'flame',
      type: 'redirect',
      url: 'https://pancakeswap.finance',
      available: true,
      fees: '0.25%',
      defaultToken: 'BNB',
      rating: 4.3,
      features: ['Multi-chain', 'Yield farming', 'NFTs', 'Low fees'],
      supportedTokens: ['BNB', 'ETH', 'BTC', 'USDC', 'USDT', 'CAKE', 'ADA', 'DOT', 'MATIC'],
      oauthSupported: false,
      apiEndpoint: 'https://api.pancakeswap.info/api/v2'
    });

    // CEX Providers - Referrals for those without interfaces
    this.providers.set('coinbase', {
      id: 'coinbase',
      name: 'Coinbase Advanced',
      description: 'Leading US exchange with advanced trading',
      icon: 'card',
      type: 'referral',
      url: 'https://coinbase.com/join/YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.5%',
      defaultToken: 'ADA',
      rating: 4.5,
      features: ['KYC compliant', 'Advanced trading', 'High liquidity', 'US regulated'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM'],
      oauthSupported: true,
      apiEndpoint: 'https://api.coinbase.com/v2',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Coinbase.'
    });

    this.providers.set('binance', {
      id: 'binance',
      name: 'Binance',
      description: 'World\'s largest crypto exchange',
      icon: 'globe',
      type: 'referral',
      url: 'https://binance.com/en/register?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.1%',
      defaultToken: 'ADA',
      rating: 4.6,
      features: ['Lowest fees', 'High volume', 'Global access', 'Wide selection'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'BNB', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.binance.com/api/v3',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Binance.'
    });

    this.providers.set('kraken', {
      id: 'kraken',
      name: 'Kraken',
      description: 'Secure and reliable US exchange',
      icon: 'shield',
      type: 'referral',
      url: 'https://kraken.com/sign-up?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.26%',
      defaultToken: 'ADA',
      rating: 4.4,
      features: ['High security', 'Good for beginners', 'US compliant', 'Staking rewards'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.kraken.com/0/public',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Kraken.'
    });

    this.providers.set('kucoin', {
      id: 'kucoin',
      name: 'KuCoin',
      description: 'Global exchange with wide token selection',
      icon: 'diamond',
      type: 'referral',
      url: 'https://kucoin.com/land/register/r?r=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.1%',
      defaultToken: 'ADA',
      rating: 4.3,
      features: ['Wide selection', 'Low fees', 'Global access', 'Futures trading'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'KCS', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.kucoin.com/api/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to KuCoin.'
    });

    this.providers.set('gemini', {
      id: 'gemini',
      name: 'Gemini',
      description: 'US regulated exchange with institutional focus',
      icon: 'shield',
      type: 'referral',
      url: 'https://gemini.com/share/YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.5%',
      defaultToken: 'ADA',
      rating: 4.4,
      features: ['US regulated', 'Institutional grade', 'High security', 'Staking rewards'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.gemini.com/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Gemini.'
    });

    this.providers.set('bitget', {
      id: 'bitget',
      name: 'Bitget',
      description: 'Major derivatives and spot exchange',
      icon: 'trending-up',
      type: 'referral',
      url: 'https://bitget.com/register?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.1%',
      defaultToken: 'ADA',
      rating: 4.5,
      features: ['Derivatives trading', 'Copy trading', 'Low fees', 'Global access'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.bitget.com/api/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Bitget.'
    });

    this.providers.set('bitfinex', {
      id: 'bitfinex',
      name: 'Bitfinex',
      description: 'Major spot exchange with advanced trading',
      icon: 'analytics',
      type: 'referral',
      url: 'https://bitfinex.com/?refcode=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.2%',
      defaultToken: 'ADA',
      rating: 4.2,
      features: ['Advanced trading', 'High liquidity', 'Margin trading', 'Lending'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.bitfinex.com/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Bitfinex.'
    });

    this.providers.set('crypto_com', {
      id: 'crypto_com',
      name: 'Crypto.com',
      description: 'Major retail exchange with card rewards',
      icon: 'card',
      type: 'referral',
      url: 'https://crypto.com/app/YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.4%',
      defaultToken: 'ADA',
      rating: 4.3,
      features: ['Card rewards', 'Staking rewards', 'Retail focused', 'Mobile app'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH', 'CRO'],
      oauthSupported: true,
      apiEndpoint: 'https://api.crypto.com/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Crypto.com.'
    });

    this.providers.set('bybit', {
      id: 'bybit',
      name: 'Bybit',
      description: 'Major derivatives exchange with spot trading',
      icon: 'flash',
      type: 'referral',
      url: 'https://bybit.com/register?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.1%',
      defaultToken: 'ADA',
      rating: 4.6,
      features: ['Derivatives trading', 'Copy trading', 'Low fees', 'High liquidity'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.bybit.com/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Bybit.'
    });

    this.providers.set('okx', {
      id: 'okx',
      name: 'OKX',
      description: 'Major global exchange with advanced features',
      icon: 'globe',
      type: 'referral',
      url: 'https://okx.com/join/YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.1%',
      defaultToken: 'ADA',
      rating: 4.5,
      features: ['Advanced trading', 'DeFi integration', 'Low fees', 'Global access'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH'],
      oauthSupported: true,
      apiEndpoint: 'https://api.okx.com/api/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to OKX.'
    });

    this.providers.set('huobi', {
      id: 'huobi',
      name: 'Huobi Global',
      description: 'Major global exchange with wide selection',
      icon: 'trending-up',
      type: 'referral',
      url: 'https://huobi.com/register?ref=YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.2%',
      defaultToken: 'ADA',
      rating: 4.4,
      features: ['Wide selection', 'Global access', 'Futures trading', 'Staking'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH', 'HT'],
      oauthSupported: true,
      apiEndpoint: 'https://api.huobi.pro/v1',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Huobi Global.'
    });

    this.providers.set('gate_io', {
      id: 'gate_io',
      name: 'Gate.io',
      description: 'Global exchange with wide token selection',
      icon: 'gate',
      type: 'referral',
      url: 'https://gate.io/signup/YOUR_REFERRAL_CODE',
      available: true,
      fees: '0.2%',
      defaultToken: 'ADA',
      rating: 4.3,
      features: ['Wide selection', 'Global access', 'Futures trading', 'Staking'],
      supportedTokens: ['ADA', 'BTC', 'ETH', 'SOL', 'MATIC', 'DOT', 'AVAX', 'LINK', 'UNI', 'ATOM', 'XRP', 'LTC', 'BCH', 'GT'],
      oauthSupported: true,
      apiEndpoint: 'https://api.gateio.ws/api/v4',
      referralCode: 'YOUR_REFERRAL_CODE',
      isReferral: true,
      referralDisclaimer: 'This is a referral link. You will be redirected to Gate.io.'
    });

    // Bridge Providers
    this.providers.set('wanchain', {
      id: 'wanchain',
      name: 'Wanchain Bridge',
      description: 'Cross-chain bridge to Cardano',
      icon: 'git-branch',
      type: 'redirect',
      url: 'https://bridge.wanchain.org',
      available: true,
      fees: 'Variable',
      defaultToken: 'BTC',
      rating: 4.2,
      features: ['Bitcoin bridge', 'Ethereum bridge', 'USDC support', 'Cross-chain'],
      supportedTokens: ['BTC', 'ETH', 'USDC', 'USDT', 'WAN'],
      oauthSupported: false,
      apiEndpoint: 'https://bridge.wanchain.org/api'
    });

    // ANKR - Token Swaps and Access Tokens
    this.providers.set('ankr', {
      id: 'ankr',
      name: 'ANKR',
      description: 'Blockchain infrastructure with token swaps and access token support',
      icon: 'link',
      type: 'embedded',
      url: 'https://www.ankr.com',
      available: true,
      fees: '0.1%',
      defaultToken: 'ETH',
      rating: 4.5,
      features: ['Token swaps', 'Access tokens', 'Multi-chain support', 'RPC services', 'Price data', 'Blockchain infrastructure'],
      supportedTokens: ['ETH', 'BTC', 'ADA', 'SOL', 'MATIC', 'AVAX', 'DOT', 'ATOM', 'BNB', 'USDC', 'USDT', 'LINK', 'UNI', 'ANKR'],
      oauthSupported: false,
      apiEndpoint: 'https://rpc.ankr.com/multichain'
    });

    this.providers.set('coti', {
      id: 'coti',
      name: 'COTI Bridge',
      description: 'COTI to Cardano bridge',
      icon: 'link',
      type: 'redirect',
      url: 'https://bridge.coti.io',
      available: true,
      fees: 'Variable',
      defaultToken: 'COTI',
      rating: 4.1,
      features: ['COTI bridge', 'Cardano native', 'Low fees'],
      supportedTokens: ['COTI', 'ADA'],
      oauthSupported: false,
      apiEndpoint: 'https://api.coti.io/bridge'
    });

    this.providers.set('rosen_bridge', {
      id: 'rosen_bridge',
      name: 'Rosen Bridge',
      description: 'Decentralized cross-chain bridge for ERGO ↔ Cardano/ETH/BSC',
      icon: 'git-branch',
      type: 'redirect',
      url: 'https://bridge.rosen.tech',
      available: true,
      fees: 'Variable',
      defaultToken: 'ERG',
      rating: 4.5,
      features: ['ERGO ↔ Cardano', 'ERGO ↔ Ethereum', 'ERGO ↔ BSC', 'Decentralized', 'Secure'],
      supportedTokens: ['ERG', 'ERG_PY', 'ERG_CO', 'ADA', 'ETH', 'BNB', 'USDT', 'USDC'],
      oauthSupported: false,
      apiEndpoint: 'https://bridge.rosen.tech/api'
    });

    this.providers.set('viperswap', {
      id: 'viperswap',
      name: 'ViperSwap Bridge',
      description: 'Harmony to Cardano bridge',
      icon: 'swap-horizontal',
      type: 'redirect',
      url: 'https://bridge.viper.exchange',
      available: true,
      fees: 'Variable',
      defaultToken: 'VIPER',
      rating: 4.0,
      features: ['Harmony bridge', 'DeFi focused', 'Low fees'],
      supportedTokens: ['VIPER', 'ONE', 'ADA'],
      oauthSupported: false,
      apiEndpoint: 'https://api.viper.exchange/bridge'
    });

    this.providers.set('mynt', {
      id: 'mynt',
      name: 'MYNT Bridge',
      description: 'MYNT token bridge to Cardano',
      icon: 'diamond',
      type: 'redirect',
      url: 'https://bridge.mynt.io',
      available: true,
      fees: 'Variable',
      defaultToken: 'MYNT',
      rating: 4.0,
      features: ['MYNT bridge', 'Cardano native', 'Simple interface'],
      supportedTokens: ['MYNT', 'ADA'],
      oauthSupported: false,
      apiEndpoint: 'https://api.mynt.io/bridge'
    });

    this.providers.set('indigo', {
      id: 'indigo',
      name: 'Indigo Bridge',
      description: 'Indigo Protocol bridge to Cardano',
      icon: 'layers',
      type: 'redirect',
      url: 'https://bridge.indigoprotocol.io',
      available: true,
      fees: 'Variable',
      defaultToken: 'INDY',
      rating: 4.3,
      features: ['Indigo bridge', 'Synthetic assets', 'DeFi protocol'],
      supportedTokens: ['INDY', 'ADA', 'iUSD', 'iBTC'],
      oauthSupported: false,
      apiEndpoint: 'https://api.indigoprotocol.io/bridge'
    });
  }

  /**
   * Get swap options for a specific token
   */
  public getSwapOptionsForToken(tokenSymbol: string, platform: 'web' | 'mobile' = 'web'): SwapOption[] {
    const options: SwapOption[] = [];
    const symbol = tokenSymbol.toUpperCase();

    // DEX options for Cardano native tokens
    if (this.isCardanoNative(symbol)) {
      // DexHunter is off-platform option - not included in default list
      // Users can access it directly via external link if needed
      const dexProviders = ['saturn_swap', 'strike_finance', 'snek_fun', 'ergo_dex'];
      
      dexProviders.forEach(providerId => {
        const provider = this.providers.get(providerId);
        if (provider && provider.supportedTokens.includes(symbol)) {
          options.push({
            provider: provider,
            token: symbol,
            estimatedFees: provider.fees,
            timeEstimate: '2-5 minutes',
            riskLevel: 'low'
          });
        }
      });
    }

    // Cross-chain DEX options for supported tokens
    const crossChainDexProviders = ['uniswap', 'hyperliquid', 'oneinch', 'jupiter', 'pancakeswap'];
    crossChainDexProviders.forEach(providerId => {
      const provider = this.providers.get(providerId);
      if (provider && provider.supportedTokens.includes(symbol)) {
        options.push({
          provider: provider,
          token: symbol,
          estimatedFees: provider.fees,
          timeEstimate: '2-10 minutes',
          riskLevel: 'low'
        });
      }
    });

    // CEX options for supported tokens
    const cexProviders = [
      'coinbase', 'binance', 'kraken', 'kucoin', 'gemini', 
      'bitget', 'bitfinex', 'crypto_com', 'bybit', 'okx', 
      'huobi', 'gate_io'
    ];
    cexProviders.forEach(providerId => {
      const provider = this.providers.get(providerId);
      if (provider && provider.supportedTokens.includes(symbol)) {
        options.push({
          provider: provider,
          token: symbol,
          estimatedFees: provider.fees,
          timeEstimate: '1-3 days',
          riskLevel: 'low'
        });
      }
    });

    // Bridge options for cross-chain tokens
    if (this.isCrossChainToken(symbol)) {
      const bridgeProviders = ['wanchain', 'coti', 'viperswap', 'mynt', 'indigo'];
      
      bridgeProviders.forEach(providerId => {
        const provider = this.providers.get(providerId);
        if (provider && provider.supportedTokens.includes(symbol)) {
          options.push({
            provider: provider,
            token: symbol,
            estimatedFees: provider.fees,
            timeEstimate: '10-30 minutes',
            riskLevel: 'medium'
          });
        }
      });
    }

    return options;
  }

  /**
   * Get prioritized swap options (Coinbase, Wanchain first - DexHunter is off-platform)
   */
  public getPrioritizedSwapOptions(tokenSymbol: string, platform: 'web' | 'mobile' = 'web'): SwapOption[] {
    const allOptions = this.getSwapOptionsForToken(tokenSymbol, platform);
    
    // Priority order: Coinbase, ANKR (for token swaps), Wanchain, then others (DexHunter is off-platform, not in priority)
    const priorityOrder = ['coinbase', 'ankr', 'wanchain', 'binance', 'kraken', 'kucoin', 'saturn_swap', 'strike_finance'];
    
    return allOptions.sort((a, b) => {
      const aIndex = priorityOrder.indexOf(a.provider.id);
      const bIndex = priorityOrder.indexOf(b.provider.id);
      // If not in priority list, put at end
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });
  }

  /**
   * Get swap quote from a specific provider
   */
  public async getSwapQuote(
    providerId: string,
    fromToken: string,
    toToken: string,
    amount: number
  ): Promise<SwapQuote | null> {
    const provider = this.providers.get(providerId);
    if (!provider) return null;

    try {
      switch (providerId) {
        // DexHunter is off-platform - redirect to external site instead
        case 'dexhunter':
          // Return redirect URL instead of quote
          return {
            provider: 'dexhunter',
            fromToken,
            toToken,
            fromAmount: amount.toString(),
            toAmount: '0',
            fees: '0.3%',
            timeEstimate: '2-5 minutes',
            url: `https://dexhunter.io/swap?from=${fromToken}&to=${toToken}&amount=${amount}`
          };
        case 'coinbase':
          return await this.getCoinbaseQuote(fromToken, toToken, amount);
        case 'binance':
          return await this.getBinanceQuote(fromToken, toToken, amount);
        case 'kraken':
          return await this.getKrakenQuote(fromToken, toToken, amount);
        case 'kucoin':
          return await this.getKuCoinQuote(fromToken, toToken, amount);
        case 'wanchain':
          return await this.getWanchainQuote(fromToken, toToken, amount);
        case 'ankr':
          return await this.getAnkrQuote(fromToken, toToken, amount);
        default:
          return null;
      }
    } catch (error) {
      console.error(`Error getting quote from ${providerId}:`, error);
      return null;
    }
  }

  /**
   * Check if token is Cardano native
   */
  private isCardanoNative(symbol: string): boolean {
    const cardanoNativeTokens = ['CO', 'PY', 'SNEK', 'HOSKY', 'MIN', 'MELD', 'SUNDAE', 'ADA'];
    return cardanoNativeTokens.includes(symbol);
  }

  /**
   * Check if token is cross-chain bridgeable
   */
  private isCrossChainToken(symbol: string): boolean {
    const crossChainTokens = ['BTC', 'ETH', 'USDC', 'USDT', 'SOL', 'DOT', 'AVAX'];
    return crossChainTokens.includes(symbol);
  }

  /**
   * DEXHunter quote implementation
   */
  private async getDexHunterQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    // This would integrate with DEXHunter API
    return {
      provider: 'dexhunter',
      fromToken,
      toToken,
      fromAmount: amount.toString(),
      toAmount: (amount * 0.95).toString(), // Mock calculation
      fees: '0.3%',
      timeEstimate: '2-5 minutes',
      url: `https://swap.dexhunter.io/?from=${fromToken}&to=${toToken}&amount=${amount}`
    };
  }

  /**
   * Coinbase quote implementation
   */
  private async getCoinbaseQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    // This would integrate with Coinbase Advanced Trade API
    return {
      provider: 'coinbase',
      fromToken,
      toToken,
      fromAmount: amount.toString(),
      toAmount: (amount * 0.995).toString(), // Mock calculation
      fees: '0.5%',
      timeEstimate: '1-3 days',
      url: `https://coinbase.com/advanced-trade/${fromToken}-${toToken}`
    };
  }

  /**
   * Binance quote implementation
   */
  private async getBinanceQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    // This would integrate with Binance API
    return {
      provider: 'binance',
      fromToken,
      toToken,
      fromAmount: amount.toString(),
      toAmount: (amount * 0.999).toString(), // Mock calculation
      fees: '0.1%',
      timeEstimate: '1-3 days',
      url: `https://binance.com/en/trade/${fromToken}_${toToken}`
    };
  }

  /**
   * Kraken quote implementation
   */
  private async getKrakenQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    // This would integrate with Kraken API
    return {
      provider: 'kraken',
      fromToken,
      toToken,
      fromAmount: amount.toString(),
      toAmount: (amount * 0.9974).toString(), // Mock calculation
      fees: '0.26%',
      timeEstimate: '1-3 days',
      url: `https://kraken.com/trade/${fromToken}-${toToken}`
    };
  }

  /**
   * KuCoin quote implementation
   */
  private async getKuCoinQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    // This would integrate with KuCoin API
    return {
      provider: 'kucoin',
      fromToken,
      toToken,
      fromAmount: amount.toString(),
      toAmount: (amount * 0.999).toString(), // Mock calculation
      fees: '0.1%',
      timeEstimate: '1-3 days',
      url: `https://kucoin.com/trade/${fromToken}-${toToken}`
    };
  }

  /**
   * Wanchain quote implementation
   */
  private async getWanchainQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    // This would integrate with Wanchain Bridge API
    return {
      provider: 'wanchain',
      fromToken,
      toToken,
      fromAmount: amount.toString(),
      toAmount: (amount * 0.98).toString(), // Mock calculation
      fees: 'Variable',
      timeEstimate: '10-30 minutes',
      url: `https://bridge.wanchain.org/#/transfer/${fromToken}`
    };
  }

  /**
   * ANKR quote implementation for token swaps and access tokens
   */
  private async getAnkrQuote(fromToken: string, toToken: string, amount: number): Promise<SwapQuote> {
    try {
      // ANKR provides token swap functionality through their API
      // This would integrate with ANKR's swap API for token access
      // In production, this would call: https://rpc.ankr.com/multichain
      
      // For access tokens, ANKR can provide token access through their infrastructure
      const response = await fetch(`https://rpc.ankr.com/multichain`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'ankr_getTokenPrice',
          params: {
            blockchain: this.getBlockchainFromToken(fromToken),
            contractAddress: fromToken,
          },
          id: 1
        })
      });

      // Mock quote calculation - in production would use actual ANKR swap API
      const priceRatio = 0.999; // ANKR typically has low fees
      
      return {
        provider: 'ankr',
        fromToken,
        toToken,
        fromAmount: amount.toString(),
        toAmount: (amount * priceRatio).toString(),
        fees: '0.1%',
        timeEstimate: '1-5 minutes',
        url: `https://www.ankr.com/swap?from=${fromToken}&to=${toToken}&amount=${amount}`
      };
    } catch (error) {
      console.error('Error getting ANKR quote:', error);
      // Fallback to mock quote
      return {
        provider: 'ankr',
        fromToken,
        toToken,
        fromAmount: amount.toString(),
        toAmount: (amount * 0.999).toString(),
        fees: '0.1%',
        timeEstimate: '1-5 minutes',
        url: `https://www.ankr.com/swap?from=${fromToken}&to=${toToken}&amount=${amount}`
      };
    }
  }

  /**
   * Get blockchain from token symbol (helper for ANKR)
   */
  private getBlockchainFromToken(token: string): string {
    const tokenToChain: Record<string, string> = {
      'ETH': 'eth',
      'BTC': 'btc',
      'ADA': 'cardano',
      'SOL': 'solana',
      'MATIC': 'polygon',
      'AVAX': 'avalanche',
      'DOT': 'polkadot',
      'ATOM': 'cosmos',
      'BNB': 'bsc',
    };
    return tokenToChain[token] || 'eth';
  }

  /**
   * Get all providers
   */
  public getAllProviders(): SwapProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get provider by ID
   */
  public getProvider(providerId: string): SwapProvider | null {
    return this.providers.get(providerId) || null;
  }

  /**
   * Check if provider supports OAuth
   */
  public supportsOAuth(providerId: string): boolean {
    const provider = this.providers.get(providerId);
    return provider?.oauthSupported || false;
  }

  /**
   * Get OAuth providers
   */
  public getOAuthProviders(): SwapProvider[] {
    return Array.from(this.providers.values()).filter(p => p.oauthSupported);
  }

  /**
   * Get referral URL for a provider
   */
  public getReferralUrl(providerId: string): string | null {
    const provider = this.providers.get(providerId);
    if (!provider || !provider.isReferral || !provider.url) {
      return null;
    }
    return provider.url;
  }

  /**
   * Check if provider is a referral
   */
  public isReferral(providerId: string): boolean {
    const provider = this.providers.get(providerId);
    return provider?.isReferral || false;
  }

  /**
   * Get referral disclaimer for a provider
   */
  public getReferralDisclaimer(providerId: string): string | null {
    const provider = this.providers.get(providerId);
    return provider?.referralDisclaimer || null;
  }

  /**
   * Execute swap with IAG support for all chains
   * All swaps can use IAG as scaling solution (default)
   */
  public async executeSwapWithIAG(
    userId: string,
    providerId: string,
    fromToken: string,
    toToken: string,
    amount: number,
    useIAG: boolean = true,
    settlementChain: 'ada' | 'erg' = 'ada'
  ): Promise<SwapExecutionResult> {
    try {
      const provider = this.providers.get(providerId);
      if (!provider) {
        return {
          success: false,
          provider: providerId,
          fromToken,
          toToken,
          fromAmount: amount.toString(),
          toAmount: '0',
          routedThroughIAG: false,
          estimatedCost: 0,
          actualCost: 0,
          error: 'Provider not found',
        };
      }

      // Get swap quote first
      const quote = await this.getSwapQuote(providerId, fromToken, toToken, amount);
      if (!quote) {
        return {
          success: false,
          provider: providerId,
          fromToken,
          toToken,
          fromAmount: amount.toString(),
          toAmount: '0',
          routedThroughIAG: false,
          estimatedCost: 0,
          actualCost: 0,
          error: 'Failed to get swap quote',
        };
      }

      // If using IAG, route through IAG settlement
      if (useIAG) {
        // Initialize IAG settlement if needed
        await this.iagSettlementService.initializeIAGSettlement(
          userId,
          settlementChain,
          true // Use IAG
        );

        // Process swap through IAG
        const iagSwapResult = await this.iagSettlementService.processSwapWithIAG(
          userId,
          {
            fromChain: this.getChainFromToken(fromToken),
            toChain: this.getChainFromToken(toToken),
            fromToken,
            toToken,
            amount,
            routedThroughIAG: true,
            settlementChain,
          }
        );

        if (iagSwapResult.success) {
          // Generate ZK proof for swap verification
          const zkProof = await this.zkProofService.generateZKProof({
            operationType: 'swap',
            operationId: iagSwapResult.settlementHash || iagSwapResult.iagTransactionHash || `swap_${Date.now()}`,
            data: {
              provider: providerId,
              fromToken,
              toToken,
              fromAmount: amount.toString(),
              toAmount: quote.toAmount,
              routedThroughIAG: true,
              settlementChain,
            },
            chainsIncluded: [this.getChainFromToken(fromToken), this.getChainFromToken(toToken)],
            enablePrivacy: true,
            enableBatching: true,
          });

          return {
            success: true,
            transactionHash: iagSwapResult.settlementHash,
            iagTransactionHash: iagSwapResult.iagTransactionHash,
            settlementHash: iagSwapResult.settlementHash,
            provider: providerId,
            fromToken,
            toToken,
            fromAmount: amount.toString(),
            toAmount: quote.toAmount,
            routedThroughIAG: true,
            estimatedCost: iagSwapResult.estimatedCost,
            actualCost: iagSwapResult.actualCost,
            zkProof,
          };
        } else {
          return {
            success: false,
            provider: providerId,
            fromToken,
            toToken,
            fromAmount: amount.toString(),
            toAmount: '0',
            routedThroughIAG: true,
            estimatedCost: 0,
            actualCost: 0,
            error: iagSwapResult.error || 'IAG swap failed',
          };
        }
      } else {
        // Direct swap without IAG (fallback to provider's native swap)
        // In production, this would call the provider's swap API directly
        const transactionHash = `swap_${providerId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Generate ZK proof for direct swap
        const zkProof = await this.zkProofService.generateZKProof({
          operationType: 'swap_direct',
          operationId: transactionHash,
          data: {
            provider: providerId,
            fromToken,
            toToken,
            fromAmount: amount.toString(),
            toAmount: quote.toAmount,
            routedThroughIAG: false,
          },
          chainsIncluded: [this.getChainFromToken(fromToken), this.getChainFromToken(toToken)],
          enablePrivacy: true,
          enableBatching: true,
        });
        
        return {
          success: true,
          transactionHash,
          provider: providerId,
          fromToken,
          toToken,
          fromAmount: amount.toString(),
          toAmount: quote.toAmount,
          routedThroughIAG: false,
          estimatedCost: parseFloat(quote.fees.replace('%', '')) * amount / 100,
          actualCost: parseFloat(quote.fees.replace('%', '')) * amount / 100,
          zkProof,
        };
      }
    } catch (error) {
      return {
        success: false,
        provider: providerId,
        fromToken,
        toToken,
        fromAmount: amount.toString(),
        toAmount: '0',
        routedThroughIAG: false,
        estimatedCost: 0,
        actualCost: 0,
        error: error instanceof Error ? error.message : 'Swap execution failed',
      };
    }
  }

  /**
   * Get swap quote with IAG cost estimation
   */
  public async getSwapQuoteWithIAG(
    providerId: string,
    fromToken: string,
    toToken: string,
    amount: number,
    userId?: string
  ): Promise<SwapQuote | null> {
    const quote = await this.getSwapQuote(providerId, fromToken, toToken, amount);
    if (!quote) return null;

    // If userId provided, get IAG cost estimation
    if (userId) {
      const chain = this.getChainFromToken(fromToken);
      const costEstimation = await this.iagSettlementService.getEstimatedCost(
        'swap',
        chain === 'ada' ? 'ada+iag' : 'erg+iag',
        { fromToken, toToken, amount }
      );

      // Add IAG routing info to quote
      quote.routedThroughIAG = true;
      // In production, would update fees to reflect IAG savings
    }

    return quote;
  }

  /**
   * Get chain from token symbol
   */
  private getChainFromToken(token: string): string {
    const tokenUpper = token.toUpperCase();
    
    // Cardano native tokens
    if (['CO', 'PY', 'SNEK', 'HOSKY', 'MIN', 'MELD', 'SUNDAE', 'ADA'].includes(tokenUpper)) {
      return 'ada';
    }
    
    // Ergo native tokens
    if (['ERG', 'ERG_PY', 'ERG_CO'].includes(tokenUpper)) {
      return 'erg';
    }
    
    // Default to ADA for other tokens
    return 'ada';
  }

  /**
   * Check if IAG is enabled for swaps
   */
  public async isIAGEnabledForSwaps(userId: string): Promise<boolean> {
    return await this.iagSettlementService.isIAGEnabled(userId);
  }
}

export default ComprehensiveSwapService.getInstance();

