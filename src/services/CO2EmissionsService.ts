/**
 * CO2EmissionsService - Country-level CO2 emissions data
 * For displaying on world map
 */

export interface CountryCO2Data {
  countryCode: string;
  countryName: string;
  totalEmissionsMt: number; // Million tonnes CO2 per year
  perCapitaTons: number; // Tons per person per year
  trend: 'increasing' | 'decreasing' | 'stable';
  renewablePercentage: number;
  year: number;
  population?: number; // in millions
}

export interface GovernmentCO2Source {
  name: string;
  country: string;
  apiUrl: string;
  lastUpdated?: Date;
}

export default class CO2EmissionsService {
  private static instance: CO2EmissionsService;
  
  // Government data sources for CO2 emissions
  private readonly GOVERNMENT_SOURCES: GovernmentCO2Source[] = [
    {
      name: 'UK Government - BEIS',
      country: 'GB',
      apiUrl: 'https://www.gov.uk/government/statistics/uk-greenhouse-gas-emissions',
    },
    {
      name: 'US EPA - Greenhouse Gas Reporting Program',
      country: 'US',
      apiUrl: 'https://www.epa.gov/ghgreporting',
    },
    {
      name: 'European Environment Agency',
      country: 'EU',
      apiUrl: 'https://www.eea.europa.eu/data-and-maps/data/co2-cars-emissions',
    },
    {
      name: 'Environment and Climate Change Canada',
      country: 'CA',
      apiUrl: 'https://www.canada.ca/en/environment-climate-change/services/climate-change/greenhouse-gas-emissions.html',
    },
    {
      name: 'IEA - International Energy Agency',
      country: 'GLOBAL',
      apiUrl: 'https://www.iea.org/data-and-statistics/data-product/co2-emissions-from-fuel-combustion',
    },
    {
      name: 'World Bank Open Data',
      country: 'GLOBAL',
      apiUrl: 'https://data.worldbank.org/indicator/EN.ATM.CO2E.KT',
    }
  ];
  
  // 2022-2023 data from World Bank / Our World in Data / IEA / Government sources
  private readonly EMISSIONS_DATA: CountryCO2Data[] = [
    { countryCode: 'CN', countryName: 'China', totalEmissionsMt: 11472, perCapitaTons: 8.2, trend: 'increasing', renewablePercentage: 29, year: 2022, population: 1400 },
    { countryCode: 'US', countryName: 'United States', totalEmissionsMt: 4713, perCapitaTons: 14.9, trend: 'decreasing', renewablePercentage: 22, year: 2022, population: 332 },
    { countryCode: 'IN', countryName: 'India', totalEmissionsMt: 2677, perCapitaTons: 1.9, trend: 'increasing', renewablePercentage: 38, year: 2022, population: 1400 },
    { countryCode: 'RU', countryName: 'Russia', totalEmissionsMt: 1674, perCapitaTons: 11.6, trend: 'stable', renewablePercentage: 17, year: 2022, population: 144 },
    { countryCode: 'JP', countryName: 'Japan', totalEmissionsMt: 1032, perCapitaTons: 8.2, trend: 'decreasing', renewablePercentage: 21, year: 2022, population: 125 },
    { countryCode: 'IR', countryName: 'Iran', totalEmissionsMt: 790, perCapitaTons: 9.4, trend: 'increasing', renewablePercentage: 6, year: 2022, population: 84 },
    { countryCode: 'DE', countryName: 'Germany', totalEmissionsMt: 644, perCapitaTons: 7.7, trend: 'decreasing', renewablePercentage: 46, year: 2022, population: 84 },
    { countryCode: 'KR', countryName: 'South Korea', totalEmissionsMt: 626, perCapitaTons: 12.1, trend: 'stable', renewablePercentage: 7, year: 2022, population: 52 },
    { countryCode: 'SA', countryName: 'Saudi Arabia', totalEmissionsMt: 627, perCapitaTons: 18.1, trend: 'increasing', renewablePercentage: 1, year: 2022, population: 35 },
    { countryCode: 'ID', countryName: 'Indonesia', totalEmissionsMt: 615, perCapitaTons: 2.3, trend: 'increasing', renewablePercentage: 12, year: 2022, population: 275 },
    { countryCode: 'CA', countryName: 'Canada', totalEmissionsMt: 546, perCapitaTons: 14.4, trend: 'stable', renewablePercentage: 67, year: 2022, population: 38 },
    { countryCode: 'MX', countryName: 'Mexico', totalEmissionsMt: 485, perCapitaTons: 3.8, trend: 'stable', renewablePercentage: 28, year: 2022, population: 128 },
    { countryCode: 'BR', countryName: 'Brazil', totalEmissionsMt: 466, perCapitaTons: 2.2, trend: 'increasing', renewablePercentage: 85, year: 2022, population: 215 },
    { countryCode: 'AU', countryName: 'Australia', totalEmissionsMt: 392, perCapitaTons: 15.2, trend: 'decreasing', renewablePercentage: 32, year: 2022, population: 26 },
    { countryCode: 'GB', countryName: 'United Kingdom', totalEmissionsMt: 341, perCapitaTons: 5.0, trend: 'decreasing', renewablePercentage: 42, year: 2022, population: 67 },
    { countryCode: 'IT', countryName: 'Italy', totalEmissionsMt: 303, perCapitaTons: 5.1, trend: 'decreasing', renewablePercentage: 38, year: 2022, population: 59 },
    { countryCode: 'FR', countryName: 'France', totalEmissionsMt: 302, perCapitaTons: 4.4, trend: 'decreasing', renewablePercentage: 25, year: 2022, population: 68 },
    { countryCode: 'PL', countryName: 'Poland', totalEmissionsMt: 299, perCapitaTons: 7.9, trend: 'decreasing', renewablePercentage: 17, year: 2022, population: 38 },
    { countryCode: 'TR', countryName: 'Turkey', totalEmissionsMt: 435, perCapitaTons: 5.2, trend: 'increasing', renewablePercentage: 54, year: 2022, population: 84 },
    { countryCode: 'ZA', countryName: 'South Africa', totalEmissionsMt: 433, perCapitaTons: 7.3, trend: 'stable', renewablePercentage: 12, year: 2022, population: 60 },
    { countryCode: 'ES', countryName: 'Spain', totalEmissionsMt: 207, perCapitaTons: 4.4, trend: 'decreasing', renewablePercentage: 47, year: 2022, population: 47 },
    { countryCode: 'NL', countryName: 'Netherlands', totalEmissionsMt: 138, perCapitaTons: 7.9, trend: 'decreasing', renewablePercentage: 15, year: 2022, population: 17 },
    { countryCode: 'BE', countryName: 'Belgium', totalEmissionsMt: 97, perCapitaTons: 8.4, trend: 'decreasing', renewablePercentage: 19, year: 2022, population: 12 },
    { countryCode: 'AR', countryName: 'Argentina', totalEmissionsMt: 171, perCapitaTons: 3.8, trend: 'stable', renewablePercentage: 30, year: 2022, population: 45 },
    { countryCode: 'TH', countryName: 'Thailand', totalEmissionsMt: 279, perCapitaTons: 4.0, trend: 'increasing', renewablePercentage: 13, year: 2022, population: 70 },
    { countryCode: 'VN', countryName: 'Vietnam', totalEmissionsMt: 336, perCapitaTons: 3.5, trend: 'increasing', renewablePercentage: 29, year: 2022, population: 98 },
    { countryCode: 'EG', countryName: 'Egypt', totalEmissionsMt: 250, perCapitaTons: 2.5, trend: 'increasing', renewablePercentage: 12, year: 2022, population: 100 },
    { countryCode: 'AE', countryName: 'United Arab Emirates', totalEmissionsMt: 218, perCapitaTons: 23.2, trend: 'increasing', renewablePercentage: 3, year: 2022, population: 10 },
    { countryCode: 'SE', countryName: 'Sweden', totalEmissionsMt: 42, perCapitaTons: 4.0, trend: 'decreasing', renewablePercentage: 65, year: 2022, population: 10 },
    { countryCode: 'NO', countryName: 'Norway', totalEmissionsMt: 43, perCapitaTons: 7.9, trend: 'stable', renewablePercentage: 98, year: 2022, population: 5 }
  ];

  static getInstance(): CO2EmissionsService {
    if (!CO2EmissionsService.instance) {
      CO2EmissionsService.instance = new CO2EmissionsService();
    }
    return CO2EmissionsService.instance;
  }

  /**
   * Get CO2 data for country
   */
  getCountryData(countryCode: string): CountryCO2Data | null {
    const data = this.EMISSIONS_DATA.find(d => 
      d.countryCode.toUpperCase() === countryCode.toUpperCase()
    );
    return data || null;
  }

  /**
   * Get all country data
   */
  getAllCountryData(): CountryCO2Data[] {
    return [...this.EMISSIONS_DATA];
  }

  /**
   * Get color intensity for map visualization
   */
  getEmissionsColor(emissionsMt: number): string {
    // Scale: 0-500 = green, 500-2000 = yellow, 2000-5000 = orange, 5000+ = red
    if (emissionsMt < 500) return '#22C55E'; // green
    if (emissionsMt < 2000) return '#F59E0B'; // yellow
    if (emissionsMt < 5000) return '#F97316'; // orange
    return '#EF4444'; // red
  }

  /**
   * Get per capita color (normalized)
   */
  getPerCapitaColor(perCapitaTons: number): string {
    // Scale: 0-3 = green, 3-8 = yellow, 8-15 = orange, 15+ = red
    if (perCapitaTons < 3) return '#22C55E';
    if (perCapitaTons < 8) return '#F59E0B';
    if (perCapitaTons < 15) return '#F97316';
    return '#EF4444';
  }

  /**
   * Get emissions ranking
   */
  getRanking(countryCode: string): number | null {
    const sorted = [...this.EMISSIONS_DATA].sort((a, b) => b.totalEmissionsMt - a.totalEmissionsMt);
    const index = sorted.findIndex(d => d.countryCode.toUpperCase() === countryCode.toUpperCase());
    return index >= 0 ? index + 1 : null;
  }

  /**
   * Get trend icon
   */
  getTrendIcon(trend: 'increasing' | 'decreasing' | 'stable'): string {
    switch (trend) {
      case 'increasing': return '📈';
      case 'decreasing': return '📉';
      case 'stable': return '➡️';
    }
  }

  /**
   * Get world total emissions
   */
  getWorldTotal(): number {
    return this.EMISSIONS_DATA.reduce((sum, d) => sum + d.totalEmissionsMt, 0);
  }

  /**
   * Get average per capita
   */
  getWorldAveragePerCapita(): number {
    const total = this.EMISSIONS_DATA.reduce((sum, d) => sum + d.perCapitaTons, 0);
    return total / this.EMISSIONS_DATA.length;
  }

  /**
   * Fetch latest CO2 data from government source
   */
  async fetchFromGovernmentSource(countryCode: string): Promise<CountryCO2Data | null> {
    const source = this.GOVERNMENT_SOURCES.find(s => 
      s.country === countryCode || s.country === 'GLOBAL'
    );

    if (!source) {
      return null;
    }

    try {
      // In production, would fetch from government APIs:
      // - UK BEIS: https://www.gov.uk/government/statistics
      // - US EPA: https://www.epa.gov/ghgreporting/data-sets
      // - EEA: https://www.eea.europa.eu/data-and-maps/data
      // - World Bank: https://data.worldbank.org/indicator/EN.ATM.CO2E.KT
      
      // For now, return cached data
      return this.getCountryData(countryCode);
    } catch (error) {
      console.error(`Error fetching CO2 data from ${source.name}:`, error);
      return this.getCountryData(countryCode); // Fallback to cached
    }
  }

  /**
   * Get government sources for country
   */
  getGovernmentSources(countryCode?: string): GovernmentCO2Source[] {
    if (countryCode) {
      return this.GOVERNMENT_SOURCES.filter(s => 
        s.country === countryCode || s.country === 'GLOBAL'
      );
    }
    return this.GOVERNMENT_SOURCES;
  }
}

