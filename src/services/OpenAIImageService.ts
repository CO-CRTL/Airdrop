export interface ImageGenerationRequest {
  prompt: string;
  count?: number;
  size?: '1024x1024' | '1792x1024' | '1024x1792';
  quality?: 'standard' | 'hd';
}

export interface ImageGenerationResponse {
  success: boolean;
  imageUrls?: string[];
  error?: string;
  creditsUsed: number;
}

class OpenAIImageService {
  private static instance: OpenAIImageService;
  private readonly apiKey: string;
  private readonly baseUrl: string = 'https://api.openai.com/v1/images/generations';

  private constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    if (!this.apiKey) {
      console.warn('OpenAI API key not found. Image generation will be disabled.');
    }
  }

  public static getInstance(): OpenAIImageService {
    if (!OpenAIImageService.instance) {
      OpenAIImageService.instance = new OpenAIImageService();
    }
    return OpenAIImageService.instance;
  }

  /**
   * Generate images using DALL-E 3
   */
  public async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    if (!this.apiKey) {
      return {
        success: false,
        error: 'OpenAI API key not configured',
        creditsUsed: 0
      };
    }

    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt: request.prompt,
          n: request.count || 1,
          size: request.size || '1024x1024',
          quality: request.quality || 'standard'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const imageUrls = data.data.map((img: any) => img.url);
      
      return {
        success: true,
        imageUrls,
        creditsUsed: this.calculateCreditsUsed(request.count || 1)
      };
    } catch (error) {
      console.error('Error generating image:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate image',
        creditsUsed: 0
      };
    }
  }

  /**
   * Calculate credits used for image generation
   */
  private calculateCreditsUsed(count: number): number {
    // 0.04 credits per image with 50% markup
    return Math.ceil(0.04 * count);
  }

  /**
   * Check if service is available
   */
  public isAvailable(): boolean {
    return !!this.apiKey;
  }

  /**
   * Get supported image sizes
   */
  public getSupportedSizes(): string[] {
    return ['1024x1024', '1792x1024', '1024x1792'];
  }

  /**
   * Get supported qualities
   */
  public getSupportedQualities(): string[] {
    return ['standard', 'hd'];
  }
}

export default OpenAIImageService;

