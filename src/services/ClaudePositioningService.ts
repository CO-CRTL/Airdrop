export interface ClaudeMode {
  id: 'claude' | 'claude_plus';
  name: string;
  description: string;
  position: 'before_play' | 'after_play';
  creditsRequired: number;
  capabilities: string[];
  initialMessage: string;
  offlineCapable: boolean;
  coinSwapEnabled: boolean;
}

export interface ClaudeInitialMessage {
  mode: 'claude' | 'claude_plus';
  message: string;
  includesCoinSwap: boolean;
  includesOfflineInfo: boolean;
  customInstructions?: string;
}

class ClaudePositioningService {
  private static instance: ClaudePositioningService;
  
  private readonly CLAUDE_MODES: ClaudeMode[] = [
    {
      id: 'claude',
      name: 'Claude',
      description: 'Free AI assistant for game knowledge and general questions',
      position: 'before_play',
      creditsRequired: 0,
      capabilities: [
        'Game knowledge and strategies',
        'General questions and answers',
        'Offline functionality',
        'Basic assistance'
      ],
      initialMessage: 'Try me offline! I can help with game knowledge and answer your questions even when you\'re not connected to the internet.',
      offlineCapable: true,
      coinSwapEnabled: true
    },
    {
      id: 'claude_plus',
      name: 'Claude+',
      description: 'Premium AI assistant with advanced capabilities',
      position: 'after_play',
      creditsRequired: 1,
      capabilities: [
        'Advanced AI assistance',
        'Creative content generation',
        'Complex problem solving',
        'Multi-modal interactions',
        'Real-time processing'
      ],
      initialMessage: 'I can help you learn about cryptocurrencies and provide guidance on trading platforms. I cannot execute transactions, but I can educate you about ADA, BTC, ETH, USDC, USDT, DOGE, MATIC, SOL and more!',
      offlineCapable: false,
      coinSwapEnabled: false // Disabled for compliance - Claude cannot execute transactions
    }
  ];
  
  private constructor() {}

  public static getInstance(): ClaudePositioningService {
    if (!ClaudePositioningService.instance) {
      ClaudePositioningService.instance = new ClaudePositioningService();
    }
    return ClaudePositioningService.instance;
  }

  /**
   * Get Claude mode configuration
   */
  public getClaudeMode(modeId: 'claude' | 'claude_plus'): ClaudeMode | null {
    return this.CLAUDE_MODES.find(mode => mode.id === modeId) || null;
  }

  /**
   * Get all Claude modes
   */
  public getAllClaudeModes(): ClaudeMode[] {
    return [...this.CLAUDE_MODES];
  }

  /**
   * Get Claude modes by position
   */
  public getClaudeModesByPosition(position: 'before_play' | 'after_play'): ClaudeMode[] {
    return this.CLAUDE_MODES.filter(mode => mode.position === position);
  }

  /**
   * Get initial message for Claude mode
   */
  public getInitialMessage(modeId: 'claude' | 'claude_plus'): ClaudeInitialMessage {
    const mode = this.getClaudeMode(modeId);
    if (!mode) {
      throw new Error(`Claude mode ${modeId} not found`);
    }

    return {
      mode: modeId,
      message: mode.initialMessage,
      includesCoinSwap: mode.coinSwapEnabled,
      includesOfflineInfo: mode.offlineCapable,
      customInstructions: this.getCustomInstructions(modeId)
    };
  }

  /**
   * Get custom instructions for Claude mode
   */
  private getCustomInstructions(modeId: 'claude' | 'claude_plus'): string {
    switch (modeId) {
      case 'claude':
        return `You are Claude, a helpful AI assistant specialized in game knowledge and general questions. 

Key capabilities:
- Answer questions about games, strategies, and mechanics
- Provide general knowledge and assistance
- Work offline when needed
- Help with basic problem solving

Remember:
- You're positioned before the Play button
- You're free to use (no credits required)
- You can work offline
- Focus on game-related knowledge and general help`;

      case 'claude_plus':
        return `You are Claude+, a premium AI assistant with advanced capabilities.

Key capabilities:
- Advanced AI assistance and problem solving
- Creative content generation
- Multi-modal interactions
- Real-time processing and analysis
- Complex reasoning and decision making

Remember:
- You're positioned after the Play button
- You require 1 credit per interaction
- You have access to advanced features
- You can help with coin swapping and wallet operations
- You provide premium-level assistance`;

      default:
        return '';
    }
  }

  /**
   * Check if Claude mode supports offline functionality
   */
  public isOfflineCapable(modeId: 'claude' | 'claude_plus'): boolean {
    const mode = this.getClaudeMode(modeId);
    return mode?.offlineCapable || false;
  }

  /**
   * Check if Claude mode supports coin swapping
   */
  public supportsCoinSwap(modeId: 'claude' | 'claude_plus'): boolean {
    const mode = this.getClaudeMode(modeId);
    return mode?.coinSwapEnabled || false;
  }

  /**
   * Get available coins for swapping
   */
  public getAvailableCoins(): string[] {
    return ['ADA', 'BTC', 'ETH', 'USDC', 'USDT', 'DOGE', 'MATIC', 'SOL'];
  }

  /**
   * Get coin swap instructions
   */
  public getCoinSwapInstructions(): string {
    return `Coin Swap Instructions:
1. Type "Swap [amount] [from_coin] to [to_coin]" in the prompt box
2. Or use your wallet to initiate the swap
3. Available coins: ${this.getAvailableCoins().join(', ')}
4. Swaps are processed through our secure bridge system
5. You'll receive confirmation once the swap is complete`;
  }

  /**
   * Get offline capability information
   */
  public getOfflineCapabilityInfo(): string {
    return `Offline Capability:
- Claude can work without internet connection
- Pre-downloaded knowledge base for game information
- Basic question answering and assistance
- Limited to cached information and general knowledge
- Perfect for when you're on the go or have poor connectivity`;
  }

  /**
   * Get positioning explanation
   */
  public getPositioningExplanation(): string {
    return `Claude Positioning:
- Claude (Free): Positioned before Play button, focused on game knowledge
- Claude+ (Premium): Positioned after Play button, advanced capabilities
- This positioning helps users understand the difference between free and premium features
- Claude is for basic help, Claude+ is for advanced assistance`;
  }

  /**
   * Validate Claude mode usage
   */
  public validateClaudeUsage(
    modeId: 'claude' | 'claude_plus',
    userCredits: number,
    isOnline: boolean
  ): {
    canUse: boolean;
    reason?: string;
    suggestions?: string[];
  } {
    const mode = this.getClaudeMode(modeId);
    if (!mode) {
      return {
        canUse: false,
        reason: 'Claude mode not found',
        suggestions: ['Please select a valid Claude mode']
      };
    }

    // Check credits for Claude+
    if (modeId === 'claude_plus' && userCredits < mode.creditsRequired) {
      return {
        canUse: false,
        reason: `Insufficient credits. Need ${mode.creditsRequired} credits for Claude+`,
        suggestions: [
          'Complete Play actions to earn credits',
          'Purchase credit packages',
          'Use Claude (free) instead'
        ]
      };
    }

    // Check offline capability
    if (!isOnline && !mode.offlineCapable) {
      return {
        canUse: false,
        reason: 'Claude+ requires internet connection',
        suggestions: [
          'Check your internet connection',
          'Use Claude (offline capable) instead'
        ]
      };
    }

    return {
      canUse: true
    };
  }

  /**
   * Get mode comparison
   */
  public getModeComparison(): {
    claude: {
      name: string;
      position: string;
      credits: string;
      offline: string;
      coinSwap: string;
      bestFor: string[];
    };
    claude_plus: {
      name: string;
      position: string;
      credits: string;
      offline: string;
      coinSwap: string;
      bestFor: string[];
    };
  } {
    return {
      claude: {
        name: 'Claude',
        position: 'Before Play button',
        credits: 'Free (0 credits)',
        offline: 'Yes, works offline',
        coinSwap: 'Yes, basic swapping',
        bestFor: [
          'Game knowledge questions',
          'Basic assistance',
          'Offline help',
          'General information'
        ]
      },
      claude_plus: {
        name: 'Claude+',
        position: 'After Play button',
        credits: 'Premium (1 credit)',
        offline: 'No, requires internet',
        coinSwap: 'Yes, advanced swapping',
        bestFor: [
          'Advanced AI assistance',
          'Creative content generation',
          'Complex problem solving',
          'Real-time processing'
        ]
      }
    };
  }
}

export default ClaudePositioningService;
