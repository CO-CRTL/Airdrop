/**
 * ComprehensiveSwapService - Multi-exchange integration
 * Supports Coinbase, Binance, Kraken, KuCoin, DEXHunter, Wanchain
 * Platform-specific availability and proper API integration
 */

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
}

class ComprehensiveSwapService {
  private static instance: ComprehensiveSwapService;
  private providers: Map<string, SwapProvider> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): ComprehensiveSwapService {
    if (!ComprehensiveSwapService.instance) {
      ComprehensiveSwapService.instance = new ComprehensiveSwapService();
    }
    return ComprehensiveSwapService.instance;
  }

  private initializeProviders(): void {
    // DEX Providers (Cardano Native) - Embedded interfaces
    this.providers.set('dexhunter', {
      id: 'dexhunter',
      name: 'DEXHunter',
      description: 'Cardano native DEX with advanced features',
      icon: 'swap-horizontal',
      type: 'embedded',
      available: true, // Web only, handled in UI
      fees: '0.3%',
      defaultToken: 'SNEK',
      rating: 4.8,
      features: ['Native Cardano', 'Low fees', 'Advanced trading', 'Liquidity pools'],
      supportedTokens: ['CO', 'PY', 'SNEK', 'HOSKY', 'MIN', 'SUNDAE', 'ADA'],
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
      supportedTokens: ['CO', 'PY', 'ADA', 'MIN'],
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
      supportedTokens: ['FUN', 'CO', 'PY', 'ADA'],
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
      supportedTokens: ['ERG', 'ERG_PY', 'ERG_CO', 'ADA', 'USDT', 'USDC'],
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
      const dexProviders = ['dexhunter', 'saturn_swap', 'strike_finance', 'snek_fun', 'ergo_dex'];
      
      dexProviders.forEach(providerId => {
        const provider = this.providers.get(providerId);
        if (provider && provider.supportedTokens.includes(symbol)) {
          // DEXHunter is web only, others are redirect
          if (providerId === 'dexhunter' && platform !== 'web') return;
          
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
   * Get prioritized swap options (DEXHunter, Coinbase, Wanchain first)
   */
  public getPrioritizedSwapOptions(tokenSymbol: string, platform: 'web' | 'mobile' = 'web'): SwapOption[] {
    const allOptions = this.getSwapOptionsForToken(tokenSymbol, platform);
    
    // Priority order: DEXHunter, Coinbase, Wanchain, then others
    const priorityOrder = ['dexhunter', 'coinbase', 'wanchain', 'binance', 'kraken', 'kucoin'];
    
    return allOptions.sort((a, b) => {
      const aIndex = priorityOrder.indexOf(a.provider.id);
      const bIndex = priorityOrder.indexOf(b.provider.id);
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
        case 'dexhunter':
          return await this.getDexHunterQuote(fromToken, toToken, amount);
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
}

export default ComprehensiveSwapService.getInstance();

