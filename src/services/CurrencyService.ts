/**
 * Currency Service
 * Handles currency conversion, display, and user preferences
 * Always uses USD as the common denominator
 */

export interface CurrencyRate {
  currency: string;
  rate: number; // Rate from USD to this currency
  symbol: string;
  lastUpdated: string;
}

export interface CurrencyPreference {
  displayCurrency: string; // Currency shown in header
  conversionCurrency: string; // Currency for $1 = X conversions
  isDefault: boolean;
}

class CurrencyService {
  private static instance: CurrencyService;
  private userPreference: CurrencyPreference = {
    displayCurrency: 'USD',
    conversionCurrency: 'ADA',
    isDefault: true
  };
  
  // Supported currencies with their symbols
  private readonly SUPPORTED_CURRENCIES = {
    // Crypto
    'USD': { symbol: '$', name: 'US Dollar', type: 'fiat' },
    'ADA': { symbol: '₳', name: 'Cardano', type: 'crypto' },
    'BTC': { symbol: '₿', name: 'Bitcoin', type: 'crypto' },
    
    // Fiat currencies from Coinbase API
    'EUR': { symbol: '€', name: 'Euro', type: 'fiat' },
    'GBP': { symbol: '£', name: 'British Pound', type: 'fiat' },
    'CAD': { symbol: 'C$', name: 'Canadian Dollar', type: 'fiat' },
    'AUD': { symbol: 'A$', name: 'Australian Dollar', type: 'fiat' },
    'JPY': { symbol: '¥', name: 'Japanese Yen', type: 'fiat' },
    'CHF': { symbol: 'CHF', name: 'Swiss Franc', type: 'fiat' },
    'SEK': { symbol: 'kr', name: 'Swedish Krona', type: 'fiat' },
    'NOK': { symbol: 'kr', name: 'Norwegian Krone', type: 'fiat' },
    'DKK': { symbol: 'kr', name: 'Danish Krone', type: 'fiat' },
    'PLN': { symbol: 'zł', name: 'Polish Zloty', type: 'fiat' },
    'CZK': { symbol: 'Kč', name: 'Czech Koruna', type: 'fiat' },
    'HUF': { symbol: 'Ft', name: 'Hungarian Forint', type: 'fiat' },
    'BGN': { symbol: 'лв', name: 'Bulgarian Lev', type: 'fiat' },
    'RON': { symbol: 'lei', name: 'Romanian Leu', type: 'fiat' },
    'HRK': { symbol: 'kn', name: 'Croatian Kuna', type: 'fiat' },
    'TRY': { symbol: '₺', name: 'Turkish Lira', type: 'fiat' },
    'BRL': { symbol: 'R$', name: 'Brazilian Real', type: 'fiat' },
    'MXN': { symbol: '$', name: 'Mexican Peso', type: 'fiat' },
    'ARS': { symbol: '$', name: 'Argentine Peso', type: 'fiat' },
    'CLP': { symbol: '$', name: 'Chilean Peso', type: 'fiat' },
    'COP': { symbol: '$', name: 'Colombian Peso', type: 'fiat' },
    'PEN': { symbol: 'S/', name: 'Peruvian Sol', type: 'fiat' },
    'UYU': { symbol: '$U', name: 'Uruguayan Peso', type: 'fiat' },
    'VEF': { symbol: 'Bs', name: 'Venezuelan Bolivar', type: 'fiat' },
    'KRW': { symbol: '₩', name: 'South Korean Won', type: 'fiat' },
    'SGD': { symbol: 'S$', name: 'Singapore Dollar', type: 'fiat' },
    'HKD': { symbol: 'HK$', name: 'Hong Kong Dollar', type: 'fiat' },
    'TWD': { symbol: 'NT$', name: 'Taiwan Dollar', type: 'fiat' },
    'THB': { symbol: '฿', name: 'Thai Baht', type: 'fiat' },
    'MYR': { symbol: 'RM', name: 'Malaysian Ringgit', type: 'fiat' },
    'IDR': { symbol: 'Rp', name: 'Indonesian Rupiah', type: 'fiat' },
    'PHP': { symbol: '₱', name: 'Philippine Peso', type: 'fiat' },
    'VND': { symbol: '₫', name: 'Vietnamese Dong', type: 'fiat' },
    'INR': { symbol: '₹', name: 'Indian Rupee', type: 'fiat' },
    'PKR': { symbol: '₨', name: 'Pakistani Rupee', type: 'fiat' },
    'LKR': { symbol: '₨', name: 'Sri Lankan Rupee', type: 'fiat' },
    'BDT': { symbol: '৳', name: 'Bangladeshi Taka', type: 'fiat' },
    'NPR': { symbol: '₨', name: 'Nepalese Rupee', type: 'fiat' }
  };

  private rates: Map<string, CurrencyRate> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {
    this.initializeDefaultRates();
  }

  public static getInstance(): CurrencyService {
    if (!CurrencyService.instance) {
      CurrencyService.instance = new CurrencyService();
    }
    return CurrencyService.instance;
  }

  /**
   * Initialize default exchange rates
   */
  private initializeDefaultRates(): void {
    const now = new Date().toISOString();
    
    // Default rates (would be fetched from APIs in production)
    const defaultRates: CurrencyRate[] = [
      { currency: 'USD', rate: 1.0, symbol: '$', lastUpdated: now },
      { currency: 'ADA', rate: 0.50, symbol: '₳', lastUpdated: now },
      { currency: 'BTC', rate: 45000.0, symbol: '₿', lastUpdated: now },
      { currency: 'EUR', rate: 0.85, symbol: '€', lastUpdated: now },
      { currency: 'GBP', rate: 0.73, symbol: '£', lastUpdated: now },
      { currency: 'CAD', rate: 1.25, symbol: 'C$', lastUpdated: now },
    ];

    defaultRates.forEach(rate => {
      this.rates.set(rate.currency, rate);
      this.cacheExpiry.set(rate.currency, Date.now() + this.CACHE_DURATION);
    });
  }

  /**
   * Get user's currency preference
   */
  public getUserPreference(): CurrencyPreference {
    return this.userPreference;
  }

  /**
   * Set user's currency preference
   */
  public setUserPreference(preference: Partial<CurrencyPreference>): void {
    this.userPreference = { ...this.userPreference, ...preference };
    
    // Save to localStorage
    try {
      localStorage.setItem('currency_preference', JSON.stringify(this.userPreference));
    } catch (error) {
      console.error('Error saving currency preference:', error);
    }
  }

  /**
   * Get supported currencies
   */
  public getSupportedCurrencies(): Array<{ code: string; symbol: string; name: string; type: string }> {
    return Object.entries(this.SUPPORTED_CURRENCIES).map(([code, info]) => ({
      code,
      symbol: info.symbol,
      name: info.name,
      type: info.type
    }));
  }

  /**
   * Get currency info
   */
  public getCurrencyInfo(currency: string): { symbol: string; name: string; type: string } | null {
    return this.SUPPORTED_CURRENCIES[currency as keyof typeof this.SUPPORTED_CURRENCIES] || null;
  }

  /**
   * Get exchange rate from USD to target currency
   */
  public async getExchangeRate(targetCurrency: string): Promise<number> {
    if (targetCurrency === 'USD') return 1.0;

    const cacheKey = `rate_${targetCurrency}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const rate = this.rates.get(targetCurrency);
      if (rate) return rate.rate;
    }

    try {
      // Fetch from Coinbase API for fiat currencies
      if (this.SUPPORTED_CURRENCIES[targetCurrency as keyof typeof this.SUPPORTED_CURRENCIES]?.type === 'fiat') {
        const rate = await this.fetchCoinbaseRate(targetCurrency);
        this.updateRate(targetCurrency, rate);
        return rate;
      }

      // Fetch from Coinbase API for crypto currencies
      if (targetCurrency === 'ADA' || targetCurrency === 'BTC') {
        const rate = await this.fetchCoinbaseRate(targetCurrency);
        this.updateRate(targetCurrency, rate);
        return rate;
      }

      // Fallback to default rate
      const defaultRate = this.rates.get(targetCurrency);
      return defaultRate?.rate || 1.0;

    } catch (error) {
      console.error(`Error fetching exchange rate for ${targetCurrency}:`, error);
      const defaultRate = this.rates.get(targetCurrency);
      return defaultRate?.rate || 1.0;
    }
  }

  /**
   * Convert USD amount to target currency
   */
  public async convertFromUsd(usdAmount: number, targetCurrency: string): Promise<number> {
    const rate = await this.getExchangeRate(targetCurrency);
    return usdAmount * rate;
  }

  /**
   * Convert amount from source currency to USD
   */
  public async convertToUsd(amount: number, sourceCurrency: string): Promise<number> {
    if (sourceCurrency === 'USD') return amount;
    
    const rate = await this.getExchangeRate(sourceCurrency);
    return amount / rate;
  }

  /**
   * Format currency amount with symbol
   */
  public formatCurrency(amount: number, currency: string, options?: {
    showSymbol?: boolean;
    decimals?: number;
    compact?: boolean;
  }): string {
    const { showSymbol = true, decimals = 2, compact = false } = options || {};
    const currencyInfo = this.getCurrencyInfo(currency);
    
    if (!currencyInfo) return `${amount.toFixed(decimals)} ${currency}`;

    let formattedAmount: string;
    
    if (compact && amount >= 1000) {
      if (amount >= 1000000) {
        formattedAmount = `${(amount / 1000000).toFixed(1)}M`;
      } else if (amount >= 1000) {
        formattedAmount = `${(amount / 1000).toFixed(1)}K`;
      } else {
        formattedAmount = amount.toFixed(decimals);
      }
    } else {
      formattedAmount = amount.toFixed(decimals);
    }

    if (showSymbol) {
      // Put symbol before amount for most currencies
      if (currencyInfo.symbol.length === 1 && !currencyInfo.symbol.match(/[A-Z]/)) {
        return `${currencyInfo.symbol}${formattedAmount}`;
      } else {
        return `${formattedAmount} ${currencyInfo.symbol}`;
      }
    }

    return `${formattedAmount} ${currency}`;
  }

  /**
   * Get conversion display text (e.g., "$1 = ₳2.00")
   */
  public async getConversionDisplay(fromCurrency: string = 'USD', toCurrency: string): Promise<string> {
    const rate = await this.getExchangeRate(toCurrency);
    const fromSymbol = this.getCurrencyInfo(fromCurrency)?.symbol || fromCurrency;
    const toSymbol = this.getCurrencyInfo(toCurrency)?.symbol || toCurrency;
    
    return `${fromSymbol}1 = ${toSymbol}${rate.toFixed(2)}`;
  }

  /**
   * Fetch rate from Coinbase API
   */
  private async fetchCoinbaseRate(currency: string): Promise<number> {
    try {
      const response = await fetch(`https://api.coinbase.com/v2/exchange-rates?currency=USD`);
      const data = await response.json();
      return parseFloat(data.data.rates[currency]) || 1.0;
    } catch (error) {
      console.error('Error fetching Coinbase rate:', error);
      return 1.0;
    }
  }


  /**
   * Update rate in cache
   */
  private updateRate(currency: string, rate: number): void {
    const currencyInfo = this.getCurrencyInfo(currency);
    if (currencyInfo) {
      this.rates.set(currency, {
        currency,
        rate,
        symbol: currencyInfo.symbol,
        lastUpdated: new Date().toISOString()
      });
      this.cacheExpiry.set(`rate_${currency}`, Date.now() + this.CACHE_DURATION);
    }
  }

  /**
   * Check if cache is valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    if (!expiry) return false;
    return Date.now() < expiry;
  }

  /**
   * Load user preference from localStorage
   * Priority: userPref || geoCurrency || 'USD'
   */
  public loadUserPreference(): void {
    try {
      // Priority: userPref || geoCurrency || 'USD'
      const userPref = localStorage.getItem('currency_preference');
      let geoCurrency: string | null = null;
      
      // Try to get geo currency from navigator
      try {
        if (typeof navigator !== 'undefined') {
          const navLang = (navigator as any).language || (navigator as any).languages?.[0];
          if (navLang) {
            // Extract region from language code (e.g., 'en-US' -> 'US')
            const region = /-([A-Z]{2})$/.exec(String(navLang))?.[1];
            if (region) {
              // Map common regions to currencies (simplified)
              const regionToCurrency: { [key: string]: string } = {
                'US': 'USD', 'GB': 'GBP', 'CA': 'CAD', 'AU': 'AUD',
                'JP': 'JPY', 'CH': 'CHF', 'SE': 'SEK', 'NO': 'NOK',
                'DK': 'DKK', 'PL': 'PLN', 'CZ': 'CZK', 'HU': 'HUF',
                'EU': 'EUR', 'DE': 'EUR', 'FR': 'EUR', 'IT': 'EUR',
                'ES': 'EUR', 'NL': 'EUR', 'BE': 'EUR', 'AT': 'EUR',
                'PT': 'EUR', 'IE': 'EUR', 'FI': 'EUR', 'GR': 'EUR',
              };
              geoCurrency = regionToCurrency[region] || null;
            }
          }
        }
      } catch (e) {
        // Ignore geo detection errors
      }
      
      if (userPref) {
        const parsed = JSON.parse(userPref);
        this.userPreference = parsed;
      } else if (geoCurrency && this.SUPPORTED_CURRENCIES[geoCurrency]) {
        // Use geo currency if available
        this.userPreference = {
          displayCurrency: geoCurrency,
          conversionCurrency: 'ADA',
          isDefault: false
        };
      } else {
        // Default to USD
        this.userPreference = {
          displayCurrency: 'USD',
          conversionCurrency: 'ADA',
          isDefault: true
        };
      }
    } catch (error) {
      console.error('Error loading currency preference:', error);
      // Fallback to USD
      this.userPreference = {
        displayCurrency: 'USD',
        conversionCurrency: 'ADA',
        isDefault: true
      };
    }
  }
}

export default CurrencyService;
