/**
 * On-Chain Flow Reference Service
 * 
 * Show actions set on-chain, referencing the flow that made it
 */

export interface OnChainAction {
  id: string;
  userId: string;
  walletAddress: string;
  actionType: string;
  flowId: string; // Reference to flow that made it
  flowName: string;
  txHash: string;
  policyId?: string; // Cardano policy ID
  metadata: {
    timestamp: string;
    actionDescription: string;
    flowSteps: string[]; // Steps in flow that led to this action
    certainty: number;
  };
  status: 'pending' | 'confirmed' | 'failed';
  confirmedAt?: string;
}

export interface FlowReference {
  flowId: string;
  flowName: string;
  actions: OnChainAction[];
  totalActions: number;
  confirmedActions: number;
  failedActions: number;
}

class OnChainFlowReferenceService {
  private static instance: OnChainFlowReferenceService;
  private actions: Map<string, OnChainAction> = new Map(); // actionId -> OnChainAction
  private flowReferences: Map<string, FlowReference> = new Map(); // flowId -> FlowReference

  private constructor() {}

  public static getInstance(): OnChainFlowReferenceService {
    if (!OnChainFlowReferenceService.instance) {
      OnChainFlowReferenceService.instance = new OnChainFlowReferenceService();
    }
    return OnChainFlowReferenceService.instance;
  }

  /**
   * Record on-chain action with flow reference
   */
  async recordOnChainAction(
    userId: string,
    walletAddress: string,
    actionType: string,
    flowId: string,
    flowName: string,
    txHash: string,
    flowSteps: string[],
    policyId?: string
  ): Promise<OnChainAction> {
    const actionId = `action_${txHash}_${Date.now()}`;

    const action: OnChainAction = {
      id: actionId,
      userId,
      walletAddress,
      actionType,
      flowId,
      flowName,
      txHash,
      policyId,
      metadata: {
        timestamp: new Date().toISOString(),
        actionDescription: `${actionType} action from flow ${flowName}`,
        flowSteps,
        certainty: 0.8, // Default certainty
      },
      status: 'pending',
    };

    this.actions.set(actionId, action);

    // Update flow reference
    let flowRef = this.flowReferences.get(flowId);
    if (!flowRef) {
      flowRef = {
        flowId,
        flowName,
        actions: [],
        totalActions: 0,
        confirmedActions: 0,
        failedActions: 0,
      };
      this.flowReferences.set(flowId, flowRef);
    }

    flowRef.actions.push(action);
    flowRef.totalActions++;
    this.flowReferences.set(flowId, flowRef);

    return action;
  }

  /**
   * Update action status
   */
  async updateActionStatus(
    actionId: string,
    status: OnChainAction['status']
  ): Promise<OnChainAction | null> {
    const action = this.actions.get(actionId);
    if (!action) {
      return null;
    }

    action.status = status;
    if (status === 'confirmed') {
      action.confirmedAt = new Date().toISOString();
    }

    this.actions.set(actionId, action);

    // Update flow reference
    const flowRef = this.flowReferences.get(action.flowId);
    if (flowRef) {
      if (status === 'confirmed') {
        flowRef.confirmedActions++;
      } else if (status === 'failed') {
        flowRef.failedActions++;
      }
      this.flowReferences.set(action.flowId, flowRef);
    }

    return action;
  }

  /**
   * Get actions for flow
   */
  getFlowActions(flowId: string): OnChainAction[] {
    const flowRef = this.flowReferences.get(flowId);
    return flowRef?.actions || [];
  }

  /**
   * Get flow reference
   */
  getFlowReference(flowId: string): FlowReference | null {
    return this.flowReferences.get(flowId) || null;
  }

  /**
   * Get all actions for user
   */
  getUserActions(userId: string): OnChainAction[] {
    return Array.from(this.actions.values()).filter(a => a.userId === userId);
  }

  /**
   * Get action by transaction hash
   */
  getActionByTxHash(txHash: string): OnChainAction | null {
    return Array.from(this.actions.values()).find(a => a.txHash === txHash) || null;
  }
}

export default OnChainFlowReferenceService.getInstance();


