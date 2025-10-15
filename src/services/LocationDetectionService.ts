import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocationData {
  latitude: number;
  longitude: number;
  timestamp: Date;
  accuracy?: number;
  source: 'gps' | 'network' | 'passive';
}

export interface LocationPattern {
  pattern: 'scattered' | 'consolidated' | 'unknown';
  confidence: number;
  analysis: {
    totalLocations: number;
    uniqueLocations: number;
    averageDistance: number;
    maxDistance: number;
    timeSpan: number; // in hours
    suspiciousFactors: string[];
  };
}

export interface SuspiciousLocationDetection {
  isSuspicious: boolean;
  confidence: number;
  flags: string[];
  recommendation: 'allow' | 'investigate' | 'ban';
  reasoning: string;
}

class LocationDetectionService {
  private static instance: LocationDetectionService;
  private readonly STORAGE_KEY = 'location_data';
  private readonly PARENT_LOCATIONS_KEY = 'parent_locations';
  private readonly TEACHER_LOCATIONS_KEY = 'teacher_locations';

  private constructor() {}

  public static getInstance(): LocationDetectionService {
    if (!LocationDetectionService.instance) {
      LocationDetectionService.instance = new LocationDetectionService();
    }
    return LocationDetectionService.instance;
  }

  /**
   * Record a location for analysis
   */
  public async recordLocation(
    userId: string,
    location: LocationData,
    userType: 'parent' | 'teacher' | 'child'
  ): Promise<void> {
    try {
      const key = userType === 'parent' 
        ? `${this.PARENT_LOCATIONS_KEY}_${userId}`
        : userType === 'teacher'
        ? `${this.TEACHER_LOCATIONS_KEY}_${userId}`
        : `${this.STORAGE_KEY}_${userId}`;

      const existingData = await this.getLocationHistory(userId, userType);
      const updatedData = [...existingData, location];

      // Keep only last 100 locations for analysis
      const trimmedData = updatedData.slice(-100);
      
      await AsyncStorage.setItem(key, JSON.stringify(trimmedData));
    } catch (error) {
      console.error('Error recording location:', error);
    }
  }

  /**
   * Get location history for a user
   */
  public async getLocationHistory(
    userId: string,
    userType: 'parent' | 'teacher' | 'child'
  ): Promise<LocationData[]> {
    try {
      const key = userType === 'parent' 
        ? `${this.PARENT_LOCATIONS_KEY}_${userId}`
        : userType === 'teacher'
        ? `${this.TEACHER_LOCATIONS_KEY}_${userId}`
        : `${this.STORAGE_KEY}_${userId}`;

      const data = await AsyncStorage.getItem(key);
      if (!data) return [];

      const locations: LocationData[] = JSON.parse(data);
      return locations.map(loc => ({
        ...loc,
        timestamp: new Date(loc.timestamp),
      }));
    } catch (error) {
      console.error('Error getting location history:', error);
      return [];
    }
  }

  /**
   * Analyze location pattern for suspicious behavior
   */
  public async analyzeLocationPattern(
    userId: string,
    userType: 'parent' | 'teacher' | 'child'
  ): Promise<LocationPattern> {
    try {
      const locations = await this.getLocationHistory(userId, userType);
      
      if (locations.length < 5) {
        return {
          pattern: 'unknown',
          confidence: 0,
          analysis: {
            totalLocations: locations.length,
            uniqueLocations: 0,
            averageDistance: 0,
            maxDistance: 0,
            timeSpan: 0,
            suspiciousFactors: ['Insufficient data'],
          },
        };
      }

      // Calculate unique locations (within 100m radius)
      const uniqueLocations = this.calculateUniqueLocations(locations, 100);
      
      // Calculate distances between consecutive locations
      const distances = this.calculateDistances(locations);
      const averageDistance = distances.reduce((sum, dist) => sum + dist, 0) / distances.length;
      const maxDistance = Math.max(...distances);

      // Calculate time span
      const timeSpan = (locations[locations.length - 1].timestamp.getTime() - locations[0].timestamp.getTime()) / (1000 * 60 * 60);

      // Determine pattern
      let pattern: 'scattered' | 'consolidated' | 'unknown' = 'unknown';
      let confidence = 0;
      const suspiciousFactors: string[] = [];

      // Scattered pattern detection (typical of kids lying about age)
      if (uniqueLocations > locations.length * 0.7 && averageDistance > 1000) {
        pattern = 'scattered';
        confidence = 0.8;
        suspiciousFactors.push('High number of unique locations');
        suspiciousFactors.push('Large average distance between locations');
      }

      // Consolidated pattern detection (typical of legitimate users)
      if (uniqueLocations < locations.length * 0.3 && averageDistance < 500) {
        pattern = 'consolidated';
        confidence = 0.7;
      }

      // Time-based analysis
      if (userType === 'parent') {
        // Parents should have scattered locations (home, work, etc.)
        if (pattern === 'consolidated' && timeSpan > 24) {
          suspiciousFactors.push('Parent account shows consolidated pattern over 24h');
          confidence = Math.max(confidence, 0.6);
        }
      } else if (userType === 'teacher') {
        // Teachers should have consolidated locations (school, home)
        if (pattern === 'scattered' && timeSpan < 12) {
          suspiciousFactors.push('Teacher account shows scattered pattern during school hours');
          confidence = Math.max(confidence, 0.7);
        }
      }

      // Nighttime activity analysis
      const nightLocations = locations.filter(loc => {
        const hour = loc.timestamp.getHours();
        return hour >= 22 || hour <= 6;
      });

      if (nightLocations.length > locations.length * 0.4) {
        suspiciousFactors.push('High nighttime activity');
        confidence = Math.max(confidence, 0.5);
      }

      return {
        pattern,
        confidence,
        analysis: {
          totalLocations: locations.length,
          uniqueLocations,
          averageDistance,
          maxDistance,
          timeSpan,
          suspiciousFactors,
        },
      };
    } catch (error) {
      console.error('Error analyzing location pattern:', error);
      return {
        pattern: 'unknown',
        confidence: 0,
        analysis: {
          totalLocations: 0,
          uniqueLocations: 0,
          averageDistance: 0,
          maxDistance: 0,
          timeSpan: 0,
          suspiciousFactors: ['Analysis failed'],
        },
      };
    }
  }

  /**
   * Detect suspicious location patterns for underage detection
   */
  public async detectSuspiciousUnderagePattern(
    userId: string,
    declaredAge: number
  ): Promise<SuspiciousLocationDetection> {
    try {
      const locations = await this.getLocationHistory(userId, 'child');
      const flags: string[] = [];
      let confidence = 0;

      if (locations.length < 10) {
        return {
          isSuspicious: false,
          confidence: 0,
          flags: ['Insufficient location data'],
          recommendation: 'allow',
          reasoning: 'Need more location data for analysis',
        };
      }

      // Analyze location pattern
      const pattern = await this.analyzeLocationPattern(userId, 'child');

      // Check for scattered nighttime pattern (typical of kids)
      const nightLocations = locations.filter(loc => {
        const hour = loc.timestamp.getHours();
        return hour >= 22 || hour <= 6;
      });

      if (nightLocations.length > locations.length * 0.3) {
        flags.push('High nighttime activity');
        confidence += 0.3;
      }

      // Check for school-hour patterns
      const schoolHourLocations = locations.filter(loc => {
        const hour = loc.timestamp.getHours();
        const day = loc.timestamp.getDay();
        return day >= 1 && day <= 5 && hour >= 8 && hour <= 15;
      });

      if (schoolHourLocations.length > locations.length * 0.4) {
        flags.push('High activity during school hours');
        confidence += 0.4;
      }

      // Check for weekend patterns
      const weekendLocations = locations.filter(loc => {
        const day = loc.timestamp.getDay();
        return day === 0 || day === 6;
      });

      if (weekendLocations.length > locations.length * 0.6) {
        flags.push('High weekend activity');
        confidence += 0.2;
      }

      // Check for rapid location changes (typical of kids with multiple devices)
      const rapidChanges = this.detectRapidLocationChanges(locations);
      if (rapidChanges > 5) {
        flags.push('Rapid location changes detected');
        confidence += 0.3;
      }

      // Determine recommendation
      let recommendation: 'allow' | 'investigate' | 'ban' = 'allow';
      let reasoning = '';

      if (confidence >= 0.7) {
        recommendation = 'ban';
        reasoning = 'High confidence of underage user based on location patterns';
      } else if (confidence >= 0.4) {
        recommendation = 'investigate';
        reasoning = 'Moderate confidence of suspicious activity, requires investigation';
      } else {
        reasoning = 'Location patterns appear normal';
      }

      return {
        isSuspicious: confidence > 0.3,
        confidence,
        flags,
        recommendation,
        reasoning,
      };
    } catch (error) {
      console.error('Error detecting suspicious underage pattern:', error);
      return {
        isSuspicious: false,
        confidence: 0,
        flags: ['Analysis failed'],
        recommendation: 'allow',
        reasoning: 'Location analysis failed',
      };
    }
  }

  /**
   * Calculate unique locations within a radius
   */
  private calculateUniqueLocations(locations: LocationData[], radiusMeters: number): number {
    const uniqueLocations: LocationData[] = [];
    
    for (const location of locations) {
      const isUnique = !uniqueLocations.some(unique => 
        this.calculateDistance(location, unique) <= radiusMeters
      );
      
      if (isUnique) {
        uniqueLocations.push(location);
      }
    }
    
    return uniqueLocations.length;
  }

  /**
   * Calculate distances between consecutive locations
   */
  private calculateDistances(locations: LocationData[]): number[] {
    const distances: number[] = [];
    
    for (let i = 1; i < locations.length; i++) {
      const distance = this.calculateDistance(locations[i - 1], locations[i]);
      distances.push(distance);
    }
    
    return distances;
  }

  /**
   * Calculate distance between two locations in meters
   */
  private calculateDistance(loc1: LocationData, loc2: LocationData): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = loc1.latitude * Math.PI / 180;
    const φ2 = loc2.latitude * Math.PI / 180;
    const Δφ = (loc2.latitude - loc1.latitude) * Math.PI / 180;
    const Δλ = (loc2.longitude - loc1.longitude) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  /**
   * Detect rapid location changes (within 5 minutes)
   */
  private detectRapidLocationChanges(locations: LocationData[]): number {
    let rapidChanges = 0;
    
    for (let i = 1; i < locations.length; i++) {
      const timeDiff = locations[i].timestamp.getTime() - locations[i - 1].timestamp.getTime();
      const distance = this.calculateDistance(locations[i - 1], locations[i]);
      
      // If location changed significantly within 5 minutes
      if (timeDiff < 5 * 60 * 1000 && distance > 1000) {
        rapidChanges++;
      }
    }
    
    return rapidChanges;
  }

  /**
   * Clear location data for a user
   */
  public async clearLocationData(userId: string, userType: 'parent' | 'teacher' | 'child'): Promise<void> {
    try {
      const key = userType === 'parent' 
        ? `${this.PARENT_LOCATIONS_KEY}_${userId}`
        : userType === 'teacher'
        ? `${this.TEACHER_LOCATIONS_KEY}_${userId}`
        : `${this.STORAGE_KEY}_${userId}`;

      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error clearing location data:', error);
    }
  }
}

export default LocationDetectionService;
