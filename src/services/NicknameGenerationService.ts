export default class NicknameGenerationService {
  private static instance: NicknameGenerationService;

  private constructor() {}

  public static getInstance(): NicknameGenerationService {
    if (!NicknameGenerationService.instance) {
      NicknameGenerationService.instance = new NicknameGenerationService();
    }
    return NicknameGenerationService.instance;
  }

  /**
   * Generate a random nickname for display purposes
   */
  generateRandomNickname(): string {
    const adjectives = [
      'Swift', 'Bright', 'Cosmic', 'Lunar', 'Solar', 'Stellar', 'Nebula', 'Galaxy',
      'Quantum', 'Digital', 'Cyber', 'Neon', 'Crystal', 'Diamond', 'Golden', 'Silver',
      'Mystic', 'Ethereal', 'Celestial', 'Radiant', 'Luminous', 'Prismatic', 'Vibrant',
      'Dynamic', 'Electric', 'Magnetic', 'Atomic', 'Plasma', 'Fusion', 'Nova', 'Pulsar'
    ];

    const nouns = [
      'Explorer', 'Voyager', 'Pioneer', 'Navigator', 'Adventurer', 'Discoverer',
      'Wanderer', 'Seeker', 'Hunter', 'Guardian', 'Knight', 'Warrior', 'Mage',
      'Sage', 'Oracle', 'Prophet', 'Visionary', 'Dreamer', 'Creator', 'Builder',
      'Architect', 'Engineer', 'Scientist', 'Researcher', 'Scholar', 'Philosopher',
      'Artist', 'Poet', 'Musician', 'Dancer', 'Performer', 'Entertainer'
    ];

    const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
    const randomNumber = Math.floor(Math.random() * 9999) + 1;

    return `${randomAdjective}${randomNoun}${randomNumber}`;
  }

  /**
   * Generate a nickname based on wallet address (deterministic)
   */
  generateNicknameFromWallet(walletAddress: string): string {
    // Use first 8 characters of wallet address as seed
    const seed = walletAddress.substring(0, 8);
    const seedNumber = parseInt(seed, 16) || 0;

    const adjectives = [
      'Swift', 'Bright', 'Cosmic', 'Lunar', 'Solar', 'Stellar', 'Nebula', 'Galaxy',
      'Quantum', 'Digital', 'Cyber', 'Neon', 'Crystal', 'Diamond', 'Golden', 'Silver',
      'Mystic', 'Ethereal', 'Celestial', 'Radiant', 'Luminous', 'Prismatic', 'Vibrant',
      'Dynamic', 'Electric', 'Magnetic', 'Atomic', 'Plasma', 'Fusion', 'Nova', 'Pulsar'
    ];

    const nouns = [
      'Explorer', 'Voyager', 'Pioneer', 'Navigator', 'Adventurer', 'Discoverer',
      'Wanderer', 'Seeker', 'Hunter', 'Guardian', 'Knight', 'Warrior', 'Mage',
      'Sage', 'Oracle', 'Prophet', 'Visionary', 'Dreamer', 'Creator', 'Builder',
      'Architect', 'Engineer', 'Scientist', 'Researcher', 'Scholar', 'Philosopher',
      'Artist', 'Poet', 'Musician', 'Dancer', 'Performer', 'Entertainer'
    ];

    const adjectiveIndex = seedNumber % adjectives.length;
    const nounIndex = (seedNumber >> 4) % nouns.length;
    const number = (seedNumber >> 8) % 9999 + 1;

    return `${adjectives[adjectiveIndex]}${nouns[nounIndex]}${number}`;
  }

  /**
   * Generate deterministic Player<number> from wallet (preferred format)
   */
  generatePlayerNumberFromWallet(walletAddress: string): string {
    const seed = walletAddress?.replace(/[^0-9a-f]/gi, '').substring(0, 8) || '0';
    const seedNumber = parseInt(seed, 16) || Math.floor(Math.random() * 999999) + 1;
    const num = (seedNumber % 999999) + 1; // 1..999999
    return `Player${num}`;
  }

  /**
   * Enforce Player<number> format. Returns normalized value or null if invalid.
   */
  enforcePlayerNumberFormat(nickname: string): string | null {
    if (!nickname) return null;
    const m = nickname.match(/^Player(\d{1,6})$/);
    if (m) return nickname;
    // Attempt to extract trailing digits
    const digits = nickname.replace(/\D+/g, '').slice(-6);
    if (digits) return `Player${parseInt(digits, 10)}`;
    return null;
  }

  /**
   * Validate nickname to be strictly Player<number>
   */
  validatePlayerNickname(nickname: string): { isValid: boolean; message?: string } {
    if (!/^Player\d{1,6}$/.test(nickname)) {
      return { isValid: false, message: 'Name must be Player<number> (e.g., Player1234)' };
    }
    return { isValid: true };
  }

  /**
   * Validate nickname format
   */
  validateNickname(nickname: string): { isValid: boolean; message?: string } {
    if (!nickname || nickname.trim().length === 0) {
      return { isValid: false, message: 'Nickname cannot be empty' };
    }

    if (nickname.length < 3) {
      return { isValid: false, message: 'Nickname must be at least 3 characters' };
    }

    if (nickname.length > 20) {
      return { isValid: false, message: 'Nickname must be less than 20 characters' };
    }

    // Allow alphanumeric characters and some special characters
    const validPattern = /^[a-zA-Z0-9_-]+$/;
    if (!validPattern.test(nickname)) {
      return { isValid: false, message: 'Nickname can only contain letters, numbers, hyphens, and underscores' };
    }

    return { isValid: true };
  }

  /**
   * Format wallet address for display
   */
  formatWalletAddress(address: string, showFull: boolean = false): string {
    if (!address) return '';
    
    if (showFull) return address;
    
    if (address.length <= 20) return address;
    
    return `${address.substring(0, 8)}...${address.substring(address.length - 8)}`;
  }

  /**
   * Extract username from wallet address (first 8 chars)
   */
  getUsernameFromWallet(walletAddress: string): string {
    if (!walletAddress) return '';
    return walletAddress.substring(0, 8);
  }
}
