import AsyncStorage from '@react-native-async-storage/async-storage';

export type Chain = 'ada' | 'erg';

export type BadgeKind =
  | 'nft'            // On-chain NFT collectible
  | 'image'          // Off-chain single image collectible (mutually exclusive with NFTs)
  | 'drep'           // Cardano DRep
  | 'spo'            // Cardano Stake Pool Operator
  | 'erg_miner'      // Ergo miner
  | 'discord'        // Discord role/badge
  | 'x'              // X/Twitter badge
  | 'subscription';  // Off-chain subscription indicator (non-mintable)

export interface BadgeMeta {
  title?: string;
  description?: string;
  imageUrl?: string;
  policyId?: string; // Cardano policy id (for NFTs)
  assetName?: string; // Asset name/hex (for NFTs)
  tokenId?: string; // Ergo token id (for NFTs)
  externalUrl?: string; // Info or source link
  referralUrl?: string; // For subscriptions with referral
  referralCode?: string; // User-provided referral code
  platform?: string; // For social badges (discord/x)
}

export interface Badge {
  id: string;           // stable id
  kind: BadgeKind;
  chain?: Chain;        // ada/erg for chain-bound badges (optional for social/subscription)
  icon: string;         // Ionicons name or remote image URL
  meta?: BadgeMeta;
}

export interface EquippedBadgesState {
  equippedIds: string[]; // ordered list; first 7 are visible, rest overflow
}

const STORAGE_KEY = 'badges.equipped.v1';

class BadgesService {
  private static instance: BadgesService;

  // Registry of available badges (aggregated from sources)
  private availableBadges: Map<string, Badge> = new Map();

  // Equipped order per user (local storage)
  private equippedState: EquippedBadgesState = { equippedIds: [] };

  public static getInstance(): BadgesService {
    if (!BadgesService.instance) {
      BadgesService.instance = new BadgesService();
    }
    return BadgesService.instance;
  }

  // Load/save equipped order
  public async loadEquipped(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.equippedState = JSON.parse(raw);
      }
    } catch (e) {
      // ignore
    }
  }

  public async saveEquipped(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.equippedState));
    } catch (e) {
      // ignore
    }
  }

  // Registry operations
  public registerBadges(badges: Badge[]): void {
    for (const b of badges) {
      this.availableBadges.set(b.id, b);
    }
  }

  public getBadge(id: string): Badge | undefined {
    return this.availableBadges.get(id);
  }

  public getAvailableBadges(): Badge[] {
    return Array.from(this.availableBadges.values());
  }

  // Equipped operations
  public getEquippedIds(): string[] {
    return this.equippedState.equippedIds.slice();
  }

  public setEquippedIds(ids: string[]): void {
    // ensure only known ids and no duplicates
    const unique = Array.from(new Set(ids.filter(id => this.availableBadges.has(id))));
    this.equippedState.equippedIds = unique;
  }

  public async equip(id: string): Promise<void> {
    const badge = this.availableBadges.get(id);
    if (!badge) return;
    const ids = this.getEquippedIds();

    // Enforce collectibles constraint: up to 7 NFTs OR 1 Image
    if (badge.kind === 'nft' || badge.kind === 'image') {
      const current = ids
        .map(x => this.availableBadges.get(x))
        .filter(Boolean) as Badge[];
      const nftCount = current.filter(b => b.kind === 'nft').length;
      const hasImage = current.some(b => b.kind === 'image');

      if (badge.kind === 'image') {
        if (nftCount > 0) {
          // cannot equip image when NFTs are equipped
          return;
        }
        // ensure only one image at a time: drop other images
        const withoutImages = ids.filter(x => (this.availableBadges.get(x)?.kind !== 'image'));
        this.equippedState.equippedIds = [id, ...withoutImages.filter(x => x !== id)];
        await this.saveEquipped();
        return;
      }

      if (badge.kind === 'nft') {
        if (hasImage) {
          // cannot equip NFT when image is equipped
          return;
        }
        if (nftCount >= 7 && !ids.includes(id)) {
          // cap at 7 NFTs
          return;
        }
      }
    }

    // Generic: move to front
    const filtered = ids.filter(x => x !== id);
    this.equippedState.equippedIds = [id, ...filtered];
    await this.saveEquipped();
  }

  public async unequip(id: string): Promise<void> {
    const filtered = this.getEquippedIds().filter(x => x !== id);
    this.equippedState.equippedIds = filtered;
    await this.saveEquipped();
  }

  // Visible + overflow logic
  public getVisibleAndOverflow(maxVisible: number = 7): { visible: Badge[]; overflow: Badge[] } {
    const ids = this.getEquippedIds();
    const all = ids.map(id => this.availableBadges.get(id)).filter(Boolean) as Badge[];
    const visible = all.slice(0, maxVisible);
    const overflow = all.slice(maxVisible);
    return { visible, overflow };
  }
}

export default BadgesService;


