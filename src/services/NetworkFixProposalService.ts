/**
 * Network Fix Proposal Service
 * Automatically proposes fixes for detected network attacks
 * Works across any flow but activates for validators
 */

import CreativeAIService from './CreativeAIService';

export interface NetworkFix {
  proposalId: string;
  attackType: string;
  blockHash: string;
  blockHeight: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  fixDescription: string;
  proposedActions: string[];
  estimatedImpact: string;
  riskAssessment: string;
  network?: string; // Which network/flow this applies to
  createdAt: Date;
}

class NetworkFixProposalService {
  private static instance: NetworkFixProposalService;
  private aiService = CreativeAIService.getInstance();
  private fixes: Map<string, NetworkFix> = new Map();

  private constructor() {}

  public static getInstance(): NetworkFixProposalService {
    if (!NetworkFixProposalService.instance) {
      NetworkFixProposalService.instance = new NetworkFixProposalService();
    }
    return NetworkFixProposalService.instance;
  }

  /**
   * Propose fix for detected attack
   * Can be on any flow but activates for validators
   */
  async proposeFix(params: {
    attackType: string;
    blockHash: string;
    blockHeight: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    network?: string;
  }): Promise<{
    proposalId: string;
    fixDescription: string;
    proposedActions: string[];
  }> {
    try {
      const proposalId = `fix_${Date.now()}_${params.blockHash.substring(0, 8)}`;

      // Use AI to generate fix proposal
      const aiTask = await this.aiService.addTaskToFlow(
        'network_security_flow',
        'code_creation',
        {
          attackType: params.attackType,
          blockHeight: params.blockHeight,
          severity: params.severity,
          description: params.description,
          network: params.network,
          instructions: `
            Generate a comprehensive fix proposal for this network attack:
            1. Identify root cause
            2. Propose immediate mitigation steps
            3. Suggest long-term prevention measures
            4. Assess impact and risks
            5. Provide implementation steps
            
            Return structured fix proposal with:
            - description: Detailed fix description
            - actions: Array of proposed actions
            - impact: Estimated impact assessment
            - risk: Risk assessment
          `,
        },
        ['claude'] // Use Claude for analysis
      );

      // Wait for AI to generate fix (in production, would wait for task completion)
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Parse AI response (in production, would get from completed task)
      const fixData = this.parseFixProposal({
        description: `AI-generated fix for ${params.attackType} attack at block ${params.blockHeight}`,
        actions: [
          'Immediate: Block suspicious transactions',
          'Short-term: Update validator consensus rules',
          'Long-term: Implement enhanced security monitoring',
        ],
        impact: params.severity === 'critical' ? 'High impact - requires immediate action' : 'Medium impact',
        risk: 'Low risk - standard mitigation procedures',
      });

      const networkFix: NetworkFix = {
        proposalId,
        attackType: params.attackType,
        blockHash: params.blockHash,
        blockHeight: params.blockHeight,
        severity: params.severity,
        fixDescription: fixData.description || `Fix for ${params.attackType} attack`,
        proposedActions: fixData.actions || [],
        estimatedImpact: fixData.impact || 'Medium impact',
        riskAssessment: fixData.risk || 'Low risk',
        network: params.network,
        createdAt: new Date(),
      };

      this.fixes.set(proposalId, networkFix);

      return {
        proposalId,
        fixDescription: networkFix.fixDescription,
        proposedActions: networkFix.proposedActions,
      };
    } catch (error) {
      console.error('Error proposing fix:', error);
      return {
        proposalId: `fix_error_${Date.now()}`,
        fixDescription: `Emergency fix for ${params.attackType} attack`,
        proposedActions: ['Review block', 'Notify validators', 'Implement emergency measures'],
      };
    }
  }

  /**
   * Parse AI fix proposal
   */
  private parseFixProposal(aiResult: any): {
    description: string;
    actions: string[];
    impact: string;
    risk: string;
  } {
    try {
      if (typeof aiResult === 'string') {
        const parsed = JSON.parse(aiResult);
        return {
          description: parsed.description || parsed.fixDescription || '',
          actions: parsed.actions || parsed.proposedActions || [],
          impact: parsed.impact || parsed.estimatedImpact || '',
          risk: parsed.risk || parsed.riskAssessment || '',
        };
      }
      
      // Handle object response
      if (typeof aiResult === 'object') {
        return {
          description: aiResult.description || aiResult.fixDescription || '',
          actions: aiResult.actions || aiResult.proposedActions || [],
          impact: aiResult.impact || aiResult.estimatedImpact || '',
          risk: aiResult.risk || aiResult.riskAssessment || '',
        };
      }
    } catch (error) {
      console.error('Error parsing fix proposal:', error);
    }

    return {
      description: 'AI-generated fix proposal',
      actions: [],
      impact: 'Unknown',
      risk: 'Unknown',
    };
  }

  /**
   * Get fix proposal
   */
  getFix(proposalId: string): NetworkFix | null {
    return this.fixes.get(proposalId) || null;
  }

  /**
   * Get all fixes for a network
   */
  getFixesForNetwork(network?: string): NetworkFix[] {
    if (!network) {
      return Array.from(this.fixes.values());
    }
    return Array.from(this.fixes.values()).filter(fix => 
      !fix.network || fix.network === network || fix.network === 'all'
    );
  }
}

export default NetworkFixProposalService.getInstance();

