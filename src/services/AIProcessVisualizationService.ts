/**
 * AI Process Visualization Service
 * 
 * Creative screen allows people to visualize what AI is doing through:
 * - Flowchart
 * - 3D model
 * 
 * Diagnose where errors (Failed to execute) and warnings (Payments, user-set warnings) occurred
 */

export interface AIProcessNode {
  id: string;
  type: 'start' | 'process' | 'decision' | 'model' | 'action' | 'end' | 'error' | 'warning';
  label: string;
  position: { x: number; y: number; z?: number }; // 2D for flowchart, 3D for 3D model
  status: 'pending' | 'running' | 'completed' | 'failed' | 'warning';
  data: {
    modelId?: string;
    actionType?: string;
    input?: any;
    output?: any;
    error?: string;
    warning?: string;
    timestamp: string;
  };
  connections: string[]; // IDs of connected nodes
}

export interface AIProcessFlow {
  id: string;
  userId: string;
  name: string;
  nodes: AIProcessNode[];
  visualizationType: 'flowchart' | '3d_model';
  startedAt: string;
  completedAt?: string;
  status: 'running' | 'completed' | 'failed';
  errors: Array<{ nodeId: string; error: string; timestamp: string }>;
  warnings: Array<{ nodeId: string; warning: string; timestamp: string; userSet: boolean }>;
}

export interface VisualizationConfig {
  type: 'flowchart' | '3d_model';
  showErrors: boolean;
  showWarnings: boolean;
  highlightFailed: boolean;
  highlightWarnings: boolean;
  animationSpeed: 'slow' | 'normal' | 'fast';
}

class AIProcessVisualizationService {
  private static instance: AIProcessVisualizationService;
  private flows: Map<string, AIProcessFlow> = new Map();
  private userWarningSettings: Map<string, string[]> = new Map(); // userId -> warning types

  private constructor() {}

  public static getInstance(): AIProcessVisualizationService {
    if (!AIProcessVisualizationService.instance) {
      AIProcessVisualizationService.instance = new AIProcessVisualizationService();
    }
    return AIProcessVisualizationService.instance;
  }

  /**
   * Create AI process flow
   */
  async createFlow(
    userId: string,
    name: string,
    visualizationType: 'flowchart' | '3d_model' = 'flowchart'
  ): Promise<AIProcessFlow> {
    const flowId = `flow_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const flow: AIProcessFlow = {
      id: flowId,
      userId,
      name,
      nodes: [],
      visualizationType,
      startedAt: new Date().toISOString(),
      status: 'running',
      errors: [],
      warnings: [],
    };

    this.flows.set(flowId, flow);
    return flow;
  }

  /**
   * Add node to flow
   */
  async addNode(
    flowId: string,
    node: Omit<AIProcessNode, 'id' | 'data' | 'connections'>
  ): Promise<AIProcessNode> {
    const flow = this.flows.get(flowId);
    if (!flow) {
      throw new Error('Flow not found');
    }

    const nodeId = `node_${flowId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullNode: AIProcessNode = {
      ...node,
      id: nodeId,
      data: {
        timestamp: new Date().toISOString(),
      },
      connections: [],
    };

    flow.nodes.push(fullNode);
    this.flows.set(flowId, flow);

    return fullNode;
  }

  /**
   * Connect nodes
   */
  async connectNodes(flowId: string, fromNodeId: string, toNodeId: string): Promise<void> {
    const flow = this.flows.get(flowId);
    if (!flow) {
      throw new Error('Flow not found');
    }

    const fromNode = flow.nodes.find(n => n.id === fromNodeId);
    const toNode = flow.nodes.find(n => n.id === toNodeId);

    if (!fromNode || !toNode) {
      throw new Error('Node not found');
    }

    if (!fromNode.connections.includes(toNodeId)) {
      fromNode.connections.push(toNodeId);
    }

    this.flows.set(flowId, flow);
  }

  /**
   * Update node status
   */
  async updateNodeStatus(
    flowId: string,
    nodeId: string,
    status: AIProcessNode['status'],
    data?: Partial<AIProcessNode['data']>
  ): Promise<void> {
    const flow = this.flows.get(flowId);
    if (!flow) {
      throw new Error('Flow not found');
    }

    const node = flow.nodes.find(n => n.id === nodeId);
    if (!node) {
      throw new Error('Node not found');
    }

    node.status = status;
    if (data) {
      node.data = { ...node.data, ...data };
    }

    // Handle errors
    if (status === 'failed' && data?.error) {
      flow.errors.push({
        nodeId,
        error: data.error,
        timestamp: new Date().toISOString(),
      });
      node.type = 'error';
    }

    // Handle warnings
    if (status === 'warning' && data?.warning) {
      const userWarnings = this.userWarningSettings.get(flow.userId) || [];
      const isUserSet = userWarnings.includes(data.warning);
      
      flow.warnings.push({
        nodeId,
        warning: data.warning,
        timestamp: new Date().toISOString(),
        userSet: isUserSet,
      });
      node.type = 'warning';
    }

    this.flows.set(flowId, flow);
  }

  /**
   * Set user warning settings (e.g., Payments)
   */
  async setUserWarningSettings(userId: string, warningTypes: string[]): Promise<void> {
    this.userWarningSettings.set(userId, warningTypes);
  }

  /**
   * Get user warning settings
   */
  getUserWarningSettings(userId: string): string[] {
    return this.userWarningSettings.get(userId) || [];
  }

  /**
   * Get flow for visualization
   */
  getFlow(flowId: string): AIProcessFlow | null {
    return this.flows.get(flowId) || null;
  }

  /**
   * Get all flows for user
   */
  getUserFlows(userId: string): AIProcessFlow[] {
    return Array.from(this.flows.values()).filter(f => f.userId === userId);
  }

  /**
   * Complete flow
   */
  async completeFlow(flowId: string, status: 'completed' | 'failed' = 'completed'): Promise<void> {
    const flow = this.flows.get(flowId);
    if (!flow) {
      throw new Error('Flow not found');
    }

    flow.status = status;
    flow.completedAt = new Date().toISOString();
    this.flows.set(flowId, flow);
  }

  /**
   * Get visualization data for Creative screen
   */
  getVisualizationData(flowId: string, config: VisualizationConfig): {
    nodes: AIProcessNode[];
    connections: Array<{ from: string; to: string }>;
    errors: AIProcessFlow['errors'];
    warnings: AIProcessFlow['warnings'];
  } {
    const flow = this.flows.get(flowId);
    if (!flow) {
      return { nodes: [], connections: [], errors: [], warnings: [] };
    }

    const nodes = config.showErrors && config.showWarnings
      ? flow.nodes
      : flow.nodes.filter(n => {
          if (!config.showErrors && n.type === 'error') return false;
          if (!config.showWarnings && n.type === 'warning') return false;
          return true;
        });

    const connections = flow.nodes.flatMap(node =>
      node.connections.map(toId => ({ from: node.id, to: toId }))
    );

    return {
      nodes,
      connections,
      errors: flow.errors,
      warnings: flow.warnings,
    };
  }
}

export default AIProcessVisualizationService.getInstance();


