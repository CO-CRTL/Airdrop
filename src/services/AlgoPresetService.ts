/**
 * ALGO Preset Service
 * Manages premade ALGO configurations for each page
 * Allows quick selection from header dropdown
 * Supports custom widget screens with ALGO weighting
 */


export interface OAuthWeight {
  providerId: string;
  providerName: string;
  weight: number; // 0-100
}

export interface AlgoPreset {
  id: string;
  name: string;
  description?: string;
  weights: OAuthWeight[];
  pageId?: string; // If set, this is a page-specific preset
  isDefault?: boolean;
  isCustom?: boolean; // User-created custom preset
  createdAt?: Date;
}

class AlgoPresetService {
  private static instance: AlgoPresetService;
  private presets: Map<string, AlgoPreset> = new Map();
  private pagePresets: Map<string, AlgoPreset> = new Map(); // pageId -> preset

  private constructor() {
    this.initializeDefaultPresets();
  }

  static getInstance(): AlgoPresetService {
    if (!AlgoPresetService.instance) {
      AlgoPresetService.instance = new AlgoPresetService();
    }
    return AlgoPresetService.instance;
  }

  private initializeDefaultPresets() {
    // Balanced preset (equal weights)
    this.presets.set('balanced', {
      id: 'balanced',
      name: 'Balanced',
      description: 'Equal content from all OAuth providers',
      weights: [],
      isDefault: true,
    });

    // Focused preset (one provider dominant)
    this.presets.set('focused', {
      id: 'focused',
      name: 'Focused',
      description: 'One provider gets majority of content',
      weights: [],
      isDefault: true,
    });

    // Diversified preset (spread across providers)
    this.presets.set('diversified', {
      id: 'diversified',
      name: 'Diversified',
      description: 'Content spread across multiple providers',
      weights: [],
      isDefault: true,
    });
  }

  /**
   * Calculate preset weights based on connected OAuth providers
   */
  calculatePresetWeights(presetId: string, connectedProviders: string[]): OAuthWeight[] {
    if (connectedProviders.length === 0) return [];

    const weights: OAuthWeight[] = [];

    switch (presetId) {
      case 'balanced':
        // Equal weights
        const equalWeight = Math.floor(100 / connectedProviders.length);
        const remainder = 100 - (equalWeight * connectedProviders.length);
        connectedProviders.forEach((provider, index) => {
          weights.push({
            providerId: provider,
            providerName: provider.charAt(0).toUpperCase() + provider.slice(1),
            weight: equalWeight + (index === 0 ? remainder : 0),
          });
        });
        break;

      case 'focused':
        // First provider gets 70%, rest split 30%
        const focusedWeight = 70;
        const remainingWeight = 30;
        const perOtherWeight = Math.floor(remainingWeight / Math.max(1, connectedProviders.length - 1));
        const focusedRemainder = remainingWeight - (perOtherWeight * Math.max(0, connectedProviders.length - 1));
        
        connectedProviders.forEach((provider, index) => {
          if (index === 0) {
            weights.push({
              providerId: provider,
              providerName: provider.charAt(0).toUpperCase() + provider.slice(1),
              weight: focusedWeight,
            });
          } else {
            weights.push({
              providerId: provider,
              providerName: provider.charAt(0).toUpperCase() + provider.slice(1),
              weight: perOtherWeight + (index === 1 ? focusedRemainder : 0),
            });
          }
        });
        break;

      case 'diversified':
        // Spread weights: 40, 30, 20, 10, etc.
        connectedProviders.forEach((provider, index) => {
          let weight = 0;
          if (index === 0) weight = 40;
          else if (index === 1) weight = 30;
          else if (index === 2) weight = 20;
          else if (index === 3) weight = 10;
          else weight = Math.max(1, Math.floor(10 / (index - 2)));

          weights.push({
            providerId: provider,
            providerName: provider.charAt(0).toUpperCase() + provider.slice(1),
            weight,
          });
        });

        // Normalize to 100
        const total = weights.reduce((sum, w) => sum + w.weight, 0);
        if (total !== 100) {
          const ratio = 100 / total;
          weights.forEach(w => {
            w.weight = Math.round(w.weight * ratio);
          });
          // Adjust for rounding
          const newTotal = weights.reduce((sum, w) => sum + w.weight, 0);
          if (newTotal !== 100 && weights.length > 0) {
            weights[0].weight += (100 - newTotal);
          }
        }
        break;

      default:
        // Custom preset - return stored weights
        const preset = this.presets.get(presetId);
        if (preset) {
          return preset.weights;
        }
        break;
    }

    return weights;
  }

  /**
   * Get all available presets
   */
  getPresets(): AlgoPreset[] {
    return Array.from(this.presets.values());
  }

  /**
   * Get preset by ID
   */
  getPreset(presetId: string): AlgoPreset | undefined {
    return this.presets.get(presetId);
  }

  /**
   * Create a custom preset
   */
  createCustomPreset(
    userId: string,
    name: string,
    weights: OAuthWeight[],
    pageId?: string
  ): AlgoPreset {
    const preset: AlgoPreset = {
      id: `custom-${userId}-${Date.now()}`,
      name,
      weights,
      pageId,
      isCustom: true,
      createdAt: new Date(),
    };

    this.presets.set(preset.id, preset);

    if (pageId) {
      this.pagePresets.set(pageId, preset);
    }

    // TODO: Save to storage
    return preset;
  }

  /**
   * Get preset for a specific page
   */
  getPagePreset(pageId: string): AlgoPreset | undefined {
    return this.pagePresets.get(pageId);
  }

  /**
   * Set preset for a specific page
   */
  setPagePreset(pageId: string, presetId: string, connectedProviders: string[]): void {
    const preset = this.presets.get(presetId);
    if (!preset) return;

    const weights = this.calculatePresetWeights(presetId, connectedProviders);
    const pagePreset: AlgoPreset = {
      ...preset,
      pageId,
      weights,
    };

    this.pagePresets.set(pageId, pagePreset);
    // TODO: Save to storage
  }

  /**
   * Apply preset weights to settings
   */
  async applyPreset(
    userId: string,
    presetId: string,
    connectedProviders: string[]
  ): Promise<OAuthWeight[]> {
    const weights = this.calculatePresetWeights(presetId, connectedProviders);
    
    // TODO: Save to ComprehensiveSettingsService
    // For now, just return the weights
    
    return weights;
  }

  /**
   * Delete a custom preset
   */
  deletePreset(presetId: string): boolean {
    const preset = this.presets.get(presetId);
    if (!preset || !preset.isCustom) return false;

    this.presets.delete(presetId);
    
    // Remove from page presets if it was set
    if (preset.pageId) {
      this.pagePresets.delete(preset.pageId);
    }

    // TODO: Remove from storage
    return true;
  }
}

export default AlgoPresetService;

