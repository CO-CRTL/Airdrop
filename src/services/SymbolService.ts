/**
 * Symbol Service
 * 
 * All symbols for chat bar and mouse hover
 * Keep existing mouse hovers, add all chat bar symbols
 * Trade symbol is: ⚛
 * All symbols via chat bar: ღ•⁂€™↑→↓⇝√∞░▲▶◀●☀☁☂☃☄★☆☉☐☑☚☛☜☝☞☟☠☢☣☪☮☯☸☹☺☻☼☽☾♔♕♖♗♘♚♛♜♝♞♟♡♨♩♪♫♬✈✉✎✓✔✘✚✞✟✠✡✦✧✩✪✮✯✹✿❀❁❂❄❅❆❝❞❣❤❥❦➤
 */

export interface GameSymbol {
  id: string;
  symbol: string;
  name: string;
  category: 'gaming' | 'crypto' | 'tech' | 'social' | 'weather' | 'music' | 'business' | 'arrows' | 'shapes' | 'misc';
  description?: string;
}

export default class SymbolService {
  private static instance: SymbolService;
  private currentSymbolIndex: number = 0;
  
  // Trade symbol
  public readonly TRADE_SYMBOL = '⚛';
  
  // All chat bar symbols
  private readonly CHAT_BAR_SYMBOLS = 'ღ•⁂€™↑→↓⇝√∞░▲▶◀●☀☁☂☃☄★☆☉☐☑☚☛☜☝☞☟☠☢☣☪☮☯☸☹☺☻☼☽☾♔♕♖♗♘♚♛♜♝♞♟♡♨♩♪♫♬✈✉✎✓✔✘✚✞✟✠✡✦✧✩✪✮✯✹✿❀❁❂❄❅❆❝❞❣❤❥❦➤';

  private symbols: GameSymbol[] = [
    // Chat bar symbols (from user's list)
    { id: 'chat1', symbol: 'ღ', name: 'Georgian Letter', category: 'misc' },
    { id: 'chat2', symbol: '•', name: 'Bullet', category: 'misc' },
    { id: 'chat3', symbol: '⁂', name: 'Asterism', category: 'misc' },
    { id: 'chat4', symbol: '€', name: 'Euro', category: 'business' },
    { id: 'chat5', symbol: '$', name: 'Dollar', category: 'business' },
    { id: 'chat6', symbol: '↑', name: 'Up Arrow', category: 'arrows' },
    { id: 'chat7', symbol: '→', name: 'Right Arrow', category: 'arrows' },
    { id: 'chat8', symbol: '↓', name: 'Down Arrow', category: 'arrows' },
    { id: 'chat9', symbol: '⇝', name: 'Rightwards Squiggle Arrow', category: 'arrows' },
    { id: 'chat10', symbol: '√', name: 'Square Root', category: 'misc' },
    { id: 'chat11', symbol: '∞', name: 'Infinity', category: 'misc' },
    { id: 'chat12', symbol: '░', name: 'Light Shade', category: 'shapes' },
    { id: 'chat13', symbol: '▲', name: 'Black Triangle Up', category: 'shapes' },
    { id: 'chat14', symbol: '▶', name: 'Black Right-Pointing Triangle', category: 'shapes' },
    { id: 'chat15', symbol: '◀', name: 'Black Left-Pointing Triangle', category: 'shapes' },
    { id: 'chat16', symbol: '●', name: 'Black Circle', category: 'shapes' },
    { id: 'chat17', symbol: '☀', name: 'Sun', category: 'weather' },
    { id: 'chat18', symbol: '☁', name: 'Cloud', category: 'weather' },
    { id: 'chat19', symbol: '☂', name: 'Umbrella', category: 'weather' },
    { id: 'chat20', symbol: '☃', name: 'Snowman', category: 'weather' },
    { id: 'chat21', symbol: '☄', name: 'Comet', category: 'weather' },
    { id: 'chat22', symbol: '★', name: 'Black Star', category: 'misc' },
    { id: 'chat23', symbol: '☆', name: 'White Star', category: 'misc' },
    { id: 'chat24', symbol: '☉', name: 'Sun', category: 'weather' },
    { id: 'chat25', symbol: '☐', name: 'Ballot Box', category: 'misc' },
    { id: 'chat26', symbol: '☑', name: 'Ballot Box with Check', category: 'misc' },
    { id: 'chat27', symbol: '☚', name: 'Black Left Pointing Index', category: 'misc' },
    { id: 'chat28', symbol: '☛', name: 'Black Right Pointing Index', category: 'misc' },
    { id: 'chat29', symbol: '☜', name: 'White Left Pointing Index', category: 'misc' },
    { id: 'chat30', symbol: '☝', name: 'White Up Pointing Index', category: 'misc' },
    { id: 'chat31', symbol: '☞', name: 'White Right Pointing Index', category: 'misc' },
    { id: 'chat32', symbol: '☟', name: 'White Down Pointing Index', category: 'misc' },
    { id: 'chat33', symbol: '☠', name: 'Skull and Crossbones', category: 'gaming' },
    { id: 'chat34', symbol: '☢', name: 'Radioactive', category: 'tech' },
    { id: 'chat35', symbol: '☣', name: 'Biohazard', category: 'tech' },
    { id: 'chat36', symbol: '☪', name: 'Star and Crescent', category: 'misc' },
    { id: 'chat37', symbol: '☮', name: 'Peace', category: 'misc' },
    { id: 'chat38', symbol: '☯', name: 'Yin Yang', category: 'misc' },
    { id: 'chat39', symbol: '☸', name: 'Wheel of Dharma', category: 'misc' },
    { id: 'chat40', symbol: '☹', name: 'White Frowning Face', category: 'social' },
    { id: 'chat41', symbol: '☺', name: 'White Smiling Face', category: 'social' },
    { id: 'chat42', symbol: '☻', name: 'Black Smiling Face', category: 'social' },
    { id: 'chat43', symbol: '☼', name: 'White Sun with Rays', category: 'weather' },
    { id: 'chat44', symbol: '☽', name: 'First Quarter Moon', category: 'weather' },
    { id: 'chat45', symbol: '☾', name: 'Last Quarter Moon', category: 'weather' },
    { id: 'chat46', symbol: '♔', name: 'White Chess King', category: 'gaming' },
    { id: 'chat47', symbol: '♕', name: 'White Chess Queen', category: 'gaming' },
    { id: 'chat48', symbol: '♖', name: 'White Chess Rook', category: 'gaming' },
    { id: 'chat49', symbol: '♗', name: 'White Chess Bishop', category: 'gaming' },
    { id: 'chat50', symbol: '♘', name: 'White Chess Knight', category: 'gaming' },
    { id: 'chat51', symbol: '♚', name: 'Black Chess King', category: 'gaming' },
    { id: 'chat52', symbol: '♛', name: 'Black Chess Queen', category: 'gaming' },
    { id: 'chat53', symbol: '♜', name: 'Black Chess Rook', category: 'gaming' },
    { id: 'chat54', symbol: '♝', name: 'Black Chess Bishop', category: 'gaming' },
    { id: 'chat55', symbol: '♞', name: 'Black Chess Knight', category: 'gaming' },
    { id: 'chat56', symbol: '♟', name: 'Black Chess Pawn', category: 'gaming' },
    { id: 'chat57', symbol: '♡', name: 'White Heart Suit', category: 'social' },
    { id: 'chat58', symbol: '♨', name: 'Hot Springs', category: 'weather' },
    { id: 'chat59', symbol: '♩', name: 'Quarter Note', category: 'music' },
    { id: 'chat60', symbol: '♪', name: 'Eighth Note', category: 'music' },
    { id: 'chat61', symbol: '♫', name: 'Beamed Eighth Notes', category: 'music' },
    { id: 'chat62', symbol: '♬', name: 'Beamed Sixteenth Notes', category: 'music' },
    { id: 'chat63', symbol: '✈', name: 'Airplane', category: 'misc' },
    { id: 'chat64', symbol: '✉', name: 'Envelope', category: 'social' },
    { id: 'chat65', symbol: '✎', name: 'Lower Right Pencil', category: 'tech' },
    { id: 'chat66', symbol: '✓', name: 'Check Mark', category: 'misc' },
    { id: 'chat67', symbol: '✔', name: 'Heavy Check Mark', category: 'misc' },
    { id: 'chat68', symbol: '✘', name: 'Heavy Multiplication X', category: 'misc' },
    { id: 'chat69', symbol: '✚', name: 'Heavy Plus Sign', category: 'misc' },
    { id: 'chat70', symbol: '✞', name: 'Latin Cross', category: 'misc' },
    { id: 'chat71', symbol: '✟', name: 'Shadowed White Latin Cross', category: 'misc' },
    { id: 'chat72', symbol: '✠', name: 'Maltese Cross', category: 'misc' },
    { id: 'chat73', symbol: '✡', name: 'Star of David', category: 'misc' },
    { id: 'chat74', symbol: '✦', name: 'Four Petalled Black Flower', category: 'misc' },
    { id: 'chat75', symbol: '✧', name: 'Four Petalled White Flower', category: 'misc' },
    { id: 'chat76', symbol: '✩', name: 'Stress Outlined White Star', category: 'misc' },
    { id: 'chat77', symbol: '✪', name: 'Circled White Star', category: 'misc' },
    { id: 'chat78', symbol: '✮', name: 'Heavy Outlined Black Star', category: 'misc' },
    { id: 'chat79', symbol: '✯', name: 'Pinwheel Star', category: 'misc' },
    { id: 'chat80', symbol: '✹', name: 'Eight Pointed Rectilinear Black Star', category: 'misc' },
    { id: 'chat81', symbol: '✿', name: 'Black Four Petalled Flower', category: 'misc' },
    { id: 'chat82', symbol: '❀', name: 'White Four Petalled Flower', category: 'misc' },
    { id: 'chat83', symbol: '❁', name: 'Eight Petalled Outlined Black Florette', category: 'misc' },
    { id: 'chat84', symbol: '❂', name: 'Circled Open Centre Eight Pointed Star', category: 'misc' },
    { id: 'chat85', symbol: '❄', name: 'Snowflake', category: 'weather' },
    { id: 'chat86', symbol: '❅', name: 'Tight Trifoliate Snowflake', category: 'weather' },
    { id: 'chat87', symbol: '❆', name: 'Heavy Chevron Snowflake', category: 'weather' },
    { id: 'chat88', symbol: '❝', name: 'Double High-Reversed-9 Quotation Mark', category: 'misc' },
    { id: 'chat89', symbol: '❞', name: 'Double Low-Reversed-9 Quotation Mark', category: 'misc' },
    { id: 'chat90', symbol: '❣', name: 'Heavy Heart Exclamation Mark Ornament', category: 'social' },
    { id: 'chat91', symbol: '❤', name: 'Heavy Black Heart', category: 'social' },
    { id: 'chat92', symbol: '❥', name: 'Rotated Heavy Black Heart Bullet', category: 'social' },
    { id: 'chat93', symbol: '❦', name: 'Floral Heart', category: 'social' },
    { id: 'chat94', symbol: '➤', name: 'Heavy Rightwards Arrow', category: 'arrows' },
    
    // Existing gaming symbols (keep for compatibility)
    { id: 'game1', symbol: '⚔️', name: 'Sword', category: 'gaming' },
    { id: 'game2', symbol: '🛡️', name: 'Shield', category: 'gaming' },
    { id: 'game3', symbol: '⚡', name: 'Lightning', category: 'gaming' },
    { id: 'game4', symbol: '🔥', name: 'Fire', category: 'gaming' },
    { id: 'game5', symbol: '❄️', name: 'Ice', category: 'gaming' },
    { id: 'game6', symbol: '💎', name: 'Diamond', category: 'gaming' },
    { id: 'game7', symbol: '⭐', name: 'Star', category: 'gaming' },
    { id: 'game8', symbol: '🎯', name: 'Target', category: 'gaming' },
    { id: 'game9', symbol: '🏆', name: 'Trophy', category: 'gaming' },
    { id: 'game10', symbol: '🎮', name: 'Gamepad', category: 'gaming' },
    
    // Crypto symbols
    { id: 'crypto1', symbol: '₿', name: 'Bitcoin', category: 'crypto' },
    { id: 'crypto2', symbol: 'Ξ', name: 'Ethereum', category: 'crypto' },
    { id: 'crypto3', symbol: '₳', name: 'Cardano', category: 'crypto' },
    { id: 'crypto4', symbol: 'Σ', name: 'Ergo', category: 'crypto' },
    
    // Tech symbols
    { id: 'tech1', symbol: '⚙️', name: 'Gear', category: 'tech' },
    { id: 'tech2', symbol: '🔧', name: 'Wrench', category: 'tech' },
    { id: 'tech3', symbol: '💻', name: 'Computer', category: 'tech' },
    { id: 'tech4', symbol: '📱', name: 'Mobile', category: 'tech' },
    
    // Social symbols
    { id: 'social1', symbol: '👥', name: 'People', category: 'social' },
    { id: 'social2', symbol: '💬', name: 'Chat', category: 'social' },
    
    // Trade symbol (special)
    { id: 'trade', symbol: '⚛', name: 'Trade', category: 'misc', description: 'Trade symbol' },
  ];

  private constructor() {}

  public static getInstance(): SymbolService {
    if (!SymbolService.instance) {
      SymbolService.instance = new SymbolService();
    }
    return SymbolService.instance;
  }

  /**
   * Get trade symbol
   */
  getTradeSymbol(): string {
    return this.TRADE_SYMBOL;
  }

  /**
   * Get all chat bar symbols as string
   */
  getChatBarSymbols(): string {
    return this.CHAT_BAR_SYMBOLS;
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

  /**
   * Get chat bar symbols as array
   */
  getChatBarSymbolsArray(): GameSymbol[] {
    return this.symbols.filter(s => s.id.startsWith('chat'));
  }

  /**
   * Search symbols by name or symbol
   */
  searchSymbols(query: string): GameSymbol[] {
    const lowerQuery = query.toLowerCase();
    return this.symbols.filter(s => 
      s.name.toLowerCase().includes(lowerQuery) ||
      s.symbol.includes(query) ||
      s.category.toLowerCase().includes(lowerQuery)
    );
  }
}
