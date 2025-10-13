/**
 * Currency Cycling Service
 * Handles currency cycling synchronized with language cycling
 * Starts with $ = ₳<number> then cycles through local currencies
 */

import CurrencyService from './CurrencyService';

export interface CurrencyCycleItem {
  currency: string;
  symbol: string;
  name: string;
  type: 'crypto' | 'fiat';
  language?: string; // Associated language for this currency
}

class CurrencyCyclingService {
  private static instance: CurrencyCyclingService;
  private currencyService: CurrencyService;
  private currentIndex: number = 0;
  private isCycling: boolean = false;
  private cycleInterval: NodeJS.Timeout | null = null;
  private readonly CYCLE_DURATION = 10000; // 10 seconds

  // Currency cycle order - starts with ADA, then major fiat currencies
  private readonly CURRENCY_CYCLE: CurrencyCycleItem[] = [
    { currency: 'ADA', symbol: '₳', name: 'Cardano', type: 'crypto' },
    { currency: 'EUR', symbol: '€', name: 'Euro', type: 'fiat', language: 'es' },
    { currency: 'GBP', symbol: '£', name: 'British Pound', type: 'fiat', language: 'en' },
    { currency: 'CAD', symbol: 'C$', name: 'Canadian Dollar', type: 'fiat', language: 'en' },
    { currency: 'AUD', symbol: 'A$', name: 'Australian Dollar', type: 'fiat', language: 'en' },
    { currency: 'JPY', symbol: '¥', name: 'Japanese Yen', type: 'fiat', language: 'ja' },
    { currency: 'CHF', symbol: 'CHF', name: 'Swiss Franc', type: 'fiat', language: 'de' },
    { currency: 'SEK', symbol: 'kr', name: 'Swedish Krona', type: 'fiat', language: 'sv' },
    { currency: 'NOK', symbol: 'kr', name: 'Norwegian Krone', type: 'fiat', language: 'no' },
    { currency: 'DKK', symbol: 'kr', name: 'Danish Krone', type: 'fiat', language: 'da' },
    { currency: 'PLN', symbol: 'zł', name: 'Polish Zloty', type: 'fiat', language: 'pl' },
    { currency: 'CZK', symbol: 'Kč', name: 'Czech Koruna', type: 'fiat', language: 'cs' },
    { currency: 'HUF', symbol: 'Ft', name: 'Hungarian Forint', type: 'fiat', language: 'hu' },
    { currency: 'BGN', symbol: 'лв', name: 'Bulgarian Lev', type: 'fiat', language: 'bg' },
    { currency: 'RON', symbol: 'lei', name: 'Romanian Leu', type: 'fiat', language: 'ro' },
    { currency: 'HRK', symbol: 'kn', name: 'Croatian Kuna', type: 'fiat', language: 'hr' },
    { currency: 'RUB', symbol: '₽', name: 'Russian Ruble', type: 'fiat', language: 'ru' },
    { currency: 'TRY', symbol: '₺', name: 'Turkish Lira', type: 'fiat', language: 'tr' },
    { currency: 'BRL', symbol: 'R$', name: 'Brazilian Real', type: 'fiat', language: 'pt' },
    { currency: 'MXN', symbol: '$', name: 'Mexican Peso', type: 'fiat', language: 'es' },
    { currency: 'ARS', symbol: '$', name: 'Argentine Peso', type: 'fiat', language: 'es' },
    { currency: 'CLP', symbol: '$', name: 'Chilean Peso', type: 'fiat', language: 'es' },
    { currency: 'COP', symbol: '$', name: 'Colombian Peso', type: 'fiat', language: 'es' },
    { currency: 'PEN', symbol: 'S/', name: 'Peruvian Sol', type: 'fiat', language: 'es' },
    { currency: 'UYU', symbol: '$U', name: 'Uruguayan Peso', type: 'fiat', language: 'es' },
    { currency: 'VEF', symbol: 'Bs', name: 'Venezuelan Bolivar', type: 'fiat', language: 'es' },
    { currency: 'KRW', symbol: '₩', name: 'South Korean Won', type: 'fiat', language: 'ko' },
    { currency: 'SGD', symbol: 'S$', name: 'Singapore Dollar', type: 'fiat', language: 'en' },
    { currency: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', type: 'fiat', language: 'zh' },
    { currency: 'TWD', symbol: 'NT$', name: 'Taiwan Dollar', type: 'fiat', language: 'zh' },
    { currency: 'THB', symbol: '฿', name: 'Thai Baht', type: 'fiat', language: 'th' },
    { currency: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', type: 'fiat', language: 'ms' },
    { currency: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', type: 'fiat', language: 'id' },
    { currency: 'PHP', symbol: '₱', name: 'Philippine Peso', type: 'fiat', language: 'tl' },
    { currency: 'VND', symbol: '₫', name: 'Vietnamese Dong', type: 'fiat', language: 'vi' },
    { currency: 'INR', symbol: '₹', name: 'Indian Rupee', type: 'fiat', language: 'hi' },
    { currency: 'PKR', symbol: '₨', name: 'Pakistani Rupee', type: 'fiat', language: 'ur' },
    { currency: 'LKR', symbol: '₨', name: 'Sri Lankan Rupee', type: 'fiat', language: 'si' },
    { currency: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', type: 'fiat', language: 'bn' },
    { currency: 'NPR', symbol: '₨', name: 'Nepalese Rupee', type: 'fiat', language: 'ne' }
  ];

  private constructor() {
    this.currencyService = CurrencyService.getInstance();
  }

  public static getInstance(): CurrencyCyclingService {
    if (!CurrencyCyclingService.instance) {
      CurrencyCyclingService.instance = new CurrencyCyclingService();
    }
    return CurrencyCyclingService.instance;
  }

  /**
   * Start currency cycling
   */
  public startCycling(): void {
    if (this.isCycling) return;

    this.isCycling = true;
    this.currentIndex = 0;

    // Start the cycle
    this.cycleInterval = setInterval(() => {
      this.currentIndex = (this.currentIndex + 1) % this.CURRENCY_CYCLE.length;
    }, this.CYCLE_DURATION);
  }

  /**
   * Stop currency cycling
   */
  public stopCycling(): void {
    if (!this.isCycling) return;

    this.isCycling = false;
    if (this.cycleInterval) {
      clearInterval(this.cycleInterval);
      this.cycleInterval = null;
    }
  }

  /**
   * Get current currency in cycle
   */
  public getCurrentCurrency(): CurrencyCycleItem {
    return this.CURRENCY_CYCLE[this.currentIndex];
  }

  /**
   * Get current currency display text
   */
  public async getCurrentDisplay(): Promise<string> {
    const currentCurrency = this.getCurrentCurrency();
    
    if (currentCurrency.currency === 'ADA') {
      // Default: ₳1 = $X
      const adaRate = await this.currencyService.getExchangeRate('ADA');
      return `₳1 = $${adaRate.toFixed(2)}`;
    } else {
      // Custom: $1 = X currency
      const rate = await this.currencyService.getExchangeRate(currentCurrency.currency);
      return `$1 = ${currentCurrency.symbol}${rate.toFixed(2)}`;
    }
  }

  /**
   * Get current currency rate
   */
  public async getCurrentRate(): Promise<number> {
    const currentCurrency = this.getCurrentCurrency();
    return await this.currencyService.getExchangeRate(currentCurrency.currency);
  }

  /**
   * Check if currently showing ADA (default)
   */
  public isShowingAda(): boolean {
    return this.getCurrentCurrency().currency === 'ADA';
  }

  /**
   * Get currency cycle for a specific language
   */
  public getCurrenciesForLanguage(language: string): CurrencyCycleItem[] {
    return this.CURRENCY_CYCLE.filter(item => 
      item.language === language || item.currency === 'ADA'
    );
  }

  /**
   * Set currency cycle to match language
   */
  public setCurrencyForLanguage(language: string): void {
    const languageCurrencies = this.getCurrenciesForLanguage(language);
    if (languageCurrencies.length > 0) {
      // Find the index of the first currency for this language
      const targetIndex = this.CURRENCY_CYCLE.findIndex(item => 
        item.language === language
      );
      if (targetIndex !== -1) {
        this.currentIndex = targetIndex;
      }
    }
  }

  /**
   * Get all supported currencies
   */
  public getAllCurrencies(): CurrencyCycleItem[] {
    return [...this.CURRENCY_CYCLE];
  }

  /**
   * Get cycling status
   */
  public isCyclingActive(): boolean {
    return this.isCycling;
  }

  /**
   * Reset to ADA (default)
   */
  public resetToAda(): void {
    this.currentIndex = 0;
  }

  /**
   * Get cycle progress (0-1)
   */
  public getCycleProgress(): number {
    return this.currentIndex / this.CURRENCY_CYCLE.length;
  }

  /**
   * Get next currency in cycle
   */
  public getNextCurrency(): CurrencyCycleItem {
    const nextIndex = (this.currentIndex + 1) % this.CURRENCY_CYCLE.length;
    return this.CURRENCY_CYCLE[nextIndex];
  }

  /**
   * Get previous currency in cycle
   */
  public getPreviousCurrency(): CurrencyCycleItem {
    const prevIndex = this.currentIndex === 0 
      ? this.CURRENCY_CYCLE.length - 1 
      : this.currentIndex - 1;
    return this.CURRENCY_CYCLE[prevIndex];
  }
}

export default CurrencyCyclingService;
