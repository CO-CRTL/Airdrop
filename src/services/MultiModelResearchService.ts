/**
 * Multi-Model Research Service
 * 
 * Research depth levels:
 * - Reference: Instant, basic reference
 * - Research: Generate reference line for people to read whilst rest generates (like Brave Leo, Gemini)
 * - Deep Research: Full deep research with multiple models
 * 
 * Multiple AI models run in unison to reach greater output, then finalize answer
 * Tap into benefits of each model's strength
 * Embed pages, context, wallets, anything into each step for higher certainty
 * Refine automatically over time or stay exact
 */

export type ResearchDepth = 'reference' | 'research' | 'deep_research';

export interface ResearchModel {
  id: string;
  name: string;
  provider: string; // 'brave_leo' | 'gemini' | 'claude' | etc.
  isInstant: boolean; // Some models are instant
  strengths: string[]; // What this model is good at
  canGenerateReferenceLine: boolean; // Can generate reference line whilst rest generates
}

export interface ResearchStep {
  id: string;
  stepNumber: number;
  modelId: string;
  modelName: string;
  input: {
    pages?: string[]; // Embedded pages
    context?: any; // Embedded context
    wallets?: string[]; // Embedded wallets
    customData?: any; // Anything embedded
  };
  output?: string;
  referenceLine?: string; // For Research/Deep Research - line for people to read
  certainty: number; // 0-1, higher chance of certainty
  status: 'pending' | 'generating' | 'completed' | 'failed';
  error?: string;
  warning?: string;
  timestamp: string;
  refineAutomatically: boolean; // Refine over time or stay exact
}

export interface MultiModelResearchResult {
  id: string;
  userId: string;
  query: string;
  depth: ResearchDepth;
  models: ResearchModel[];
  steps: ResearchStep[];
  finalAnswer: string;
  certainty: number; // Combined certainty from all steps
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  errors: string[];
  warnings: string[];
}

export interface SignCoSignStep {
  stepId: string;
  requiresSign: boolean; // Sign to initiate
  requiresCoSign: boolean; // Co-sign when triggered
  signTrigger?: 'initiate' | 'triggered'; // When sign is required
  notified: boolean; // User notified
  signed: boolean;
  coSigned: boolean;
  signedAt?: string;
  coSignedAt?: string;
}

class MultiModelResearchService {
  private static instance: MultiModelResearchService;
  private researches: Map<string, MultiModelResearchResult> = new Map();
  private signCoSignSteps: Map<string, SignCoSignStep> = new Map();

  private readonly AVAILABLE_MODELS: ResearchModel[] = [
    {
      id: 'brave_leo',
      name: 'Brave Leo',
      provider: 'brave_leo',
      isInstant: true,
      strengths: ['web_search', 'real_time', 'privacy'],
      canGenerateReferenceLine: true,
    },
    {
      id: 'gemini',
      name: 'Google Gemini',
      provider: 'gemini',
      isInstant: false,
      strengths: ['multimodal', 'reasoning', 'code'],
      canGenerateReferenceLine: true,
    },
    {
      id: 'claude',
      name: 'Anthropic Claude',
      provider: 'anthropic',
      isInstant: false,
      strengths: ['analysis', 'writing', 'safety'],
      canGenerateReferenceLine: false,
    },
    {
      id: 'gpt4',
      name: 'GPT-4',
      provider: 'openai',
      isInstant: false,
      strengths: ['general', 'creativity', 'coding'],
      canGenerateReferenceLine: false,
    },
  ];

  private constructor() {}

  public static getInstance(): MultiModelResearchService {
    if (!MultiModelResearchService.instance) {
      MultiModelResearchService.instance = new MultiModelResearchService();
    }
    return MultiModelResearchService.instance;
  }

  /**
   * Start multi-model research
   */
  async startResearch(
    userId: string,
    query: string,
    depth: ResearchDepth,
    selectedModels?: string[], // User chooses models
    embeddedData?: {
      pages?: string[];
      context?: any;
      wallets?: string[];
      customData?: any;
    },
    refineAutomatically: boolean = true
  ): Promise<MultiModelResearchResult> {
    const researchId = `research_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Select models based on depth and user choice
    let models: ResearchModel[];
    if (selectedModels && selectedModels.length > 0) {
      models = this.AVAILABLE_MODELS.filter(m => selectedModels.includes(m.id));
    } else {
      // Auto-select based on depth
      if (depth === 'reference') {
        models = this.AVAILABLE_MODELS.filter(m => m.isInstant);
      } else if (depth === 'research') {
        models = this.AVAILABLE_MODELS.filter(m => m.canGenerateReferenceLine);
      } else {
        // Deep research: use all models
        models = [...this.AVAILABLE_MODELS];
      }
    }

    // Create steps for each model
    const steps: ResearchStep[] = models.map((model, index) => ({
      id: `step_${researchId}_${index}`,
      stepNumber: index + 1,
      modelId: model.id,
      modelName: model.name,
      input: embeddedData || {},
      status: 'pending',
      certainty: 0,
      timestamp: new Date().toISOString(),
      refineAutomatically,
    }));

    const research: MultiModelResearchResult = {
      id: researchId,
      userId,
      query,
      depth,
      models,
      steps,
      finalAnswer: '',
      certainty: 0,
      status: 'running',
      startedAt: new Date().toISOString(),
      errors: [],
      warnings: [],
    };

    this.researches.set(researchId, research);

    // Start research in background
    this.executeResearch(researchId);

    return research;
  }

  /**
   * Execute research with multiple models in unison
   */
  private async executeResearch(researchId: string): Promise<void> {
    const research = this.researches.get(researchId);
    if (!research) return;

    try {
      // Run all models in parallel
      const stepPromises = research.steps.map(async (step, index) => {
        step.status = 'generating';
        this.researches.set(researchId, research);

        try {
          const model = research.models.find(m => m.id === step.modelId);
          if (!model) {
            throw new Error(`Model ${step.modelId} not found`);
          }

          // For Research/Deep Research, generate reference line first
          if ((research.depth === 'research' || research.depth === 'deep_research') && model.canGenerateReferenceLine) {
            step.referenceLine = await this.generateReferenceLine(model, research.query);
          }

          // Generate full output
          step.output = await this.generateModelOutput(model, research.query, step.input);
          step.certainty = this.calculateCertainty(step, research);
          step.status = 'completed';
        } catch (error) {
          step.status = 'failed';
          step.error = error instanceof Error ? error.message : 'Unknown error';
          research.errors.push(step.error);
        }

        this.researches.set(researchId, research);
      });

      await Promise.all(stepPromises);

      // Finalize answer by combining all model outputs
      research.finalAnswer = await this.finalizeAnswer(research);
      research.certainty = this.calculateCombinedCertainty(research);
      research.status = 'completed';
      research.completedAt = new Date().toISOString();

      this.researches.set(researchId, research);
    } catch (error) {
      research.status = 'failed';
      research.errors.push(error instanceof Error ? error.message : 'Research failed');
      this.researches.set(researchId, research);
    }
  }

  /**
   * Generate reference line (for Research/Deep Research)
   */
  private async generateReferenceLine(model: ResearchModel, query: string): Promise<string> {
    // Simulate reference line generation
    // In production, this would call the actual model API
    return `[${model.name} Reference]: Initial analysis of "${query.substring(0, 50)}..."`;
  }

  /**
   * Generate model output
   */
  private async generateModelOutput(
    model: ResearchModel,
    query: string,
    embeddedData: ResearchStep['input']
  ): Promise<string> {
    // Simulate model output generation
    // In production, this would call the actual model API with embedded data
    const embeddedInfo = [
      embeddedData.pages?.length ? `${embeddedData.pages.length} pages` : '',
      embeddedData.wallets?.length ? `${embeddedData.wallets.length} wallets` : '',
      embeddedData.context ? 'context included' : '',
    ].filter(Boolean).join(', ');

    return `[${model.name} Output]: ${query}\nEmbedded: ${embeddedInfo || 'none'}`;
  }

  /**
   * Calculate certainty for a step
   */
  private calculateCertainty(step: ResearchStep, research: MultiModelResearchResult): number {
    let certainty = 0.5; // Base certainty

    // Increase certainty based on embedded data
    if (step.input.pages && step.input.pages.length > 0) {
      certainty += 0.1;
    }
    if (step.input.wallets && step.input.wallets.length > 0) {
      certainty += 0.1;
    }
    if (step.input.context) {
      certainty += 0.1;
    }
    if (step.input.customData) {
      certainty += 0.1;
    }

    return Math.min(certainty, 1.0);
  }

  /**
   * Calculate combined certainty from all steps
   */
  private calculateCombinedCertainty(research: MultiModelResearchResult): number {
    const completedSteps = research.steps.filter(s => s.status === 'completed');
    if (completedSteps.length === 0) return 0;

    const totalCertainty = completedSteps.reduce((sum, step) => sum + step.certainty, 0);
    return totalCertainty / completedSteps.length;
  }

  /**
   * Finalize answer by combining all model outputs
   */
  private async finalizeAnswer(research: MultiModelResearchResult): Promise<string> {
    const completedSteps = research.steps.filter(s => s.status === 'completed' && s.output);
    
    if (completedSteps.length === 0) {
      return 'No valid outputs from models';
    }

    // Combine outputs, leveraging each model's strengths
    const outputs = completedSteps.map(step => {
      const model = research.models.find(m => m.id === step.modelId);
      return {
        model: model?.name || 'Unknown',
        strengths: model?.strengths || [],
        output: step.output || '',
      };
    });

    // In production, this would use a finalizer model or algorithm
    return `Combined answer from ${outputs.length} models:\n${outputs.map(o => `[${o.model}]: ${o.output}`).join('\n\n')}`;
  }

  /**
   * Configure sign/co-sign for a step
   */
  async configureStepSignCoSign(
    stepId: string,
    requiresSign: boolean,
    requiresCoSign: boolean,
    signTrigger: 'initiate' | 'triggered' = 'initiate'
  ): Promise<SignCoSignStep> {
    const signCoSign: SignCoSignStep = {
      stepId,
      requiresSign,
      requiresCoSign,
      signTrigger,
      notified: false,
      signed: false,
      coSigned: false,
    };

    this.signCoSignSteps.set(stepId, signCoSign);
    return signCoSign;
  }

  /**
   * Sign a step
   */
  async signStep(stepId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const signCoSign = this.signCoSignSteps.get(stepId);
    if (!signCoSign) {
      return { success: false, error: 'Step not found' };
    }

    if (!signCoSign.requiresSign) {
      return { success: false, error: 'Step does not require sign' };
    }

    signCoSign.signed = true;
    signCoSign.signedAt = new Date().toISOString();
    this.signCoSignSteps.set(stepId, signCoSign);

    return { success: true };
  }

  /**
   * Co-sign a step
   */
  async coSignStep(stepId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const signCoSign = this.signCoSignSteps.get(stepId);
    if (!signCoSign) {
      return { success: false, error: 'Step not found' };
    }

    if (!signCoSign.requiresCoSign) {
      return { success: false, error: 'Step does not require co-sign' };
    }

    signCoSign.coSigned = true;
    signCoSign.coSignedAt = new Date().toISOString();
    this.signCoSignSteps.set(stepId, signCoSign);

    return { success: true };
  }

  /**
   * Get research result
   */
  getResearch(researchId: string): MultiModelResearchResult | null {
    return this.researches.get(researchId) || null;
  }

  /**
   * Get all researches for user
   */
  getUserResearches(userId: string): MultiModelResearchResult[] {
    return Array.from(this.researches.values()).filter(r => r.userId === userId);
  }

  /**
   * Get available models
   */
  getAvailableModels(): ResearchModel[] {
    return [...this.AVAILABLE_MODELS];
  }
}

export default MultiModelResearchService.getInstance();


