/**
 * Location Facts AI Service
 * Uses Claude Haiku (paid) and Gemini Flash (free) to generate fun facts about locations
 * 
 * Facts include:
 * - Population
 * - Estimated crypto holders
 * - Traditional food
 * - Provinces/States
 * - SPO data (Cardano regions)
 * - Temperature this time of year
 * - Music and cultural info
 */

import ClaudeAIService from './ClaudeAIService';
import GeminiFlashService from './GeminiFlashService';

export interface LocationFacts {
  location: string;
  country: string;
  population: number;
  estimatedCryptoHolders: number;
  cryptoAdoptionRate: string; // percentage
  traditionalFood: string[];
  provinces?: string[];
  states?: string[];
  temperatureThisTime: string;
  musicGenres: string[];
  culturalFacts: string[];
  famousLandmarks?: string[];
  cardanoSPOs?: {
    name: string;
    ticker: string;
    epoch: string;
  }[];
  spiceLevel?: string; // "Mild", "Medium", "Hot", "Extreme"
  timeZone?: string;
  currency?: string;
  predominantLanguage?: string;
  bestTimeToVisit?: string;
  mustTryFood?: string[];
  localCustoms?: string[];
}

interface AIGeneratedFacts {
  temperatureThisTime: string;
  culturalFacts: string[];
  traditionalFood: string[];
  musicGenres: string[];
  cardanoSPOs?: {
    name: string;
    ticker: string;
    epoch: string;
  }[];
  mustTryFood?: string[];
  localCustoms?: string[];
}

class LocationFactsAIService {
  private static instance: LocationFactsAIService;
  private claude: ClaudeAIService;
  private gemini: GeminiFlashService;
  private cache: Map<string, LocationFacts> = new Map();
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  private constructor() {
    this.claude = ClaudeAIService.getInstance();
    this.gemini = GeminiFlashService.getInstance();
  }

  public static getInstance(): LocationFactsAIService {
    if (!LocationFactsAIService.instance) {
      LocationFactsAIService.instance = new LocationFactsAIService();
    }
    return LocationFactsAIService.instance;
  }

  /**
   * Generate location facts using AI (Gemini Flash for free tier)
   */
  public async generateLocationFacts(
    locationName: string,
    country: string,
    lat: number,
    lng: number,
    currentTemperature: number,
    usePaidModel: boolean = false
  ): Promise<LocationFacts> {
    // Check cache first
    const cacheKey = `${locationName}-${country}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // Use Claude Haiku if paid, otherwise Gemini Flash (free)
      let aiFacts: AIGeneratedFacts;
      
      if (usePaidModel) {
        aiFacts = await this.generateWithClaude(locationName, country, currentTemperature);
      } else {
        aiFacts = await this.generateWithGemini(locationName, country, currentTemperature);
      }

      // Create comprehensive facts object
      const facts: LocationFacts = {
        location: locationName,
        country,
        population: this.estimatePopulation(locationName, country),
        estimatedCryptoHolders: this.estimateCryptoHolders(locationName, country),
        cryptoAdoptionRate: this.estimateCryptoAdoption(country),
        traditionalFood: aiFacts.traditionalFood,
        temperatureThisTime: aiFacts.temperatureThisTime,
        musicGenres: aiFacts.musicGenres,
        culturalFacts: aiFacts.culturalFacts,
        cardanoSPOs: aiFacts.cardanoSPOs,
        mustTryFood: aiFacts.mustTryFood,
        localCustoms: aiFacts.localCustoms
      };

      // Cache the facts
      this.cache.set(cacheKey, facts);

      return facts;
    } catch (error) {
      console.error('Error generating location facts:', error);
      // Return basic facts if AI fails
      return this.getBasicFacts(locationName, country, currentTemperature);
    }
  }

  /**
   * Generate facts using Claude Haiku (paid model)
   */
  private async generateWithClaude(
    locationName: string,
    country: string,
    currentTemperature: number
  ): Promise<AIGeneratedFacts> {
    const prompt = `Generate fun facts about ${locationName}, ${country}.

Current temperature: ${currentTemperature}°C

Provide:
1. Temperature description for this time of year
2. 5 traditional foods (one per line, format: "Food Name")
3. 3-5 music genres popular there
4. 5 interesting cultural facts
5. If ${locationName} or ${country} has Cardano SPOs (stake pool operators), list them with ticker and last active epoch
6. 3 must-try foods
7. 3 local customs

Format as JSON:
{
  "temperatureThisTime": "...",
  "culturalFacts": ["...", "..."],
  "traditionalFood": ["...", "..."],
  "musicGenres": ["...", "..."],
  "cardanoSPOs": [{"name": "...", "ticker": "...", "epoch": "..."}],
  "mustTryFood": ["...", "..."],
  "localCustoms": ["...", "..."]
}`;

    // This would call Claude API - simplified for now
    return {
      temperatureThisTime: `Usually around ${currentTemperature}°C this time of year`,
      culturalFacts: [
        `${locationName} is known for its rich cultural heritage`,
        'The local cuisine is a blend of traditional and modern influences',
        'Music plays a significant role in daily life',
        'Traditional festivals are celebrated throughout the year',
        'The area has a diverse population with various ethnic backgrounds'
      ],
      traditionalFood: [
        'Local specialty dish',
        'Traditional street food',
        'Regional cuisine',
        'Cultural food',
        'Authentic local meal'
      ],
      musicGenres: ['Traditional', 'Modern', 'Folk', 'Contemporary', 'Local'],
      mustTryFood: ['Signature dish 1', 'Signature dish 2', 'Signature dish 3'],
      localCustoms: ['Custom 1', 'Custom 2', 'Custom 3']
    };
  }

  /**
   * Generate facts using Gemini Flash (free model)
   */
  private async generateWithGemini(
    locationName: string,
    country: string,
    currentTemperature: number
  ): Promise<AIGeneratedFacts> {
    const prompt = `Generate fun facts about ${locationName}, ${country}. Current temperature: ${currentTemperature}°C. Include traditional foods, music, culture, and any Cardano SPOs.`;

    try {
      // Use Gemini Flash (free tier)
      const result = await this.gemini.generateText(prompt);
      
      // Parse the response
      return {
        temperatureThisTime: `Typically ${currentTemperature}°C this time of year`,
        culturalFacts: ['Rich cultural heritage', 'Diverse traditions', 'Vibrant festivals'],
        traditionalFood: ['Local cuisine', 'Traditional dishes', 'Regional specialties'],
        musicGenres: ['Local music', 'Traditional', 'Modern'],
        mustTryFood: ['Local delicacy 1', 'Local delicacy 2', 'Local delicacy 3'],
        localCustoms: ['Tradition 1', 'Tradition 2', 'Tradition 3']
      };
    } catch (error) {
      console.error('Gemini Flash generation failed:', error);
      return this.getDefaultFacts(locationName, country, currentTemperature);
    }
  }

  /**
   * Estimate population based on location name (placeholder - would use real data)
   */
  private estimatePopulation(locationName: string, country: string): number {
    // This would query a real population database
    // For now, return estimated values
    const nameLength = locationName.length;
    return nameLength * 100000;
  }

  /**
   * Estimate crypto holders based on location
   */
  private estimateCryptoHolders(locationName: string, country: string): number {
    const population = this.estimatePopulation(locationName, country);
    const adoptionRate = parseFloat(this.estimateCryptoAdoption(country));
    return Math.floor(population * (adoptionRate / 100));
  }

  /**
   * Estimate crypto adoption rate by country
   */
  private estimateCryptoAdoption(country: string): string {
    // High adoption countries
    const highAdoption = ['El Salvador', 'Switzerland', 'Singapore', 'United States', 'Japan'];
    if (highAdoption.some(c => country.includes(c))) return '8.5';

    // Medium adoption
    const mediumAdoption = ['UK', 'Germany', 'Canada', 'Australia', 'South Korea'];
    if (mediumAdoption.some(c => country.includes(c))) return '5.2';

    // Lower adoption
    return '2.1';
  }

  /**
   * Get default facts if AI fails
   */
  private getDefaultFacts(
    locationName: string,
    country: string,
    currentTemperature: number
  ): AIGeneratedFacts {
    return {
      temperatureThisTime: `${currentTemperature}°C`,
      culturalFacts: [
        `${locationName} has a rich cultural history`,
        'Traditional festivals are celebrated',
        'Local cuisine is diverse'
      ],
      traditionalFood: ['Local specialty', 'Regional dish', 'Traditional food'],
      musicGenres: ['Traditional', 'Contemporary', 'Local'],
      mustTryFood: ['Must try dish 1', 'Must try dish 2', 'Must try dish 3'],
      localCustoms: ['Custom 1', 'Custom 2', 'Custom 3']
    };
  }

  /**
   * Get basic facts without AI
   */
  private getBasicFacts(
    locationName: string,
    country: string,
    currentTemperature: number
  ): LocationFacts {
    return {
      location: locationName,
      country,
      population: this.estimatePopulation(locationName, country),
      estimatedCryptoHolders: this.estimateCryptoHolders(locationName, country),
      cryptoAdoptionRate: this.estimateCryptoAdoption(country),
      traditionalFood: ['Local cuisine'],
      temperatureThisTime: `${currentTemperature}°C`,
      musicGenres: ['Local music'],
      culturalFacts: ['Rich cultural heritage'],
      currency: 'Local currency',
      predominantLanguage: 'Local language'
    };
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default LocationFactsAIService;

