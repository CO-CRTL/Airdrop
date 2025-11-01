/**
 * Meta Glasses Service
 * Integration with Meta Ray-Ban and Oakley smart glasses
 * AI-powered with Gemini + Claude for on-the-go intelligence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import GeminiFlashService from './GeminiFlashService';
import ClaudeAIService from './ClaudeAIService';

export interface MetaGlassesDevice {
  id: string;
  name: string;
  model: 'rayban_stories' | 'meta_rayban' | 'oakley_sutro';
  serialNumber?: string;
  isConnected: boolean;
  connectedAt?: Date;
  batteryLevel?: number;
  firmwareVersion?: string;
}

export interface MetaGlassesLens {
  id: string;
  name: string;
  type: 'standard' | 'wide' | 'ultrawide' | 'telephoto';
  fov: number; // Field of view in degrees
  available: boolean;
}

export interface MetaGlassesCapture {
  id: string;
  deviceId: string;
  type: 'photo' | 'video' | 'live';
  mediaUri: string;
  timestamp: Date;
  lens: string;
  metadata?: {
    location?: { lat: number; lng: number };
    aiAnalysis?: string;
    geminiInsight?: string;
    claudeAnalysis?: string;
  };
}

export interface AIAnalysisResult {
  gemini?: {
    insight: string;
    confidence: number;
  };
  claude?: {
    analysis: string;
    recommendations?: string[];
  };
  combined?: string;
}

export default class MetaGlassesService {
  private static instance: MetaGlassesService;
  private readonly STORAGE_KEY = 'meta_glasses_devices';
  private readonly CAPTURES_KEY = 'meta_glasses_captures';
  private geminiService: GeminiFlashService;
  private claudeService: ClaudeAIService;

  private constructor() {
    this.geminiService = GeminiFlashService.getInstance();
    this.claudeService = ClaudeAIService.getInstance();
  }

  public static getInstance(): MetaGlassesService {
    if (!MetaGlassesService.instance) {
      MetaGlassesService.instance = new MetaGlassesService();
    }
    return MetaGlassesService.instance;
  }

  /**
   * Connect Meta Glasses device
   */
  async connectGlasses(
    deviceData: Omit<MetaGlassesDevice, 'id' | 'isConnected' | 'connectedAt'>
  ): Promise<{ success: boolean; device?: MetaGlassesDevice; error?: string }> {
    try {
      const devices = await this.getConnectedDevices();
      
      // Check if device already exists
      const existing = devices.find(
        d => d.model === deviceData.model && d.serialNumber === deviceData.serialNumber
      );

      if (existing) {
        return {
          success: false,
          error: 'Device already connected'
        };
      }

      const device: MetaGlassesDevice = {
        ...deviceData,
        id: `meta_${deviceData.model}_${Date.now()}`,
        isConnected: true,
        connectedAt: new Date(),
      };

      devices.push(device);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(devices));

      return { success: true, device };
    } catch (error) {
      console.error('Error connecting Meta Glasses:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect glasses'
      };
    }
  }

  /**
   * Get connected Meta Glasses devices
   */
  async getConnectedDevices(): Promise<MetaGlassesDevice[]> {
    try {
      const devicesJson = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (devicesJson) {
        const devices = JSON.parse(devicesJson);
        return devices.map((d: any) => ({
          ...d,
          connectedAt: d.connectedAt ? new Date(d.connectedAt) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting Meta Glasses devices:', error);
      return [];
    }
  }

  /**
   * Get available lenses for a device model
   */
  getAvailableLenses(model: MetaGlassesDevice['model']): MetaGlassesLens[] {
    const lensesByModel: Record<string, MetaGlassesLens[]> = {
      rayban_stories: [
        { id: 'standard', name: 'Standard', type: 'standard', fov: 70, available: true },
        { id: 'wide', name: 'Wide Angle', type: 'wide', fov: 120, available: true },
      ],
      meta_rayban: [
        { id: 'standard', name: 'Standard', type: 'standard', fov: 70, available: true },
        { id: 'wide', name: 'Wide Angle', type: 'wide', fov: 120, available: true },
        { id: 'ultrawide', name: 'Ultra Wide', type: 'ultrawide', fov: 150, available: true },
      ],
      oakley_sutro: [
        { id: 'standard', name: 'Standard', type: 'standard', fov: 70, available: true },
        { id: 'ultrawide', name: 'Ultra Wide', type: 'ultrawide', fov: 150, available: true },
        { id: 'telephoto', name: 'Telephoto', type: 'telephoto', fov: 30, available: true },
      ],
    };

    return lensesByModel[model] || [];
  }

  /**
   * Capture photo/video with AI analysis
   */
  async captureWithAI(
    deviceId: string,
    lensId: string,
    type: 'photo' | 'video',
    imageUri: string,
    userId?: string
  ): Promise<{ success: boolean; capture?: MetaGlassesCapture; aiAnalysis?: AIAnalysisResult; error?: string }> {
    try {
      const devices = await this.getConnectedDevices();
      const device = devices.find(d => d.id === deviceId);

      if (!device || !device.isConnected) {
        return {
          success: false,
          error: 'Device not connected'
        };
      }

      // Perform AI analysis
      const aiAnalysis = await this.analyzeWithAI(imageUri, userId);

      const capture: MetaGlassesCapture = {
        id: `capture_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        deviceId,
        type,
        mediaUri: imageUri,
        timestamp: new Date(),
        lens: lensId,
        metadata: {
          aiAnalysis: aiAnalysis.combined,
          geminiInsight: aiAnalysis.gemini?.insight,
          claudeAnalysis: aiAnalysis.claude?.analysis,
        },
      };

      // Save capture
      const captures = await this.getCaptures();
      captures.push(capture);
      await AsyncStorage.setItem(this.CAPTURES_KEY, JSON.stringify(captures));

      return {
        success: true,
        capture,
        aiAnalysis,
      };
    } catch (error) {
      console.error('Error capturing with AI:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to capture with AI'
      };
    }
  }

  /**
   * Analyze image with Gemini + Claude
   */
  private async analyzeWithAI(
    imageUri: string,
    userId?: string
  ): Promise<AIAnalysisResult> {
    const result: AIAnalysisResult = {};

    try {
      // Gemini analysis (fast, visual-first)
      if (this.geminiService.isAvailable()) {
        try {
          // Use Gemini for visual understanding
          const geminiResult = await this.geminiService.generateResponse({
            message: `Analyze this image captured through smart glasses. Provide key insights about what's visible, important details, and context.`,
            type: 'reveal',
            imageUri: imageUri,
          });

          if (geminiResult.success) {
            result.gemini = {
              insight: geminiResult.content,
              confidence: 0.85,
            };
          }
        } catch (error) {
          console.error('Gemini analysis error:', error);
        }
      }

      // Claude analysis (deep, contextual)
      if (userId && this.claudeService) {
        try {
          const claudeResult = await this.claudeService.processQuery({
            message: `Analyze this smart glasses capture. Provide detailed context, recommendations, and actionable insights. Consider: what do I need to know? What should I do? What's interesting here? Image captured: ${imageUri}`,
            userId,
            context: 'Meta Glasses AI Analysis',
          });

          if (claudeResult) {
            result.claude = {
              analysis: claudeResult.content,
              recommendations: this.extractRecommendations(claudeResult.content),
            };
          }
        } catch (error) {
          console.error('Claude analysis error:', error);
        }
      }

      // Combine AI insights
      if (result.gemini && result.claude) {
        result.combined = `Gemini: ${result.gemini.insight}\n\nClaude: ${result.claude.analysis}`;
      } else if (result.gemini) {
        result.combined = result.gemini.insight;
      } else if (result.claude) {
        result.combined = result.claude.analysis;
      }

      return result;
    } catch (error) {
      console.error('AI analysis error:', error);
      return result;
    }
  }

  /**
   * Extract recommendations from Claude analysis
   */
  private extractRecommendations(analysis: string): string[] {
    const recommendations: string[] = [];
    const lines = analysis.split('\n');
    
    for (const line of lines) {
      if (line.includes('recommend') || line.includes('should') || line.includes('consider')) {
        recommendations.push(line.trim());
        if (recommendations.length >= 3) break;
      }
    }

    return recommendations;
  }

  /**
   * Get all captures
   */
  async getCaptures(deviceId?: string): Promise<MetaGlassesCapture[]> {
    try {
      const capturesJson = await AsyncStorage.getItem(this.CAPTURES_KEY);
      if (capturesJson) {
        const captures = JSON.parse(capturesJson);
        const allCaptures = captures.map((c: any) => ({
          ...c,
          timestamp: new Date(c.timestamp),
        }));

        if (deviceId) {
          return allCaptures.filter((c: MetaGlassesCapture) => c.deviceId === deviceId);
        }

        return allCaptures;
      }
      return [];
    } catch (error) {
      console.error('Error getting captures:', error);
      return [];
    }
  }


  /**
   * Disconnect glasses
   */
  async disconnectGlasses(deviceId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const devices = await this.getConnectedDevices();
      const updated = devices.map(d => 
        d.id === deviceId ? { ...d, isConnected: false } : d
      );

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
      return { success: true };
    } catch (error) {
      console.error('Error disconnecting glasses:', error);
      return {
        success: false,
        error: 'Failed to disconnect'
      };
    }
  }

  /**
   * Check if any glasses are connected
   */
  async hasConnectedGlasses(): Promise<boolean> {
    const devices = await this.getConnectedDevices();
    return devices.some(d => d.isConnected);
  }
}

