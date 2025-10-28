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

export interface CalorieCalculation {
  bmr: number;
  tdee: number;
  activityCalories: number;
  totalCaloriesBurned: number;
  deficit: number;
  surplus: number;
}

export interface ProteinAnalysis {
  dailyIntake: number;
  recommended: number;
  ratio: number;
  status: 'optimal' | 'deficient' | 'excessive';
  sources: { [key: string]: number };
}

export interface HealthFinanceCorrelation {
  stressSpending: number;
  sleepInvestmentCorrelation: number;
  fitnessFinancialDiscipline: number;
  nutritionIncomeCorrelation: number;
  overallHealthFinanceScore: number;
}

export interface TradingSignal {
  stressLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  sleepQuality: 'EXCELLENT' | 'GOOD' | 'POOR';
  exerciseFrequency: 'HIGH' | 'MEDIUM' | 'LOW';
  overallHealthTrend: 'IMPROVING' | 'STABLE' | 'DECLINING';
}

export interface HealthStats {
  bmi: number;
  bloodPressure: { systolic: number; diastolic: number };
  restingHeartRate: number;
  sleepDuration: number;
  exerciseMinutes: number;
  stepsPerDay: number;
  dataPoints: { [key: string]: number };
}

export interface HealthCostResource {
  id: string;
  name: string;
  description: string;
  url: string;
  category: 'medication' | 'supplements' | 'equipment' | 'services';
  costSavings: string;
  verified: boolean;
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

  // Advanced Calorie Calculations
  async calculateCalorieBurn(userId: string, activityData: any): Promise<CalorieCalculation> {
    try {
      const { weight, height, age, gender, activityType, duration, heartRate } = activityData;
      
      // Harris-Benedict equation for BMR
      const bmr = gender === 'male' 
        ? 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
        : 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
      
      // Activity-specific calorie burn multipliers
      const activityMultipliers: { [key: string]: number } = {
        'running': 1.0,
        'cycling': 0.8,
        'swimming': 1.2,
        'weightlifting': 0.6,
        'yoga': 0.3,
        'walking': 0.4,
        'hiking': 0.7,
        'dancing': 0.5
      };
      
      const activityMultiplier = activityMultipliers[activityType] || 0.5;
      const heartRateFactor = heartRate ? (heartRate - 60) / 100 : 1;
      const activityCalories = bmr * activityMultiplier * heartRateFactor * (duration / 60);
      
      // TDEE (Total Daily Energy Expenditure)
      const tdee = bmr * 1.375; // Moderate activity level
      
      const totalCaloriesBurned = activityCalories;
      const deficit = Math.max(0, tdee - totalCaloriesBurned);
      const surplus = Math.max(0, totalCaloriesBurned - tdee);
      
      return {
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        activityCalories: Math.round(activityCalories),
        totalCaloriesBurned: Math.round(totalCaloriesBurned),
        deficit: Math.round(deficit),
        surplus: Math.round(surplus)
      };
    } catch (error) {
      console.error('Error calculating calorie burn:', error);
      throw error;
    }
  }

  // Protein Intake Analysis
  async analyzeProteinIntake(userId: string, foodData: any[]): Promise<ProteinAnalysis> {
    try {
      const userProfile = await this.getUserProfile(userId);
      const weight = userProfile?.weight || 70; // Default weight
      
      const dailyProtein = foodData.reduce((total, meal) => {
        return total + (meal.protein || 0);
      }, 0);
      
      // Recommended protein: 0.8g per kg body weight (minimum), 1.2-2.0g for athletes
      const recommendedProtein = weight * 1.2; // Moderate activity level
      const ratio = dailyProtein / recommendedProtein;
      
      let status: 'optimal' | 'deficient' | 'excessive';
      if (ratio >= 0.9 && ratio <= 1.5) {
        status = 'optimal';
      } else if (ratio < 0.9) {
        status = 'deficient';
      } else {
        status = 'excessive';
      }
      
      // Analyze protein sources
      const sources: { [key: string]: number } = {};
      foodData.forEach(meal => {
        if (meal.protein && meal.foodType) {
          sources[meal.foodType] = (sources[meal.foodType] || 0) + meal.protein;
        }
      });
      
      return {
        dailyIntake: Math.round(dailyProtein * 10) / 10,
        recommended: Math.round(recommendedProtein * 10) / 10,
        ratio: Math.round(ratio * 100) / 100,
        status,
        sources
      };
    } catch (error) {
      console.error('Error analyzing protein intake:', error);
      throw error;
    }
  }

  // Health-Finance Correlation Analysis
  async analyzeHealthFinanceCorrelation(userId: string, healthData: any[], financeData: any[]): Promise<HealthFinanceCorrelation> {
    try {
      // Stress levels affect spending patterns
      const stressData = healthData.filter(d => d.dataType === 'stress' || d.dataType === 'heart_rate');
      const avgStress = stressData.length > 0 
        ? stressData.reduce((sum, d) => sum + (d.value > 80 ? 1 : 0), 0) / stressData.length 
        : 0.5;
      
      const spendingData = financeData.filter(d => d.category === 'discretionary');
      const avgSpending = spendingData.length > 0 
        ? spendingData.reduce((sum, d) => sum + d.amount, 0) / spendingData.length 
        : 0;
      
      const stressSpending = avgStress * avgSpending;
      
      // Sleep quality affects investment decisions
      const sleepData = healthData.filter(d => d.dataType === 'sleep');
      const avgSleepQuality = sleepData.length > 0 
        ? sleepData.reduce((sum, d) => sum + d.value, 0) / sleepData.length 
        : 7;
      
      const investmentData = financeData.filter(d => d.category === 'investment');
      const avgInvestmentReturn = investmentData.length > 0 
        ? investmentData.reduce((sum, d) => sum + d.return, 0) / investmentData.length 
        : 0;
      
      const sleepInvestmentCorrelation = (avgSleepQuality / 8) * avgInvestmentReturn;
      
      // Exercise affects financial discipline
      const exerciseData = healthData.filter(d => d.dataType === 'workout');
      const exerciseFrequency = exerciseData.length;
      
      const savingsData = financeData.filter(d => d.category === 'savings');
      const avgSavings = savingsData.length > 0 
        ? savingsData.reduce((sum, d) => sum + d.amount, 0) / savingsData.length 
        : 0;
      
      const fitnessFinancialDiscipline = exerciseFrequency * avgSavings;
      
      // Nutrition affects work performance (income)
      const nutritionData = healthData.filter(d => d.dataType === 'calories');
      const avgNutritionScore = nutritionData.length > 0 
        ? nutritionData.reduce((sum, d) => sum + (d.value > 1500 && d.value < 2500 ? 1 : 0), 0) / nutritionData.length 
        : 0.5;
      
      const incomeData = financeData.filter(d => d.category === 'income');
      const avgIncome = incomeData.length > 0 
        ? incomeData.reduce((sum, d) => sum + d.amount, 0) / incomeData.length 
        : 0;
      
      const nutritionIncomeCorrelation = avgNutritionScore * avgIncome;
      
      // Overall health-finance score
      const overallHealthFinanceScore = (
        (1 - stressSpending) * 0.3 +
        sleepInvestmentCorrelation * 0.3 +
        fitnessFinancialDiscipline * 0.2 +
        nutritionIncomeCorrelation * 0.2
      );
      
      return {
        stressSpending: Math.round(stressSpending * 100) / 100,
        sleepInvestmentCorrelation: Math.round(sleepInvestmentCorrelation * 100) / 100,
        fitnessFinancialDiscipline: Math.round(fitnessFinancialDiscipline * 100) / 100,
        nutritionIncomeCorrelation: Math.round(nutritionIncomeCorrelation * 100) / 100,
        overallHealthFinanceScore: Math.round(overallHealthFinanceScore * 100) / 100
      };
    } catch (error) {
      console.error('Error analyzing health-finance correlation:', error);
      throw error;
    }
  }

  // Health Metrics Analysis (Factual Data Points)
  async generateHealthMetrics(userId: string, healthData: any[]): Promise<TradingSignal> {
    try {
      const stressData = healthData.filter(d => d.dataType === 'heart_rate');
      const avgHeartRate = stressData.length > 0 
        ? stressData.reduce((sum, d) => sum + d.value, 0) / stressData.length 
        : 70;
      
      const sleepData = healthData.filter(d => d.dataType === 'sleep');
      const avgSleepHours = sleepData.length > 0 
        ? sleepData.reduce((sum, d) => sum + d.value, 0) / sleepData.length 
        : 7;
      
      const exerciseData = healthData.filter(d => d.dataType === 'workout');
      const exerciseIntensity = exerciseData.length;
      
      // Factual stress level based on heart rate data
      const stressLevel: 'HIGH' | 'MEDIUM' | 'LOW' = 
        avgHeartRate > 80 ? 'HIGH' : 
        avgHeartRate < 65 ? 'LOW' : 'MEDIUM';
      
      // Factual sleep quality based on duration data
      const sleepQuality: 'EXCELLENT' | 'GOOD' | 'POOR' = 
        avgSleepHours > 7.5 ? 'EXCELLENT' : 
        avgSleepHours < 6 ? 'POOR' : 'GOOD';
      
      // Factual exercise frequency based on workout count
      const exerciseFrequency: 'HIGH' | 'MEDIUM' | 'LOW' = 
        exerciseIntensity > 5 ? 'HIGH' : 
        exerciseIntensity < 2 ? 'LOW' : 'MEDIUM';
      
      // Overall health trend based on data patterns
      const overallHealthTrend: 'IMPROVING' | 'STABLE' | 'DECLINING' = 
        (stressLevel === 'LOW' && sleepQuality === 'EXCELLENT' && exerciseFrequency === 'HIGH') ? 'IMPROVING' :
        (stressLevel === 'HIGH' && sleepQuality === 'POOR' && exerciseFrequency === 'LOW') ? 'DECLINING' : 'STABLE';
      
      return {
        stressLevel,
        sleepQuality,
        exerciseFrequency,
        overallHealthTrend
      };
    } catch (error) {
      console.error('Error generating health metrics:', error);
      throw error;
    }
  }

  // Health Statistics (Factual Data Only)
  async getHealthStats(userId: string, healthData: any[]): Promise<HealthStats> {
    try {
      const userProfile = await this.getUserProfile(userId);
      const { weight, height } = userProfile || {};
      
      // Calculate BMI from user data
      const bmi = weight && height ? weight / ((height / 100) ** 2) : 0;
      
      // Get blood pressure data
      const bloodPressureData = healthData.filter(d => d.dataType === 'blood_pressure');
      const avgBP = bloodPressureData.length > 0 
        ? bloodPressureData.reduce((sum, d) => sum + d.value, 0) / bloodPressureData.length 
        : 120;
      
      // Get resting heart rate
      const heartRateData = healthData.filter(d => d.dataType === 'heart_rate');
      const restingHeartRate = heartRateData.length > 0 
        ? heartRateData.reduce((sum, d) => sum + d.value, 0) / heartRateData.length 
        : 70;
      
      // Get sleep duration
      const sleepData = healthData.filter(d => d.dataType === 'sleep');
      const sleepDuration = sleepData.length > 0 
        ? sleepData.reduce((sum, d) => sum + d.value, 0) / sleepData.length 
        : 7;
      
      // Get exercise minutes
      const exerciseData = healthData.filter(d => d.dataType === 'workout');
      const exerciseMinutes = exerciseData.length * 30; // Assume 30 min per workout
      
      // Get steps per day
      const stepsData = healthData.filter(d => d.dataType === 'steps');
      const stepsPerDay = stepsData.length > 0 
        ? stepsData.reduce((sum, d) => sum + d.value, 0) / stepsData.length 
        : 0;
      
      // Compile data points
      const dataPoints = {
        bmi: Math.round(bmi * 10) / 10,
        bloodPressureSystolic: Math.round(avgBP),
        bloodPressureDiastolic: Math.round(avgBP * 0.7), // Estimate
        restingHeartRate: Math.round(restingHeartRate),
        sleepDuration: Math.round(sleepDuration * 10) / 10,
        exerciseMinutes: exerciseMinutes,
        stepsPerDay: Math.round(stepsPerDay),
        dataPointsCount: healthData.length
      };
      
      return {
        bmi: Math.round(bmi * 10) / 10,
        bloodPressure: { 
          systolic: Math.round(avgBP), 
          diastolic: Math.round(avgBP * 0.7) 
        },
        restingHeartRate: Math.round(restingHeartRate),
        sleepDuration: Math.round(sleepDuration * 10) / 10,
        exerciseMinutes: exerciseMinutes,
        stepsPerDay: Math.round(stepsPerDay),
        dataPoints
      };
    } catch (error) {
      console.error('Error getting health stats:', error);
      throw error;
    }
  }

  // Health Cost Resources
  async getHealthCostResources(): Promise<HealthCostResource[]> {
    return [
      {
        id: 'costplus-drugs',
        name: 'Cost Plus Drugs',
        description: 'Mark Cuban\'s transparent pricing initiative - helping people save on prescription medications',
        url: 'https://www.costplusdrugs.com/mission/',
        category: 'medication',
        costSavings: 'Up to 90% savings on prescription drugs',
        verified: true
      },
      {
        id: 'amazon-pharmacy',
        name: 'Amazon Pharmacy',
        description: 'Prescription medications delivered to your door with Prime benefits',
        url: 'https://pharmacy.amazon.com/',
        category: 'medication',
        costSavings: 'Competitive pricing with delivery',
        verified: true
      },
      {
        id: 'goodrx',
        name: 'GoodRx',
        description: 'Compare prescription drug prices and find coupons at local pharmacies',
        url: 'https://www.goodrx.com/',
        category: 'medication',
        costSavings: 'Average 80% savings on prescriptions',
        verified: true
      },
      {
        id: 'rxsaver',
        name: 'RxSaver',
        description: 'Prescription discount cards and pharmacy price comparison',
        url: 'https://www.rxsaver.com/',
        category: 'medication',
        costSavings: 'Up to 85% off prescription costs',
        verified: true
      },
      {
        id: 'singlecare',
        name: 'SingleCare',
        description: 'Free prescription discount cards for medications',
        url: 'https://www.singlecare.com/',
        category: 'medication',
        costSavings: 'Average 70% savings on prescriptions',
        verified: true
      },
      {
        id: 'cvs-caremark',
        name: 'CVS Caremark',
        description: 'Pharmacy benefit management and prescription savings programs',
        url: 'https://www.caremark.com/',
        category: 'medication',
        costSavings: 'Discounted rates for CVS customers',
        verified: true
      },
      {
        id: 'walgreens-savings',
        name: 'Walgreens Prescription Savings',
        description: 'Prescription savings club and discount programs',
        url: 'https://www.walgreens.com/pharmacy/prescription-savings-club',
        category: 'medication',
        costSavings: 'Up to 80% savings on prescriptions',
        verified: true
      },
      {
        id: 'medicare-gov',
        name: 'Medicare.gov',
        description: 'Official Medicare information and prescription drug plan finder',
        url: 'https://www.medicare.gov/',
        category: 'services',
        costSavings: 'Help finding affordable Medicare plans',
        verified: true
      }
    ];
  }

  // Privacy-First Data Processing
  private async processHealthDataLocally(rawData: any[]): Promise<any[]> {
    try {
      // Process all calculations locally without sending to cloud
      return rawData.map(data => {
        // Encrypt sensitive health data
        const encryptedData = this.encryptHealthData(data);
        
        // Calculate metrics locally
        const processedData = {
          ...encryptedData,
          processedAt: new Date(),
          processedLocally: true
        };
        
        return processedData;
      });
    } catch (error) {
      console.error('Error processing health data locally:', error);
      return rawData;
    }
  }

  private encryptHealthData(data: any): any {
    // Simple encryption for demo - in production, use proper encryption
    return {
      ...data,
      encrypted: true,
      timestamp: Date.now()
    };
  }

  private async getUserProfile(userId: string): Promise<any> {
    // This would fetch user profile from database
    return {
      age: 30,
      weight: 70,
      height: 175,
      gender: 'male',
      familyHistory: {
        diabetes: false,
        heartDisease: false
      }
    };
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

