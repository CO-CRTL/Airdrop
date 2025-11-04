/**
 * WorldBankService - Fetch CO2 emissions and economic data from World Bank Open Data API
 * https://data.worldbank.org/
 */

export interface WorldBankCountryData {
  countryCode: string;
  countryName: string;
  year: number;
  co2Emissions?: number; // metric tons per capita
  co2EmissionsTotal?: number; // total metric tons
  gdpPerCapita?: number; // current US$
  population?: number;
  renewableEnergy?: number; // % of total energy
  forestArea?: number; // % of land area
  urbanPopulation?: number; // % of total
}

export interface WorldBankTimeSeries {
  indicator: string;
  indicatorName: string;
  countryCode: string;
  countryName: string;
  values: Array<{ year: number; value: number | null }>;
}

export default class WorldBankService {
  private static instance: WorldBankService;
  private readonly BASE_URL = 'https://api.worldbank.org/v2';
  private readonly CACHE_TTL = 60 * 60 * 1000; // 1 hour
  private cache = new Map<string, { data: any; timestamp: number }>();

  static getInstance(): WorldBankService {
    if (!WorldBankService.instance) {
      WorldBankService.instance = new WorldBankService();
    }
    return WorldBankService.instance;
  }

  /**
   * Get CO2 emissions data for a country
   */
  async getCO2Emissions(countryCode: string, startYear: number = 2010, endYear: number = 2023): Promise<WorldBankTimeSeries | null> {
    try {
      // EN.ATM.CO2E.PC = CO2 emissions (metric tons per capita)
      const url = `${this.BASE_URL}/country/${countryCode}/indicator/EN.ATM.CO2E.PC?format=json&date=${startYear}:${endYear}&per_page=1000`;
      
      const cached = this.getCached(url);
      if (cached) return cached;

      const response = await fetch(url);
      const data = await response.json();
      
      if (data && data[1] && data[1].length > 0) {
        const series: WorldBankTimeSeries = {
          indicator: 'EN.ATM.CO2E.PC',
          indicatorName: 'CO2 emissions (metric tons per capita)',
          countryCode,
          countryName: data[1][0].country.value,
          values: data[1]
            .filter((item: any) => item.value !== null)
            .map((item: any) => ({
              year: item.date,
              value: item.value
            }))
            .sort((a: any, b: any) => a.year - b.year)
        };

        this.setCached(url, series);
        return series;
      }

      return null;
    } catch (error) {
      console.error('Error fetching World Bank CO2 data:', error);
      return null;
    }
  }

  /**
   * Get total CO2 emissions for a country
   */
  async getTotalCO2Emissions(countryCode: string, startYear: number = 2010, endYear: number = 2023): Promise<WorldBankTimeSeries | null> {
    try {
      // EN.ATM.CO2E.KT = CO2 emissions (kt)
      const url = `${this.BASE_URL}/country/${countryCode}/indicator/EN.ATM.CO2E.KT?format=json&date=${startYear}:${endYear}&per_page=1000`;
      
      const cached = this.getCached(url);
      if (cached) return cached;

      const response = await fetch(url);
      const data = await response.json();
      
      if (data && data[1] && data[1].length > 0) {
        const series: WorldBankTimeSeries = {
          indicator: 'EN.ATM.CO2E.KT',
          indicatorName: 'CO2 emissions (kt)',
          countryCode,
          countryName: data[1][0].country.value,
          values: data[1]
            .filter((item: any) => item.value !== null)
            .map((item: any) => ({
              year: item.date,
              value: item.value / 1000 // Convert kt to Mt
            }))
            .sort((a: any, b: any) => a.year - b.year)
        };

        this.setCached(url, series);
        return series;
      }

      return null;
    } catch (error) {
      console.error('Error fetching World Bank total CO2 data:', error);
      return null;
    }
  }

  /**
   * Get GDP per capita
   */
  async getGDPPerCapita(countryCode: string, startYear: number = 2010, endYear: number = 2023): Promise<WorldBankTimeSeries | null> {
    try {
      // NY.GDP.PCAP.CD = GDP per capita (current US$)
      const url = `${this.BASE_URL}/country/${countryCode}/indicator/NY.GDP.PCAP.CD?format=json&date=${startYear}:${endYear}&per_page=1000`;
      
      const cached = this.getCached(url);
      if (cached) return cached;

      const response = await fetch(url);
      const data = await response.json();
      
      if (data && data[1] && data[1].length > 0) {
        const series: WorldBankTimeSeries = {
          indicator: 'NY.GDP.PCAP.CD',
          indicatorName: 'GDP per capita (current US$)',
          countryCode,
          countryName: data[1][0].country.value,
          values: data[1]
            .filter((item: any) => item.value !== null)
            .map((item: any) => ({
              year: item.date,
              value: item.value
            }))
            .sort((a: any, b: any) => a.year - b.year)
        };

        this.setCached(url, series);
        return series;
      }

      return null;
    } catch (error) {
      console.error('Error fetching World Bank GDP data:', error);
      return null;
    }
  }

  /**
   * Get renewable energy percentage
   */
  async getRenewableEnergy(countryCode: string, startYear: number = 2010, endYear: number = 2023): Promise<WorldBankTimeSeries | null> {
    try {
      // EG.FEC.RNEW.ZS = Renewable energy consumption (% of total final energy consumption)
      const url = `${this.BASE_URL}/country/${countryCode}/indicator/EG.FEC.RNEW.ZS?format=json&date=${startYear}:${endYear}&per_page=1000`;
      
      const cached = this.getCached(url);
      if (cached) return cached;

      const response = await fetch(url);
      const data = await response.json();
      
      if (data && data[1] && data[1].length > 0) {
        const series: WorldBankTimeSeries = {
          indicator: 'EG.FEC.RNEW.ZS',
          indicatorName: 'Renewable energy (% of total)',
          countryCode,
          countryName: data[1][0].country.value,
          values: data[1]
            .filter((item: any) => item.value !== null)
            .map((item: any) => ({
              year: item.date,
              value: item.value
            }))
            .sort((a: any, b: any) => a.year - b.year)
        };

        this.setCached(url, series);
        return series;
      }

      return null;
    } catch (error) {
      console.error('Error fetching World Bank renewable energy data:', error);
      return null;
    }
  }

  /**
   * Get comprehensive country data
   */
  async getCountryData(countryCode: string, year?: number): Promise<WorldBankCountryData | null> {
    try {
      const latestYear = year || new Date().getFullYear() - 1;
      
      const [co2PerCapita, co2Total, gdp, renewable] = await Promise.all([
        this.getCO2Emissions(countryCode),
        this.getTotalCO2Emissions(countryCode),
        this.getGDPPerCapita(countryCode),
        this.getRenewableEnergy(countryCode)
      ]);

      const co2Value = co2PerCapita?.values.find(v => v.year === latestYear)?.value;
      const co2TotalValue = co2Total?.values.find(v => v.year === latestYear)?.value;
      const gdpValue = gdp?.values.find(v => v.year === latestYear)?.value;
      const renewableValue = renewable?.values.find(v => v.year === latestYear)?.value;

      if (!co2PerCapita) return null;

      return {
        countryCode,
        countryName: co2PerCapita.countryName,
        year: latestYear,
        co2Emissions: co2Value || undefined,
        co2EmissionsTotal: co2TotalValue || undefined,
        gdpPerCapita: gdpValue || undefined,
        renewableEnergy: renewableValue || undefined
      };
    } catch (error) {
      console.error('Error fetching World Bank country data:', error);
      return null;
    }
  }

  /**
   * Get multiple countries' data for comparison
   */
  async getMultipleCountriesData(countryCodes: string[], year?: number): Promise<WorldBankCountryData[]> {
    const results = await Promise.all(
      countryCodes.map(code => this.getCountryData(code, year))
    );
    return results.filter((data): data is WorldBankCountryData => data !== null);
  }

  private getCached(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }
    return null;
  }

  private setCached(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}

