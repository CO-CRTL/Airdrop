/**
 * EnergySavingsService - Calculate solar panel savings and ROI
 * Integrates with energy providers for accurate pricing
 */

export interface SolarSystem {
  capacityKw: number;
  annualGenerationKwh: number;
  panelCount: number;
  installationYear: number;
  efficiency: number; // percentage
}

export interface EnergyProvider {
  id: string;
  name: string;
  country: string;
  type: 'electricity' | 'gas' | 'both';
  pricePerKwh: number; // in local currency
  currency: string;
  standingChargePerDay?: number;
  feedInTariff?: number; // for selling back to grid
  website?: string;
}

export interface EnergySavings {
  monthlySavings: number;
  annualSavings: number;
  lifetimeSavings: number; // 25 years
  paybackPeriod: number; // years to break even
  monthlyBillBefore: number;
  monthlyBillAfter: number;
  co2SavedPerYear: number; // kg CO2
  energySoldToGrid?: number; // kWh per year
  revenueFromFeedIn?: number; // annual
}

export default class EnergySavingsService {
  private static instance: EnergySavingsService;
  
  // Energy providers database
  private readonly PROVIDERS: EnergyProvider[] = [
    {
      id: 'british_gas',
      name: 'British Gas',
      country: 'GB',
      type: 'both',
      pricePerKwh: 0.34, // £ per kWh (UK average)
      currency: 'GBP',
      standingChargePerDay: 0.53,
      feedInTariff: 0.04, // Smart Export Guarantee
      website: 'https://www.britishgas.co.uk'
    },
    {
      id: 'hive_heating',
      name: 'Hive Heating',
      country: 'GB',
      type: 'gas',
      pricePerKwh: 0.10, // Gas per kWh
      currency: 'GBP',
      standingChargePerDay: 0.27,
      website: 'https://www.hivehome.com'
    },
    {
      id: 'edf',
      name: 'EDF Energy',
      country: 'GB',
      type: 'both',
      pricePerKwh: 0.32,
      currency: 'GBP',
      standingChargePerDay: 0.51,
      feedInTariff: 0.05,
      website: 'https://www.edfenergy.com'
    },
    {
      id: 'eon',
      name: 'E.ON',
      country: 'GB',
      type: 'both',
      pricePerKwh: 0.33,
      currency: 'GBP',
      standingChargePerDay: 0.52,
      feedInTariff: 0.06,
      website: 'https://www.eonnext.com'
    },
    {
      id: 'octopus',
      name: 'Octopus Energy',
      country: 'GB',
      type: 'electricity',
      pricePerKwh: 0.28,
      currency: 'GBP',
      standingChargePerDay: 0.48,
      feedInTariff: 0.15, // Higher export rate
      website: 'https://octopus.energy'
    },
    {
      id: 'sse',
      name: 'SSE Energy',
      country: 'GB',
      type: 'both',
      pricePerKwh: 0.35,
      currency: 'GBP',
      standingChargePerDay: 0.54,
      feedInTariff: 0.04,
      website: 'https://www.sseenergy.co.uk'
    }
  ];

  static getInstance(): EnergySavingsService {
    if (!EnergySavingsService.instance) {
      EnergySavingsService.instance = new EnergySavingsService();
    }
    return EnergySavingsService.instance;
  }

  /**
   * Calculate savings for property with solar panels
   */
  calculateSolarSavings(
    system: SolarSystem,
    provider: EnergyProvider,
    averageMonthlyUsageKwh: number = 300 // UK average household
  ): EnergySavings {
    const monthlyUsage = averageMonthlyUsageKwh;
    const monthlyGeneration = system.annualGenerationKwh / 12;
    
    // Energy used from solar (up to monthly usage)
    const solarEnergyUsed = Math.min(monthlyGeneration, monthlyUsage);
    const gridEnergyUsed = Math.max(0, monthlyUsage - solarEnergyUsed);
    
    // Energy sold back to grid
    const energySoldToGrid = Math.max(0, monthlyGeneration - monthlyUsage);
    const monthlyFeedInRevenue = energySoldToGrid * (provider.feedInTariff || 0);
    
    // Cost calculations
    const monthlyBillBefore = (monthlyUsage * provider.pricePerKwh) + 
                              ((provider.standingChargePerDay || 0) * 30);
    
    const monthlyBillAfter = (gridEnergyUsed * provider.pricePerKwh) + 
                            ((provider.standingChargePerDay || 0) * 30) -
                            monthlyFeedInRevenue;
    
    const monthlySavings = monthlyBillBefore - monthlyBillAfter;
    const annualSavings = monthlySavings * 12;
    
    // Lifetime savings (25 years typical panel lifespan)
    const lifetimeSavings = annualSavings * 25;
    
    // Payback period (assuming installation cost)
    const avgInstallationCost = system.capacityKw * 2000; // £2000 per kW UK average
    const paybackPeriod = avgInstallationCost / annualSavings;
    
    // CO2 savings (UK grid emissions: ~0.25 kg CO2 per kWh)
    const co2SavedPerYear = system.annualGenerationKwh * 0.25;
    
    return {
      monthlySavings,
      annualSavings,
      lifetimeSavings,
      paybackPeriod,
      monthlyBillBefore,
      monthlyBillAfter,
      co2SavedPerYear,
      energySoldToGrid: energySoldToGrid * 12,
      revenueFromFeedIn: monthlyFeedInRevenue * 12
    };
  }

  /**
   * Estimate solar system from property details
   */
  estimateSolarSystem(
    floorSpace: number, // square meters
    roofSpace?: number,
    sunExposure: 'high' | 'medium' | 'low' = 'medium'
  ): SolarSystem {
    // Estimate roof space (typically 40% of floor space)
    const estimatedRoofSpace = roofSpace || (floorSpace * 0.4);
    
    // Panel size: ~1.6m² per panel, ~400W per panel
    const panelSizeSqm = 1.6;
    const panelCapacityKw = 0.4;
    
    const maxPanels = Math.floor(estimatedRoofSpace / panelSizeSqm);
    const panelCount = Math.min(maxPanels, 20); // Practical limit
    const capacityKw = panelCount * panelCapacityKw;
    
    // UK average generation: 850-1000 kWh per kW per year
    const baseGeneration = capacityKw * 900;
    
    // Adjust for sun exposure
    const exposureMultiplier = {
      high: 1.15,
      medium: 1.0,
      low: 0.85
    };
    
    const annualGenerationKwh = baseGeneration * exposureMultiplier[sunExposure];
    
    return {
      capacityKw,
      annualGenerationKwh,
      panelCount,
      installationYear: new Date().getFullYear(),
      efficiency: 0.20 // 20% typical efficiency
    };
  }

  /**
   * Get energy providers for country
   */
  getProvidersForCountry(countryCode: string): EnergyProvider[] {
    return this.PROVIDERS.filter(p => p.country === countryCode);
  }

  /**
   * Get provider by ID
   */
  getProvider(providerId: string): EnergyProvider | undefined {
    return this.PROVIDERS.find(p => p.id === providerId);
  }

  /**
   * Compare providers for best savings
   */
  compareProviders(
    system: SolarSystem,
    monthlyUsage: number,
    countryCode: string
  ): Array<EnergySavings & { provider: EnergyProvider }> {
    const providers = this.getProvidersForCountry(countryCode);
    
    return providers
      .map(provider => ({
        ...this.calculateSolarSavings(system, provider, monthlyUsage),
        provider
      }))
      .sort((a, b) => b.annualSavings - a.annualSavings);
  }

  /**
   * Detect if property has solar panels from description/metadata
   */
  hasSolarPanels(description: string, metadata?: Record<string, any>): boolean {
    const desc = description.toLowerCase();
    const solarKeywords = ['solar', 'pv', 'photovoltaic', 'renewable', 'panels'];
    
    return solarKeywords.some(keyword => desc.includes(keyword)) ||
           metadata?.hasSolar === true ||
           metadata?.solarPanels === true;
  }
}

