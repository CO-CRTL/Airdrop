export interface GeminiFlashRequest {
  message: string;
  imageUri?: string;
  context?: string;
  type?: 'reveal' | 'reference';
}

export interface GeminiFlashResponse {
  success: boolean;
  content: string;
  error?: string;
  creditsUsed: number;
  tokensUsed?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

class GeminiFlashService {
  private static instance: GeminiFlashService;
  private readonly apiKey: string;
  // Using latest Gemini API - always up to date via API
  private readonly baseUrl: string = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';
  
  private constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Gemini API key not found. Free tier will be disabled.');
    }
  }

  public static getInstance(): GeminiFlashService {
    if (!GeminiFlashService.instance) {
      GeminiFlashService.instance = new GeminiFlashService();
    }
    return GeminiFlashService.instance;
  }

  /**
   * Generate free response with Gemini Flash
   */
  public async generateResponse(request: GeminiFlashRequest): Promise<GeminiFlashResponse> {
    if (!this.apiKey) {
      return {
        success: false,
        content: '',
        error: 'Gemini API key not configured',
        creditsUsed: 0
      };
    }

    try {
      const systemInstructions = this.getSystemInstructions(request.type);
      
      const body: any = {
        contents: [
          {
            parts: [
              { text: `${systemInstructions}\n\nUser: ${request.message}` }
            ]
          }
        ]
      };

      // Add image if provided
      if (request.imageUri) {
        const imageData = await this.loadImageData(request.imageUri);
        body.contents[0].parts.push({ 
          inline_data: {
            mime_type: 'image/jpeg',
            data: imageData
          }
        });
      }

      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const text = data.candidates[0].content.parts[0].text;
      const tokens = data.usageMetadata || {};

      return {
        success: true,
        content: text,
        creditsUsed: 0, // FREE
        tokensUsed: {
          inputTokens: tokens.promptTokenCount || 0,
          outputTokens: tokens.candidatesTokenCount || 0,
          totalTokens: tokens.totalTokenCount || 0
        }
      };
    } catch (error) {
      console.error('Error generating Gemini response:', error);
      return {
        success: false,
        content: '',
        error: error instanceof Error ? error.message : 'Failed to generate response',
        creditsUsed: 0
      };
    }
  }

  /**
   * Get system instructions based on response type
   */
  private getSystemInstructions(type?: string): string {
    const baseInstructions = `You are a helpful AI assistant powered by Gemini Flash. Be concise, accurate, and helpful.`;

    if (type === 'reveal') {
      return `${baseInstructions} Provide quick, instant responses with key points and cross-references. Be brief but informative.`;
    }

    if (type === 'reference') {
      return `${baseInstructions} Provide in-depth, comprehensive responses with detailed analysis and cross-platform insights.`;
    }

    return baseInstructions;
  }

  /**
   * Load image data from URI
   */
  private async loadImageData(uri: string): Promise<string> {
    // This would load and convert image to base64
    // For now, return placeholder
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      throw new Error('Failed to load image');
    }
  }

  /**
   * Check if service is available
   */
  public isAvailable(): boolean {
    return !!this.apiKey;
  }

  /**
   * Detect if query needs image processing
   */
  public needsImageProcessing(query: string): boolean {
    const imageKeywords = [
      'analyze this image', 'what is in this picture', 'describe this image',
      'explain this photo', 'what does this image show', 'identify this'
    ];
    
    const lowerQuery = query.toLowerCase();
    return imageKeywords.some(keyword => lowerQuery.includes(keyword));
  }

  /**
   * Detect response type from query
   */
  public detectResponseType(query: string, hasActiveTab?: boolean): 'reveal' | 'reference' {
    // Reveal keywords (quick, instant, cross-reference)
    const revealKeywords = [
      'summarize', 'summarise', 'quick', 'brief', 'key points',
      'highlight', 'explain this', 'what is this about', 'cross-reference'
    ];

    // Reference keywords (deep, comprehensive, research)
    const referenceKeywords = [
      'analyze', 'research', 'in-depth', 'detailed', 'comprehensive',
      'compare', 'contrast', 'explain thoroughly', 'deep dive'
    ];

    const lowerQuery = query.toLowerCase();
    
    if (hasActiveTab && revealKeywords.some(k => lowerQuery.includes(k))) {
      return 'reveal';
    }

    if (referenceKeywords.some(k => lowerQuery.includes(k))) {
      return 'reference';
    }

    // Default based on query length
    return query.length < 100 && !lowerQuery.includes('research') ? 'reveal' : 'reference';
  }
}

export default GeminiFlashService;

