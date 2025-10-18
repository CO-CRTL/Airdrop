interface TrafficReport {
  id: string;
  userId: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  trafficLevel: 'low' | 'medium' | 'high' | 'severe';
  description: string;
  timestamp: string;
  verified: boolean;
  upvotes: number;
  downvotes: number;
  reportType: 'manual' | 'automatic';
}

interface BusinessInfo {
  id: string;
  name: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  category: string;
  hours: string;
  phone: string;
  website: string;
  description: string;
  verified: boolean;
  ownerId: string;
  lastUpdated: string;
}

interface TrafficData {
  location: {
    lat: number;
    lng: number;
  };
  currentLevel: 'low' | 'medium' | 'high' | 'severe';
  averageLevel: 'low' | 'medium' | 'high' | 'severe';
  reportCount: number;
  lastUpdated: string;
  confidence: number; // 0-100
}

class TrafficReportingService {
  private static instance: TrafficReportingService;
  private trafficReports: Map<string, TrafficReport> = new Map();
  private businessInfo: Map<string, BusinessInfo> = new Map();
  private trafficData: Map<string, TrafficData> = new Map();

  private constructor() {}

  public static getInstance(): TrafficReportingService {
    if (!TrafficReportingService.instance) {
      TrafficReportingService.instance = new TrafficReportingService();
    }
    return TrafficReportingService.instance;
  }

  /**
   * Report traffic condition manually
   */
  public async reportTraffic(
    userId: string,
    location: { lat: number; lng: number; address: string },
    trafficLevel: 'low' | 'medium' | 'high' | 'severe',
    description: string
  ): Promise<{ success: boolean; reportId?: string; error?: string }> {
    try {
      const reportId = `traffic_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const report: TrafficReport = {
        id: reportId,
        userId,
        location,
        trafficLevel,
        description,
        timestamp: new Date().toISOString(),
        verified: false,
        upvotes: 0,
        downvotes: 0,
        reportType: 'manual'
      };

      this.trafficReports.set(reportId, report);
      
      // Update traffic data for this location
      await this.updateTrafficData(location, trafficLevel);

      return { success: true, reportId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to report traffic'
      };
    }
  }

  /**
   * Get traffic data for a specific location
   */
  public async getTrafficData(
    location: { lat: number; lng: number },
    radius: number = 1000 // meters
  ): Promise<TrafficData | null> {
    try {
      const locationKey = this.getLocationKey(location);
      
      // Check if we have cached data
      if (this.trafficData.has(locationKey)) {
        return this.trafficData.get(locationKey)!;
      }

      // Get nearby reports
      const nearbyReports = await this.getNearbyReports(location, radius);
      
      if (nearbyReports.length === 0) {
        return null;
      }

      // Calculate traffic level based on recent reports
      const trafficLevel = this.calculateTrafficLevel(nearbyReports);
      const averageLevel = this.calculateAverageTrafficLevel(nearbyReports);
      const confidence = this.calculateConfidence(nearbyReports);

      const trafficData: TrafficData = {
        location,
        currentLevel: trafficLevel,
        averageLevel,
        reportCount: nearbyReports.length,
        lastUpdated: new Date().toISOString(),
        confidence
      };

      this.trafficData.set(locationKey, trafficData);
      return trafficData;
    } catch (error) {
      console.error('Error getting traffic data:', error);
      return null;
    }
  }

  /**
   * Vote on a traffic report
   */
  public async voteOnReport(
    reportId: string,
    userId: string,
    vote: 'up' | 'down'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const report = this.trafficReports.get(reportId);
      if (!report) {
        return { success: false, error: 'Report not found' };
      }

      if (vote === 'up') {
        report.upvotes++;
      } else {
        report.downvotes++;
      }

      // Update verification status based on votes
      const totalVotes = report.upvotes + report.downvotes;
      if (totalVotes >= 5) {
        report.verified = report.upvotes > report.downvotes;
      }

      this.trafficReports.set(reportId, report);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to vote on report'
      };
    }
  }

  /**
   * Register business information
   */
  public async registerBusiness(
    ownerId: string,
    businessInfo: Omit<BusinessInfo, 'id' | 'ownerId' | 'lastUpdated' | 'verified'>
  ): Promise<{ success: boolean; businessId?: string; error?: string }> {
    try {
      const businessId = `business_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const business: BusinessInfo = {
        ...businessInfo,
        id: businessId,
        ownerId,
        verified: false,
        lastUpdated: new Date().toISOString()
      };

      this.businessInfo.set(businessId, business);
      return { success: true, businessId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register business'
      };
    }
  }

  /**
   * Update business information
   */
  public async updateBusiness(
    businessId: string,
    ownerId: string,
    updates: Partial<Omit<BusinessInfo, 'id' | 'ownerId' | 'lastUpdated'>>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const business = this.businessInfo.get(businessId);
      if (!business) {
        return { success: false, error: 'Business not found' };
      }

      if (business.ownerId !== ownerId) {
        return { success: false, error: 'Unauthorized to update this business' };
      }

      const updatedBusiness = {
        ...business,
        ...updates,
        lastUpdated: new Date().toISOString()
      };

      this.businessInfo.set(businessId, updatedBusiness);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update business'
      };
    }
  }

  /**
   * Get businesses near a location
   */
  public async getNearbyBusinesses(
    location: { lat: number; lng: number },
    radius: number = 5000, // meters
    category?: string
  ): Promise<BusinessInfo[]> {
    try {
      const businesses = Array.from(this.businessInfo.values());
      
      return businesses.filter(business => {
        // Filter by category if specified
        if (category && business.category !== category) {
          return false;
        }

        // Calculate distance
        const distance = this.calculateDistance(location, business.coordinates);
        return distance <= radius;
      });
    } catch (error) {
      console.error('Error getting nearby businesses:', error);
      return [];
    }
  }

  /**
   * Automatic traffic scanning using various data sources
   */
  public async performAutomaticTrafficScan(): Promise<void> {
    try {
      // This would integrate with real traffic data sources
      // For now, we'll simulate automatic scanning
      const scanResults = await this.simulateTrafficScan();
      
      for (const result of scanResults) {
        await this.reportTraffic(
          'system',
          result.location,
          result.trafficLevel,
          `Automatic scan detected ${result.trafficLevel} traffic`
        );
      }
    } catch (error) {
      console.error('Error performing automatic traffic scan:', error);
    }
  }

  /**
   * Get traffic heatmap data for visualization
   */
  public async getTrafficHeatmapData(
    bounds: {
      north: number;
      south: number;
      east: number;
      west: number;
    }
  ): Promise<Array<{
    lat: number;
    lng: number;
    intensity: number;
    level: 'low' | 'medium' | 'high' | 'severe';
  }>> {
    try {
      const heatmapData = [];
      
      for (const [_, trafficData] of this.trafficData) {
        const { lat, lng } = trafficData.location;
        
        // Check if within bounds
        if (lat >= bounds.south && lat <= bounds.north && 
            lng >= bounds.west && lng <= bounds.east) {
          
          const intensity = this.getTrafficIntensity(trafficData.currentLevel);
          
          heatmapData.push({
            lat,
            lng,
            intensity,
            level: trafficData.currentLevel
          });
        }
      }
      
      return heatmapData;
    } catch (error) {
      console.error('Error getting traffic heatmap data:', error);
      return [];
    }
  }

  // Private helper methods
  private getLocationKey(location: { lat: number; lng: number }): string {
    return `${location.lat.toFixed(4)},${location.lng.toFixed(4)}`;
  }

  private async getNearbyReports(
    location: { lat: number; lng: number },
    radius: number
  ): Promise<TrafficReport[]> {
    const reports = Array.from(this.trafficReports.values());
    
    return reports.filter(report => {
      const distance = this.calculateDistance(location, report.location);
      return distance <= radius;
    });
  }

  private calculateDistance(
    point1: { lat: number; lng: number },
    point2: { lat: number; lng: number }
  ): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = point1.lat * Math.PI / 180;
    const φ2 = point2.lat * Math.PI / 180;
    const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
    const Δλ = (point2.lng - point1.lng) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  private calculateTrafficLevel(reports: TrafficReport[]): 'low' | 'medium' | 'high' | 'severe' {
    if (reports.length === 0) return 'low';

    const recentReports = reports.filter(report => {
      const reportTime = new Date(report.timestamp);
      const now = new Date();
      const hoursDiff = (now.getTime() - reportTime.getTime()) / (1000 * 60 * 60);
      return hoursDiff <= 2; // Only consider reports from last 2 hours
    });

    if (recentReports.length === 0) return 'low';

    const levelScores = { low: 1, medium: 2, high: 3, severe: 4 };
    const averageScore = recentReports.reduce((sum, report) => 
      sum + levelScores[report.trafficLevel], 0) / recentReports.length;

    if (averageScore >= 3.5) return 'severe';
    if (averageScore >= 2.5) return 'high';
    if (averageScore >= 1.5) return 'medium';
    return 'low';
  }

  private calculateAverageTrafficLevel(reports: TrafficReport[]): 'low' | 'medium' | 'high' | 'severe' {
    if (reports.length === 0) return 'low';

    const levelScores = { low: 1, medium: 2, high: 3, severe: 4 };
    const averageScore = reports.reduce((sum, report) => 
      sum + levelScores[report.trafficLevel], 0) / reports.length;

    if (averageScore >= 3.5) return 'severe';
    if (averageScore >= 2.5) return 'high';
    if (averageScore >= 1.5) return 'medium';
    return 'low';
  }

  private calculateConfidence(reports: TrafficReport[]): number {
    if (reports.length === 0) return 0;

    const verifiedReports = reports.filter(report => report.verified);
    const recentReports = reports.filter(report => {
      const reportTime = new Date(report.timestamp);
      const now = new Date();
      const hoursDiff = (now.getTime() - reportTime.getTime()) / (1000 * 60 * 60);
      return hoursDiff <= 24; // Reports from last 24 hours
    });

    let confidence = 0;
    
    // Base confidence on number of reports
    confidence += Math.min(reports.length * 10, 50);
    
    // Bonus for verified reports
    confidence += verifiedReports.length * 15;
    
    // Bonus for recent reports
    confidence += recentReports.length * 5;
    
    // Bonus for consistent reports
    const levels = reports.map(r => r.trafficLevel);
    const uniqueLevels = new Set(levels).size;
    if (uniqueLevels === 1) confidence += 20; // All reports agree

    return Math.min(confidence, 100);
  }

  private getTrafficIntensity(level: 'low' | 'medium' | 'high' | 'severe'): number {
    const intensities = { low: 0.2, medium: 0.5, high: 0.8, severe: 1.0 };
    return intensities[level];
  }

  private async updateTrafficData(
    location: { lat: number; lng: number },
    trafficLevel: 'low' | 'medium' | 'high' | 'severe'
  ): Promise<void> {
    const locationKey = this.getLocationKey(location);
    const existingData = this.trafficData.get(locationKey);
    
    if (existingData) {
      existingData.currentLevel = trafficLevel;
      existingData.lastUpdated = new Date().toISOString();
      existingData.reportCount++;
    } else {
      const newData: TrafficData = {
        location,
        currentLevel: trafficLevel,
        averageLevel: trafficLevel,
        reportCount: 1,
        lastUpdated: new Date().toISOString(),
        confidence: 10
      };
      this.trafficData.set(locationKey, newData);
    }
  }

  private async simulateTrafficScan(): Promise<Array<{
    location: { lat: number; lng: number; address: string };
    trafficLevel: 'low' | 'medium' | 'high' | 'severe';
  }>> {
    // Simulate automatic traffic detection
    return [
      {
        location: { lat: 40.7128, lng: -74.0060, address: 'Times Square, NYC' },
        trafficLevel: 'high'
      },
      {
        location: { lat: 40.7589, lng: -73.9851, address: 'Central Park, NYC' },
        trafficLevel: 'medium'
      }
    ];
  }
}

export default TrafficReportingService;
