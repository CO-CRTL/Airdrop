export interface PyToken {
  id: string;
  userId: string;
  amount: number;
  claimedAt?: Date;
  source: 'quest' | 'achievement' | 'staking' | 'education' | 'daily_bonus';
  sourceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PyBalance {
  userId: string;
  unclaimedPy: number;
  claimedPy: number;
  totalPy: number;
  lastUpdated: Date;
}

export interface PyTransaction {
  id: string;
  userId: string;
  type: 'earn' | 'claim' | 'stake' | 'transfer';
  amount: number;
  source: string;
  timestamp: Date;
  status: 'pending' | 'completed' | 'failed';
}

export interface StakingOption {
  id: string;
  type: 'ada' | 'py';
  name: string;
  description: string;
  apy: number;
  minAmount: number;
  lockPeriod: number; // in days
  isActive: boolean;
}

export interface StakingPosition {
  id: string;
  userId: string;
  optionId: string;
  amount: number;
  startDate: Date;
  endDate: Date;
  rewards: number;
  status: 'active' | 'completed' | 'cancelled';
}

export interface BridgeAsset {
  id: string;
  symbol: string;
  name: string;
  chain: string;
  contractAddress?: string;
  decimals: number;
  icon: string;
  isStable: boolean;
  isGold: boolean;
  isRealWorldAsset: boolean;
  bridgedSymbol?: string;
  bridgedName?: string;
}

export interface BridgeTransaction {
  id: string;
  userId: string;
  fromAsset: string;
  toAsset: string;
  fromAmount: number;
  toAmount: number;
  fromChain: string;
  toChain: string;
  oneTimeAddress: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

export interface QuestDifficulty {
  id: 'easy' | 'medium' | 'hard' | 'mythic';
  name: string;
  color: string;
  baseReward: number;
  multiplier: number;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  difficulty: QuestDifficulty['id'];
  category: string;
  reward: number; // Py reward
  requirements: {
    type: string;
    value: number;
    current: number;
  }[];
  isCompleted: boolean;
  expiresAt: Date;
  isDaily: boolean;
  isAccountWide: boolean;
  createdAt: Date;
}

export interface AchievementRarity {
  id: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  name: string;
  color: string;
  pyReward: number;
  multiplier: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  rarity: AchievementRarity['id'];
  pyReward: number;
  requirements: {
    type: string;
    value: number;
    current: number;
  }[];
  isUnlocked: boolean;
  unlockedAt?: Date;
  isHidden: boolean;
  isAccountWide: boolean;
  createdAt: Date;
}

export interface EducationRank {
  userId: string;
  level: number;
  experience: number;
  experienceToNext: number;
  totalExperience: number;
  rankName: string;
  benefits: string[];
  lastUpdated: Date;
}

export interface ContentPreferences {
  userId: string;
  feed: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  watch: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  listen: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  learn: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  lastUpdated: Date;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  name: string;
  bio: string;
  specialties: string[];
  experience: number;
  rating: number;
  totalStudents: number;
  classesCreated: number;
  maxClasses: number;
  isVerified: boolean;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  claudeReviewScore: number;
  flags: string[];
  createdAt: Date;
  lastReviewed: Date;
}

export interface Course {
  id: string;
  teacherId: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  format: 'pdf' | 'video' | 'interactive';
  content: string; // PDF content or video URL
  testQuestions: {
    id: string;
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
  }[];
  duration: number; // in minutes
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
