import { ClaudeAIService } from './ClaudeAIService';

export type AISpecialization = 'claude' | 'claude_plus' | 'tutor' | 'professor' | 'artist' | 'music';

export interface AISpecializationConfig {
  id: AISpecialization;
  name: string;
  icon: string;
  description: string;
  maxCredits: number;
  baseCredits: number;
  capabilities: string[];
  promptPrefix: string;
}

export interface AIGenerationRequest {
  userId: string;
  query: string;
  specialization: AISpecialization;
  options?: {
    imageCount?: number;
    videoDuration?: number;
    documentType?: string;
    subjectArea?: string;
  };
}

export interface AIGenerationResponse {
  success: boolean;
  content: string;
  creditsUsed: number;
  specialization: AISpecialization;
  metadata?: {
    imageUrls?: string[];
    videoUrl?: string;
    documentAnalysis?: any;
    confidence?: number;
  };
  error?: string;
}

class SpecializedAIService {
  private static instance: SpecializedAIService;
  private claudeService = ClaudeAIService.getInstance();
  
  // Specialization configurations
  private readonly SPECIALIZATIONS: AISpecializationConfig[] = [
    {
      id: 'claude',
      name: 'Claude',
      icon: '🤖',
      description: 'Free AI assistant with basic capabilities',
      maxCredits: 0,
      baseCredits: 0,
      capabilities: ['Basic Q&A', 'General assistance', 'Simple tasks'],
      promptPrefix: 'You are Claude, a helpful AI assistant. '
    },
    {
      id: 'claude_plus',
      name: 'Claude+',
      icon: '⭐',
      description: 'Premium AI with advanced capabilities',
      maxCredits: 4,
      baseCredits: 1,
      capabilities: ['Advanced reasoning', 'Complex analysis', 'Detailed responses'],
      promptPrefix: 'You are Claude+, a premium AI assistant with advanced capabilities. '
    },
    {
      id: 'tutor',
      name: 'AI Tutor',
      icon: '🎓',
      description: 'Specialized for marking, scanning documents, and educational support',
      maxCredits: 4,
      baseCredits: 1,
      capabilities: ['Document scanning', 'Assignment marking', 'Educational guidance', 'Study tips'],
      promptPrefix: 'You are an AI Tutor specialized in educational support. Focus on marking, scanning documents, and providing clear, helpful guidance. '
    },
    {
      id: 'professor',
      name: 'AI Professor',
      icon: '🧙‍♂️',
      description: 'Deep analysis, homework help, coding, and mathematics expertise',
      maxCredits: 4,
      baseCredits: 2,
      capabilities: ['Deep analysis', 'Homework assistance', 'Coding help', 'Mathematics', 'Research guidance'],
      promptPrefix: 'You are an AI Professor with deep expertise in academic subjects. Provide thorough analysis, detailed explanations, and comprehensive guidance. '
    },
    {
      id: 'artist',
      name: 'AI Artist',
      icon: '🖌️',
      description: 'Creative content generation - images and videos',
      maxCredits: 4,
      baseCredits: 1,
      capabilities: ['Image generation', 'Video creation', 'Creative prompts', 'Artistic guidance'],
      promptPrefix: 'You are an AI Artist specialized in creative content generation. Focus on visual creativity and artistic expression. '
    },
    {
      id: 'music',
      name: 'AI Music',
      icon: '🕉️',
      description: 'Music composition and audio generation',
      maxCredits: 4,
      baseCredits: 1,
      capabilities: ['Music composition', 'Audio generation', 'Melody creation', 'Rhythm patterns'],
      promptPrefix: 'You are an AI Music composer specialized in creating musical content. Focus on melody, harmony, and rhythm. '
    }
  ];

  private constructor() {}

  public static getInstance(): SpecializedAIService {
    if (!SpecializedAIService.instance) {
      SpecializedAIService.instance = new SpecializedAIService();
    }
    return SpecializedAIService.instance;
  }

  /**
   * Get all available AI specializations
   */
  public getSpecializations(): AISpecializationConfig[] {
    return this.SPECIALIZATIONS;
  }

  /**
   * Get specific specialization config
   */
  public getSpecialization(specialization: AISpecialization): AISpecializationConfig | null {
    return this.SPECIALIZATIONS.find(s => s.id === specialization) || null;
  }

  /**
   * Process AI request with specialization
   */
  public async processRequest(request: AIGenerationRequest): Promise<AIGenerationResponse> {
    try {
      const config = this.getSpecialization(request.specialization);
      if (!config) {
        return {
          success: false,
          content: '',
          creditsUsed: 0,
          specialization: request.specialization,
          error: 'Invalid specialization'
        };
      }

      // Check if user has enough credits (except for free Claude)
      if (request.specialization !== 'claude') {
        const hasCredits = await this.checkUserCredits(request.userId, config.baseCredits);
        if (!hasCredits) {
          return {
            success: false,
            content: '',
            creditsUsed: 0,
            specialization: request.specialization,
            error: 'Insufficient credits for this specialization'
          };
        }
      }

      // Build specialized prompt
      const specializedPrompt = this.buildSpecializedPrompt(request, config);
      
      // Process with Claude
      const response = await this.claudeService.processQuery({
        message: specializedPrompt,
        userId: request.userId,
        serverId: `ai_${request.specialization}`,
        commandType: 'specialized_ai'
      });

      if (!response) {
        return {
          success: false,
          content: '',
          creditsUsed: 0,
          specialization: request.specialization,
          error: 'Failed to process request'
        };
      }

      // Handle specialized content generation
      let metadata: any = {};
      if (request.specialization === 'artist') {
        metadata = await this.generateArtisticContent(request, response.content);
      }

      // Deduct credits
      if (request.specialization !== 'claude') {
        await this.deductCredits(request.userId, config.baseCredits);
      }

      return {
        success: true,
        content: response.content,
        creditsUsed: config.baseCredits,
        specialization: request.specialization,
        metadata
      };
    } catch (error) {
      console.error('Error processing specialized AI request:', error);
      return {
        success: false,
        content: '',
        creditsUsed: 0,
        specialization: request.specialization,
        error: error instanceof Error ? error.message : 'Request processing failed'
      };
    }
  }

  /**
   * Build specialized prompt based on configuration
   */
  private buildSpecializedPrompt(request: AIGenerationRequest, config: AISpecializationConfig): string {
    let prompt = config.promptPrefix;
    
    // Add specialization-specific context
    switch (request.specialization) {
      case 'tutor':
        prompt += `You are helping with educational content. Focus on clear explanations and learning support.`;
        if (request.options?.documentType) {
          prompt += ` The user is working with ${request.options.documentType} documents.`;
        }
        break;
        
      case 'professor':
        prompt += `You are providing deep academic analysis. Be thorough, detailed, and comprehensive in your response.`;
        if (request.options?.subjectArea) {
          prompt += ` Focus on ${request.options.subjectArea} with academic rigor.`;
        }
        break;
        
      case 'artist':
        prompt += `You are creating artistic content. Be creative and visual in your descriptions.`;
        if (request.options?.imageCount) {
          prompt += ` Generate ${request.options.imageCount} image(s).`;
        }
        if (request.options?.videoDuration) {
          prompt += ` Create a ${request.options.videoDuration}s video.`;
        }
        break;
        
      case 'claude_plus':
        prompt += `Provide advanced, detailed assistance with comprehensive analysis.`;
        break;
    }
    
    prompt += `\n\nUser query: ${request.query}`;
    
    return prompt;
  }

  /**
   * Generate artistic content (images/videos)
   */
  private async generateArtisticContent(
    request: AIGenerationRequest, 
    prompt: string
  ): Promise<any> {
    try {
      // This would integrate with image/video generation services
      // For now, return placeholder metadata
      const metadata: any = {};
      
      if (request.options?.imageCount) {
        metadata.imageUrls = Array(request.options.imageCount).fill(null).map((_, i) => 
          `https://placeholder.com/artwork_${Date.now()}_${i}.jpg`
        );
      }
      
      if (request.options?.videoDuration) {
        metadata.videoUrl = `https://placeholder.com/video_${Date.now()}.mp4`;
      }
      
      return metadata;
    } catch (error) {
      console.error('Error generating artistic content:', error);
      return {};
    }
  }

  /**
   * Check if user has enough credits
   */
  private async checkUserCredits(userId: string, requiredCredits: number): Promise<boolean> {
    try {
      // This would check user's credit balance
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Error checking user credits:', error);
      return false;
    }
  }

  /**
   * Deduct credits from user's account
   */
  private async deductCredits(userId: string, credits: number): Promise<void> {
    try {
      // This would deduct credits from user's account
      console.log(`Deducting ${credits} credits from user ${userId}`);
    } catch (error) {
      console.error('Error deducting credits:', error);
    }
  }

  /**
   * Get specialization icon
   */
  public getSpecializationIcon(specialization: AISpecialization): string {
    const config = this.getSpecialization(specialization);
    return config?.icon || '🤖';
  }

  /**
   * Get specialization name
   */
  public getSpecializationName(specialization: AISpecialization): string {
    const config = this.getSpecialization(specialization);
    return config?.name || 'Unknown';
  }

  /**
   * Check if specialization requires credits
   */
  public requiresCredits(specialization: AISpecialization): boolean {
    return specialization !== 'claude';
  }

  /**
   * Get credit cost for specialization
   */
  public getCreditCost(specialization: AISpecialization): number {
    const config = this.getSpecialization(specialization);
    return config?.baseCredits || 0;
  }

  /**
   * Process multi-mode AI request (all modes simultaneously)
   */
  public async processMultiModeRequest(
    userId: string,
    query: string,
    selectedModes: AISpecialization[],
    options?: {
      imageCount?: number;
      videoDuration?: number;
      musicDuration?: number;
      documentType?: string;
      subjectArea?: string;
    }
  ): Promise<{
    success: boolean;
    results: Array<{
      mode: AISpecialization;
      content: string;
      creditsUsed: number;
      metadata?: any;
    }>;
    totalCreditsUsed: number;
    error?: string;
  }> {
    try {
      // Calculate total credits needed
      const totalCreditsNeeded = selectedModes.reduce((total, mode) => {
        return total + this.getCreditCost(mode);
      }, 0);

      // Check if total exceeds 6 credits max
      if (totalCreditsNeeded > 6) {
        return {
          success: false,
          results: [],
          totalCreditsUsed: 0,
          error: 'Maximum 6 credits allowed for multi-mode requests'
        };
      }

      // Check if user has enough credits
      const hasCredits = await this.checkUserCredits(userId, totalCreditsNeeded);
      if (!hasCredits) {
        return {
          success: false,
          results: [],
          totalCreditsUsed: 0,
          error: 'Insufficient credits for multi-mode request'
        };
      }

      // Process each mode
      const results = await Promise.all(
        selectedModes.map(async (mode) => {
          const result = await this.processRequest({
            userId,
            query,
            specialization: mode,
            options: {
              imageCount: options?.imageCount,
              videoDuration: options?.videoDuration,
              documentType: options?.documentType,
              subjectArea: options?.subjectArea
            }
          });

          return {
            mode,
            content: result.content,
            creditsUsed: result.creditsUsed,
            metadata: result.metadata
          };
        })
      );

      const totalCreditsUsed = results.reduce((total, result) => total + result.creditsUsed, 0);

      return {
        success: true,
        results,
        totalCreditsUsed
      };
    } catch (error) {
      console.error('Error processing multi-mode request:', error);
      return {
        success: false,
        results: [],
        totalCreditsUsed: 0,
        error: error instanceof Error ? error.message : 'Multi-mode processing failed'
      };
    }
  }
}

export default SpecializedAIService;

