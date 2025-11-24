/**
 * ConstructionLaborService
 * Manages worker/labor costs, availability, and ratings
 * Integrates with job platforms and contractor databases
 */

export interface Worker {
  id: string;
  name: string;
  type: WorkerType;
  skills: string[];
  location: {
    city: string;
    state: string;
    coordinates?: { lat: number; lng: number };
  };
  hourlyRate: number;
  dailyRate?: number;
  availability: {
    available: boolean;
    nextAvailable?: string; // ISO date
    bookedUntil?: string; // ISO date
  };
  rating: number;
  reviews: number;
  experience: number; // years
  certifications?: string[];
  insurance?: boolean;
  verified: boolean;
  provider?: string; // Source platform (taskrabbit, thumbtack, local, etc.)
  providerId?: string;
}

export type WorkerType = 
  | 'carpenter'
  | 'electrician'
  | 'plumber'
  | 'roofer'
  | 'mason'
  | 'painter'
  | 'drywaller'
  | 'tile_setter'
  | 'concrete_worker'
  | 'general_contractor'
  | 'architect'
  | 'engineer'
  | 'landscaper'
  | 'flooring'
  | 'hvac'
  | 'insulation'
  | 'demolition'
  | 'handyman';

export interface LaborCost {
  workerType: WorkerType;
  worker: Worker | null;
  hours: number;
  hourlyRate: number;
  totalCost: number;
  availability: {
    available: boolean;
    startDate?: string;
    completionDate?: string;
  };
}

export interface ProjectLaborEstimate {
  projectType: string;
  workers: LaborCost[];
  totalLaborCost: number;
  estimatedDuration: number; // days
  timeline: {
    startDate: string;
    endDate: string;
    phases: Array<{
      phase: string;
      workers: WorkerType[];
      duration: number; // days
      cost: number;
    }>;
  };
}

class ConstructionLaborService {
  private static instance: ConstructionLaborService;
  private workers: Map<string, Worker> = new Map();
  private workerCache: Map<string, { workers: Worker[]; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 3600000; // 1 hour

  private constructor() {
    this.initializeDefaultWorkers();
  }

  public static getInstance(): ConstructionLaborService {
    if (!ConstructionLaborService.instance) {
      ConstructionLaborService.instance = new ConstructionLaborService();
    }
    return ConstructionLaborService.instance;
  }

  /**
   * Initialize default worker database
   * In production, this would be populated from APIs
   */
  private initializeDefaultWorkers(): void {
    const defaultWorkers: Worker[] = [
      {
        id: 'carpenter_1',
        name: 'John Smith',
        type: 'carpenter',
        skills: ['framing', 'trim', 'cabinetry'],
        location: { city: 'Austin', state: 'TX' },
        hourlyRate: 45,
        dailyRate: 320,
        availability: { available: true },
        rating: 4.8,
        reviews: 127,
        experience: 15,
        certifications: ['OSHA 30'],
        insurance: true,
        verified: true
      },
      {
        id: 'electrician_1',
        name: 'Mike Johnson',
        type: 'electrician',
        skills: ['residential', 'commercial', 'panel_upgrade'],
        location: { city: 'Austin', state: 'TX' },
        hourlyRate: 75,
        dailyRate: 550,
        availability: { available: true },
        rating: 4.9,
        reviews: 203,
        experience: 20,
        certifications: ['Master Electrician', 'OSHA 30'],
        insurance: true,
        verified: true
      },
      {
        id: 'plumber_1',
        name: 'David Williams',
        type: 'plumber',
        skills: ['residential', 'repair', 'installation'],
        location: { city: 'Austin', state: 'TX' },
        hourlyRate: 65,
        dailyRate: 480,
        availability: { available: true },
        rating: 4.7,
        reviews: 156,
        experience: 12,
        certifications: ['Licensed Plumber'],
        insurance: true,
        verified: true
      },
      {
        id: 'roofer_1',
        name: 'Robert Brown',
        type: 'roofer',
        skills: ['shingle', 'metal', 'flat_roof'],
        location: { city: 'Austin', state: 'TX' },
        hourlyRate: 50,
        dailyRate: 380,
        availability: { available: true },
        rating: 4.6,
        reviews: 89,
        experience: 18,
        insurance: true,
        verified: true
      },
      {
        id: 'painter_1',
        name: 'James Davis',
        type: 'painter',
        skills: ['interior', 'exterior', 'spray'],
        location: { city: 'Austin', state: 'TX' },
        hourlyRate: 35,
        dailyRate: 250,
        availability: { available: true },
        rating: 4.5,
        reviews: 94,
        experience: 8,
        insurance: true,
        verified: true
      },
      {
        id: 'general_contractor_1',
        name: 'ABC Construction Co.',
        type: 'general_contractor',
        skills: ['full_service', 'project_management'],
        location: { city: 'Austin', state: 'TX' },
        hourlyRate: 85,
        dailyRate: 650,
        availability: { available: true },
        rating: 4.8,
        reviews: 312,
        experience: 25,
        insurance: true,
        verified: true
      }
    ];

    defaultWorkers.forEach(worker => {
      this.workers.set(worker.id, worker);
    });
  }

  /**
   * Search for workers by type and location
   */
  public async searchWorkers(
    workerType: WorkerType,
    location?: { city?: string; state?: string; coordinates?: { lat: number; lng: number } },
    options?: {
      minRating?: number;
      maxRate?: number;
      availableOnly?: boolean;
      limit?: number;
    }
  ): Promise<Worker[]> {
    const cacheKey = `${workerType}_${location?.city || 'any'}_${location?.state || 'any'}`;
    const cached = this.workerCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return this.filterWorkers(cached.workers, options);
    }

    // Filter workers by type
    let results = Array.from(this.workers.values()).filter(w => w.type === workerType);

    // Filter by location if provided
    if (location) {
      if (location.city) {
        results = results.filter(w => 
          w.location.city.toLowerCase() === location.city!.toLowerCase()
        );
      }
      if (location.state) {
        results = results.filter(w => 
          w.location.state.toLowerCase() === location.state!.toLowerCase()
        );
      }
    }

    // Cache results
    this.workerCache.set(cacheKey, {
      workers: results,
      timestamp: Date.now()
    });

    return this.filterWorkers(results, options);
  }

  /**
   * Filter workers by options
   */
  private filterWorkers(workers: Worker[], options?: {
    minRating?: number;
    maxRate?: number;
    availableOnly?: boolean;
    limit?: number;
  }): Worker[] {
    let filtered = [...workers];

    if (options?.minRating) {
      filtered = filtered.filter(w => w.rating >= options.minRating!);
    }

    if (options?.maxRate) {
      filtered = filtered.filter(w => w.hourlyRate <= options.maxRate!);
    }

    if (options?.availableOnly) {
      filtered = filtered.filter(w => w.availability.available);
    }

    // Sort by rating (descending)
    filtered.sort((a, b) => b.rating - a.rating);

    if (options?.limit) {
      filtered = filtered.slice(0, options.limit);
    }

    return filtered;
  }

  /**
   * Get worker by ID
   */
  public getWorker(workerId: string): Worker | null {
    return this.workers.get(workerId) || null;
  }

  /**
   * Estimate labor cost for a project
   */
  public estimateLaborCost(
    projectType: string,
    workerTypes: WorkerType[],
    location?: { city?: string; state?: string },
    projectSize?: 'small' | 'medium' | 'large'
  ): ProjectLaborEstimate {
    const workers: LaborCost[] = [];
    let totalCost = 0;
    let totalDays = 0;

    // Estimate hours based on project type and size
    const hoursByType: Record<WorkerType, { small: number; medium: number; large: number }> = {
      carpenter: { small: 40, medium: 80, large: 160 },
      electrician: { small: 20, medium: 40, large: 80 },
      plumber: { small: 16, medium: 32, large: 64 },
      roofer: { small: 24, medium: 48, large: 96 },
      mason: { small: 32, medium: 64, large: 128 },
      painter: { small: 24, medium: 48, large: 96 },
      drywaller: { small: 16, medium: 32, large: 64 },
      tile_setter: { small: 20, medium: 40, large: 80 },
      concrete_worker: { small: 16, medium: 32, large: 64 },
      general_contractor: { small: 40, medium: 80, large: 160 },
      architect: { small: 8, medium: 16, large: 32 },
      engineer: { small: 8, medium: 16, large: 32 },
      landscaper: { small: 16, medium: 32, large: 64 },
      flooring: { small: 20, medium: 40, large: 80 },
      hvac: { small: 16, medium: 32, large: 64 },
      insulation: { small: 12, medium: 24, large: 48 },
      demolition: { small: 8, medium: 16, large: 32 },
      handyman: { small: 16, medium: 32, large: 64 }
    };

    const size = projectSize || 'medium';
    const hoursPerDay = 8;

    for (const workerType of workerTypes) {
      const hours = hoursByType[workerType]?.[size] || 40;
      const days = Math.ceil(hours / hoursPerDay);
      
      // Get average rate for worker type
      const workersOfType = Array.from(this.workers.values()).filter(w => w.type === workerType);
      const avgRate = workersOfType.length > 0
        ? workersOfType.reduce((sum, w) => sum + w.hourlyRate, 0) / workersOfType.length
        : 50; // Default rate

      const cost = hours * avgRate;
      totalCost += cost;
      totalDays = Math.max(totalDays, days);

      workers.push({
        workerType,
        worker: null,
        hours,
        hourlyRate: avgRate,
        totalCost: cost,
        availability: {
          available: true
        }
      });
    }

    // Build timeline
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + totalDays);

    const phases = workerTypes.map((type, index) => {
      const worker = workers.find(w => w.workerType === type);
      return {
        phase: `Phase ${index + 1}: ${type}`,
        workers: [type],
        duration: Math.ceil((worker?.hours || 0) / hoursPerDay),
        cost: worker?.totalCost || 0
      };
    });

    return {
      projectType,
      workers,
      totalLaborCost: totalCost,
      estimatedDuration: totalDays,
      timeline: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        phases
      }
    };
  }

  /**
   * Get average rates by worker type
   */
  public getAverageRates(): Map<WorkerType, number> {
    const rates = new Map<WorkerType, number>();
    const workerTypes = Array.from(new Set(Array.from(this.workers.values()).map(w => w.type)));

    for (const type of workerTypes) {
      const workersOfType = Array.from(this.workers.values()).filter(w => w.type === type);
      if (workersOfType.length > 0) {
        const avgRate = workersOfType.reduce((sum, w) => sum + w.hourlyRate, 0) / workersOfType.length;
        rates.set(type, avgRate);
      }
    }

    return rates;
  }

  /**
   * Add worker (for integration with external APIs)
   */
  public addWorker(worker: Worker): void {
    this.workers.set(worker.id, worker);
    // Clear cache
    this.workerCache.clear();
  }

  /**
   * Update worker availability
   */
  public updateWorkerAvailability(workerId: string, available: boolean, bookedUntil?: string): void {
    const worker = this.workers.get(workerId);
    if (worker) {
      worker.availability = {
        available,
        bookedUntil: bookedUntil ? new Date(bookedUntil).toISOString() : undefined
      };
    }
  }
}

export default ConstructionLaborService;

