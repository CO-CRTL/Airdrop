import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  TradingBot, 
  TradingPosition, 
  TradingBotSettings, 
  TradingPerformance,
  CoinAnalysis,
  NewsItem,
  TradingBotTransaction,
  TradingBotAlert,
  ParentalTradingSettings
} from '../types/aiTradingBot';
import AITokenService from './AITokenService';

class AITradingBotService {
  private static instance: AITradingBotService;
  private readonly TRADING_BOTS_KEY = 'trading_bots';
  private readonly TRADING_POSITIONS_KEY = 'trading_positions';
  private readonly TRADING_TRANSACTIONS_KEY = 'trading_transactions';
  private readonly TRADING_ALERTS_KEY = 'trading_alerts';
  private readonly PARENTAL_TRADING_KEY = 'parental_trading_settings';

  public static getInstance(): AITradingBotService {
    if (!AITradingBotService.instance) {
      AITradingBotService.instance = new AITradingBotService();
    }
    return AITradingBotService.instance;
  }

  /**
   * Create a new trading bot
   */
  public async createTradingBot(
    userId: string,
    coinSymbol: string,
    mode: 'auto' | 'manual',
    budget: number,
    settings: Partial<TradingBotSettings> = {}
  ): Promise<{ success: boolean; botId?: string; error?: string }> {
    try {
      // Check if user has passed investor test and is 18+
      const hasInvestorTest = await this.checkInvestorTest(userId);
      if (!hasInvestorTest) {
        return { success: false, error: 'Investor test must be completed first' };
      }

      const isAdult = await this.checkAgeRequirement(userId);
      if (!isAdult) {
        return { success: false, error: 'Must be 18+ to use trading bot' };
      }

      const botId = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const defaultSettings: TradingBotSettings = {
        autoMode: {
          enabled: mode === 'auto',
          riskLevel: 'station',
          maxPositions: 3,
          budgetPerTrade: budget * 0.1,
          stopLossPercent: 5,
          takeProfitPercent: 10,
        },
        manualMode: {
          budget,
          timeLimit: 24,
          stopLossValue: budget * 0.05,
          profitLevels: [budget * 0.1, budget * 0.2, budget * 0.5],
        },
        parentalControls: {
          enabled: false,
          maxBudget: 0,
          maxTradesPerDay: 0,
          requireApproval: false,
        },
        ...settings,
      };

      const bot: TradingBot = {
        id: botId,
        userId,
        coinSymbol,
        mode,
        status: 'active',
        budget,
        settings: defaultSettings,
        performance: this.initializePerformance(),
        createdAt: new Date(),
        lastActive: new Date(),
      };

      // Save bot
      const existingBots = await this.getTradingBots(userId);
      const updatedBots = [...existingBots, bot];
      await AsyncStorage.setItem(
        `${this.TRADING_BOTS_KEY}_${userId}`,
        JSON.stringify(updatedBots)
      );

      return { success: true, botId };
    } catch (error) {
      console.error('Error creating trading bot:', error);
      return { success: false, error: 'Failed to create trading bot' };
    }
  }

  /**
   * Get trading bots for a user
   */
  public async getTradingBots(userId: string): Promise<TradingBot[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.TRADING_BOTS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting trading bots:', error);
      return [];
    }
  }

  /**
   * Start trading (open position)
   */
  public async startTrading(
    botId: string,
    userId: string,
    coinSymbol: string,
    budget: number
  ): Promise<{ success: boolean; positionId?: string; error?: string }> {
    try {
      const aiTokenService = AITokenService.getInstance();
      
      // Check AI token balance (10 AI to open position)
      const balance = await aiTokenService.getAITokenBalanceSummary(userId);
      if (balance.claimedAi < 10) {
        return { success: false, error: 'Insufficient AI tokens (10 required)' };
      }

      // Spend AI tokens
      const spendResult = await aiTokenService.spendAi(userId, 10, `trading_bot_${botId}`);
      if (!spendResult.success) {
        return { success: false, error: spendResult.error };
      }

      // Create position
      const positionId = `pos_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const currentPrice = await this.getCurrentPrice(coinSymbol);
      
      const position: TradingPosition = {
        id: positionId,
        botId,
        coinSymbol,
        entryPrice: currentPrice,
        currentPrice,
        quantity: budget / currentPrice,
        value: budget,
        profitLoss: 0,
        profitLossPercent: 0,
        entryTime: new Date(),
      };

      // Save position
      const existingPositions = await this.getTradingPositions(botId);
      const updatedPositions = [...existingPositions, position];
      await AsyncStorage.setItem(
        `${this.TRADING_POSITIONS_KEY}_${botId}`,
        JSON.stringify(updatedPositions)
      );

      // Update bot
      await this.updateBotPosition(botId, position);

      // Record transaction
      await this.recordTransaction(botId, 'open_position', coinSymbol, position.quantity, currentPrice, 10);

      return { success: true, positionId };
    } catch (error) {
      console.error('Error starting trading:', error);
      return { success: false, error: 'Failed to start trading' };
    }
  }

  /**
   * Stop trading (close position)
   */
  public async stopTrading(
    botId: string,
    positionId: string,
    reason: 'manual' | 'stop_loss' | 'take_profit' | 'time_limit'
  ): Promise<{ success: boolean; profitLoss?: number; error?: string }> {
    try {
      const positions = await this.getTradingPositions(botId);
      const position = positions.find(p => p.id === positionId);
      
      if (!position) {
        return { success: false, error: 'Position not found' };
      }

      const currentPrice = await this.getCurrentPrice(position.coinSymbol);
      const profitLoss = (currentPrice - position.entryPrice) * position.quantity;
      const profitLossPercent = ((currentPrice - position.entryPrice) / position.entryPrice) * 100;

      // Update position
      position.currentPrice = currentPrice;
      position.profitLoss = profitLoss;
      position.profitLossPercent = profitLossPercent;

      // Remove position
      const updatedPositions = positions.filter(p => p.id !== positionId);
      await AsyncStorage.setItem(
        `${this.TRADING_POSITIONS_KEY}_${botId}`,
        JSON.stringify(updatedPositions)
      );

      // Update bot performance
      await this.updateBotPerformance(botId, profitLoss, profitLoss > 0);

      // Record transaction
      await this.recordTransaction(botId, 'close_position', position.coinSymbol, position.quantity, currentPrice, 0);

      // Create alert
      await this.createAlert(botId, 'position_closed', `Position closed: ${profitLoss > 0 ? 'Profit' : 'Loss'} of $${Math.abs(profitLoss).toFixed(2)}`);

      return { success: true, profitLoss };
    } catch (error) {
      console.error('Error stopping trading:', error);
      return { success: false, error: 'Failed to stop trading' };
    }
  }

  /**
   * Get coin analysis (1 AI cost)
   */
  public async getCoinAnalysis(
    coinSymbol: string,
    userId: string
  ): Promise<{ success: boolean; analysis?: CoinAnalysis; error?: string }> {
    try {
      const aiTokenService = AITokenService.getInstance();
      
      // Check AI token balance
      const balance = await aiTokenService.getAITokenBalanceSummary(userId);
      if (balance.claimedAi < 1) {
        return { success: false, error: 'Insufficient AI tokens (1 required)' };
      }

      // Spend AI tokens
      const spendResult = await aiTokenService.spendAi(userId, 1, `coin_analysis_${coinSymbol}`);
      if (!spendResult.success) {
        return { success: false, error: spendResult.error };
      }

      // Generate analysis (simulated)
      const analysis: CoinAnalysis = {
        coinSymbol,
        price: await this.getCurrentPrice(coinSymbol),
        change24h: Math.random() * 100 - 50,
        changePercent24h: Math.random() * 20 - 10,
        marketCap: Math.random() * 1000000000,
        volume24h: Math.random() * 100000000,
        customMetrics: {
          platformScore: Math.random() * 100,
          communityActivity: Math.random() * 100,
          developmentActivity: Math.random() * 100,
          adoptionRate: Math.random() * 100,
        },
        technicalAnalysis: {
          trend: Math.random() > 0.5 ? 'bullish' : 'bearish',
          support: Math.random() * 100,
          resistance: Math.random() * 100 + 100,
          rsi: Math.random() * 100,
          macd: Math.random() > 0.5 ? 'bullish' : 'bearish',
          movingAverages: {
            sma20: Math.random() * 100,
            sma50: Math.random() * 100,
            sma200: Math.random() * 100,
          },
        },
        marketData: {
          rank: Math.floor(Math.random() * 100),
          circulatingSupply: Math.random() * 1000000000,
          totalSupply: Math.random() * 1000000000,
          ath: Math.random() * 1000,
          atl: Math.random() * 10,
          athChangePercent: Math.random() * 100,
          atlChangePercent: Math.random() * 100,
        },
        news: await this.getCoinNews(coinSymbol),
        lastUpdated: new Date(),
      };

      return { success: true, analysis };
    } catch (error) {
      console.error('Error getting coin analysis:', error);
      return { success: false, error: 'Failed to get coin analysis' };
    }
  }

  /**
   * Auto trading logic (background)
   */
  public async processAutoTrading(botId: string): Promise<void> {
    try {
      const bots = await this.getAllTradingBots();
      const bot = bots.find(b => b.id === botId);
      
      if (!bot || bot.mode !== 'auto' || bot.status !== 'active') {
        return;
      }

      // Check AI token balance
      const aiTokenService = AITokenService.getInstance();
      const balance = await aiTokenService.getAITokenBalanceSummary(bot.userId);
      
      // Auto-close if AI tokens are low (1-10)
      if (balance.claimedAi <= 10 && bot.currentPosition) {
        await this.stopTrading(botId, bot.currentPosition.id, 'manual');
        await this.createAlert(botId, 'low_ai_tokens', 'Position closed due to low AI token balance');
        return;
      }

      // Auto trading logic based on risk level
      if (bot.settings.autoMode.riskLevel === 'rocket') {
        // Higher risk, more aggressive trading
        await this.executeRocketMode(bot);
      } else {
        // Station mode, conservative trading
        await this.executeStationMode(bot);
      }

      // Charge 1 AI per hour for active trading
      if (bot.currentPosition) {
        await aiTokenService.spendAi(bot.userId, 1, `trading_hourly_${botId}`);
      }
    } catch (error) {
      console.error('Error processing auto trading:', error);
    }
  }

  /**
   * Get trading positions for a bot
   */
  public async getTradingPositions(botId: string): Promise<TradingPosition[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.TRADING_POSITIONS_KEY}_${botId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting trading positions:', error);
      return [];
    }
  }

  /**
   * Get trading alerts for a bot
   */
  public async getTradingAlerts(botId: string): Promise<TradingBotAlert[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.TRADING_ALERTS_KEY}_${botId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting trading alerts:', error);
      return [];
    }
  }

  /**
   * Set parental trading controls
   */
  public async setParentalTradingSettings(
    parentUserId: string,
    childUserId: string,
    settings: Partial<ParentalTradingSettings>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const parentalSettings: ParentalTradingSettings = {
        userId: parentUserId,
        childUserId,
        tradingEnabled: false,
        maxBudget: 0,
        maxTradesPerDay: 0,
        requireApproval: true,
        allowedCoins: [],
        autoModeAllowed: false,
        riskLevel: 'conservative',
        lastUpdated: new Date(),
        ...settings,
      };

      await AsyncStorage.setItem(
        `${this.PARENTAL_TRADING_KEY}_${childUserId}`,
        JSON.stringify(parentalSettings)
      );

      return { success: true };
    } catch (error) {
      console.error('Error setting parental trading settings:', error);
      return { success: false, error: 'Failed to set parental controls' };
    }
  }

  // Private helper methods
  private async checkInvestorTest(userId: string): Promise<boolean> {
    // In production, check actual test completion
    return true; // For demo purposes
  }

  private async checkAgeRequirement(userId: string): Promise<boolean> {
    // In production, check actual age
    return true; // For demo purposes
  }

  private initializePerformance(): TradingPerformance {
    return {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRate: 0,
      totalProfit: 0,
      totalLoss: 0,
      netProfit: 0,
      averageProfit: 0,
      averageLoss: 0,
      bestTrade: 0,
      worstTrade: 0,
      currentStreak: 0,
      longestWinStreak: 0,
      longestLossStreak: 0,
    };
  }

  private async getCurrentPrice(coinSymbol: string): Promise<number> {
    // In production, fetch real price from API
    return Math.random() * 1000 + 100;
  }

  private async getCoinNews(coinSymbol: string): Promise<NewsItem[]> {
    // In production, fetch real news from APIs
    return [
      {
        id: `news_${Date.now()}_1`,
        title: `${coinSymbol} Price Analysis`,
        summary: `Latest market analysis for ${coinSymbol}`,
        source: 'Platform News',
        url: '#',
        publishedAt: new Date(),
        relevanceScore: 0.9,
        sentiment: 'positive',
      },
    ];
  }

  private async updateBotPosition(botId: string, position: TradingPosition): Promise<void> {
    const bots = await this.getAllTradingBots();
    const botIndex = bots.findIndex(b => b.id === botId);
    if (botIndex !== -1) {
      bots[botIndex].currentPosition = position;
      bots[botIndex].lastActive = new Date();
      await this.saveAllTradingBots(bots);
    }
  }

  private async updateBotPerformance(botId: string, profitLoss: number, isWin: boolean): Promise<void> {
    const bots = await this.getAllTradingBots();
    const botIndex = bots.findIndex(b => b.id === botId);
    if (botIndex !== -1) {
      const performance = bots[botIndex].performance;
      performance.totalTrades++;
      if (isWin) {
        performance.winningTrades++;
        performance.totalProfit += profitLoss;
        performance.currentStreak = Math.max(0, performance.currentStreak) + 1;
        performance.longestWinStreak = Math.max(performance.longestWinStreak, performance.currentStreak);
      } else {
        performance.losingTrades++;
        performance.totalLoss += Math.abs(profitLoss);
        performance.currentStreak = Math.min(0, performance.currentStreak) - 1;
        performance.longestLossStreak = Math.max(performance.longestLossStreak, Math.abs(performance.currentStreak));
      }
      performance.netProfit = performance.totalProfit - performance.totalLoss;
      performance.winRate = (performance.winningTrades / performance.totalTrades) * 100;
      performance.averageProfit = performance.totalProfit / Math.max(1, performance.winningTrades);
      performance.averageLoss = performance.totalLoss / Math.max(1, performance.losingTrades);
      performance.bestTrade = Math.max(performance.bestTrade, profitLoss);
      performance.worstTrade = Math.min(performance.worstTrade, profitLoss);
      
      bots[botIndex].lastActive = new Date();
      await this.saveAllTradingBots(bots);
    }
  }

  private async recordTransaction(
    botId: string,
    type: TradingBotTransaction['type'],
    coinSymbol: string,
    quantity: number,
    price: number,
    aiTokensUsed: number
  ): Promise<void> {
    const transaction: TradingBotTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      botId,
      type,
      coinSymbol,
      quantity,
      price,
      value: quantity * price,
      aiTokensUsed,
      timestamp: new Date(),
      status: 'completed',
    };

    const existingTransactions = await this.getTradingTransactions(botId);
    const updatedTransactions = [...existingTransactions, transaction];
    await AsyncStorage.setItem(
      `${this.TRADING_TRANSACTIONS_KEY}_${botId}`,
      JSON.stringify(updatedTransactions)
    );
  }

  private async createAlert(botId: string, type: TradingBotAlert['type'], message: string, coinSymbol?: string, value?: number): Promise<void> {
    const alert: TradingBotAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      botId,
      type,
      message,
      coinSymbol,
      value,
      timestamp: new Date(),
      isRead: false,
    };

    const existingAlerts = await this.getTradingAlerts(botId);
    const updatedAlerts = [...existingAlerts, alert];
    await AsyncStorage.setItem(
      `${this.TRADING_ALERTS_KEY}_${botId}`,
      JSON.stringify(updatedAlerts)
    );
  }

  private async getAllTradingBots(): Promise<TradingBot[]> {
    // This would need to be implemented to get all bots across all users
    // For now, returning empty array
    return [];
  }

  private async saveAllTradingBots(bots: TradingBot[]): Promise<void> {
    // This would need to be implemented to save all bots
    // For now, doing nothing
  }

  private async getTradingTransactions(botId: string): Promise<TradingBotTransaction[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.TRADING_TRANSACTIONS_KEY}_${botId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting trading transactions:', error);
      return [];
    }
  }

  private async executeRocketMode(bot: TradingBot): Promise<void> {
    // Higher risk trading logic
    // More aggressive position sizing and shorter timeframes
  }

  private async executeStationMode(bot: TradingBot): Promise<void> {
    // Conservative trading logic
    // Smaller position sizes and longer timeframes
  }
}

export default AITradingBotService;
