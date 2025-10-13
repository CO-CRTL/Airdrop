import { useState, useEffect, useCallback, useRef } from 'react';
import PerformanceOptimizationService, { PerformanceMetrics } from '../services/PerformanceOptimizationService';

export interface PerformanceData {
  metrics: PerformanceMetrics;
  score: {
    score: number;
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
    breakdown: {
      bundle: number;
      performance: number;
      memory: number;
      network: number;
    };
  };
  needsOptimization: {
    needsOptimization: boolean;
    reasons: string[];
    recommendations: string[];
  };
  tips: {
    tip: string;
    category: 'rendering' | 'network' | 'memory' | 'bundle';
    priority: 'high' | 'medium' | 'low';
  }[];
}

export const usePerformanceMonitor = () => {
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const performanceService = useRef(PerformanceOptimizationService.getInstance());
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const loadPerformanceData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [
        metrics,
        score,
        needsOptimization,
        tips
      ] = await Promise.all([
        performanceService.current.getMetrics(),
        performanceService.current.getPerformanceScore(),
        performanceService.current.needsOptimization(),
        performanceService.current.getOptimizationTips()
      ]);

      setPerformanceData({
        metrics,
        score,
        needsOptimization,
        tips
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load performance data');
    } finally {
      setLoading(false);
    }
  }, []);

  const trackMetric = useCallback(async (metric: keyof PerformanceMetrics, value: number) => {
    try {
      await performanceService.current.trackMetric(metric, value);
      // Reload data after tracking
      await loadPerformanceData();
    } catch (err) {
      console.error('Error tracking metric:', err);
    }
  }, [loadPerformanceData]);

  const optimizeApiCall = useCallback(async <T>(
    key: string,
    apiCall: () => Promise<T>,
    options?: { expiry?: number; forceRefresh?: boolean }
  ): Promise<T> => {
    try {
      return await performanceService.current.optimizedApiCall(key, apiCall, options);
    } catch (err) {
      console.error('Error in optimized API call:', err);
      throw err;
    }
  }, []);

  const clearCache = useCallback(async (key?: string) => {
    try {
      if (key) {
        await performanceService.current.clearCache(key);
      } else {
        await performanceService.current.clearAllCache();
      }
      await loadPerformanceData();
    } catch (err) {
      console.error('Error clearing cache:', err);
    }
  }, [loadPerformanceData]);

  const updateSettings = useCallback(async (settings: any) => {
    try {
      await performanceService.current.updateSettings(settings);
      await loadPerformanceData();
    } catch (err) {
      console.error('Error updating settings:', err);
    }
  }, [loadPerformanceData]);

  const startMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // Monitor performance every 30 seconds
    intervalRef.current = setInterval(() => {
      loadPerformanceData();
    }, 30000);
  }, [loadPerformanceData]);

  const stopMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    loadPerformanceData();
    startMonitoring();

    return () => {
      stopMonitoring();
    };
  }, [loadPerformanceData, startMonitoring, stopMonitoring]);

  const getPerformanceGrade = useCallback((score: number): 'A' | 'B' | 'C' | 'D' | 'F' => {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }, []);

  const getPerformanceColor = useCallback((grade: 'A' | 'B' | 'C' | 'D' | 'F'): string => {
    switch (grade) {
      case 'A': return '#10B981';
      case 'B': return '#3B82F6';
      case 'C': return '#F59E0B';
      case 'D': return '#EF4444';
      case 'F': return '#DC2626';
      default: return '#6B7280';
    }
  }, []);

  const formatBytes = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  const formatTime = useCallback((milliseconds: number): string => {
    if (milliseconds < 1000) {
      return `${milliseconds}ms`;
    }
    return `${(milliseconds / 1000).toFixed(2)}s`;
  }, []);

  return {
    performanceData,
    loading,
    error,
    trackMetric,
    optimizeApiCall,
    clearCache,
    updateSettings,
    startMonitoring,
    stopMonitoring,
    getPerformanceGrade,
    getPerformanceColor,
    formatBytes,
    formatTime,
    refresh: loadPerformanceData
  };
};

export default usePerformanceMonitor;
