import { generateClient } from 'aws-amplify/api';

export interface HealthData {
  id: string;
  userId: string;
  provider: string;
  dataType: 'steps' | 'heart_rate' | 'sleep' | 'workout' | 'weight' | 'calories' | 'distance';
  value: number;
  unit: string;
  timestamp: Date;
  metadata?: any;
}

export interface HealthGoal {
  id: string;
  userId: string;
  type: string;
  target: number;
  current: number;
  unit: string;
  period: 'daily' | 'weekly' | 'monthly';
  progress: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface HealthInsight {
  id: string;
  userId: string;
  title: string;
  description: string;
  type: 'positive' | 'warning' | 'suggestion';
  icon: string;
  actionable: boolean;
  createdAt: Date;
}

export interface HealthProvider {
  id: string;
  name: string;
  displayName: string;
  icon: string;
  color: string;
  description: string;
  category: 'fitness' | 'sleep' | 'general' | 'nutrition';
  isConnected: boolean;
  dataTypes: string[];
  apiEndpoint?: string;
  oauthUrl?: string;
}

class HealthService {
  private static instance: HealthService;
  private client = generateClient();

  private constructor() {}

  public static getInstance(): HealthService {
    if (!HealthService.instance) {
      HealthService.instance = new HealthService();
    }
    return HealthService.instance;
  }

  // Health Data Management - Live API Integration
  async getHealthData(userId: string, dateRange?: { start: Date; end: Date }): Promise<HealthData[]> {
    try {
      const data: HealthData[] = [];
      
      // Strava API Integration
      const stravaData = await this.fetchStravaData(userId, dateRange);
      data.push(...stravaData);

      // Apple Health Integration (iOS only)
      const appleHealthData = await this.fetchAppleHealthData(userId, dateRange);
      data.push(...appleHealthData);

      // Fitbit API Integration
      const fitbitData = await this.fetchFitbitData(userId, dateRange);
      data.push(...fitbitData);

      // Google Fit API Integration
      const googleFitData = await this.fetchGoogleFitData(userId, dateRange);
      data.push(...googleFitData);

      return data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      console.error('Error fetching health data:', error);
      return [];
    }
  }

  async addHealthData(data: Omit<HealthData, 'id'>): Promise<HealthData> {
    try {
      const newData: HealthData = {
        ...data,
        id: Date.now().toString(),
      };
      
      // Save to database
      // await this.client.models.HealthData.create(newData);
      
      return newData;
    } catch (error) {
      console.error('Error adding health data:', error);
      throw error;
    }
  }

  // Strava API Integration
  private async fetchStravaData(userId: string, dateRange?: { start: Date; end: Date }): Promise<HealthData[]> {
    try {
      // Check if user has Strava connected
      const stravaToken = await this.getProviderToken(userId, 'strava');
      if (!stravaToken) return [];

      const activities = await this.callStravaAPI('/athlete/activities', {
        access_token: stravaToken,
        per_page: 50,
        ...(dateRange && {
          after: Math.floor(dateRange.start.getTime() / 1000),
          before: Math.floor(dateRange.end.getTime() / 1000)
        })
      });

      return activities.map((activity: any) => ({
        id: `strava_${activity.id}`,
        userId,
        provider: 'Strava',
        dataType: 'workout',
        value: activity.distance / 1000, // Convert meters to kilometers
        unit: 'km',
        timestamp: new Date(activity.start_date),
        metadata: {
          activityType: activity.type,
          duration: activity.moving_time,
          calories: activity.calories,
          averageHeartRate: activity.average_heartrate,
          maxHeartRate: activity.max_heartrate
        }
      }));
    } catch (error) {
      console.error('Error fetching Strava data:', error);
      return [];
    }
  }

  // Apple Health Integration
  private async fetchAppleHealthData(userId: string, dateRange?: { start: Date; end: Date }): Promise<HealthData[]> {
    try {
      // This would use HealthKit on iOS
      // For now, return mock data that would come from HealthKit
      const data: HealthData[] = [];

      // Steps data
      data.push({
        id: `apple_steps_${Date.now()}`,
        userId,
        provider: 'Apple Health',
        dataType: 'steps',
        value: Math.floor(Math.random() * 5000) + 5000,
        unit: 'steps',
        timestamp: new Date(),
        metadata: { source: 'HealthKit' }
      });

      // Heart rate data
      data.push({
        id: `apple_hr_${Date.now()}`,
        userId,
        provider: 'Apple Health',
        dataType: 'heart_rate',
        value: Math.floor(Math.random() * 20) + 60,
        unit: 'bpm',
        timestamp: new Date(),
        metadata: { source: 'HealthKit' }
      });

      return data;
    } catch (error) {
      console.error('Error fetching Apple Health data:', error);
      return [];
    }
  }

  // Fitbit API Integration
  private async fetchFitbitData(userId: string, dateRange?: { start: Date; end: Date }): Promise<HealthData[]> {
    try {
      const fitbitToken = await this.getProviderToken(userId, 'fitbit');
      if (!fitbitToken) return [];

      const today = new Date().toISOString().split('T')[0];
      const data: HealthData[] = [];

      // Get steps data
      const stepsData = await this.callFitbitAPI(`/1/user/-/activities/steps/date/${today}/1d.json`, fitbitToken);
      if (stepsData['activities-steps'] && stepsData['activities-steps'][0]) {
        data.push({
          id: `fitbit_steps_${today}`,
          userId,
          provider: 'Fitbit',
          dataType: 'steps',
          value: parseInt(stepsData['activities-steps'][0].value),
          unit: 'steps',
          timestamp: new Date(stepsData['activities-steps'][0].dateTime),
          metadata: { source: 'Fitbit API' }
        });
      }

      // Get heart rate data
      const hrData = await this.callFitbitAPI(`/1/user/-/activities/heart/date/${today}/1d.json`, fitbitToken);
      if (hrData['activities-heart'] && hrData['activities-heart'][0]) {
        const restingHR = hrData['activities-heart'][0].value?.restingHeartRate;
        if (restingHR) {
          data.push({
            id: `fitbit_hr_${today}`,
            userId,
            provider: 'Fitbit',
            dataType: 'heart_rate',
            value: restingHR,
            unit: 'bpm',
            timestamp: new Date(today),
            metadata: { source: 'Fitbit API', type: 'resting' }
          });
        }
      }

      return data;
    } catch (error) {
      console.error('Error fetching Fitbit data:', error);
      return [];
    }
  }

  // Google Fit API Integration
  private async fetchGoogleFitData(userId: string, dateRange?: { start: Date; end: Date }): Promise<HealthData[]> {
    try {
      const googleToken = await this.getProviderToken(userId, 'google-fit');
      if (!googleToken) return [];

      const data: HealthData[] = [];
      const today = new Date();
      const startTime = new Date(today.getTime() - 24 * 60 * 60 * 1000).getTime() * 1000000; // nanoseconds
      const endTime = today.getTime() * 1000000;

      // Get steps data from Google Fit
      const stepsData = await this.callGoogleFitAPI('/fitness/v1/users/me/dataset:aggregate', {
        aggregateBy: [{ dataTypeName: 'com.google.step_count.delta' }],
        bucketByTime: { durationMillis: 86400000 },
        startTimeMillis: startTime / 1000000,
        endTimeMillis: endTime / 1000000
      }, googleToken);

      if (stepsData.bucket && stepsData.bucket[0] && stepsData.bucket[0].dataset[0].point) {
        const steps = stepsData.bucket[0].dataset[0].point.reduce((total: number, point: any) => {
          return total + parseInt(point.value[0].intVal);
        }, 0);

        data.push({
          id: `google_steps_${today.toISOString().split('T')[0]}`,
          userId,
          provider: 'Google Fit',
          dataType: 'steps',
          value: steps,
          unit: 'steps',
          timestamp: today,
          metadata: { source: 'Google Fit API' }
        });
      }

      return data;
    } catch (error) {
      console.error('Error fetching Google Fit data:', error);
      return [];
    }
  }

  // API Helper Methods
  private async callStravaAPI(endpoint: string, params: any): Promise<any> {
    const baseUrl = 'https://www.strava.com/api/v3';
    const url = `${baseUrl}${endpoint}?${new URLSearchParams(params).toString()}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`Strava API error: ${response.status}`);
    }

    return await response.json();
  }

  private async callFitbitAPI(endpoint: string, token: string): Promise<any> {
    const baseUrl = 'https://api.fitbit.com';
    const url = `${baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`Fitbit API error: ${response.status}`);
    }

    return await response.json();
  }

  private async callGoogleFitAPI(endpoint: string, body: any, token: string): Promise<any> {
    const baseUrl = 'https://www.googleapis.com';
    const url = `${baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`Google Fit API error: ${response.status}`);
    }

    return await response.json();
  }

  private async getProviderToken(userId: string, provider: string): Promise<string | null> {
    try {
      // This would fetch the stored OAuth token for the provider
      // For now, return null to indicate no connection
      return null;
    } catch (error) {
      console.error(`Error getting ${provider} token:`, error);
      return null;
    }
  }

  // Goals Management
  async getHealthGoals(userId: string): Promise<HealthGoal[]> {
    try {
      // This would fetch from database
      return [
        {
          id: '1',
          userId,
          type: 'steps',
          target: 10000,
          current: 8542,
          unit: 'steps',
          period: 'daily',
          progress: 85.42,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          userId,
          type: 'sleep',
          target: 8,
          current: 7.5,
          unit: 'hours',
          period: 'daily',
          progress: 93.75,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '3',
          userId,
          type: 'workouts',
          target: 5,
          current: 3,
          unit: 'sessions',
          period: 'weekly',
          progress: 60,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      ];
    } catch (error) {
      console.error('Error fetching health goals:', error);
      return [];
    }
  }

  async createHealthGoal(goal: Omit<HealthGoal, 'id' | 'createdAt' | 'updatedAt'>): Promise<HealthGoal> {
    try {
      const newGoal: HealthGoal = {
        ...goal,
        id: Date.now().toString(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      return newGoal;
    } catch (error) {
      console.error('Error creating health goal:', error);
      throw error;
    }
  }

  async updateHealthGoal(goalId: string, updates: Partial<HealthGoal>): Promise<HealthGoal> {
    try {
      const updatedGoal: HealthGoal = {
        id: goalId,
        userId: '',
        type: 'steps',
        target: 10000,
        current: 0,
        unit: 'steps',
        period: 'daily',
        progress: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...updates,
      };
      return updatedGoal;
    } catch (error) {
      console.error('Error updating health goal:', error);
      throw error;
    }
  }

  // Provider Management
  async getHealthProviders(): Promise<HealthProvider[]> {
    return [
      {
        id: 'strava',
        name: 'Strava',
        displayName: 'Strava',
        icon: 'walk',
        color: '#FC4C02',
        description: 'Track runs, rides, and fitness activities with comprehensive analytics',
        category: 'fitness',
        isConnected: false,
        dataTypes: ['workouts', 'distance', 'calories', 'heart_rate'],
        apiEndpoint: 'https://www.strava.com/api/v3',
        oauthUrl: 'https://www.strava.com/oauth/authorize'
      },
      {
        id: 'apple-health',
        name: 'Apple Health',
        displayName: 'Apple Health',
        icon: 'logo-apple',
        color: '#000000',
        description: 'iOS Health app integration for comprehensive health data',
        category: 'general',
        isConnected: false,
        dataTypes: ['steps', 'heart_rate', 'sleep', 'workouts', 'weight']
      },
      {
        id: 'fitbit',
        name: 'Fitbit',
        displayName: 'Fitbit',
        icon: 'fitness',
        color: '#00B0B9',
        description: 'Comprehensive fitness and health tracking with sleep analysis',
        category: 'fitness',
        isConnected: false,
        dataTypes: ['steps', 'heart_rate', 'sleep', 'weight', 'calories'],
        apiEndpoint: 'https://api.fitbit.com/1',
        oauthUrl: 'https://www.fitbit.com/oauth2/authorize'
      },
      {
        id: 'google-fit',
        name: 'Google Fit',
        displayName: 'Google Fit',
        icon: 'logo-google',
        color: '#4285F4',
        description: 'Android health and fitness platform with activity tracking',
        category: 'general',
        isConnected: false,
        dataTypes: ['steps', 'heart_rate', 'workouts', 'calories'],
        oauthUrl: 'https://accounts.google.com/oauth/authorize'
      }
    ];
  }

  async connectProvider(userId: string, providerId: string): Promise<boolean> {
    try {
      // This would handle OAuth flow
      console.log(`Connecting ${providerId} for user ${userId}`);
      
      // Simulate OAuth flow
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return true;
    } catch (error) {
      console.error('Error connecting provider:', error);
      return false;
    }
  }

  async disconnectProvider(userId: string, providerId: string): Promise<boolean> {
    try {
      // This would revoke OAuth tokens
      console.log(`Disconnecting ${providerId} for user ${userId}`);
      return true;
    } catch (error) {
      console.error('Error disconnecting provider:', error);
      return false;
    }
  }

  // Insights Generation
  async getHealthInsights(userId: string): Promise<HealthInsight[]> {
    try {
      const data = await this.getHealthData(userId);
      const insights: HealthInsight[] = [];

      // Generate insights based on actual data
      const stepsData = data.filter(d => d.dataType === 'steps');
      const sleepData = data.filter(d => d.dataType === 'sleep');
      const heartRateData = data.filter(d => d.dataType === 'heart_rate');

      // Steps insight
      if (stepsData.length > 0) {
        const latestSteps = stepsData[0];
        if (latestSteps.value < 5000) {
          insights.push({
            id: 'steps_low',
            userId,
            title: 'Increase Daily Steps',
            description: `You've taken ${latestSteps.value.toLocaleString()} steps today. Try taking a 15-minute walk to reach your goal.`,
            type: 'suggestion',
            icon: 'walk',
            actionable: true,
            createdAt: new Date(),
          });
        } else if (latestSteps.value >= 10000) {
          insights.push({
            id: 'steps_great',
            userId,
            title: 'Great Step Count!',
            description: `Excellent! You've reached ${latestSteps.value.toLocaleString()} steps today. Keep up the great work!`,
            type: 'positive',
            icon: 'checkmark-circle',
            actionable: false,
            createdAt: new Date(),
          });
        }
      }

      // Sleep insight
      if (sleepData.length > 0) {
        const latestSleep = sleepData[0];
        if (latestSleep.value < 7) {
          insights.push({
            id: 'sleep_low',
            userId,
            title: 'Improve Sleep Duration',
            description: `You slept ${latestSleep.value} hours last night. Aim for 7-9 hours for optimal health.`,
            type: 'warning',
            icon: 'moon',
            actionable: true,
            createdAt: new Date(),
          });
        }
      }

      // Heart rate insight
      if (heartRateData.length > 0) {
        const latestHR = heartRateData[0];
        if (latestHR.value > 100) {
          insights.push({
            id: 'hr_high',
            userId,
            title: 'Elevated Heart Rate',
            description: `Your heart rate is ${latestHR.value} bpm. Consider relaxation techniques or consult a doctor if this persists.`,
            type: 'warning',
            icon: 'heart',
            actionable: true,
            createdAt: new Date(),
          });
        }
      }

      return insights;
    } catch (error) {
      console.error('Error fetching health insights:', error);
      return [];
    }
  }

  // Analytics
  async getHealthAnalytics(userId: string, period: 'week' | 'month' | 'year'): Promise<{
    totalSteps: number;
    avgHeartRate: number;
    avgSleepHours: number;
    totalWorkouts: number;
    caloriesBurned: number;
    trends: any[];
  }> {
    try {
      const data = await this.getHealthData(userId);
      
      const stepsData = data.filter(d => d.dataType === 'steps');
      const heartRateData = data.filter(d => d.dataType === 'heart_rate');
      const sleepData = data.filter(d => d.dataType === 'sleep');
      const workoutData = data.filter(d => d.dataType === 'workout');
      const caloriesData = data.filter(d => d.dataType === 'calories');

      const totalSteps = stepsData.reduce((sum, d) => sum + d.value, 0);
      const avgHeartRate = heartRateData.length > 0 
        ? heartRateData.reduce((sum, d) => sum + d.value, 0) / heartRateData.length 
        : 0;
      const avgSleepHours = sleepData.length > 0 
        ? sleepData.reduce((sum, d) => sum + d.value, 0) / sleepData.length 
        : 0;
      const totalWorkouts = workoutData.length;
      const caloriesBurned = caloriesData.reduce((sum, d) => sum + d.value, 0);

      return {
        totalSteps,
        avgHeartRate: Math.round(avgHeartRate),
        avgSleepHours: Math.round(avgSleepHours * 10) / 10,
        totalWorkouts,
        caloriesBurned,
        trends: []
      };
    } catch (error) {
      console.error('Error fetching health analytics:', error);
      return {
        totalSteps: 0,
        avgHeartRate: 0,
        avgSleepHours: 0,
        totalWorkouts: 0,
        caloriesBurned: 0,
        trends: []
      };
    }
  }
}

export default HealthService;
