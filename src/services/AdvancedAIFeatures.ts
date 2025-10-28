/**
 * Advanced AI Features (previously Professor/Tutor)
 * 
 * These features are now baked into the paid versions:
 * - Reference mode: Quick responses with keyword relevance
 * - Research mode: Deep analysis, document scanning, coding help, mathematics
 * - Create mode: Content generation (images, videos, music)
 */

import ClaudeAIService from './ClaudeAIService';

export interface AdvancedFeatureRequest {
  query: string;
  userId: string;
  feature: 'keyword_relevance' | 'document_scanning' | 'deep_analysis' | 'coding_help' | 'mathematics' | 'homework_assistance';
  context?: string;
}

export interface AdvancedFeatureResponse {
  success: boolean;
  content: string;
  tokensUsed: number;
  metadata?: {
    keywords?: string[];
    confidence?: number;
    documentAnalysis?: any;
    codeSuggestions?: string[];
    mathSteps?: string[];
  };
  error?: string;
}

class AdvancedAIFeatures {
  private static instance: AdvancedAIFeatures;
  private claudeService = ClaudeAIService.getInstance();

  private constructor() {}

  public static getInstance(): AdvancedAIFeatures {
    if (!AdvancedAIFeatures.instance) {
      AdvancedAIFeatures.instance = new AdvancedAIFeatures();
    }
    return AdvancedAIFeatures.instance;
  }

  /**
   * Keyword Relevance Analysis (from old Tutor mode)
   */
  public extractKeywords(query: string): string[] {
    const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    const words = query.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && !commonWords.includes(word));
    
    return Array.from(new Set(words)).slice(0, 10);
  }

  /**
   * Document Scanning and Analysis (from old Tutor mode)
   */
  public async scanDocument(text: string, documentType?: string): Promise<{
    keywords: string[];
    topics: string[];
    summary: string;
    structure: any;
  }> {
    // Extract structure, keywords, topics, and summary
    const keywords = this.extractKeywords(text);
    const topics = this.extractTopics(text);
    const summary = await this.generateSummary(text, documentType);
    const structure = this.analyzeDocumentStructure(text, documentType);

    return {
      keywords,
      topics,
      summary,
      structure
    };
  }

  /**
   * Deep Analysis (from old Professor mode)
   */
  public buildAnalysisPrompt(query: string, context?: string): string {
    let prompt = `You are an expert AI assistant with deep analytical capabilities. `;
    
    if (context) {
      prompt += `Context: ${context}\n\n`;
    }

    prompt += `Task: Provide comprehensive analysis with detailed explanations, supporting evidence, and actionable insights.\n\n`;
    prompt += `Query: ${query}\n\n`;
    prompt += `Please provide:\n1. Key findings\n2. Detailed explanation\n3. Supporting evidence\n4. Implications\n5. Recommendations`;

    return prompt;
  }

  /**
   * Coding Help (from old Professor mode)
   */
  public buildCodingPrompt(query: string, language?: string): string {
    const lang = language || this.detectLanguage(query);
    
    let prompt = `You are an expert ${lang} developer. Provide clear, concise, and well-documented code solutions.\n\n`;
    prompt += `User request: ${query}\n\n`;
    prompt += `Please provide:\n1. Solution approach\n2. Complete code with comments\n3. Explanation of key parts\n4. Best practices\n5. Potential improvements`;

    return prompt;
  }

  /**
   * Mathematics (from old Professor mode)
   */
  public buildMathPrompt(query: string, type?: string): string {
    let prompt = `You are an expert mathematician. Solve problems step-by-step with clear explanations.\n\n`;
    prompt += `Problem: ${query}\n\n`;
    prompt += `Please provide:\n1. Problem understanding\n2. Step-by-step solution\n3. Final answer\n4. Verification\n5. Alternative approaches`;

    return prompt;
  }

  /**
   * Homework Assistance (from old Professor mode)
   */
  public buildHomeworkPrompt(query: string, subject?: string, grade?: string): string {
    let prompt = `You are an expert tutor helping with homework. Provide educational guidance that helps students learn.\n\n`;
    
    if (subject) prompt += `Subject: ${subject}\n`;
    if (grade) prompt += `Grade level: ${grade}\n`;
    
    prompt += `\nQuestion: ${query}\n\n`;
    prompt += `Please provide:\n1. Understanding the question\n2. Step-by-step guidance\n3. Explanation of concepts\n4. Practice suggestions`;

    return prompt;
  }

  /**
   * Process feature request
   */
  public async processFeatureRequest(request: AdvancedFeatureRequest): Promise<AdvancedFeatureResponse> {
    try {
      let prompt = '';

      switch (request.feature) {
        case 'keyword_relevance':
          const keywords = this.extractKeywords(request.query);
          prompt = `Analyze the following query and identify the most relevant keywords: ${request.query}\n\nKeywords found: ${keywords.join(', ')}\n\nProvide a focused response based on these keywords.`;
          break;

        case 'document_scanning':
          const docAnalysis = await this.scanDocument(request.query, request.context);
          prompt = `Document Analysis:\nKeywords: ${docAnalysis.keywords.join(', ')}\nTopics: ${docAnalysis.topics.join(', ')}\n\n${docAnalysis.summary}`;
          break;

        case 'deep_analysis':
          prompt = this.buildAnalysisPrompt(request.query, request.context);
          break;

        case 'coding_help':
          prompt = this.buildCodingPrompt(request.query, request.context);
          break;

        case 'mathematics':
          prompt = this.buildMathPrompt(request.query);
          break;

        case 'homework_assistance':
          prompt = this.buildHomeworkPrompt(request.query, request.context);
          break;

        default:
          prompt = request.query;
      }

      // Process with Claude
      const response = await this.claudeService.processQuery({
        message: prompt,
        userId: request.userId,
        context: request.context
      });

      if (!response) {
        return {
          success: false,
          content: '',
          tokensUsed: 0,
          error: 'Failed to get AI response'
        };
      }

      return {
        success: true,
        content: response.content,
        tokensUsed: this.calculateTokens(response.usage),
        metadata: {
          confidence: 0.9
        }
      };
    } catch (error) {
      console.error('Feature processing error:', error);
      return {
        success: false,
        content: '',
        tokensUsed: 0,
        error: error instanceof Error ? error.message : 'Processing failed'
      };
    }
  }

  /**
   * Extract topics from text
   */
  private extractTopics(text: string): string[] {
    // Simple topic extraction
    const sentences = text.split(/[.!?]+/);
    const topics: string[] = [];
    
    sentences.forEach(sentence => {
      const keywords = this.extractKeywords(sentence);
      if (keywords.length >= 2) {
        topics.push(keywords.slice(0, 2).join(' '));
      }
    });

    return Array.from(new Set(topics)).slice(0, 5);
  }

  /**
   * Generate summary
   */
  private async generateSummary(text: string, documentType?: string): Promise<string> {
    // In a real implementation, this would call Claude for summary
    return text.substring(0, 200) + '...';
  }

  /**
   * Analyze document structure
   */
  private analyzeDocumentStructure(text: string, documentType?: string): any {
    return {
      totalWords: text.split(/\s+/).length,
      paragraphs: text.split(/\n\n/).length,
      sentences: text.split(/[.!?]+/).length,
      estimatedReadingTime: Math.ceil(text.split(/\s+/).length / 200)
    };
  }

  /**
   * Detect programming language
   */
  private detectLanguage(query: string): string {
    const indicators = {
      javascript: ['function', 'const', 'let', '=>', 'react', 'node'],
      python: ['def', 'import', 'class', '__init__', 'pandas', 'numpy'],
      java: ['public', 'class', 'static', 'void', 'main'],
      typescript: ['interface', 'type', 'extends', 'implements'],
      csharp: ['public', 'class', 'void', 'using'],
      go: ['func', 'package', 'import', 'defer'],
      rust: ['fn', 'let mut', 'match', 'impl'],
      cpp: ['#include', 'int main', 'cout', 'cin']
    };

    for (const [lang, keywords] of Object.entries(indicators)) {
      if (keywords.some(k => query.toLowerCase().includes(k))) {
        return lang;
      }
    }

    return 'general';
  }

  /**
   * Calculate tokens from usage
   */
  private calculateTokens(usage: any): number {
    if (!usage) return 0.001;
    
    const totalTokens = usage.totalTokens || 0;
    // Rough calculation: ~750 tokens per $0.001
    return Math.ceil((totalTokens / 750) * 1000) / 1000;
  }
}

export default AdvancedAIFeatures;

