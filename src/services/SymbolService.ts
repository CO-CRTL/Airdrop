/**
 * Symbol Service
 * 
 * Symbols (not emojis) - big in gaming spheres
 * Add symbols next to GIFs in chat box
 * Symbol changes each time in "Notch style" load ups to advertise when switching screens
 */

export interface GameSymbol {
  id: string;
  symbol: string;
  name: string;
  category: 'gaming' | 'crypto' | 'tech' | 'social';
}

export default class SymbolService {
  private static instance: SymbolService;
  private currentSymbolIndex: number = 0;
  private symbols: GameSymbol[] = [
    // Gaming symbols
    { id: '1', symbol: '⚔️', name: 'Sword', category: 'gaming' },
    { id: '2', symbol: '🛡️', name: 'Shield', category: 'gaming' },
    { id: '3', symbol: '⚡', name: 'Lightning', category: 'gaming' },
    { id: '4', symbol: '🔥', name: 'Fire', category: 'gaming' },
    { id: '5', symbol: '❄️', name: 'Ice', category: 'gaming' },
    { id: '6', symbol: '💎', name: 'Diamond', category: 'gaming' },
    { id: '7', symbol: '⭐', name: 'Star', category: 'gaming' },
    { id: '8', symbol: '🎯', name: 'Target', category: 'gaming' },
    { id: '9', symbol: '🏆', name: 'Trophy', category: 'gaming' },
    { id: '10', symbol: '🎮', name: 'Gamepad', category: 'gaming' },
    // Crypto symbols
    { id: '11', symbol: '₿', name: 'Bitcoin', category: 'crypto' },
    { id: '12', symbol: 'Ξ', name: 'Ethereum', category: 'crypto' },
    { id: '13', symbol: '₳', name: 'Cardano', category: 'crypto' },
    { id: '14', symbol: 'Σ', name: 'Ergo', category: 'crypto' },
    // Tech symbols
    { id: '15', symbol: '⚙️', name: 'Gear', category: 'tech' },
    { id: '16', symbol: '🔧', name: 'Wrench', category: 'tech' },
    { id: '17', symbol: '💻', name: 'Computer', category: 'tech' },
    { id: '18', symbol: '📱', name: 'Mobile', category: 'tech' },
    // Social symbols
    { id: '19', symbol: '👥', name: 'People', category: 'social' },
    { id: '20', symbol: '💬', name: 'Chat', category: 'social' },
  ];

  private constructor() {}

  public static getInstance(): SymbolService {
    if (!SymbolService.instance) {
      SymbolService.instance = new SymbolService();
    }
    return SymbolService.instance;
  }

  /**
   * Get current symbol (changes on screen switch - Notch style)
   */
  getCurrentSymbol(): GameSymbol {
    return this.symbols[this.currentSymbolIndex % this.symbols.length];
  }

  /**
   * Rotate to next symbol (called on screen switch)
   * Notch style: Changes each time to advertise
   */
  rotateSymbol(): GameSymbol {
    this.currentSymbolIndex = (this.currentSymbolIndex + 1) % this.symbols.length;
    return this.getCurrentSymbol();
  }

  /**
   * Get all symbols
   */
  getAllSymbols(): GameSymbol[] {
    return this.symbols;
  }

  /**
   * Get symbols by category
   */
  getSymbolsByCategory(category: GameSymbol['category']): GameSymbol[] {
    return this.symbols.filter(s => s.category === category);
  }
}

