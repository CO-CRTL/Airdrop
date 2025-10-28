/**
 * Constellation Data Service
 * Provides constellation patterns and star positions for space map visualization
 * 
 * Can be extended with more constellations from:
 * - IAU (International Astronomical Union) constellation database
 * - Yale Bright Star Catalog
 * - Hipparcos catalog
 */

export interface ConstellationStar {
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  brightness?: number; // 0-1 for magnitude
}

export interface Constellation {
  name: string;
  abbreviation?: string;
  stars: ConstellationStar[];
  color: string;
  description?: string;
  season?: string; // Best viewing season
}

/**
 * Popular constellations visible from northern hemisphere
 */
export const NORTHERN_CONSTELLATIONS: Constellation[] = [
  {
    name: 'Ursa Major',
    abbreviation: 'UMa',
    description: 'The Great Bear / Big Dipper',
    season: 'Spring',
    color: '#FFD700',
    stars: [
      { x: 50, y: 30 }, { x: 60, y: 35 }, { x: 70, y: 32 },
      { x: 75, y: 40 }, { x: 65, y: 50 }, { x: 55, y: 48 }, { x: 52, y: 42 }
    ]
  },
  {
    name: 'Orion',
    abbreviation: 'Ori',
    description: 'The Hunter',
    season: 'Winter',
    color: '#FF6347',
    stars: [
      { x: 40, y: 60 }, { x: 50, y: 65 }, { x: 45, y: 70 },
      { x: 55, y: 75 }, { x: 50, y: 80 }
    ]
  },
  {
    name: 'Cassiopeia',
    abbreviation: 'Cas',
    description: 'The Seated Queen',
    season: 'Fall',
    color: '#9370DB',
    stars: [
      { x: 20, y: 20 }, { x: 25, y: 25 }, { x: 30, y: 22 },
      { x: 35, y: 27 }, { x: 40, y: 24 }
    ]
  },
  {
    name: 'Leo',
    abbreviation: 'Leo',
    description: 'The Lion',
    season: 'Spring',
    color: '#FFA500',
    stars: [
      { x: 60, y: 70 }, { x: 70, y: 75 }, { x: 80, y: 72 },
      { x: 75, y: 85 }, { x: 65, y: 82 }
    ]
  },
  {
    name: 'Scorpius',
    abbreviation: 'Sco',
    description: 'The Scorpion',
    season: 'Summer',
    color: '#FF0000',
    stars: [
      { x: 70, y: 50 }, { x: 75, y: 55 }, { x: 80, y: 60 },
      { x: 85, y: 65 }, { x: 90, y: 70 }, { x: 85, y: 75 }
    ]
  },
  {
    name: 'Cygnus',
    abbreviation: 'Cyg',
    description: 'The Swan / Northern Cross',
    season: 'Summer',
    color: '#00CED1',
    stars: [
      { x: 80, y: 30 }, { x: 85, y: 40 }, { x: 90, y: 35 },
      { x: 85, y: 50 }, { x: 80, y: 45 }
    ]
  },
  {
    name: 'Andromeda',
    abbreviation: 'And',
    description: 'The Princess',
    season: 'Fall',
    color: '#FF69B4',
    stars: [
      { x: 10, y: 40 }, { x: 15, y: 45 }, { x: 20, y: 42 },
      { x: 25, y: 48 }, { x: 30, y: 46 }
    ]
  },
  {
    name: 'Ursa Minor',
    abbreviation: 'UMi',
    description: 'Little Bear / Little Dipper',
    season: 'All Year',
    color: '#00FFFF',
    stars: [
      { x: 85, y: 15 }, { x: 90, y: 18 }, { x: 88, y: 22 },
      { x: 92, y: 25 }, { x: 89, y: 28 }
    ]
  }
];

/**
 * Southern hemisphere constellations
 */
export const SOUTHERN_CONSTELLATIONS: Constellation[] = [
  {
    name: 'Crux',
    abbreviation: 'Cru',
    description: 'The Southern Cross',
    season: 'Spring',
    color: '#FF1493',
    stars: [
      { x: 45, y: 60 }, { x: 50, y: 65 }, { x: 55, y: 62 },
      { x: 50, y: 70 }
    ]
  },
  {
    name: 'Centaurus',
    abbreviation: 'Cen',
    description: 'The Centaur',
    season: 'Spring',
    color: '#00FF00',
    stars: [
      { x: 60, y: 40 }, { x: 65, y: 45 }, { x: 70, y: 42 },
      { x: 75, y: 50 }, { x: 72, y: 55 }
    ]
  }
];

/**
 * Get constellations based on geographic location and time
 */
export function getConstellationsForLocation(
  latitude: number,
  month: number = new Date().getMonth()
): Constellation[] {
  // Northern or southern hemisphere
  if (latitude >= 0) {
    return NORTHERN_CONSTELLATIONS.filter(constellation => 
      isConstellationVisible(constellation, month, true)
    );
  } else {
    return SOUTHERN_CONSTELLATIONS.filter(constellation => 
      isConstellationVisible(constellation, month, false)
    );
  }
}

/**
 * Check if constellation is visible based on month and hemisphere
 */
function isConstellationVisible(
  constellation: Constellation, 
  month: number, 
  northernHemisphere: boolean
): boolean {
  if (!constellation.season) return true;
  
  // Map seasons to months
  const seasonMonths: { [key: string]: number[] } = {
    'Winter': [11, 0, 1, 2],
    'Spring': [3, 4, 5],
    'Summer': [6, 7, 8],
    'Fall': [9, 10]
  };
  
  return seasonMonths[constellation.season]?.includes(month) ?? true;
}

/**
 * Constellation data service
 */
class ConstellationDataService {
  /**
   * Get all constellations
   */
  public getAllConstellations(): Constellation[] {
    return [...NORTHERN_CONSTELLATIONS, ...SOUTHERN_CONSTELLATIONS];
  }

  /**
   * Get northern hemisphere constellations
   */
  public getNorthernConstellations(): Constellation[] {
    return NORTHERN_CONSTELLATIONS;
  }

  /**
   * Get southern hemisphere constellations
   */
  public getSouthernConstellations(): Constellation[] {
    return SOUTHERN_CONSTELLATIONS;
  }

  /**
   * Get constellations for a specific location
   */
  public getConstellationsForLocation(latitude: number, month?: number): Constellation[] {
    return getConstellationsForLocation(latitude, month);
  }

  /**
   * Find a constellation by name or abbreviation
   */
  public findConstellation(search: string): Constellation | undefined {
    const allConstellations = this.getAllConstellations();
    return allConstellations.find(
      constellation =>
        constellation.name.toLowerCase().includes(search.toLowerCase()) ||
        constellation.abbreviation?.toLowerCase() === search.toLowerCase()
    );
  }
}

export default ConstellationDataService;

