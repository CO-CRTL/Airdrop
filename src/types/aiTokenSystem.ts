export interface AIToken {
  id: string;
  userId: string;
  amount: number;
  claimedAt?: Date;
  source: 'connect' | 'active' | 'dispenser' | 'gift' | 'purchase';
  sourceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AITokenBalance {
  userId: string;
  unclaimedAi: number;
  claimedAi: number;
  totalAi: number;
  lastUpdated: Date;
}

export interface AITokenTransaction {
  id: string;
  userId: string;
  type: 'earn' | 'claim' | 'spend' | 'gift' | 'purchase';
  amount: number;
  source: string;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
}

export interface AIPackage {
  id: string;
  name: string;
  description: string;
  type: 'ai_trading_bot' | 'ai_tutor' | 'ai_generation' | 'ai_tax';
  aiCost: number;
  usdPrice: number;
  aiTokens: number; // $10 = 200 AI tokens
  quantity: number;
  isActive: boolean;
  features: string[];
  icon: string;
}

export interface AIPackagePurchase {
  id: string;
  userId: string;
  packageId: string;
  quantity: number;
  totalAiCost: number;
  totalUsdPrice: number;
  paymentMethod: 'ai_tokens' | 'btc' | 'ada';
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

export interface DispenserConfig {
  btcPrice: number;
  adaPrice: number;
  aiTokensPerDollar: number; // 20 AI tokens per $1
  isActive: boolean;
  lastUpdated: Date;
}

export interface AITradingBot {
  id: string;
  userId: string;
  name: string;
  strategy: 'conservative' | 'moderate' | 'aggressive';
  funds: {
    onChain: number;
    offChain: number;
    dummy: number;
  };
  isActive: boolean;
  performance: {
    totalReturn: number;
    winRate: number;
    trades: number;
  };
  createdAt: Date;
  lastActive: Date;
}

export interface AITutorSession {
  id: string;
  userId: string;
  packageId: string;
  type: 'homework' | 'personalized_learning' | 'general';
  isActive: boolean;
  messages: number;
  duration: number; // in minutes
  startedAt: Date;
  lastMessageAt: Date;
}

export interface AIGeneration {
  id: string;
  userId: string;
  packageId: string;
  type: 'image' | 'video' | 'audio' | 'content';
  prompt: string;
  result: string; // URL or content
  isCompleted: boolean;
  createdAt: Date;
  completedAt?: Date;
}

export interface AITax {
  id: string;
  userId: string;
  packageId: string;
  type: 'finance_recommendations' | 'recurring_payments' | 'tax_values' | 'tax_help';
  data: any; // Tax-related data
  recommendations: string[];
  isCompleted: boolean;
  createdAt: Date;
  completedAt?: Date;
}

