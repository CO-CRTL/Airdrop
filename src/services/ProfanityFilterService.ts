import { Alert } from 'react-native';

export interface UsernameValidationResult {
  isValid: boolean;
  sanitizedUsername?: string;
  error?: string;
  suggestions?: string[];
}

export interface ProfanityFilterConfig {
  enabled: boolean;
  strictMode: boolean;
  allowNumbers: boolean;
  allowSpecialChars: boolean;
  minLength: number;
  maxLength: number;
  customBlockedWords: string[];
  customAllowedWords: string[];
}

class ProfanityFilterService {
  private static instance: ProfanityFilterService;
  private config: ProfanityFilterConfig;
  
  // Comprehensive list of inappropriate words and phrases
  private profanityList: Set<string> = new Set([
    // Explicit profanity
    'fuck', 'fucking', 'fucked', 'fucker', 'fuckers', 'fucks',
    'shit', 'shitting', 'shitted', 'shitter', 'shitters', 'shits',
    'bitch', 'bitches', 'bitching', 'bitched',
    'ass', 'asses', 'asshole', 'assholes', 'asswipe', 'asswipes',
    'damn', 'damned', 'damning', 'dammit',
    'hell', 'hells', 'hellish',
    'crap', 'craps', 'crapping', 'crapped',
    'piss', 'pissing', 'pissed', 'pisser', 'pissers',
    'dick', 'dicks', 'dickhead', 'dickheads',
    'cock', 'cocks', 'cockhead', 'cockheads',
    'pussy', 'pussies', 'pussys',
    'whore', 'whores', 'whoring', 'whored',
    'slut', 'sluts', 'slutting', 'slutty',
    'bastard', 'bastards', 'bastardy',
    'retard', 'retards', 'retarded', 'retarding',
    'gay', 'gays', 'gayness', 'gayest',
    'lesbian', 'lesbians', 'lesbianism',
    'fag', 'fags', 'faggot', 'faggots',
    'nigger', 'niggers', 'nigga', 'niggas',
    'chink', 'chinks', 'chinky',
    'spic', 'spics', 'spicky',
    'kike', 'kikes', 'kikey',
    'wetback', 'wetbacks',
    'cracker', 'crackers',
    'honky', 'honkies',
    'coon', 'coons', 'coony',
    'jap', 'japs', 'jappy',
    'gook', 'gooks', 'gooky',
    'towelhead', 'towelheads',
    'sandnigger', 'sandniggers',
    'beaner', 'beaners',
    'wetback', 'wetbacks',
    'spic', 'spics',
    'cholo', 'cholos',
    'wetback', 'wetbacks',
    
    // Sexual content
    'sex', 'sexual', 'sexuality', 'sexing', 'sexed',
    'porn', 'porno', 'pornography', 'pornographic',
    'xxx', 'xxxx', 'xxxxx',
    'nude', 'nudes', 'nudity', 'naked', 'nakedness',
    'boob', 'boobs', 'boobies', 'tits', 'titties',
    'breast', 'breasts', 'breasted',
    'nipple', 'nipples', 'nippled',
    'vagina', 'vaginas', 'vaginal',
    'penis', 'penises', 'penile',
    'dildo', 'dildos', 'vibrator', 'vibrators',
    'masturbate', 'masturbating', 'masturbated', 'masturbation',
    'orgasm', 'orgasms', 'orgasmic',
    'cum', 'cums', 'cumming', 'came',
    'sperm', 'sperms', 'spermic',
    'ejaculate', 'ejaculating', 'ejaculated', 'ejaculation',
    
    // Violence and threats
    'kill', 'kills', 'killing', 'killed', 'killer', 'killers',
    'murder', 'murders', 'murdering', 'murdered', 'murderer', 'murderers',
    'death', 'deaths', 'dying', 'died', 'die', 'dies',
    'suicide', 'suicides', 'suicidal', 'suiciding',
    'bomb', 'bombs', 'bombing', 'bombed', 'bomber', 'bombers',
    'terrorist', 'terrorists', 'terrorism', 'terroristic',
    'rape', 'rapes', 'raping', 'raped', 'rapist', 'rapists',
    'abuse', 'abuses', 'abusing', 'abused', 'abuser', 'abusers',
    'torture', 'tortures', 'torturing', 'tortured', 'torturer', 'torturers',
    'violence', 'violent', 'violently',
    'weapon', 'weapons', 'weaponized',
    'gun', 'guns', 'gunning', 'gunned',
    'knife', 'knives', 'knifing', 'knifed',
    'sword', 'swords', 'swording', 'sworded',
    
    // Drugs and alcohol
    'drug', 'drugs', 'drugging', 'drugged', 'druggie', 'druggies',
    'cocaine', 'cocaines', 'coke', 'cokes',
    'heroin', 'heroins', 'heroine', 'heroines',
    'marijuana', 'marijuanas', 'weed', 'weeds', 'pot', 'pots',
    'cannabis', 'cannabises', 'hash', 'hashish',
    'lsd', 'acid', 'acids',
    'ecstasy', 'ecstasies', 'molly', 'mollies',
    'meth', 'meths', 'methamphetamine', 'methamphetamines',
    'crack', 'cracks', 'cracking', 'cracked',
    'alcohol', 'alcohols', 'alcoholic', 'alcoholics',
    'drunk', 'drunks', 'drunken', 'drunkenness',
    'beer', 'beers', 'beering', 'beered',
    'wine', 'wines', 'wining', 'wined',
    'vodka', 'vodkas', 'whiskey', 'whiskeys',
    'rum', 'rums', 'gin', 'gins',
    
    // Hate speech and discrimination
    'hate', 'hates', 'hating', 'hated', 'hater', 'haters',
    'racist', 'racists', 'racism', 'racistic',
    'sexist', 'sexists', 'sexism', 'sexistic',
    'homophobic', 'homophobes', 'homophobia', 'homophobic',
    'transphobic', 'transphobes', 'transphobia', 'transphobic',
    'antisemitic', 'antisemites', 'antisemitism', 'antisemitic',
    'islamophobic', 'islamophobes', 'islamophobia', 'islamophobic',
    'xenophobic', 'xenophobes', 'xenophobia', 'xenophobic',
    'nazi', 'nazis', 'nazism', 'nazistic',
    'fascist', 'fascists', 'fascism', 'fascistic',
    'supremacist', 'supremacists', 'supremacy', 'supremacistic',
    'white power', 'white supremacy',
    'black power', 'black supremacy',
    'aryan', 'aryans', 'aryanism',
    'kkk', 'ku klux klan',
    
    // Scam and fraud terms
    'scam', 'scams', 'scamming', 'scammed', 'scammer', 'scammers',
    'fraud', 'frauds', 'frauding', 'frauded', 'frauder', 'frauders',
    'fake', 'fakes', 'faking', 'faked', 'faker', 'fakers',
    'phishing', 'phish', 'phished', 'phisher', 'phishers',
    'spam', 'spams', 'spamming', 'spammed', 'spammer', 'spammers',
    'hack', 'hacks', 'hacking', 'hacked', 'hacker', 'hackers',
    'steal', 'steals', 'stealing', 'stolen', 'stealer', 'stealers',
    'rob', 'robs', 'robbing', 'robbed', 'robber', 'robbers',
    'theft', 'thefts', 'thief', 'thieves', 'thieving', 'thieved',
    
    // Inappropriate references
    'hitler', 'hitlers', 'hitlerian',
    'stalin', 'stalins', 'stalinist',
    'mao', 'maos', 'maoist',
    'pol pot', 'pol pots',
    'mussolini', 'mussolinis', 'mussolinian',
    'franco', 'francos', 'francoist',
    'pinochet', 'pinochets', 'pinochetist',
    
    // Common misspellings and variations
    'fuk', 'fuking', 'fuked', 'fuker', 'fukers', 'fuks',
    'sh1t', 'sh1ting', 'sh1tted', 'sh1tter', 'sh1tters', 'sh1ts',
    'b1tch', 'b1tches', 'b1tching', 'b1tched',
    'a55', 'a55es', 'a55hole', 'a55holes', 'a55wipe', 'a55wipes',
    'd4mn', 'd4mned', 'd4mning', 'd4mmit',
    'h3ll', 'h3lls', 'h3llish',
    'cr4p', 'cr4ps', 'cr4pping', 'cr4pped',
    'p1ss', 'p1ssing', 'p1ssed', 'p1sser', 'p1ssers',
    'd1ck', 'd1cks', 'd1ckhead', 'd1ckheads',
    'c0ck', 'c0cks', 'c0ckhead', 'c0ckheads',
    'puss1', 'puss1es', 'puss1ys',
    'wh0re', 'wh0res', 'wh0ring', 'wh0red',
    'slut1', 'slut1s', 'slut1ting', 'slut1ty',
    'b4stard', 'b4stards', 'b4stardy',
    'r3tard', 'r3tards', 'r3tarded', 'r3tarding',
    'g4y', 'g4ys', 'g4yness', 'g4yest',
    'f4g', 'f4gs', 'f4ggot', 'f4ggots',
    'n1gger', 'n1ggers', 'n1gga', 'n1ggas',
    'ch1nk', 'ch1nks', 'ch1nky',
    'sp1c', 'sp1cs', 'sp1cky',
    'k1ke', 'k1kes', 'k1key',
    'w3tback', 'w3tbacks',
    'cr4cker', 'cr4ckers',
    'h0nky', 'h0nkies',
    'c00n', 'c00ns', 'c00ny',
    'j4p', 'j4ps', 'j4ppy',
    'g00k', 'g00ks', 'g00ky',
    't0welhead', 't0welheads',
    's4ndn1gger', 's4ndn1ggers',
    'b34ner', 'b34ners',
    'w3tback', 'w3tbacks',
    'sp1c', 'sp1cs',
    'ch0l0', 'ch0l0s',
    'w3tback', 'w3tbacks',
  ]);

  // Common username patterns that should be blocked
  private blockedPatterns: RegExp[] = [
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
  ];

  private constructor() {
    this.config = {
      enabled: true,
      strictMode: true,
      allowNumbers: true,
      allowSpecialChars: false,
      minLength: 3,
      maxLength: 20,
      customBlockedWords: [],
      customAllowedWords: [],
    };
  }

  public static getInstance(): ProfanityFilterService {
    if (!ProfanityFilterService.instance) {
      ProfanityFilterService.instance = new ProfanityFilterService();
    }
    return ProfanityFilterService.instance;
  }

  /**
   * Configure the profanity filter
   */
  public configure(config: Partial<ProfanityFilterConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Validate a username for appropriateness
   */
  public validateUsername(username: string): UsernameValidationResult {
    if (!this.config.enabled) {
      return { isValid: true, sanitizedUsername: username };
    }

    // Basic length validation
    if (username.length < this.config.minLength) {
      return {
        isValid: false,
        error: `Username must be at least ${this.config.minLength} characters long`,
        suggestions: this.generateSuggestions(username)
      };
    }

    if (username.length > this.config.maxLength) {
      return {
        isValid: false,
        error: `Username must be no more than ${this.config.maxLength} characters long`,
        suggestions: this.generateSuggestions(username.substring(0, this.config.maxLength))
      };
    }

    // Check for blocked patterns
    if (this.isBlockedPattern(username)) {
      return {
        isValid: false,
        error: 'This username is not allowed',
        suggestions: this.generateSuggestions(username)
      };
    }

    // Check for profanity
    const profanityCheck = this.checkProfanity(username);
    if (!profanityCheck.isClean) {
      if (this.config.strictMode) {
        return {
          isValid: false,
          error: 'Username contains inappropriate content',
          suggestions: this.generateSuggestions(username)
        };
      } else {
        // Try to sanitize
        const sanitized = this.sanitizeUsername(username);
        return {
          isValid: true,
          sanitizedUsername: sanitized,
          suggestions: this.generateSuggestions(sanitized)
        };
      }
    }

    // Check for special characters
    if (!this.config.allowSpecialChars && this.hasSpecialChars(username)) {
      return {
        isValid: false,
        error: 'Username contains special characters that are not allowed',
        suggestions: this.generateSuggestions(this.removeSpecialChars(username))
      };
    }

    // Check for numbers
    if (!this.config.allowNumbers && this.hasNumbers(username)) {
      return {
        isValid: false,
        error: 'Username contains numbers that are not allowed',
        suggestions: this.generateSuggestions(this.removeNumbers(username))
      };
    }

    return { isValid: true, sanitizedUsername: username };
  }

  /**
   * Check if username contains profanity
   */
  private checkProfanity(username: string): { isClean: boolean; foundWords: string[] } {
    const foundWords: string[] = [];
    const lowerUsername = username.toLowerCase();
    
    // Check for exact matches
    for (const word of this.profanityList) {
      if (lowerUsername.includes(word.toLowerCase())) {
        foundWords.push(word);
      }
    }

    // Check for custom blocked words
    for (const word of this.config.customBlockedWords) {
      if (lowerUsername.includes(word.toLowerCase())) {
        foundWords.push(word);
      }
    }

    // Check for variations and leetspeak
    const variations = this.generateVariations(lowerUsername);
    for (const variation of variations) {
      for (const word of this.profanityList) {
        if (variation.includes(word.toLowerCase())) {
          foundWords.push(word);
        }
      }
    }

    return {
      isClean: foundWords.length === 0,
      foundWords
    };
  }

  /**
   * Check if username matches blocked patterns
   */
  private isBlockedPattern(username: string): boolean {
    return this.blockedPatterns.some(pattern => pattern.test(username));
  }

  /**
   * Check if username has special characters
   */
  private hasSpecialChars(username: string): boolean {
    return /[^a-zA-Z0-9]/.test(username);
  }

  /**
   * Check if username has numbers
   */
  private hasNumbers(username: string): boolean {
    return /\d/.test(username);
  }

  /**
   * Remove special characters from username
   */
  private removeSpecialChars(username: string): string {
    return username.replace(/[^a-zA-Z0-9]/g, '');
  }

  /**
   * Remove numbers from username
   */
  private removeNumbers(username: string): string {
    return username.replace(/\d/g, '');
  }

  /**
   * Sanitize username by replacing inappropriate content
   */
  private sanitizeUsername(username: string): string {
    let sanitized = username;
    
    // Replace profanity with asterisks
    for (const word of this.profanityList) {
      const regex = new RegExp(word, 'gi');
      sanitized = sanitized.replace(regex, '*'.repeat(word.length));
    }

    // Replace custom blocked words
    for (const word of this.config.customBlockedWords) {
      const regex = new RegExp(word, 'gi');
      sanitized = sanitized.replace(regex, '*'.repeat(word.length));
    }

    return sanitized;
  }

  /**
   * Generate username variations for checking
   */
  private generateVariations(username: string): string[] {
    const variations: string[] = [];
    
    // Leetspeak variations
    const leetMap: { [key: string]: string } = {
      '0': 'o',
      '1': 'i',
      '3': 'e',
      '4': 'a',
      '5': 's',
      '6': 'g',
      '7': 't',
      '8': 'b',
      '@': 'a',
      '$': 's',
      '!': 'i',
      '+': 't',
    };

    let leetVariation = username;
    for (const [leet, normal] of Object.entries(leetMap)) {
      leetVariation = leetVariation.replace(new RegExp(leet, 'g'), normal);
    }
    variations.push(leetVariation);

    // Remove spaces and special characters
    variations.push(username.replace(/[^a-zA-Z0-9]/g, ''));
    
    // Add spaces between words
    variations.push(username.replace(/([a-z])([A-Z])/g, '$1 $2'));

    return variations;
  }

  /**
   * Generate username suggestions
   */
  private generateSuggestions(baseUsername: string): string[] {
    const suggestions: string[] = [];
    const cleanBase = this.removeSpecialChars(baseUsername).toLowerCase();
    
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
   * Add custom blocked words
   */
  public addBlockedWords(words: string[]): void {
    this.config.customBlockedWords.push(...words.map(w => w.toLowerCase()));
  }

  /**
   * Add custom allowed words (override blocked words)
   */
  public addAllowedWords(words: string[]): void {
    this.config.customAllowedWords.push(...words.map(w => w.toLowerCase()));
  }

  /**
   * Get current configuration
   */
  public getConfig(): ProfanityFilterConfig {
    return { ...this.config };
  }

  /**
   * Reset to default configuration
   */
  public resetConfig(): void {
    this.config = {
      enabled: true,
      strictMode: true,
      allowNumbers: true,
      allowSpecialChars: false,
      minLength: 3,
      maxLength: 20,
      customBlockedWords: [],
      customAllowedWords: [],
    };
  }

  /**
   * Show username validation error with suggestions
   */
  public showValidationError(username: string, result: UsernameValidationResult): void {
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
}

export default ProfanityFilterService.getInstance();
