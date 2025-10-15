import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  AIToken, 
  AITokenBalance, 
  AITokenTransaction, 
  AIPackage, 
  AIPackagePurchase,
  DispenserConfig,
  AITradingBot,
  AITutorSession,
  AIGeneration,
  AITax
} from '../types/aiTokenSystem';

class AITokenService {
  private static instance: AITokenService;
  private readonly AI_BALANCE_KEY = 'ai_token_balance';
  private readonly AI_TRANSACTIONS_KEY = 'ai_token_transactions';
  private readonly AI_PACKAGES_KEY = 'ai_packages';
  private readonly AI_PURCHASES_KEY = 'ai_purchases';
  private readonly DISPENSER_CONFIG_KEY = 'dispenser_config';
  private readonly AI_TRADING_BOTS_KEY = 'ai_trading_bots';
  private readonly AI_TUTOR_SESSIONS_KEY = 'ai_tutor_sessions';
  private readonly AI_GENERATIONS_KEY = 'ai_generations';
  private readonly AI_TAX_KEY = 'ai_tax';

  public static getInstance(): AITokenService {
    if (!AITokenService.instance) {
      AITokenService.instance = new AITokenService();
    }
    return AITokenService.instance;
  }

  /**
   * Get user's AI token balance
   */
  public async getAITokenBalance(userId: string): Promise<AITokenBalance> {
    try {
      const data = await AsyncStorage.getItem(`${this.AI_BALANCE_KEY}_${userId}`);
      if (!data) {
        return {
          userId,
          unclaimedAi: 0,
          claimedAi: 0,
          totalAi: 0,
          lastUpdated: new Date(),
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting AI token balance:', error);
      return {
        userId,
        unclaimedAi: 0,
        claimedAi: 0,
        totalAi: 0,
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Add unclaimed AI tokens
   */
  public async addUnclaimedAi(
    userId: string,
    amount: number,
    source: AIToken['source'],
    sourceId?: string
  ): Promise<void> {
    try {
      const balance = await this.getAITokenBalance(userId);
      const newBalance: AITokenBalance = {
        ...balance,
        unclaimedAi: balance.unclaimedAi + amount,
        totalAi: balance.totalAi + amount,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.AI_BALANCE_KEY}_${userId}`,
        JSON.stringify(newBalance)
      );

      // Record transaction
      await this.recordTransaction(userId, 'earn', amount, source, 'completed');
    } catch (error) {
      console.error('Error adding unclaimed AI tokens:', error);
    }
  }

  /**
   * Claim AI tokens (convert unclaimed to claimed)
   */
  public async claimAi(userId: string, amount?: number): Promise<{ success: boolean; claimedAmount: number }> {
    try {
      const balance = await this.getAITokenBalance(userId);
      const claimAmount = amount || balance.unclaimedAi;

      if (claimAmount > balance.unclaimedAi) {
        return { success: false, claimedAmount: 0 };
      }

      const newBalance: AITokenBalance = {
        ...balance,
        unclaimedAi: balance.unclaimedAi - claimAmount,
        claimedAi: balance.claimedAi + claimAmount,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.AI_BALANCE_KEY}_${userId}`,
        JSON.stringify(newBalance)
      );

      // Record transaction
      await this.recordTransaction(userId, 'claim', claimAmount, 'claim', 'completed');

      return { success: true, claimedAmount };
    } catch (error) {
      console.error('Error claiming AI tokens:', error);
      return { success: false, claimedAmount: 0 };
    }
  }

  /**
   * Spend AI tokens
   */
  public async spendAi(userId: string, amount: number, purpose: string): Promise<{ success: boolean; error?: string }> {
    try {
      const balance = await this.getAITokenBalance(userId);

      if (amount > balance.claimedAi) {
        return { success: false, error: 'Insufficient AI token balance' };
      }

      const newBalance: AITokenBalance = {
        ...balance,
        claimedAi: balance.claimedAi - amount,
        totalAi: balance.totalAi - amount,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.AI_BALANCE_KEY}_${userId}`,
        JSON.stringify(newBalance)
      );

      // Record transaction
      await this.recordTransaction(userId, 'spend', amount, purpose, 'completed');

      return { success: true };
    } catch (error) {
      console.error('Error spending AI tokens:', error);
      return { success: false, error: 'Failed to spend AI tokens' };
    }
  }

  /**
   * Get available AI packages
   */
  public async getAIPackages(): Promise<AIPackage[]> {
    return [
      {
        id: 'ai_trading_bot',
        name: 'AI Trading Bot',
        description: 'Automated trading bot for on-chain, off-chain, and dummy funds',
        type: 'ai_trading_bot',
        aiCost: 10,
        usdPrice: 10,
        aiTokens: 200,
        quantity: 1,
        isActive: true,
        features: [
          'On-chain trading',
          'Off-chain trading',
          'Dummy fund trading',
          'Multiple strategies',
          'Performance analytics'
        ],
        icon: '🤖',
      },
      {
        id: 'ai_tutor',
        name: 'AI Tutor',
        description: 'Personalized learning assistant for homework and education',
        type: 'ai_tutor',
        aiCost: 1,
        usdPrice: 1,
        aiTokens: 20,
        quantity: 1,
        isActive: true,
        features: [
          'Homework help',
          'Personalized learning',
          'Subject expertise',
          'Progress tracking',
          '24/7 availability'
        ],
        icon: '🎓',
      },
      {
        id: 'ai_generation',
        name: 'AI Generation',
        description: 'Content creation for images, videos, and audio',
        type: 'ai_generation',
        aiCost: 1,
        usdPrice: 1,
        aiTokens: 20,
        quantity: 10,
        isActive: true,
        features: [
          'Image generation (1 AI per image)',
          'Video creation (10 AI per 10 seconds)',
          'Audio synthesis',
          'Content optimization',
          'Multiple formats'
        ],
        icon: '🎨',
      },
      {
        id: 'ai_tax',
        name: 'AI Tax',
        description: 'Financial recommendations and tax assistance',
        type: 'ai_tax',
        aiCost: 10,
        usdPrice: 10,
        aiTokens: 200,
        quantity: 1,
        isActive: true,
        features: [
          'Finance recommendations',
          'Recurring payments',
          'Tax value claims',
          'Tax help',
          'Financial planning'
        ],
        icon: '💰',
      },
    ];
  }

  /**
   * Purchase AI package
   */
  public async purchaseAIPackage(
    userId: string,
    packageId: string,
    quantity: number,
    paymentMethod: 'ai_tokens' | 'btc' | 'ada'
  ): Promise<{ success: boolean; purchaseId?: string; error?: string }> {
    try {
      const packages = await this.getAIPackages();
      const packageData = packages.find(pkg => pkg.id === packageId);

      if (!packageData) {
        return { success: false, error: 'Package not found' };
      }

      const totalAiCost = packageData.aiCost * quantity;
      const totalUsdPrice = packageData.usdPrice * quantity;

      // Check payment method and balance
      if (paymentMethod === 'ai_tokens') {
        const balance = await this.getAITokenBalance(userId);
        if (totalAiCost > balance.claimedAi) {
          return { success: false, error: 'Insufficient AI token balance' };
        }
      }

      const purchaseId = `purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const purchase: AIPackagePurchase = {
        id: purchaseId,
        userId,
        packageId,
        quantity,
        totalAiCost,
        totalUsdPrice,
        paymentMethod,
        status: 'pending',
        createdAt: new Date(),
      };

      // Save purchase
      const existingPurchases = await this.getAIPurchases(userId);
      const updatedPurchases = [...existingPurchases, purchase];
      await AsyncStorage.setItem(
        `${this.AI_PURCHASES_KEY}_${userId}`,
        JSON.stringify(updatedPurchases)
      );

      // Process payment
      if (paymentMethod === 'ai_tokens') {
        const spendResult = await this.spendAi(userId, totalAiCost, `purchase_${packageId}`);
        if (!spendResult.success) {
          return { success: false, error: spendResult.error };
        }
      }

      // Complete purchase
      purchase.status = 'completed';
      purchase.completedAt = new Date();

      // Save updated purchase
      const updatedPurchasesFinal = updatedPurchases.map(p => 
        p.id === purchaseId ? purchase : p
      );
      await AsyncStorage.setItem(
        `${this.AI_PURCHASES_KEY}_${userId}`,
        JSON.stringify(updatedPurchasesFinal)
      );

      return { success: true, purchaseId };
    } catch (error) {
      console.error('Error purchasing AI package:', error);
      return { success: false, error: 'Failed to purchase package' };
    }
  }

  /**
   * Get AI package purchases for a user
   */
  public async getAIPurchases(userId: string): Promise<AIPackagePurchase[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.AI_PURCHASES_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting AI purchases:', error);
      return [];
    }
  }

  /**
   * Get dispenser configuration
   */
  public async getDispenserConfig(): Promise<DispenserConfig> {
    try {
      const data = await AsyncStorage.getItem(this.DISPENSER_CONFIG_KEY);
      if (!data) {
        return {
          btcPrice: 0.0002, // Example BTC price for $10
          adaPrice: 25, // Example ADA price for $10
          aiTokensPerDollar: 20, // $10 = 200 AI tokens
          isActive: true,
          lastUpdated: new Date(),
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting dispenser config:', error);
      return {
        btcPrice: 0.0002,
        adaPrice: 25,
        aiTokensPerDollar: 20,
        isActive: true,
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Update dispenser configuration
   */
  public async updateDispenserConfig(config: Partial<DispenserConfig>): Promise<void> {
    try {
      const currentConfig = await this.getDispenserConfig();
      const updatedConfig = {
        ...currentConfig,
        ...config,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        this.DISPENSER_CONFIG_KEY,
        JSON.stringify(updatedConfig)
      );
    } catch (error) {
      console.error('Error updating dispenser config:', error);
    }
  }

  /**
   * Get AI tokens from dispenser (BTC/ADA purchase)
   */
  public async getAiFromDispenser(
    userId: string,
    paymentMethod: 'btc' | 'ada',
    amount: number
  ): Promise<{ success: boolean; aiTokens?: number; error?: string }> {
    try {
      const config = await this.getDispenserConfig();
      
      if (!config.isActive) {
        return { success: false, error: 'Dispenser is currently inactive' };
      }

      let aiTokens = 0;
      if (paymentMethod === 'btc') {
        aiTokens = Math.floor(amount / config.btcPrice * config.aiTokensPerDollar);
      } else if (paymentMethod === 'ada') {
        aiTokens = Math.floor(amount / config.adaPrice * config.aiTokensPerDollar);
      }

      if (aiTokens <= 0) {
        return { success: false, error: 'Insufficient payment amount' };
      }

      // Add AI tokens to user balance
      await this.addUnclaimedAi(userId, aiTokens, 'dispenser');

      return { success: true, aiTokens };
    } catch (error) {
      console.error('Error getting AI from dispenser:', error);
      return { success: false, error: 'Failed to process dispenser transaction' };
    }
  }

  /**
   * Give AI tokens (for gifting)
   */
  public async giftAi(
    fromUserId: string,
    toUserId: string,
    amount: number,
    message?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if user has enough AI tokens
      const fromBalance = await this.getAITokenBalance(fromUserId);
      if (amount > fromBalance.claimedAi) {
        return { success: false, error: 'Insufficient AI token balance' };
      }

      // Spend from sender
      const spendResult = await this.spendAi(fromUserId, amount, `gift_to_${toUserId}`);
      if (!spendResult.success) {
        return { success: false, error: spendResult.error };
      }

      // Add to receiver
      await this.addUnclaimedAi(toUserId, amount, 'gift', fromUserId);

      return { success: true };
    } catch (error) {
      console.error('Error gifting AI tokens:', error);
      return { success: false, error: 'Failed to gift AI tokens' };
    }
  }

  /**
   * Get free AI tokens from connects and activity
   */
  public async getFreeAiTokens(userId: string, source: 'connect' | 'active'): Promise<void> {
    try {
      const amount = source === 'connect' ? 1 : 2; // 1 for connect, 2 for active
      await this.addUnclaimedAi(userId, amount, source);
    } catch (error) {
      console.error('Error getting free AI tokens:', error);
    }
  }

  /**
   * Record AI token transaction
   */
  private async recordTransaction(
    userId: string,
    type: AITokenTransaction['type'],
    amount: number,
    source: string,
    status: AITokenTransaction['status']
  ): Promise<void> {
    try {
      const transaction: AITokenTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type,
        amount,
        source,
        timestamp: new Date(),
        status,
      };

      const existingTransactions = await this.getAITokenTransactions(userId);
      const updatedTransactions = [transaction, ...existingTransactions].slice(0, 100); // Keep last 100

      await AsyncStorage.setItem(
        `${this.AI_TRANSACTIONS_KEY}_${userId}`,
        JSON.stringify(updatedTransactions)
      );
    } catch (error) {
      console.error('Error recording AI token transaction:', error);
    }
  }

  /**
   * Get AI token transactions
   */
  public async getAITokenTransactions(userId: string): Promise<AITokenTransaction[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.AI_TRANSACTIONS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting AI token transactions:', error);
      return [];
    }
  }

  /**
   * Get AI token balance summary for display
   */
  public async getAITokenBalanceSummary(userId: string): Promise<{
    unclaimedAi: number;
    claimedAi: number;
    totalAi: number;
  }> {
    try {
      const balance = await this.getAITokenBalance(userId);
      return {
        unclaimedAi: balance.unclaimedAi,
        claimedAi: balance.claimedAi,
        totalAi: balance.totalAi,
      };
    } catch (error) {
      console.error('Error getting AI token balance summary:', error);
      return {
        unclaimedAi: 0,
        claimedAi: 0,
        totalAi: 0,
      };
    }
  }

  /**
   * Calculate course creator profit share based on ED points and quality
   */
  public async calculateCourseCreatorProfitShare(
    teacherId: string,
    courseId: string,
    studentCompletions: number,
    quality: 'I' | 'II' | 'III' | 'IV' | 'V',
    totalEdPointsEarned: number
  ): Promise<{ profitShare: number; totalEarnings: number }> {
    try {
      // AI Tutor profits: 50/50 split between Dispenser and CourseCreators
      // Course creators split correlates with ED points ratio: 5:10:20:50:100
      const qualityMultipliers = {
        'I': 5,
        'II': 10,
        'III': 20,
        'IV': 50,
        'V': 100,
      };

      const baseProfitPerCompletion = 0.1; // $0.10 per completion
      const totalProfit = studentCompletions * baseProfitPerCompletion;
      const courseCreatorShare = totalProfit * 0.5; // 50% to course creators
      
      // Calculate this teacher's share based on ED points earned
      const qualityMultiplier = qualityMultipliers[quality];
      const teacherProfit = (courseCreatorShare * totalEdPointsEarned * qualityMultiplier) / 100;
      
      return {
        profitShare: teacherProfit,
        totalEarnings: teacherProfit,
      };
    } catch (error) {
      console.error('Error calculating course creator profit share:', error);
      return { profitShare: 0, totalEarnings: 0 };
    }
  }

  /**
   * Calculate dispenser profit share
   */
  public async calculateDispenserProfitShare(
    packageType: 'ai_trading_bot' | 'ai_tutor' | 'ai_generation' | 'ai_tax',
    totalRevenue: number
  ): Promise<{ profitShare: number }> {
    try {
      // AI PACKAGE profit splits:
      // AI TRADING BOT: 100% Dispenser
      // AI TUTOR: 50:50 (already handled in course creator calculation)
      // AI GENERATION: 100% Dispenser  
      // AI TAX: 100% Dispenser
      
      const dispenserPercentages = {
        'ai_trading_bot': 1.0, // 100%
        'ai_tutor': 0.5, // 50%
        'ai_generation': 1.0, // 100%
        'ai_tax': 1.0, // 100%
      };

      const percentage = dispenserPercentages[packageType];
      const profitShare = totalRevenue * percentage;
      
      return { profitShare };
    } catch (error) {
      console.error('Error calculating dispenser profit share:', error);
      return { profitShare: 0 };
    }
  }

  /**
   * Track AI token usage for ledger updates at 00:00 UTC
   */
  public async trackAIUsage(
    userId: string,
    packageType: string,
    aiTokensUsed: number,
    timestamp: Date
  ): Promise<void> {
    try {
      // Store usage data for daily ledger updates
      const usageData = {
        userId,
        packageType,
        aiTokensUsed,
        timestamp,
        valueUsd: aiTokensUsed * 0.05, // $0.05 per AI token
      };

      // In production, this would be stored in a database
      // For now, using AsyncStorage
      const existingUsage = await this.getAIUsageData();
      const updatedUsage = [...existingUsage, usageData];
      
      await AsyncStorage.setItem(
        'ai_usage_data',
        JSON.stringify(updatedUsage)
      );
    } catch (error) {
      console.error('Error tracking AI usage:', error);
    }
  }

  /**
   * Get AI usage data for ledger processing
   */
  public async getAIUsageData(): Promise<any[]> {
    try {
      const data = await AsyncStorage.getItem('ai_usage_data');
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting AI usage data:', error);
      return [];
    }
  }

  /**
   * Process daily AI token allocation at 00:00 UTC
   */
  public async processDailyAIAllocation(): Promise<void> {
    try {
      const usageData = await this.getAIUsageData();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Filter today's usage
      const todayUsage = usageData.filter(usage => {
        const usageDate = new Date(usage.timestamp);
        usageDate.setHours(0, 0, 0, 0);
        return usageDate.getTime() === today.getTime();
      });

      // Calculate total revenue and allocate to dispenser/course creators
      let totalRevenue = 0;
      const packageRevenues: { [key: string]: number } = {};

      for (const usage of todayUsage) {
        const revenue = usage.valueUsd;
        totalRevenue += revenue;
        
        if (!packageRevenues[usage.packageType]) {
          packageRevenues[usage.packageType] = 0;
        }
        packageRevenues[usage.packageType] += revenue;
      }

      // Allocate profits based on package type
      for (const [packageType, revenue] of Object.entries(packageRevenues)) {
        const dispenserShare = await this.calculateDispenserProfitShare(
          packageType as any,
          revenue
        );
        
        // In production, this would update the actual ledger
        console.log(`Dispenser profit for ${packageType}: $${dispenserShare.profitShare}`);
      }

      // Clear processed usage data
      await AsyncStorage.removeItem('ai_usage_data');
    } catch (error) {
      console.error('Error processing daily AI allocation:', error);
    }
  }
}

export default AITokenService;

