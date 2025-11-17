/**
 * Decentralization Accountability Service
 * 
 * For on-chain accountability, follow:
 * - Iagon (+1 Solution) rule: Iagon + 1 other decentralized source
 * - OR 5+ Cloud rule: 5 or more cloud providers
 * 
 * This is a cheap enough solution for running these at scale
 * as more compute commits to the network.
 * 
 * Fully decentralized from launch
 */

export type DecentralizationRule = 'iagon_plus_one' | 'five_plus_cloud';

export interface DecentralizationSource {
  id: string;
  type: 'iagon' | 'cloud' | 'blockchain' | 'other';
  name: string;
  provider: string; // e.g., 'iagon', 'aws', 'gcp', 'azure', 'filecoin'
  isDecentralized: boolean;
  verified: boolean;
}

export interface DecentralizationCheck {
  id: string;
  userId: string;
  actionId: string;
  rule: DecentralizationRule;
  sources: DecentralizationSource[];
  meetsRequirement: boolean;
  checkedAt: string;
}

class DecentralizationAccountabilityService {
  private static instance: DecentralizationAccountabilityService;
  private checks: Map<string, DecentralizationCheck> = new Map();
  private availableSources: DecentralizationSource[] = [
    { id: 'iagon', type: 'iagon', name: 'Iagon', provider: 'iagon', isDecentralized: true, verified: true },
    { id: 'filecoin', type: 'blockchain', name: 'Filecoin', provider: 'filecoin', isDecentralized: true, verified: true },
    { id: 'aws', type: 'cloud', name: 'AWS', provider: 'aws', isDecentralized: false, verified: true },
    { id: 'gcp', type: 'cloud', name: 'Google Cloud', provider: 'gcp', isDecentralized: false, verified: true },
    { id: 'azure', type: 'cloud', name: 'Azure', provider: 'azure', isDecentralized: false, verified: true },
    { id: 'digitalocean', type: 'cloud', name: 'DigitalOcean', provider: 'digitalocean', isDecentralized: false, verified: true },
    { id: 'linode', type: 'cloud', name: 'Linode', provider: 'linode', isDecentralized: false, verified: true },
  ];

  private constructor() {}

  public static getInstance(): DecentralizationAccountabilityService {
    if (!DecentralizationAccountabilityService.instance) {
      DecentralizationAccountabilityService.instance = new DecentralizationAccountabilityService();
    }
    return DecentralizationAccountabilityService.instance;
  }

  /**
   * Check if action meets decentralization requirement
   */
  async checkDecentralization(
    userId: string,
    actionId: string,
    rule: DecentralizationRule,
    sources: string[] // Source IDs being used
  ): Promise<DecentralizationCheck> {
    const checkId = `check_${actionId}_${Date.now()}`;

    const selectedSources = this.availableSources.filter(s => sources.includes(s.id));
    let meetsRequirement = false;

    if (rule === 'iagon_plus_one') {
      // Iagon + 1 other decentralized source
      const hasIagon = selectedSources.some(s => s.id === 'iagon');
      const hasOtherDecentralized = selectedSources.some(s => s.isDecentralized && s.id !== 'iagon');
      meetsRequirement = hasIagon && hasOtherDecentralized;
    } else if (rule === 'five_plus_cloud') {
      // 5 or more cloud providers
      const cloudSources = selectedSources.filter(s => s.type === 'cloud');
      meetsRequirement = cloudSources.length >= 5;
    }

    const check: DecentralizationCheck = {
      id: checkId,
      userId,
      actionId,
      rule,
      sources: selectedSources,
      meetsRequirement,
      checkedAt: new Date().toISOString(),
    };

    this.checks.set(checkId, check);
    return check;
  }

  /**
   * Get available sources
   */
  getAvailableSources(): DecentralizationSource[] {
    return [...this.availableSources];
  }

  /**
   * Get check for action
   */
  getCheckForAction(actionId: string): DecentralizationCheck | null {
    return Array.from(this.checks.values()).find(c => c.actionId === actionId) || null;
  }

  /**
   * Verify action is sufficiently decentralized
   */
  async verifyActionDecentralized(
    actionId: string,
    rule: DecentralizationRule = 'iagon_plus_one'
  ): Promise<boolean> {
    const check = this.getCheckForAction(actionId);
    if (!check) {
      return false;
    }

    return check.meetsRequirement && check.rule === rule;
  }
}

export default DecentralizationAccountabilityService.getInstance();


