import { Pedometer } from 'expo-sensors';
import { Platform } from 'react-native';

export interface HealthData {
  steps: number;
  timestamp: string;
  userId: string;
}

class HealthService {
  private static instance: HealthService;
  private isTracking: boolean = false;
  private stepCount: number = 0;
  private lastStepCount: number = 0;
  private subscription: any = null;

  private constructor() {}

  public static getInstance(): HealthService {
    if (!HealthService.instance) {
      HealthService.instance = new HealthService();
    }
    return HealthService.instance;
  }

  public async startTracking(): Promise<boolean> {
    if (this.isTracking) return true;
    
    try {
      const isAvailable = await Pedometer.isAvailableAsync();
      if (!isAvailable) {
        console.warn('Pedometer is not available on this device');
        return false;
      }

      this.subscription = Pedometer.watchStepCount(result => {
        this.stepCount = result.steps;
      });

      this.isTracking = true;
      return true;
    } catch (error) {
      console.error('Error starting health tracking:', error);
      return false;
    }
  }

  public stopTracking() {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.isTracking = false;
  }

  public getStepCount(): number {
    return this.stepCount;
  }

  public getNewSteps(): number {
    const newSteps = this.stepCount - this.lastStepCount;
    this.lastStepCount = this.stepCount;
    return newSteps;
  }

  public async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    
    try {
      const { granted } = await Pedometer.requestPermissionsAsync();
      return granted;
    } catch (error) {
      console.error('Error requesting health permissions:', error);
      return false;
    }
  }
}

export default HealthService.getInstance(); 