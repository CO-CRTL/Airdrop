export interface VideoGenerationRequest {
  prompt: string;
  duration?: number; // in seconds
  aspectRatio?: '16:9' | '9:16' | '1:1';
  fps?: 24 | 30;
}

export interface VideoGenerationResponse {
  success: boolean;
  videoUrl?: string;
  error?: string;
  creditsUsed: number;
  provider?: 'runway' | 'pika' | 'stability';
}

class VideoGenerationService {
  private static instance: VideoGenerationService;
  private readonly runwayApiKey: string;
  private readonly runwayBaseUrl: string = 'https://api.runwayml.com/v1/videos';
  private readonly pikaApiKey: string;
  private readonly stabilityApiKey: string;
  private preferredProvider: 'runway' | 'pika' | 'stability' = 'runway';

  private constructor() {
    this.runwayApiKey = process.env.RUNWAY_API_KEY || '';
    this.pikaApiKey = process.env.PIKA_API_KEY || '';
    this.stabilityApiKey = process.env.STABILITY_API_KEY || '';
    
    if (!this.runwayApiKey && !this.pikaApiKey && !this.stabilityApiKey) {
      console.warn('No video generation API key found. Video generation will be disabled.');
    }
  }

  public static getInstance(): VideoGenerationService {
    if (!VideoGenerationService.instance) {
      VideoGenerationService.instance = new VideoGenerationService();
    }
    return VideoGenerationService.instance;
  }

  /**
   * Generate video from text prompt
   */
  public async generateVideo(request: VideoGenerationRequest): Promise<VideoGenerationResponse> {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'No video generation provider configured',
        creditsUsed: 0
      };
    }

    // Try providers in order of preference
    const providers = this.getAvailableProviders();
    
    for (const provider of providers) {
      try {
        const result = await this.generateWithProvider(provider, request);
        if (result.success) {
          return result;
        }
      } catch (error) {
        console.error(`Error with ${provider}:`, error);
        continue;
      }
    }

    return {
      success: false,
      error: 'All video generation providers failed',
      creditsUsed: 0
    };
  }

  /**
   * Generate video with specific provider
   */
  private async generateWithProvider(
    provider: 'runway' | 'pika' | 'stability',
    request: VideoGenerationRequest
  ): Promise<VideoGenerationResponse> {
    switch (provider) {
      case 'runway':
        return await this.generateWithRunway(request);
      case 'pika':
        return await this.generateWithPika(request);
      case 'stability':
        return await this.generateWithStability(request);
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }

  /**
   * Generate video with Runway ML
   */
  private async generateWithRunway(request: VideoGenerationRequest): Promise<VideoGenerationResponse> {
    if (!this.runwayApiKey) {
      throw new Error('Runway API key not configured');
    }

    try {
      const response = await fetch(this.runwayBaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.runwayApiKey}`
        },
        body: JSON.stringify({
          text_prompt: request.prompt,
          duration: request.duration || 5,
          aspect_ratio: request.aspectRatio || '16:9'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Runway API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        videoUrl: data.result,
        creditsUsed: this.calculateCreditsUsed('runway'),
        provider: 'runway'
      };
    } catch (error) {
      console.error('Error generating video with Runway:', error);
      throw error;
    }
  }

  /**
   * Generate video with Pika Labs
   */
  private async generateWithPika(request: VideoGenerationRequest): Promise<VideoGenerationResponse> {
    if (!this.pikaApiKey) {
      throw new Error('Pika API key not configured');
    }

    try {
      // Pika API integration
      const response = await fetch('https://api.pika.art/v1/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.pikaApiKey}`
        },
        body: JSON.stringify({
          prompt: request.prompt,
          duration: request.duration || 5,
          fps: request.fps || 24
        })
      });

      if (!response.ok) {
        throw new Error(`Pika API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        videoUrl: data.video_url,
        creditsUsed: this.calculateCreditsUsed('pika'),
        provider: 'pika'
      };
    } catch (error) {
      console.error('Error generating video with Pika:', error);
      throw error;
    }
  }

  /**
   * Generate video with Stability AI
   */
  private async generateWithStability(request: VideoGenerationRequest): Promise<VideoGenerationResponse> {
    if (!this.stabilityApiKey) {
      throw new Error('Stability API key not configured');
    }

    try {
      const response = await fetch('https://api.stability.ai/v2beta/generation/image-to-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.stabilityApiKey}`
        },
        body: JSON.stringify({
          text_prompt: request.prompt,
          duration: request.duration || 5
        })
      });

      if (!response.ok) {
        throw new Error(`Stability API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        videoUrl: data.video_url,
        creditsUsed: this.calculateCreditsUsed('stability'),
        provider: 'stability'
      };
    } catch (error) {
      console.error('Error generating video with Stability:', error);
      throw error;
    }
  }

  /**
   * Calculate credits used for video generation
   */
  private calculateCreditsUsed(provider?: string): number {
    // $0.40 per video with 50% markup
    return Math.ceil(0.40);
  }

  /**
   * Get available providers
   */
  private getAvailableProviders(): Array<'runway' | 'pika' | 'stability'> {
    const providers: Array<'runway' | 'pika' | 'stability'> = [];
    
    if (this.runwayApiKey) providers.push('runway');
    if (this.pikaApiKey) providers.push('pika');
    if (this.stabilityApiKey) providers.push('stability');
    
    return providers.length > 0 ? providers : [this.preferredProvider];
  }

  /**
   * Check if any provider is available
   */
  public isAvailable(): boolean {
    return !!this.runwayApiKey || !!this.pikaApiKey || !!this.stabilityApiKey;
  }

  /**
   * Set preferred provider
   */
  public setPreferredProvider(provider: 'runway' | 'pika' | 'stability'): void {
    this.preferredProvider = provider;
  }

  /**
   * Get supported aspect ratios
   */
  public getSupportedAspectRatios(): string[] {
    return ['16:9', '9:16', '1:1'];
  }

  /**
   * Get supported durations
   */
  public getSupportedDurations(): number[] {
    return [4, 5, 10]; // in seconds
  }
}

export default VideoGenerationService;

