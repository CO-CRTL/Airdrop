import { Alert } from 'react-native';
import ProfanityFilterService, { UsernameValidationResult } from './ProfanityFilterService';

export interface UsernameValidationConfig {
  enableProfanityFilter: boolean;
  enableLengthValidation: boolean;
  enablePatternValidation: boolean;
  enableUniquenessCheck: boolean;
  minLength: number;
  maxLength: number;
  allowedCharacters: RegExp;
  blockedPatterns: RegExp[];
  reservedUsernames: string[];
}

export interface UsernameCheckResult {
  isValid: boolean;
  isAvailable: boolean;
  sanitizedUsername?: string;
  error?: string;
  suggestions?: string[];
  warnings?: string[];
}

class UsernameValidationService {
  private static instance: UsernameValidationService;
  private config: UsernameValidationConfig;
  private profanityFilter: ProfanityFilterService;
  private usedUsernames: Set<string> = new Set();

  private constructor() {
    this.profanityFilter = ProfanityFilterService.getInstance();
    this.config = {
      enableProfanityFilter: true,
      enableLengthValidation: true,
      enablePatternValidation: true,
      enableUniquenessCheck: true,
      minLength: 3,
      maxLength: 20,
      allowedCharacters: /^[a-zA-Z0-9_-]+$/,
      blockedPatterns: [
        /^admin$/i,
        /^administrator$/i,
        /^moderator$/i,
        /^mod$/i,
        /^staff$/i,
        /^support$/i,
        /^help$/i,
        /^root$/i,
        /^system$/i,
        /^test$/i,
        /^user$/i,
        /^guest$/i,
        /^anonymous$/i,
        /^null$/i,
        /^undefined$/i,
        /^api$/i,
        /^bot$/i,
        /^service$/i,
        /^official$/i,
        /^company$/i,
        /^organization$/i,
        /^team$/i,
        /^group$/i,
        /^community$/i,
        /^public$/i,
        /^private$/i,
        /^internal$/i,
        /^external$/i,
        /^local$/i,
        /^global$/i,
        /^universal$/i,
        /^generic$/i,
        /^default$/i,
        /^standard$/i,
        /^basic$/i,
        /^premium$/i,
        /^pro$/i,
        /^plus$/i,
        /^max$/i,
        /^min$/i,
        /^new$/i,
        /^old$/i,
        /^temp$/i,
        /^temporary$/i,
        /^permanent$/i,
        /^final$/i,
        /^draft$/i,
        /^beta$/i,
        /^alpha$/i,
        /^gamma$/i,
        /^delta$/i,
        /^omega$/i,
        /^sigma$/i,
        /^theta$/i,
        /^phi$/i,
        /^psi$/i,
        /^omega$/i,
        /^lambda$/i,
        /^mu$/i,
        /^nu$/i,
        /^xi$/i,
        /^omicron$/i,
        /^pi$/i,
        /^rho$/i,
        /^tau$/i,
        /^upsilon$/i,
        /^chi$/i,
        /^omega$/i,
      ],
      reservedUsernames: [
        'admin', 'administrator', 'moderator', 'mod', 'staff', 'support', 'help',
        'root', 'system', 'test', 'user', 'guest', 'anonymous', 'null', 'undefined',
        'api', 'bot', 'service', 'official', 'company', 'organization', 'team',
        'group', 'community', 'public', 'private', 'internal', 'external', 'local',
        'global', 'universal', 'generic', 'default', 'standard', 'basic', 'premium',
        'pro', 'plus', 'max', 'min', 'new', 'old', 'temp', 'temporary', 'permanent',
        'final', 'draft', 'beta', 'alpha', 'gamma', 'delta', 'omega', 'sigma',
        'theta', 'phi', 'psi', 'omega', 'lambda', 'mu', 'nu', 'xi', 'omicron',
        'pi', 'rho', 'tau', 'upsilon', 'chi', 'omega'
      ]
    };
  }

  public static getInstance(): UsernameValidationService {
    if (!UsernameValidationService.instance) {
      UsernameValidationService.instance = new UsernameValidationService();
    }
    return UsernameValidationService.instance;
  }

  /**
   * Configure username validation settings
   */
  public configure(config: Partial<UsernameValidationConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Validate a username comprehensively
   */
  public async validateUsername(username: string): Promise<UsernameCheckResult> {
    const result: UsernameCheckResult = {
      isValid: true,
      isAvailable: true,
      warnings: []
    };

    // Trim whitespace
    const trimmedUsername = username.trim();

    // Check if username is empty
    if (!trimmedUsername) {
      return {
        isValid: false,
        isAvailable: false,
        error: 'Username cannot be empty',
        suggestions: this.generateSuggestions('user')
      };
    }

    // Length validation
    if (this.config.enableLengthValidation) {
      if (trimmedUsername.length < this.config.minLength) {
        return {
          isValid: false,
          isAvailable: false,
          error: `Username must be at least ${this.config.minLength} characters long`,
          suggestions: this.generateSuggestions(trimmedUsername)
        };
      }

      if (trimmedUsername.length > this.config.maxLength) {
        return {
          isValid: false,
          isAvailable: false,
          error: `Username must be no more than ${this.config.maxLength} characters long`,
          suggestions: this.generateSuggestions(trimmedUsername.substring(0, this.config.maxLength))
        };
      }
    }

    // Character validation
    if (!this.config.allowedCharacters.test(trimmedUsername)) {
      return {
        isValid: false,
        isAvailable: false,
        error: 'Username contains invalid characters. Only letters, numbers, underscores, and hyphens are allowed',
        suggestions: this.generateSuggestions(this.sanitizeUsername(trimmedUsername))
      };
    }

    // Pattern validation
    if (this.config.enablePatternValidation) {
      const blockedPattern = this.config.blockedPatterns.find(pattern => pattern.test(trimmedUsername));
      if (blockedPattern) {
        return {
          isValid: false,
          isAvailable: false,
          error: 'This username is not allowed',
          suggestions: this.generateSuggestions(trimmedUsername)
        };
      }
    }

    // Reserved username check
    if (this.config.reservedUsernames.includes(trimmedUsername.toLowerCase())) {
      return {
        isValid: false,
        isAvailable: false,
        error: 'This username is reserved',
        suggestions: this.generateSuggestions(trimmedUsername)
      };
    }

    // Profanity filter
    if (this.config.enableProfanityFilter) {
      const profanityResult = this.profanityFilter.validateUsername(trimmedUsername);
      if (!profanityResult.isValid) {
        return {
          isValid: false,
          isAvailable: false,
          error: profanityResult.error || 'Username contains inappropriate content',
          suggestions: profanityResult.suggestions || this.generateSuggestions(trimmedUsername)
        };
      }
      
      if (profanityResult.sanitizedUsername) {
        result.sanitizedUsername = profanityResult.sanitizedUsername;
        result.warnings?.push('Username was sanitized to remove inappropriate content');
      }
    }

    // Uniqueness check
    if (this.config.enableUniquenessCheck) {
      const isAvailable = await this.checkUsernameAvailability(trimmedUsername);
      if (!isAvailable) {
        return {
          isValid: true,
          isAvailable: false,
          error: 'Username is already taken',
          suggestions: this.generateSuggestions(trimmedUsername)
        };
      }
    }

    // Additional validations
    const additionalChecks = this.performAdditionalChecks(trimmedUsername);
    if (!additionalChecks.isValid) {
      return {
        isValid: false,
        isAvailable: false,
        error: additionalChecks.error,
        suggestions: additionalChecks.suggestions
      };
    }

    if (additionalChecks.warnings) {
      result.warnings?.push(...additionalChecks.warnings);
    }

    return result;
  }

  /**
   * Check if username is available
   */
  private async checkUsernameAvailability(username: string): Promise<boolean> {
    // Check local cache first
    if (this.usedUsernames.has(username.toLowerCase())) {
      return false;
    }

    // In a real app, you would check against your database
    // For now, we'll simulate a database check
    try {
      // Simulate API call to check username availability
      const response = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`);
      const data = await response.json();
      return data.available;
    } catch (error) {
      // If API is not available, use local cache
      console.warn('Username availability check failed, using local cache');
      return !this.usedUsernames.has(username.toLowerCase());
    }
  }

  /**
   * Perform additional username checks
   */
  private performAdditionalChecks(username: string): { isValid: boolean; error?: string; suggestions?: string[]; warnings?: string[] } {
    const warnings: string[] = [];

    // Check for consecutive special characters
    if (/([_-])\1/.test(username)) {
      warnings.push('Avoid consecutive special characters');
    }

    // Check for starting/ending with special characters
    if (/^[_-]|[_-]$/.test(username)) {
      warnings.push('Username should not start or end with special characters');
    }

    // Check for all numbers
    if (/^\d+$/.test(username)) {
      warnings.push('Username should contain at least one letter');
    }

    // Check for all special characters
    if (/^[_-]+$/.test(username)) {
      return {
        isValid: false,
        error: 'Username must contain letters or numbers',
        suggestions: this.generateSuggestions('user')
      };
    }

    // Check for very common patterns
    if (this.isVeryCommonPattern(username)) {
      warnings.push('This username pattern is very common, consider something more unique');
    }

    return {
      isValid: true,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }

  /**
   * Check if username follows a very common pattern
   */
  private isVeryCommonPattern(username: string): boolean {
    const commonPatterns = [
      /^user\d+$/i,
      /^player\d+$/i,
      /^gamer\d+$/i,
      /^member\d+$/i,
      /^friend\d+$/i,
      /^test\d+$/i,
      /^demo\d+$/i,
      /^sample\d+$/i,
      /^example\d+$/i,
      /^new\d+$/i,
      /^old\d+$/i,
      /^temp\d+$/i,
      /^temp\d+$/i,
      /^admin\d+$/i,
      /^mod\d+$/i,
      /^staff\d+$/i,
      /^support\d+$/i,
      /^help\d+$/i,
      /^bot\d+$/i,
      /^service\d+$/i,
      /^api\d+$/i,
      /^system\d+$/i,
      /^root\d+$/i,
      /^guest\d+$/i,
      /^anonymous\d+$/i,
      /^null\d+$/i,
      /^undefined\d+$/i,
      /^company\d+$/i,
      /^organization\d+$/i,
      /^team\d+$/i,
      /^group\d+$/i,
      /^community\d+$/i,
      /^public\d+$/i,
      /^private\d+$/i,
      /^internal\d+$/i,
      /^external\d+$/i,
      /^local\d+$/i,
      /^global\d+$/i,
      /^universal\d+$/i,
      /^generic\d+$/i,
      /^default\d+$/i,
      /^standard\d+$/i,
      /^basic\d+$/i,
      /^premium\d+$/i,
      /^pro\d+$/i,
      /^plus\d+$/i,
      /^max\d+$/i,
      /^min\d+$/i,
      /^new\d+$/i,
      /^old\d+$/i,
      /^temp\d+$/i,
      /^temporary\d+$/i,
      /^permanent\d+$/i,
      /^final\d+$/i,
      /^draft\d+$/i,
      /^beta\d+$/i,
      /^alpha\d+$/i,
      /^gamma\d+$/i,
      /^delta\d+$/i,
      /^omega\d+$/i,
      /^sigma\d+$/i,
      /^theta\d+$/i,
      /^phi\d+$/i,
      /^psi\d+$/i,
      /^omega\d+$/i,
      /^lambda\d+$/i,
      /^mu\d+$/i,
      /^nu\d+$/i,
      /^xi\d+$/i,
      /^omicron\d+$/i,
      /^pi\d+$/i,
      /^rho\d+$/i,
      /^tau\d+$/i,
      /^upsilon\d+$/i,
      /^chi\d+$/i,
      /^omega\d+$/i,
    ];

    return commonPatterns.some(pattern => pattern.test(username));
  }

  /**
   * Sanitize username by removing invalid characters
   */
  private sanitizeUsername(username: string): string {
    return username.replace(/[^a-zA-Z0-9_-]/g, '');
  }

  /**
   * Generate username suggestions
   */
  private generateSuggestions(baseUsername: string): string[] {
    const suggestions: string[] = [];
    const cleanBase = this.sanitizeUsername(baseUsername).toLowerCase();
    
    if (cleanBase.length === 0) {
      return ['user123', 'player456', 'gamer789', 'member001', 'friend2024'];
    }

    // Add numbers
    for (let i = 1; i <= 5; i++) {
      suggestions.push(`${cleanBase}${i}`);
      suggestions.push(`${cleanBase}${i.toString().padStart(2, '0')}`);
    }

    // Add common suffixes
    const suffixes = ['user', 'player', 'gamer', 'member', 'friend', 'pro', 'master', 'king', 'queen', 'star'];
    for (const suffix of suffixes) {
      suggestions.push(`${cleanBase}${suffix}`);
      suggestions.push(`${suffix}${cleanBase}`);
    }

    // Add random words
    const randomWords = ['cool', 'awesome', 'great', 'amazing', 'fantastic', 'wonderful', 'excellent', 'super', 'mega', 'ultra'];
    for (const word of randomWords) {
      suggestions.push(`${cleanBase}${word}`);
      suggestions.push(`${word}${cleanBase}`);
    }

    // Remove duplicates and limit to 10 suggestions
    return [...new Set(suggestions)].slice(0, 10);
  }

  /**
   * Mark username as used
   */
  public markUsernameAsUsed(username: string): void {
    this.usedUsernames.add(username.toLowerCase());
  }

  /**
   * Mark username as available
   */
  public markUsernameAsAvailable(username: string): void {
    this.usedUsernames.delete(username.toLowerCase());
  }

  /**
   * Get current configuration
   */
  public getConfig(): UsernameValidationConfig {
    return { ...this.config };
  }

  /**
   * Show username validation error with suggestions
   */
  public showValidationError(username: string, result: UsernameCheckResult): void {
    if (result.suggestions && result.suggestions.length > 0) {
      Alert.alert(
        'Invalid Username',
        `${result.error}\n\nSuggestions:\n${result.suggestions.slice(0, 5).join('\n')}`,
        [
          { text: 'OK', style: 'default' },
          { text: 'Use Suggestion', onPress: () => {
            // This would be handled by the calling component
            console.log('User selected suggestion');
          }}
        ]
      );
    } else {
      Alert.alert('Invalid Username', result.error || 'Please choose a different username');
    }
  }

  /**
   * Show username validation warnings
   */
  public showValidationWarnings(warnings: string[]): void {
    Alert.alert(
      'Username Warnings',
      warnings.join('\n'),
      [{ text: 'OK', style: 'default' }]
    );
  }
}

export default UsernameValidationService.getInstance();
