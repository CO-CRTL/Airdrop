export interface CursorAIFeature {
  id: string;
  name: string;
  description: string;
  icon: string;
  isEnabled: boolean;
  requiresClaudePlus: boolean;
  creditsRequired: number;
  category: 'coding' | 'debugging' | 'refactoring' | 'documentation' | 'testing';
}

export interface CursorAISettings {
  isEnabled: boolean;
  autoComplete: boolean;
  codeGeneration: boolean;
  debugging: boolean;
  refactoring: boolean;
  documentation: boolean;
  testing: boolean;
  theme: 'cursor-dark' | 'cursor-light' | 'auto';
  fontSize: number;
  tabSize: number;
  language: string;
  maxTokens: number;
  temperature: number;
}

export interface CursorAICodeRequest {
  prompt: string;
  language: string;
  context?: string;
  maxTokens?: number;
  temperature?: number;
  includeComments?: boolean;
  includeTests?: boolean;
  style?: 'minimal' | 'verbose' | 'professional';
}

export interface CursorAICodeResponse {
  code: string;
  explanation: string;
  suggestions: string[];
  tests?: string;
  documentation?: string;
  creditsUsed: number;
  processingTime: number;
}

export interface CursorAIUsage {
  totalRequests: number;
  totalCreditsUsed: number;
  monthlyRequests: number;
  monthlyCreditsUsed: number;
  averageResponseTime: number;
  favoriteLanguages: Array<{ language: string; count: number }>;
  mostUsedFeatures: Array<{ feature: string; count: number }>;
}

class CursorAIService {
  private static instance: CursorAIService;
  private readonly CURSOR_API_URL = 'https://api.cursor.sh/v1'; // Placeholder URL
  private readonly CURSOR_DESKTOP_URL = 'https://cursor.sh';
  private readonly MOBILE_LIMITATIONS = {
    maxTokens: 2000,
    maxFileSize: 100000, // 100KB
    maxRequestsPerDay: 50
  };

  private constructor() {}

  public static getInstance(): CursorAIService {
    if (!CursorAIService.instance) {
      CursorAIService.instance = new CursorAIService();
    }
    return CursorAIService.instance;
  }

  /**
   * Get available Cursor AI features
   */
  public getAvailableFeatures(): CursorAIFeature[] {
    return [
      {
        id: 'code_completion',
        name: 'Code Completion',
        description: 'Intelligent code suggestions and auto-completion',
        icon: 'code-slash',
        isEnabled: true,
        requiresClaudePlus: true,
        creditsRequired: 1,
        category: 'coding'
      },
      {
        id: 'code_generation',
        name: 'Code Generation',
        description: 'Generate code from natural language descriptions',
        icon: 'create',
        isEnabled: true,
        requiresClaudePlus: true,
        creditsRequired: 2,
        category: 'coding'
      },
      {
        id: 'debugging',
        name: 'Debug Assistant',
        description: 'Help identify and fix bugs in your code',
        icon: 'bug',
        isEnabled: true,
        requiresClaudePlus: true,
        creditsRequired: 3,
        category: 'debugging'
      },
      {
        id: 'refactoring',
        name: 'Code Refactoring',
        description: 'Improve code structure and readability',
        icon: 'refresh',
        isEnabled: true,
        requiresClaudePlus: true,
        creditsRequired: 2,
        category: 'refactoring'
      },
      {
        id: 'documentation',
        name: 'Documentation',
        description: 'Generate comprehensive code documentation',
        icon: 'document-text',
        isEnabled: true,
        requiresClaudePlus: true,
        creditsRequired: 1,
        category: 'documentation'
      },
      {
        id: 'testing',
        name: 'Test Generation',
        description: 'Generate unit tests and test cases',
        icon: 'flask',
        isEnabled: true,
        requiresClaudePlus: true,
        creditsRequired: 2,
        category: 'testing'
      }
    ];
  }

  /**
   * Get default Cursor AI settings
   */
  public getDefaultSettings(): CursorAISettings {
    return {
      isEnabled: false,
      autoComplete: true,
      codeGeneration: true,
      debugging: true,
      refactoring: true,
      documentation: true,
      testing: true,
      theme: 'auto',
      fontSize: 14,
      tabSize: 2,
      language: 'typescript',
      maxTokens: this.MOBILE_LIMITATIONS.maxTokens,
      temperature: 0.7
    };
  }

  /**
   * Generate code using Cursor AI
   */
  public async generateCode(request: CursorAICodeRequest): Promise<CursorAICodeResponse> {
    try {
      // Simulate API call to Cursor AI
      const startTime = Date.now();
      
      // Mock response for demonstration
      const mockCode = this.generateMockCode(request);
      const processingTime = Date.now() - startTime;

      return {
        code: mockCode,
        explanation: `Generated ${request.language} code based on your prompt: "${request.prompt}"`,
        suggestions: [
          'Consider adding error handling',
          'You might want to add input validation',
          'Consider using TypeScript for better type safety'
        ],
        tests: request.includeTests ? this.generateMockTests(request.language) : undefined,
        documentation: request.includeComments ? this.generateMockDocumentation() : undefined,
        creditsUsed: this.calculateCreditsUsed(request),
        processingTime
      };
    } catch (error) {
      console.error('Error generating code with Cursor AI:', error);
      throw new Error('Failed to generate code');
    }
  }

  /**
   * Get Cursor AI usage statistics
   */
  public async getUsageStats(userId: string): Promise<CursorAIUsage> {
    try {
      // Mock usage data - in real implementation, this would fetch from database
      return {
        totalRequests: 156,
        totalCreditsUsed: 423,
        monthlyRequests: 45,
        monthlyCreditsUsed: 128,
        averageResponseTime: 1.2,
        favoriteLanguages: [
          { language: 'TypeScript', count: 45 },
          { language: 'JavaScript', count: 32 },
          { language: 'Python', count: 28 },
          { language: 'React', count: 25 }
        ],
        mostUsedFeatures: [
          { feature: 'Code Generation', count: 67 },
          { feature: 'Code Completion', count: 45 },
          { feature: 'Debugging', count: 23 },
          { feature: 'Refactoring', count: 21 }
        ]
      };
    } catch (error) {
      console.error('Error getting usage stats:', error);
      return {
        totalRequests: 0,
        totalCreditsUsed: 0,
        monthlyRequests: 0,
        monthlyCreditsUsed: 0,
        averageResponseTime: 0,
        favoriteLanguages: [],
        mostUsedFeatures: []
      };
    }
  }

  /**
   * Check if user has Claude+ subscription (required for Cursor AI)
   */
  public async checkClaudePlusStatus(userId: string): Promise<boolean> {
    try {
      // In real implementation, check user's subscription status
      // For now, return true for demonstration
      return true;
    } catch (error) {
      console.error('Error checking Claude+ status:', error);
      return false;
    }
  }

  /**
   * Get mobile limitations warning
   */
  public getMobileLimitations(): string[] {
    return [
      'Limited to 2000 tokens per request (desktop: unlimited)',
      'Maximum file size: 100KB (desktop: unlimited)',
      '50 requests per day (desktop: unlimited)',
      'No file system access (desktop: full access)',
      'Simplified interface (desktop: full IDE features)'
    ];
  }

  /**
   * Get desktop upgrade benefits
   */
  public getDesktopBenefits(): string[] {
    return [
      'Unlimited tokens and requests',
      'Full file system access',
      'Real-time collaboration',
      'Advanced debugging tools',
      'Custom extensions and themes',
      'Git integration',
      'Terminal access',
      'Multi-file editing'
    ];
  }

  /**
   * Generate mock code for demonstration
   */
  private generateMockCode(request: CursorAICodeRequest): string {
    const { language, prompt, includeComments } = request;
    
    let code = '';
    
    if (language.toLowerCase().includes('typescript') || language.toLowerCase().includes('javascript')) {
      code = `// ${prompt}\n`;
      if (includeComments) {
        code += `/**\n * Generated function based on: "${prompt}"\n */\n`;
      }
      code += `function ${this.generateFunctionName(prompt)}() {\n`;
      code += `  // Implementation here\n`;
      code += `  return "Hello, World!";\n`;
      code += `}\n\n`;
      code += `export default ${this.generateFunctionName(prompt)};`;
    } else if (language.toLowerCase().includes('python')) {
      code = `# ${prompt}\n`;
      if (includeComments) {
        code += `\"\"\"\nGenerated function based on: "${prompt}"\n\"\"\"\n`;
      }
      code += `def ${this.generateFunctionName(prompt)}():\n`;
      code += `    # Implementation here\n`;
      code += `    return "Hello, World!"\n\n`;
      code += `if __name__ == "__main__":\n`;
      code += `    print(${this.generateFunctionName(prompt)}())`;
    } else {
      code = `// ${prompt}\n`;
      code += `// Generated code for ${language}\n`;
      code += `// Implementation would go here`;
    }
    
    return code;
  }

  /**
   * Generate mock tests
   */
  private generateMockTests(language: string): string {
    if (language.toLowerCase().includes('typescript') || language.toLowerCase().includes('javascript')) {
      return `import { describe, it, expect } from 'vitest';\n\ndescribe('Generated Function', () => {\n  it('should return expected result', () => {\n    expect(true).toBe(true);\n  });\n});`;
    } else if (language.toLowerCase().includes('python')) {
      return `import unittest\n\nclass TestGeneratedFunction(unittest.TestCase):\n    def test_basic_functionality(self):\n        self.assertTrue(True)\n\nif __name__ == '__main__':\n    unittest.main()`;
    }
    return `// Test cases would be generated here`;
  }

  /**
   * Generate mock documentation
   */
  private generateMockDocumentation(): string {
    return `# Generated Documentation\n\n## Overview\nThis function was generated using Cursor AI.\n\n## Parameters\n- None\n\n## Returns\n- string: A greeting message\n\n## Example\n\`\`\`typescript\nconst result = generatedFunction();\nconsole.log(result); // "Hello, World!"\n\`\`\``;
  }

  /**
   * Generate function name from prompt
   */
  private generateFunctionName(prompt: string): string {
    return prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(' ')
      .slice(0, 3)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join('') || 'generatedFunction';
  }

  /**
   * Calculate credits used for request
   */
  private calculateCreditsUsed(request: CursorAICodeRequest): number {
    let credits = 2; // Base cost for code generation
    
    if (request.includeTests) credits += 1;
    if (request.includeComments) credits += 1;
    if (request.maxTokens && request.maxTokens > 1000) credits += 1;
    
    return Math.min(credits, 5); // Cap at 5 credits
  }

  /**
   * Get Cursor desktop app download link
   */
  public getDesktopDownloadLink(): string {
    return this.CURSOR_DESKTOP_URL;
  }

  /**
   * Check if feature is available on mobile
   */
  public isFeatureAvailableOnMobile(featureId: string): boolean {
    const mobileUnavailableFeatures = ['file_system', 'terminal', 'git_integration'];
    return !mobileUnavailableFeatures.includes(featureId);
  }
}

export default CursorAIService;
