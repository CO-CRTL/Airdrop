import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ClaudeQuestion {
  id: string;
  question: string;
  answer: string;
  category: 'game_mechanics' | 'tokens' | 'education' | 'trading' | 'general';
  difficulty: 'easy' | 'medium' | 'hard';
  isFree: boolean;
  creditsRequired: number;
  tags: string[];
}

export interface ClaudeSession {
  id: string;
  userId: string;
  questions: ClaudeQuestion[];
  creditsUsed: number;
  startedAt: Date;
  lastActivity: Date;
}

export interface ClaudePlusStatus {
  hasClaudePlus: boolean;
  freeCredits: number;
  totalCredits: number;
  lastReset: Date;
  nextReset: Date;
}

class ClaudeHelpService {
  private static instance: ClaudeHelpService;
  private readonly CLAUDE_SESSIONS_KEY = 'claude_sessions';
  private readonly CLAUDE_PLUS_KEY = 'claude_plus_status';
  private readonly FREE_QUESTIONS_KEY = 'claude_free_questions';

  public static getInstance(): ClaudeHelpService {
    if (!ClaudeHelpService.instance) {
      ClaudeHelpService.instance = new ClaudeHelpService();
    }
    return ClaudeHelpService.instance;
  }

  /**
   * Get free questions about the game
   */
  public async getFreeGameQuestions(): Promise<ClaudeQuestion[]> {
    try {
      const data = await AsyncStorage.getItem(this.FREE_QUESTIONS_KEY);
      if (data) {
        return JSON.parse(data);
      }

      // Return default free questions
      return this.getDefaultFreeQuestions();
    } catch (error) {
      console.error('Error getting free game questions:', error);
      return this.getDefaultFreeQuestions();
    }
  }

  /**
   * Get default free questions about the game
   */
  private getDefaultFreeQuestions(): ClaudeQuestion[] {
    return [
      {
        id: 'q1',
        question: 'How do I earn Py tokens?',
        answer: 'You can earn Py tokens by completing quests, achievements, and educational courses. Py tokens are unclaimed rewards that become PY tokens when you claim them.',
        category: 'tokens',
        difficulty: 'easy',
        isFree: true,
        creditsRequired: 0,
        tags: ['py', 'tokens', 'earning'],
      },
      {
        id: 'q2',
        question: 'What is the difference between Py and PY tokens?',
        answer: 'Py tokens are unclaimed rewards that you earn from activities. PY tokens are claimed Py tokens that you can stake, trade, or withdraw from the platform.',
        category: 'tokens',
        difficulty: 'easy',
        isFree: true,
        creditsRequired: 0,
        tags: ['py', 'py_tokens', 'claiming'],
      },
      {
        id: 'q3',
        question: 'How do I increase my Education Rank?',
        answer: 'You increase your Education Rank by completing courses and earning ED points. Each course gives you ED points based on its Quality tier (I-V), and you need 100 ED points for Rank 1.',
        category: 'education',
        difficulty: 'easy',
        isFree: true,
        creditsRequired: 0,
        tags: ['education', 'rank', 'ed_points'],
      },
      {
        id: 'q4',
        question: 'What are Quality tiers in courses?',
        answer: 'Quality tiers (I-V) determine the difficulty and rewards of courses. Quality I gives 50 ED points, Quality V gives 1000 ED points. Higher tiers have more complex requirements.',
        category: 'education',
        difficulty: 'medium',
        isFree: true,
        creditsRequired: 0,
        tags: ['quality', 'tiers', 'courses'],
      },
      {
        id: 'q5',
        question: 'How do I stake my PY tokens?',
        answer: 'You can stake PY tokens by going to your wallet, clicking the stake button, and selecting "Stake PY". This increases your Py balance and earns you rewards.',
        category: 'tokens',
        difficulty: 'easy',
        isFree: true,
        creditsRequired: 0,
        tags: ['staking', 'py', 'rewards'],
      },
      {
        id: 'q6',
        question: 'What is the Zap system?',
        answer: 'The Zap system allows you to provide liquidity and earn rewards. You can Zap-in (add liquidity), Zap-out (remove liquidity), or Enchant (reinvest rewards).',
        category: 'game_mechanics',
        difficulty: 'medium',
        isFree: true,
        creditsRequired: 0,
        tags: ['zap', 'liquidity', 'rewards'],
      },
      {
        id: 'q7',
        question: 'How do I unlock Pro mode?',
        answer: 'Pro mode is unlocked when you reach Education Rank 10. It gives you access to advanced features like enhanced analytics, priority support, and premium content.',
        category: 'game_mechanics',
        difficulty: 'easy',
        isFree: true,
        creditsRequired: 0,
        tags: ['pro_mode', 'education_rank', 'features'],
      },
      {
        id: 'q8',
        question: 'What are AI Credits used for?',
        answer: 'AI Credits are used for AI services like AI Tutor (1 credit) and AI Generation (1 credit per image, 10 per video).',
        category: 'tokens',
        difficulty: 'medium',
        isFree: true,
        creditsRequired: 0,
        tags: ['ai_credits', 'ai_services'],
      },
      {
        id: 'q9',
        question: 'How do I complete the Investor Test?',
        answer: 'The Investor Test is a prerequisite for claiming tokens and using the Zap system. You can take it at any age, but withdrawals require 18+ (21+ with parental guidance).',
        category: 'game_mechanics',
        difficulty: 'easy',
        isFree: true,
        creditsRequired: 0,
        tags: ['investor_test', 'claiming', 'age_requirements'],
      },
      {
        id: 'q10',
        question: 'What are KOTL coins?',
        answer: 'KOTL (King of the Land) coins are the top 3 performing coins in each category (ALL, CO, PY, FUN). They get special Baby Blue highlights and premium styling.',
        category: 'game_mechanics',
        difficulty: 'medium',
        isFree: true,
        creditsRequired: 0,
        tags: ['kotl', 'top_coins', 'highlights'],
      },
    ];
  }

  /**
   * Get Claude+ status for a user
   */
  public async getClaudePlusStatus(userId: string): Promise<ClaudePlusStatus> {
    try {
      const data = await AsyncStorage.getItem(`${this.CLAUDE_PLUS_KEY}_${userId}`);
      if (data) {
        const status = JSON.parse(data);
        return {
          ...status,
          lastReset: new Date(status.lastReset),
          nextReset: new Date(status.nextReset),
        };
      }

      // Check if user is Active+Connect (gets 2 free credits)
      const isActiveConnect = await this.checkActiveConnectStatus(userId);
      const freeCredits = isActiveConnect ? 2 : 0;

      const status: ClaudePlusStatus = {
        hasClaudePlus: isActiveConnect,
        freeCredits,
        totalCredits: freeCredits,
        lastReset: new Date(),
        nextReset: new Date(Date.now() + 24 * 60 * 60 * 1000), // Reset daily
      };

      await this.saveClaudePlusStatus(userId, status);
      return status;
    } catch (error) {
      console.error('Error getting Claude+ status:', error);
      return {
        hasClaudePlus: false,
        freeCredits: 0,
        totalCredits: 0,
        lastReset: new Date(),
        nextReset: new Date(),
      };
    }
  }

  /**
   * Check if user has Active+Connect status
   */
  private async checkActiveConnectStatus(userId: string): Promise<boolean> {
    try {
      // This would check user's connection status
      // For now, return mock data
      return true; // Assume user is Active+Connect
    } catch (error) {
      console.error('Error checking Active+Connect status:', error);
      return false;
    }
  }

  /**
   * Use Claude+ credits
   */
  public async useClaudePlusCredits(userId: string, credits: number): Promise<boolean> {
    try {
      const status = await this.getClaudePlusStatus(userId);
      
      if (status.totalCredits < credits) {
        return false;
      }

      status.totalCredits -= credits;
      await this.saveClaudePlusStatus(userId, status);
      return true;
    } catch (error) {
      console.error('Error using Claude+ credits:', error);
      return false;
    }
  }

  /**
   * Reset daily Claude+ credits
   */
  public async resetDailyCredits(userId: string): Promise<void> {
    try {
      const status = await this.getClaudePlusStatus(userId);
      const now = new Date();
      
      if (now >= status.nextReset) {
        const isActiveConnect = await this.checkActiveConnectStatus(userId);
        status.freeCredits = isActiveConnect ? 2 : 0;
        status.totalCredits = status.freeCredits;
        status.lastReset = now;
        status.nextReset = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        
        await this.saveClaudePlusStatus(userId, status);
      }
    } catch (error) {
      console.error('Error resetting daily credits:', error);
    }
  }

  /**
   * Ask a question to Claude
   */
  public async askQuestion(
    userId: string,
    question: string,
    useClaudePlus: boolean = false
  ): Promise<{
    answer: string;
    creditsUsed: number;
    isFree: boolean;
  }> {
    try {
      // Check if it's a free game question
      const freeQuestions = await this.getFreeGameQuestions();
      const matchingQuestion = freeQuestions.find(q => 
        q.question.toLowerCase().includes(question.toLowerCase()) ||
        question.toLowerCase().includes(q.question.toLowerCase())
      );

      if (matchingQuestion) {
        return {
          answer: matchingQuestion.answer,
          creditsUsed: 0,
          isFree: true,
        };
      }

      // If using Claude+, check credits
      if (useClaudePlus) {
        const status = await this.getClaudePlusStatus(userId);
        if (status.totalCredits < 1) {
          return {
            answer: "You don't have enough Claude+ credits. Get Active+Connect status for 2 free credits daily!",
            creditsUsed: 0,
            isFree: false,
          };
        }

        await this.useClaudePlusCredits(userId, 1);
        
        // Simulate Claude+ response
        return {
          answer: `[Claude+ Response] ${question} - This is an advanced AI response using Claude+ credits.`,
          creditsUsed: 1,
          isFree: false,
        };
      }

      // Free general response
      return {
        answer: `[Free Response] ${question} - This is a basic response. Upgrade to Claude+ for advanced AI assistance!`,
        creditsUsed: 0,
        isFree: true,
      };
    } catch (error) {
      console.error('Error asking question:', error);
      return {
        answer: 'Sorry, I encountered an error. Please try again.',
        creditsUsed: 0,
        isFree: true,
      };
    }
  }

  /**
   * Save Claude+ status
   */
  private async saveClaudePlusStatus(userId: string, status: ClaudePlusStatus): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.CLAUDE_PLUS_KEY}_${userId}`,
        JSON.stringify(status)
      );
    } catch (error) {
      console.error('Error saving Claude+ status:', error);
    }
  }

  /**
   * Get Claude usage statistics
   */
  public async getClaudeUsageStats(userId: string): Promise<{
    totalQuestions: number;
    freeQuestions: number;
    claudePlusQuestions: number;
    creditsUsed: number;
    creditsRemaining: number;
  }> {
    try {
      // This would typically query user's question history
      // For now, return mock data
      const status = await this.getClaudePlusStatus(userId);
      
      return {
        totalQuestions: 0,
        freeQuestions: 0,
        claudePlusQuestions: 0,
        creditsUsed: 0,
        creditsRemaining: status.totalCredits,
      };
    } catch (error) {
      console.error('Error getting Claude usage stats:', error);
      return {
        totalQuestions: 0,
        freeQuestions: 0,
        claudePlusQuestions: 0,
        creditsUsed: 0,
        creditsRemaining: 0,
      };
    }
  }
}

export default ClaudeHelpService;
