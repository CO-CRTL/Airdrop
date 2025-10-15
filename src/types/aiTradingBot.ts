export interface TradingBot {
  id: string;
  userId: string;
  coinSymbol: string;
  mode: 'auto' | 'manual';
  status: 'active' | 'paused' | 'stopped';
  budget: number;
  currentPosition?: TradingPosition;
  settings: TradingBotSettings;
  performance: TradingPerformance;
  createdAt: Date;
  lastActive: Date;
}

export interface TradingPosition {
  id: string;
  botId: string;
  coinSymbol: string;
  entryPrice: number;
  currentPrice: number;
  quantity: number;
  value: number;
  profitLoss: number;
  profitLossPercent: number;
  entryTime: Date;
  stopLoss?: number;
  takeProfit?: number;
  timeLimit?: Date;
}

export interface TradingBotSettings {
  autoMode: {
    enabled: boolean;
    riskLevel: 'rocket' | 'station';
    maxPositions: number;
    budgetPerTrade: number;
    stopLossPercent: number;
    takeProfitPercent: number;
  };
  manualMode: {
    budget: number;
    timeLimit: number; // in hours
    stopLossValue: number;
    profitLevels: number[];
  };
  parentalControls: {
    enabled: boolean;
    maxBudget: number;
    maxTradesPerDay: number;
    requireApproval: boolean;
  };
}

export interface TradingPerformance {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  averageProfit: number;
  averageLoss: number;
  bestTrade: number;
  worstTrade: number;
  currentStreak: number;
  longestWinStreak: number;
  longestLossStreak: number;
}

export interface CoinAnalysis {
  coinSymbol: string;
  price: number;
  change24h: number;
  changePercent24h: number;
  marketCap: number;
  volume24h: number;
  customMetrics: {
    platformScore: number;
    communityActivity: number;
    developmentActivity: number;
    adoptionRate: number;
  };
  technicalAnalysis: {
    trend: 'bullish' | 'bearish' | 'neutral';
    support: number;
    resistance: number;
    rsi: number;
    macd: string;
    movingAverages: {
      sma20: number;
      sma50: number;
      sma200: number;
    };
  };
  marketData: {
    rank: number;
    circulatingSupply: number;
    totalSupply: number;
    maxSupply?: number;
    ath: number;
    atl: number;
    athChangePercent: number;
    atlChangePercent: number;
  };
  news: NewsItem[];
  lastUpdated: Date;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: Date;
  relevanceScore: number;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface TradingBotTransaction {
  id: string;
  botId: string;
  type: 'open_position' | 'close_position' | 'stop_loss' | 'take_profit';
  coinSymbol: string;
  quantity: number;
  price: number;
  value: number;
  aiTokensUsed: number;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
  transactionHash?: string;
}

export interface TradingBotAlert {
  id: string;
  botId: string;
  type: 'position_opened' | 'position_closed' | 'stop_loss_triggered' | 'take_profit_triggered' | 'low_ai_tokens' | 'budget_exceeded';
  message: string;
  coinSymbol: string;
  value?: number;
  timestamp: Date;
  isRead: boolean;
}

export interface ParentalTradingSettings {
  userId: string;
  childUserId: string;
  tradingEnabled: boolean;
  maxBudget: number;
  maxTradesPerDay: number;
  requireApproval: boolean;
  allowedCoins: string[];
  autoModeAllowed: boolean;
  riskLevel: 'conservative' | 'moderate' | 'aggressive';
  lastUpdated: Date;
}
