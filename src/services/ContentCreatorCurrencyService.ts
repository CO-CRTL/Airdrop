interface ContentCreatorProfile {
  id: string;
  name: string;
  description: string;
  acceptedCurrencies: string[];
  customCurrencies: string[];
  isEditable: boolean;
  lastUpdated: string;
}

interface CurrencyOption {
  currency: string;
  symbol: string;
  name: string;
  isDefault: boolean;
  isCustom: boolean;
  burnAddress: string;
}

class ContentCreatorCurrencyService {
  private static instance: ContentCreatorCurrencyService;
  
  private readonly DEFAULT_CURRENCIES = ['ADA', 'BTC', 'SNEK', 'PY', 'USDC', 'USDT', 'USDM'];
  private readonly CNFTHARVEY_WALLET = '$cnftharvey';
  private readonly SNEK_BURN_WALLET = '$SNEKBURN';

  private constructor() {}

  public static getInstance(): ContentCreatorCurrencyService {
    if (!ContentCreatorCurrencyService.instance) {
      ContentCreatorCurrencyService.instance = new ContentCreatorCurrencyService();
    }
    return ContentCreatorCurrencyService.instance;
  }

  /**
   * Get content creator profile
   */
  public async getContentCreatorProfile(creatorId: string): Promise<ContentCreatorProfile | null> {
    try {
      // This would fetch from database
      // For now, return a mock profile
      return {
        id: creatorId,
        name: 'Content Creator',
        description: 'Digital content creator',
        acceptedCurrencies: [...this.DEFAULT_CURRENCIES],
        customCurrencies: [],
        isEditable: true,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching content creator profile:', error);
      return null;
    }
  }

  /**
   * Update content creator currency preferences
   */
  public async updateCurrencyPreferences(
    creatorId: string,
    currencies: string[]
  ): Promise<{
    success: boolean;
    updatedProfile?: ContentCreatorProfile;
    error?: string;
  }> {
    try {
      // Validate currencies
      const validCurrencies = this.validateCurrencies(currencies);
      
      if (validCurrencies.length === 0) {
        return {
          success: false,
          error: 'No valid currencies provided'
        };
      }

      // Update profile
      const updatedProfile: ContentCreatorProfile = {
        id: creatorId,
        name: 'Content Creator',
        description: 'Digital content creator',
        acceptedCurrencies: validCurrencies,
        customCurrencies: validCurrencies.filter(c => !this.DEFAULT_CURRENCIES.includes(c)),
        isEditable: true,
        lastUpdated: new Date().toISOString()
      };

      // Save to database
      await this.saveContentCreatorProfile(updatedProfile);

      return {
        success: true,
        updatedProfile
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update currency preferences'
      };
    }
  }

  /**
   * Get available currency options
   */
  public getAvailableCurrencies(): CurrencyOption[] {
    const defaultCurrencies: CurrencyOption[] = [
      {
        currency: 'ADA',
        symbol: '₳',
        name: 'Cardano',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'BTC',
        symbol: '₿',
        name: 'Bitcoin',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'SNEK',
        symbol: '🐍',
        name: 'SNEK',
        isDefault: true,
        isCustom: false,
        burnAddress: this.SNEK_BURN_WALLET
      },
      {
        currency: 'PY',
        symbol: '⚡',
        name: 'PY (ADA)',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'CO',
        symbol: '🪙',
        name: 'CO (ADA)',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'ERG',
        symbol: '🔷',
        name: 'ERG',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'USDC',
        symbol: '$',
        name: 'USD Coin',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'USDT',
        symbol: '$',
        name: 'Tether',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      },
      {
        currency: 'USDM',
        symbol: '$',
        name: 'USD Mapped',
        isDefault: true,
        isCustom: false,
        burnAddress: this.CNFTHARVEY_WALLET
      }
    ];

    return defaultCurrencies;
  }

  /**
   * Add custom Cardano token
   */
  public async addCustomToken(
    creatorId: string,
    tokenInfo: {
      policyId: string;
      assetName: string;
      name: string;
      symbol: string;
    }
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Validate token exists on Cardano
      const isValidToken = await this.validateCardanoToken(tokenInfo.policyId, tokenInfo.assetName);
      
      if (!isValidToken) {
        return {
          success: false,
          error: 'Token not found on Cardano blockchain'
        };
      }

      // Add to creator's custom currencies
      const profile = await this.getContentCreatorProfile(creatorId);
      if (!profile) {
        return {
          success: false,
          error: 'Content creator profile not found'
        };
      }

      const customCurrency = `${tokenInfo.policyId}.${tokenInfo.assetName}`;
      const updatedCurrencies = [...profile.acceptedCurrencies, customCurrency];
      
      await this.updateCurrencyPreferences(creatorId, updatedCurrencies);

      return {
        success: true
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add custom token'
      };
    }
  }

  /**
   * Process payment for content creator
   */
  public async processContentCreatorPayment(
    creatorId: string,
    currency: string,
    amount: number,
    transactionHash: string,
    description: string
  ): Promise<{
    success: boolean;
    burnAddress: string;
    burnAmount: number;
    error?: string;
  }> {
    try {
      const profile = await this.getContentCreatorProfile(creatorId);
      if (!profile) {
        return {
          success: false,
          burnAddress: '',
          burnAmount: 0,
          error: 'Content creator profile not found'
        };
      }

      // Check if currency is accepted
      if (!profile.acceptedCurrencies.includes(currency)) {
        return {
          success: false,
          burnAddress: '',
          burnAmount: 0,
          error: `Currency ${currency} not accepted by this creator`
        };
      }

      // Determine burn address based on currency
      let burnAddress: string;
      if (currency === 'SNEK') {
        burnAddress = this.SNEK_BURN_WALLET;
      } else {
        burnAddress = this.CNFTHARVEY_WALLET;
      }

      // Process payment
      await this.executePayment({
        to: burnAddress,
        currency,
        amount,
        transactionHash,
        description: `${description} - Content creator payment`
      });

      return {
        success: true,
        burnAddress,
        burnAmount: amount
      };
    } catch (error) {
      return {
        success: false,
        burnAddress: '',
        burnAmount: 0,
        error: error instanceof Error ? error.message : 'Payment processing failed'
      };
    }
  }

  /**
   * Get payment options for a specific creator
   */
  public async getCreatorPaymentOptions(creatorId: string): Promise<{
    acceptedCurrencies: string[];
    defaultCurrencies: string[];
    customCurrencies: string[];
    isEditable: boolean;
  }> {
    const profile = await this.getContentCreatorProfile(creatorId);
    if (!profile) {
      return {
        acceptedCurrencies: [],
        defaultCurrencies: this.DEFAULT_CURRENCIES,
        customCurrencies: [],
        isEditable: false
      };
    }

    return {
      acceptedCurrencies: profile.acceptedCurrencies,
      defaultCurrencies: this.DEFAULT_CURRENCIES,
      customCurrencies: profile.customCurrencies,
      isEditable: profile.isEditable
    };
  }

  /**
   * Validate currencies
   */
  private validateCurrencies(currencies: string[]): string[] {
    const availableCurrencies = this.getAvailableCurrencies().map(c => c.currency);
    return currencies.filter(c => availableCurrencies.includes(c));
  }

  /**
   * Validate Cardano token
   */
  private async validateCardanoToken(policyId: string, assetName: string): Promise<boolean> {
    try {
      // This would check if the token exists on Cardano
      // For now, return true for demo purposes
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Save content creator profile
   */
  private async saveContentCreatorProfile(profile: ContentCreatorProfile): Promise<void> {
    // This would save to database
    console.log('Saving content creator profile:', profile);
  }

  /**
   * Execute payment
   */
  private async executePayment(params: {
    to: string;
    currency: string;
    amount: number;
    transactionHash: string;
    description: string;
  }): Promise<void> {
    // This would execute the actual payment
    console.log('Executing payment:', params);
  }
}

export default ContentCreatorCurrencyService;
