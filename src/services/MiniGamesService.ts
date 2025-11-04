/**
 * MiniGamesService
 * Central registry for built-in mini-games, TCG/board game API integrations,
 * platform redirects, and crypto gaming directories.
 */

export type MiniGameCategory =
  | 'classic'
  | 'arcade'
  | 'puzzle'
  | 'sports'
  | 'tcg'
  | 'platform'
  | 'crypto';

export type MiniGameSource = 'embedded' | 'external' | 'api' | 'redirect';

export interface MiniGame {
  id: string;
  name: string;
  category: MiniGameCategory;
  source: MiniGameSource;
  description?: string;
  thumbnailUrl?: string;
  playUrl?: string; // for external/redirect
  embeddedId?: string; // for embedded games
  api?: {
    baseUrl: string;
    docsUrl?: string;
    notes?: string;
  };
  tags?: string[];
  publisher?: string;
  developer?: string;
  requiresLicense?: boolean; // true if IP is likely protected
  markets?: Array<{
    name: string;
    url: string;
  }>; // Trading/collectibles marketplaces
}

class MiniGamesService {
  private static instance: MiniGamesService;
  private games: MiniGame[] = [];

  private constructor() {
    this.games = this.buildRegistry();
  }

  public static getInstance(): MiniGamesService {
    if (!MiniGamesService.instance) {
      MiniGamesService.instance = new MiniGamesService();
    }
    return MiniGamesService.instance;
  }

  public getAllGames(): MiniGame[] {
    return this.games;
  }

  public getByCategory(category: MiniGameCategory): MiniGame[] {
    return this.games.filter(g => g.category === category);
  }

  public search(query: string): MiniGame[] {
    const q = query.toLowerCase();
    return this.games.filter(g =>
      g.name.toLowerCase().includes(q) ||
      (g.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }

  private buildRegistry(): MiniGame[] {
    const classicArcade: MiniGame[] = [
      {
        id: 'pacman',
        name: 'Pac-Man',
        category: 'arcade',
        source: 'embedded',
        description: 'Maze chase classic. Use arrow keys to eat pellets and avoid ghosts.',
        requiresLicense: true, // Bandai Namco IP
        tags: ['arcade', 'classic']
      },
      {
        id: 'snake',
        name: 'Snake',
        category: 'classic',
        source: 'embedded',
        description: 'Grow the snake by eating apples, avoid walls and yourself.',
        tags: ['classic']
      },
      {
        id: 'space_invaders',
        name: 'Space Invaders',
        category: 'arcade',
        source: 'embedded',
        description: 'Defend against waves of aliens using a laser cannon.',
        requiresLicense: true, // Taito IP
        tags: ['arcade', 'shooter']
      },
      {
        id: 'pinball',
        name: 'Pinball',
        category: 'classic',
        source: 'embedded',
        description: 'Simple pinball mechanics with bumpers and flippers.',
        tags: ['classic', 'physics']
      },
      {
        id: 'basketball_hoops',
        name: 'Basketball Hoops',
        category: 'sports',
        source: 'embedded',
        description: 'Arcade hoops: swipe to shoot and beat the timer.',
        tags: ['sports']
      },
      {
        id: 'donkey_kong',
        name: 'Donkey Kong',
        category: 'arcade',
        source: 'redirect',
        description: 'Original Nintendo arcade IP; licensing required to embed.',
        requiresLicense: true,
        playUrl: 'https://www.nintendo.com/',
        tags: ['arcade', 'platformer']
      },
      {
        id: 'crossy_road',
        name: 'Crossy Road',
        category: 'arcade',
        source: 'redirect',
        description: 'Official game; integrate via store/SDK where applicable.',
        requiresLicense: true,
        playUrl: 'https://www.hipsterwhale.com/games/crossy-road',
        tags: ['arcade']
      }
    ];

    const puzzles: MiniGame[] = [
      { id: 'wordle', name: 'Wordle', category: 'puzzle', source: 'embedded', tags: ['word'] },
      { id: 'sudoku', name: 'Sudoku', category: 'puzzle', source: 'embedded', tags: ['logic'] },
      { id: 'tightrope', name: 'Tightrope', category: 'puzzle', source: 'embedded', tags: ['skill'] },
      { id: 'victordle', name: 'Victordle', category: 'puzzle', source: 'embedded', tags: ['word'] },
      { id: 'twofergoofer', name: 'Twofergoofer', category: 'puzzle', source: 'embedded', tags: ['word'] },
      { id: 'pool_8_ball', name: '8-Ball Pool', category: 'sports', source: 'embedded', tags: ['billiards'] },
    ];

    const tcgAndTabletop: MiniGame[] = [
      {
        id: 'pokemon_pokeapi',
        name: 'Pokemon (PokeAPI)',
        category: 'tcg',
        source: 'api',
        description: 'Use PokeAPI for data and build mini experiences (non-commercial IP).',
        api: { baseUrl: 'https://pokeapi.co/api/v2/', docsUrl: 'https://pokeapi.co/docs/v2' },
        requiresLicense: false,
        tags: ['pokemon', 'api'],
        markets: [
          { name: 'TCGPlayer', url: 'https://www.tcgplayer.com' },
          { name: 'Cardmarket', url: 'https://www.cardmarket.com' },
          { name: 'eBay', url: 'https://www.ebay.com' },
          { name: 'Etsy', url: 'https://www.etsy.com' },
          { name: 'Amazon', url: 'https://www.amazon.com' },
          { name: 'Facebook Marketplace', url: 'https://www.facebook.com/marketplace/' }
        ]
      },
      {
        id: 'dnd_5e',
        name: 'D&D 5e API',
        category: 'tcg',
        source: 'api',
        description: 'Rules and references via open 5e API (SRD content).',
        api: { baseUrl: 'https://www.dnd5eapi.co/api', docsUrl: 'https://www.dnd5eapi.co/docs/' },
        requiresLicense: false,
        tags: ['dnd', 'ttrpg']
      },
      {
        id: 'ygo_ygoprodeck',
        name: 'Yu-Gi-Oh! (YGOPRODeck)',
        category: 'tcg',
        source: 'api',
        api: { baseUrl: 'https://db.ygoprodeck.com/api/v7/', docsUrl: 'https://ygoprodeck.com/api-guide/' },
        requiresLicense: false,
        tags: ['yugioh', 'cards'],
        markets: [
          { name: 'Cardmarket', url: 'https://www.cardmarket.com' },
          { name: 'TCGPlayer', url: 'https://www.tcgplayer.com' }
        ]
      },
      {
        id: 'mtg_scryfall',
        name: 'Magic: The Gathering (Scryfall)',
        category: 'tcg',
        source: 'api',
        api: { baseUrl: 'https://api.scryfall.com', docsUrl: 'https://scryfall.com/docs/api' },
        requiresLicense: false,
        tags: ['mtg', 'cards'],
        markets: [
          { name: 'Scryfall', url: 'https://scryfall.com' },
          { name: 'TCGPlayer', url: 'https://www.tcgplayer.com' }
        ]
      },
      {
        id: 'hearthstone_redirect',
        name: 'Hearthstone',
        category: 'tcg',
        source: 'redirect',
        description: 'Official Blizzard title; use Battle.net/Blizzard auth for deep links.',
        playUrl: 'https://playhearthstone.com',
        requiresLicense: true,
        tags: ['blizzard']
      },
      {
        id: 'sports_cards_hub',
        name: 'Sports Cards (Hub)',
        category: 'tcg',
        source: 'redirect',
        description: 'Directory to sports card partners and marketplaces.',
        markets: [
          { name: 'Topps', url: 'https://www.topps.com' },
          { name: 'Panini', url: 'https://www.paniniamerica.net' },
          { name: 'eBay', url: 'https://www.ebay.com' },
          { name: 'Shopify', url: 'https://www.shopify.com' },
          { name: 'Facebook Marketplace', url: 'https://www.facebook.com/marketplace/' }
        ],
        tags: ['sports', 'collectibles']
      }
    ];

    const platformAndItems: MiniGame[] = [
      {
        id: 'steam_inventory',
        name: 'Steam Inventory',
        category: 'platform',
        source: 'redirect',
        description: 'View Steam items (CS:GO, TF2, etc.) via Steam Web API.',
        playUrl: 'https://steamcommunity.com/my/inventory',
        tags: ['steam', 'inventory']
      }
    ];

    const cryptoDirectory: MiniGame[] = [
      // Representative list; each links out to official sites/launchers
      { id: 'imposters', name: 'Imposters', category: 'crypto', source: 'redirect', playUrl: 'https://imposters.gg', tags: ['ETH', 'IMX'] },
      { id: 'lumi_terra', name: 'Lumi Terra', category: 'crypto', source: 'redirect', playUrl: 'https://lumiterra.io', tags: ['SOL'] },
      { id: 'star_atlas', name: 'Star Atlas', category: 'crypto', source: 'redirect', playUrl: 'https://staratlas.com', tags: ['SOL'] },
      { id: 'the_sandbox', name: 'The Sandbox', category: 'crypto', source: 'redirect', playUrl: 'https://www.sandbox.game', tags: ['ETH', 'POL'] },
      { id: 'decentraland', name: 'Decentraland', category: 'crypto', source: 'redirect', playUrl: 'https://decentraland.org', tags: ['ETH'] },
      { id: 'voxies', name: 'Voxies', category: 'crypto', source: 'redirect', playUrl: 'https://www.voxies.io', tags: ['ETH'] },
      { id: 'sunflower_land', name: 'Sunflower Land', category: 'crypto', source: 'redirect', playUrl: 'https://sunflower-land.com', tags: ['POL'] },
      { id: 'genopets', name: 'Genopets', category: 'crypto', source: 'redirect', playUrl: 'https://www.genopets.me', tags: ['SOL'] },
      { id: 'defi_kingdoms', name: 'DeFi Kingdoms', category: 'crypto', source: 'redirect', playUrl: 'https://defikingdoms.com', tags: ['DFK', 'AVAX'] },
      { id: 'pixels', name: 'Pixels', category: 'crypto', source: 'redirect', playUrl: 'https://www.pixels.xyz', tags: ['RON'] },
      { id: 'genso', name: 'Genso Metaverse', category: 'crypto', source: 'redirect', playUrl: 'https://genso.game', tags: ['ETH'] },
      { id: 'brilliantcrypto', name: 'Brilliantcrypto', category: 'crypto', source: 'redirect', playUrl: 'https://www.brilliantcrypto.net', tags: ['ETH'] },
      { id: 'rezolut', name: 'Rezolut', category: 'crypto', source: 'redirect', playUrl: 'https://rezolut.gg', tags: ['IMX'] },
      { id: 'planet_ix', name: 'Planet IX', category: 'crypto', source: 'redirect', playUrl: 'https://planetix.com', tags: ['POL'] },
      { id: 'honeyland', name: 'Honeyland', category: 'crypto', source: 'redirect', playUrl: 'https://honey.land', tags: ['SOL'] },
      { id: 'photo_finish', name: 'Photo Finish', category: 'crypto', source: 'redirect', playUrl: 'https://photofinish.live', tags: ['POL'] },
      { id: 'onchain_gm', name: 'OnchainGM', category: 'crypto', source: 'redirect', playUrl: 'https://onchaingm.xyz', tags: ['ETH'] },
      { id: 'beam', name: 'Beam', category: 'crypto', source: 'redirect', playUrl: 'https://beam.merkle.io', tags: ['AVAX'] },
      { id: 'snail_trail', name: 'Snail Trail', category: 'crypto', source: 'redirect', playUrl: 'https://snailtrail.art', tags: ['AVAX'] },
      { id: 'avaxtars', name: 'Avaxtars', category: 'crypto', source: 'redirect', playUrl: 'https://avaxtars.com', tags: ['AVAX'] }
      // Many more can be appended similarly
    ];

    return [
      ...classicArcade,
      ...puzzles,
      ...tcgAndTabletop,
      ...platformAndItems,
      ...cryptoDirectory,
    ];
  }
}

export default MiniGamesService;


