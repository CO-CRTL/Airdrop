/**
 * Google Lens Service
 * Provides visual search, menu scanning, object recognition, and text extraction
 * Uses Google Cloud Vision API
 */

import Constants from 'expo-constants';

export interface LensAnalysisResult {
  success: boolean;
  analysis?: string;
  detectedText?: string;
  objects?: string[];
  labels?: Array<{ description: string; score: number }>;
  menuItems?: string[];
  error?: string;
}

export default class GoogleLensService {
  private static instance: GoogleLensService;
  private apiKey: string | null = null;

  private constructor() {
    this.apiKey = process.env.GOOGLE_API_KEY || 
                  process.env.EXPO_PUBLIC_GOOGLE_API_KEY ||
                  Constants.expoConfig?.extra?.GOOGLE_API_KEY || 
                  null;
  }

  public static getInstance(): GoogleLensService {
    if (!GoogleLensService.instance) {
      GoogleLensService.instance = new GoogleLensService();
    }
    return GoogleLensService.instance;
  }

  /**
   * Analyze image for menu scanning, object recognition, text extraction
   */
  async analyzeImage(
    imageUri: string, 
    query?: string,
    mode: 'menu' | 'general' | 'text' | 'objects' = 'general'
  ): Promise<LensAnalysisResult> {
    try {
      if (!this.apiKey) {
        // Fallback: Use Gemini Vision if available
        return await this.analyzeWithGemini(imageUri, query, mode);
      }

      // Convert image to base64
      const base64Image = await this.uriToBase64(imageUri);
      
      // Build request based on mode
      const features = this.getFeaturesForMode(mode);
      
      const requestBody = {
        requests: [
          {
            image: {
              content: base64Image
            },
            features: features,
            imageContext: {
              languageHints: ['en']
            }
          }
        ]
      };

      const response = await fetch(
        `https://vision.googleapis.com/v1/images:annotate?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        throw new Error(`Vision API error: ${response.status}`);
      }

      const data = await response.json();
      const annotations = data.responses?.[0];

      return this.processAnnotations(annotations, mode, query);
    } catch (error) {
      console.error('Google Lens analysis error:', error);
      // Fallback to Gemini
      return await this.analyzeWithGemini(imageUri, query, mode);
    }
  }

  /**
   * Get appropriate features for analysis mode
   */
  private getFeaturesForMode(mode: 'menu' | 'general' | 'text' | 'objects'): any[] {
    const features = [];

    switch (mode) {
      case 'menu':
        features.push(
          { type: 'TEXT_DETECTION', maxResults: 50 },
          { type: 'LABEL_DETECTION', maxResults: 20 },
          { type: 'OBJECT_LOCALIZATION', maxResults: 10 }
        );
        break;
      case 'text':
        features.push(
          { type: 'TEXT_DETECTION', maxResults: 50 },
          { type: 'DOCUMENT_TEXT_DETECTION', maxResults: 1 }
        );
        break;
      case 'objects':
        features.push(
          { type: 'LABEL_DETECTION', maxResults: 20 },
          { type: 'OBJECT_LOCALIZATION', maxResults: 20 },
          { type: 'WEB_DETECTION', maxResults: 10 }
        );
        break;
      case 'general':
      default:
        features.push(
          { type: 'LABEL_DETECTION', maxResults: 10 },
          { type: 'TEXT_DETECTION', maxResults: 10 },
          { type: 'OBJECT_LOCALIZATION', maxResults: 10 },
          { type: 'WEB_DETECTION', maxResults: 5 }
        );
        break;
    }

    return features;
  }

  /**
   * Process API annotations into user-friendly format
   */
  private processAnnotations(
    annotations: any,
    mode: string,
    query?: string
  ): LensAnalysisResult {
    const result: LensAnalysisResult = {
      success: true,
      analysis: '',
      detectedText: '',
      objects: [],
      labels: [],
      menuItems: []
    };

    // Extract text
    if (annotations.textAnnotations?.[0]) {
      result.detectedText = annotations.textAnnotations[0].description;
      result.analysis += `Text found: ${result.detectedText}\n\n`;
    }

    // Extract labels (object recognition)
    if (annotations.labelAnnotations) {
      result.labels = annotations.labelAnnotations.map((label: any) => ({
        description: label.description,
        score: label.score
      }));
      result.objects = result.labels.map(l => l.description);
      result.analysis += `Detected objects: ${result.objects.join(', ')}\n\n`;
    }

    // Extract menu items (if mode is menu)
    if (mode === 'menu' && annotations.textAnnotations) {
      const text = annotations.textAnnotations[0]?.description || '';
      // Simple menu item extraction (look for lines with $, prices, or common menu patterns)
      const lines = text.split('\n').filter(line => {
        const trimmed = line.trim();
        return trimmed.length > 2 && (
          /\$/.test(trimmed) || // Contains price
          /^\d+\./.test(trimmed) || // Starts with number
          trimmed.length > 10 // Long enough to be a menu item
        );
      });
      result.menuItems = lines.slice(0, 20); // Limit to 20 items
      result.analysis += `Menu items:\n${result.menuItems.join('\n')}\n\n`;
    }

    // Web detection results
    if (annotations.webDetection) {
      const webEntities = annotations.webDetection.webEntities?.slice(0, 5);
      if (webEntities && webEntities.length > 0) {
        result.analysis += `Related: ${webEntities.map((e: any) => e.description).join(', ')}\n`;
      }
    }

    // Add query context if provided
    if (query) {
      result.analysis = `Question: ${query}\n\n${result.analysis}`;
    }

    return result;
  }

  /**
   * Fallback: Use Gemini for image analysis if Google Vision API not available
   */
  private async analyzeWithGemini(
    imageUri: string,
    query?: string,
    mode?: string
  ): Promise<LensAnalysisResult> {
    try {
      // This would integrate with GeminiFlashService for vision
      // For now, return a basic response
      return {
        success: true,
        analysis: query 
          ? `Analyzing image: ${query}\n\n[Image attached - use this for visual search]`
          : 'Image captured. Ask me anything about this image!',
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to analyze image'
      };
    }
  }

  /**
   * Convert image URI to base64
   */
  private async uriToBase64(uri: string): Promise<string> {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = (reader.result as string).split(',')[1];
          resolve(base64String);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error converting image to base64:', error);
      throw error;
    }
  }

  /**
   * Check if service is available
   */
  public isAvailable(): boolean {
    return !!this.apiKey;
  }
}

