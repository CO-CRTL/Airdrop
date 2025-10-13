import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PerformanceMetrics {
  bundleSize: number;
  loadTime: number;
  memoryUsage: number;
  renderTime: number;
  apiResponseTime: number;
}

export interface OptimizationSettings {
  enableImageOptimization: boolean;
  enableLazyLoading: boolean;
  enableCaching: boolean;
  enableCodeSplitting: boolean;
  enableMemoization: boolean;
  cacheExpiry: number; // in milliseconds
}

export interface CacheEntry {
  data: any;
  timestamp: number;
  expiry: number;
}

class PerformanceOptimizationService {
  private static instance: PerformanceOptimizationService;
  private readonly CACHE_PREFIX = 'perf_cache_';
  private readonly SETTINGS_KEY = 'perf_settings';
  private readonly METRICS_KEY = 'perf_metrics';

  private constructor() {}

  public static getInstance(): PerformanceOptimizationService {
    if (!PerformanceOptimizationService.instance) {
      PerformanceOptimizationService.instance = new PerformanceOptimizationService();
    }
    return PerformanceOptimizationService.instance;
  }

  /**
   * Get optimization settings
   */
  public async getSettings(): Promise<OptimizationSettings> {
    try {
      const settings = await AsyncStorage.getItem(this.SETTINGS_KEY);
      if (settings) {
        return JSON.parse(settings);
      }
    } catch (error) {
      console.error('Error loading performance settings:', error);
    }

    // Default settings
    return {
      enableImageOptimization: true,
      enableLazyLoading: true,
      enableCaching: true,
      enableCodeSplitting: true,
      enableMemoization: true,
      cacheExpiry: 5 * 60 * 1000, // 5 minutes
    };
  }

  /**
   * Update optimization settings
   */
  public async updateSettings(settings: Partial<OptimizationSettings>): Promise<void> {
    try {
      const currentSettings = await this.getSettings();
      const newSettings = { ...currentSettings, ...settings };
      await AsyncStorage.setItem(this.SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error updating performance settings:', error);
    }
  }

  /**
   * Cache data with expiry
   */
  public async cacheData(key: string, data: any, expiry?: number): Promise<void> {
    try {
      const settings = await this.getSettings();
      const cacheEntry: CacheEntry = {
        data,
        timestamp: Date.now(),
        expiry: expiry || settings.cacheExpiry
      };
      
      await AsyncStorage.setItem(
        `${this.CACHE_PREFIX}${key}`,
        JSON.stringify(cacheEntry)
      );
    } catch (error) {
      console.error('Error caching data:', error);
    }
  }

  /**
   * Get cached data
   */
  public async getCachedData(key: string): Promise<any | null> {
    try {
      const cached = await AsyncStorage.getItem(`${this.CACHE_PREFIX}${key}`);
      if (!cached) return null;

      const cacheEntry: CacheEntry = JSON.parse(cached);
      const now = Date.now();

      // Check if cache is expired
      if (now - cacheEntry.timestamp > cacheEntry.expiry) {
        await this.clearCache(key);
        return null;
      }

      return cacheEntry.data;
    } catch (error) {
      console.error('Error getting cached data:', error);
      return null;
    }
  }

  /**
   * Clear specific cache entry
   */
  public async clearCache(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.CACHE_PREFIX}${key}`);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /**
   * Clear all cache
   */
  public async clearAllCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error('Error clearing all cache:', error);
    }
  }

  /**
   * Optimize API calls with caching
   */
  public async optimizedApiCall<T>(
    key: string,
    apiCall: () => Promise<T>,
    options?: { expiry?: number; forceRefresh?: boolean }
  ): Promise<T> {
    const settings = await this.getSettings();
    
    if (!settings.enableCaching || options?.forceRefresh) {
      const data = await apiCall();
      await this.cacheData(key, data, options?.expiry);
      return data;
    }

    // Try to get from cache first
    const cachedData = await this.getCachedData(key);
    if (cachedData !== null) {
      return cachedData;
    }

    // Cache miss, make API call
    const data = await apiCall();
    await this.cacheData(key, data, options?.expiry);
    return data;
  }

  /**
   * Track performance metrics
   */
  public async trackMetric(metric: keyof PerformanceMetrics, value: number): Promise<void> {
    try {
      const metrics = await this.getMetrics();
      metrics[metric] = value;
      await AsyncStorage.setItem(this.METRICS_KEY, JSON.stringify(metrics));
    } catch (error) {
      console.error('Error tracking metric:', error);
    }
  }

  /**
   * Get performance metrics
   */
  public async getMetrics(): Promise<PerformanceMetrics> {
    try {
      const metrics = await AsyncStorage.getItem(this.METRICS_KEY);
      if (metrics) {
        return JSON.parse(metrics);
      }
    } catch (error) {
      console.error('Error loading metrics:', error);
    }

    return {
      bundleSize: 0,
      loadTime: 0,
      memoryUsage: 0,
      renderTime: 0,
      apiResponseTime: 0,
    };
  }

  /**
   * Optimize image loading
   */
  public optimizeImageUrl(url: string, width?: number, height?: number): string {
    // In a real implementation, this would use an image optimization service
    // For now, return the original URL
    return url;
  }

  /**
   * Get bundle size optimization recommendations
   */
  public getBundleOptimizationRecommendations(): {
    category: string;
    recommendation: string;
    impact: 'high' | 'medium' | 'low';
  }[] {
    return [
      {
        category: 'Code Splitting',
        recommendation: 'Implement lazy loading for screens and components',
        impact: 'high'
      },
      {
        category: 'Image Optimization',
        recommendation: 'Use WebP format and responsive images',
        impact: 'high'
      },
      {
        category: 'Tree Shaking',
        recommendation: 'Remove unused code and dependencies',
        impact: 'medium'
      },
      {
        category: 'Caching',
        recommendation: 'Implement aggressive caching for API responses',
        impact: 'medium'
      },
      {
        category: 'Memoization',
        recommendation: 'Use React.memo and useMemo for expensive operations',
        impact: 'medium'
      },
      {
        category: 'Bundle Analysis',
        recommendation: 'Regularly analyze bundle size and dependencies',
        impact: 'low'
      }
    ];
  }

  /**
   * Get performance optimization tips
   */
  public getOptimizationTips(): {
    tip: string;
    category: 'rendering' | 'network' | 'memory' | 'bundle';
    priority: 'high' | 'medium' | 'low';
  }[] {
    return [
      {
        tip: 'Use React.memo for components that receive the same props frequently',
        category: 'rendering',
        priority: 'high'
      },
      {
        tip: 'Implement useMemo for expensive calculations',
        category: 'rendering',
        priority: 'high'
      },
      {
        tip: 'Use useCallback for event handlers passed to child components',
        category: 'rendering',
        priority: 'medium'
      },
      {
        tip: 'Implement lazy loading for images and components',
        category: 'network',
        priority: 'high'
      },
      {
        tip: 'Cache API responses to reduce network requests',
        category: 'network',
        priority: 'high'
      },
      {
        tip: 'Use FlatList for large lists instead of ScrollView',
        category: 'memory',
        priority: 'high'
      },
      {
        tip: 'Clean up timers and listeners in useEffect cleanup',
        category: 'memory',
        priority: 'medium'
      },
      {
        tip: 'Remove unused imports and dependencies',
        category: 'bundle',
        priority: 'medium'
      },
      {
        tip: 'Use dynamic imports for code splitting',
        category: 'bundle',
        priority: 'medium'
      }
    ];
  }

  /**
   * Check if optimization is needed
   */
  public async needsOptimization(): Promise<{
    needsOptimization: boolean;
    reasons: string[];
    recommendations: string[];
  }> {
    const metrics = await this.getMetrics();
    const reasons: string[] = [];
    const recommendations: string[] = [];

    // Check bundle size (assuming 50MB is too large)
    if (metrics.bundleSize > 50 * 1024 * 1024) {
      reasons.push('Bundle size is too large');
      recommendations.push('Implement code splitting and remove unused dependencies');
    }

    // Check load time (assuming 3 seconds is too slow)
    if (metrics.loadTime > 3000) {
      reasons.push('Load time is too slow');
      recommendations.push('Optimize images and implement lazy loading');
    }

    // Check memory usage (assuming 100MB is too high)
    if (metrics.memoryUsage > 100 * 1024 * 1024) {
      reasons.push('Memory usage is too high');
      recommendations.push('Implement proper cleanup and use FlatList for lists');
    }

    // Check render time (assuming 100ms is too slow)
    if (metrics.renderTime > 100) {
      reasons.push('Render time is too slow');
      recommendations.push('Use React.memo and useMemo for expensive operations');
    }

    // Check API response time (assuming 2 seconds is too slow)
    if (metrics.apiResponseTime > 2000) {
      reasons.push('API response time is too slow');
      recommendations.push('Implement caching and optimize API calls');
    }

    return {
      needsOptimization: reasons.length > 0,
      reasons,
      recommendations
    };
  }

  /**
   * Get performance score
   */
  public async getPerformanceScore(): Promise<{
    score: number;
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
    breakdown: {
      bundle: number;
      performance: number;
      memory: number;
      network: number;
    };
  }> {
    const metrics = await this.getMetrics();
    
    // Calculate scores (0-100)
    const bundleScore = Math.max(0, 100 - (metrics.bundleSize / (50 * 1024 * 1024)) * 100);
    const performanceScore = Math.max(0, 100 - (metrics.loadTime / 3000) * 100);
    const memoryScore = Math.max(0, 100 - (metrics.memoryUsage / (100 * 1024 * 1024)) * 100);
    const networkScore = Math.max(0, 100 - (metrics.apiResponseTime / 2000) * 100);

    const overallScore = (bundleScore + performanceScore + memoryScore + networkScore) / 4;

    let grade: 'A' | 'B' | 'C' | 'D' | 'F';
    if (overallScore >= 90) grade = 'A';
    else if (overallScore >= 80) grade = 'B';
    else if (overallScore >= 70) grade = 'C';
    else if (overallScore >= 60) grade = 'D';
    else grade = 'F';

    return {
      score: overallScore,
      grade,
      breakdown: {
        bundle: bundleScore,
        performance: performanceScore,
        memory: memoryScore,
        network: networkScore
      }
    };
  }
}

export default PerformanceOptimizationService;