/**
 * Wallet Node Operator Service
 * 
 * Wallet is a node and can create operators
 */

export interface WalletNode {
  walletAddress: string;
  userId: string;
  nodeId: string;
  isActive: boolean;
  operators: WalletOperator[];
  createdAt: string;
}

export interface WalletOperator {
  id: string;
  walletAddress: string; // Parent wallet (node)
  name: string;
  type: 'automation' | 'monitoring' | 'trading' | 'staking' | 'custom';
  permissions: string[];
  isActive: boolean;
  config: Record<string, any>;
  createdAt: string;
}

class WalletNodeOperatorService {
  private static instance: WalletNodeOperatorService;
  private walletNodes: Map<string, WalletNode> = new Map(); // walletAddress -> WalletNode
  private operators: Map<string, WalletOperator> = new Map(); // operatorId -> WalletOperator

  private constructor() {}

  public static getInstance(): WalletNodeOperatorService {
    if (!WalletNodeOperatorService.instance) {
      WalletNodeOperatorService.instance = new WalletNodeOperatorService();
    }
    return WalletNodeOperatorService.instance;
  }

  /**
   * Register wallet as node
   */
  async registerWalletAsNode(
    walletAddress: string,
    userId: string
  ): Promise<WalletNode> {
    const nodeId = `node_${walletAddress}_${Date.now()}`;

    const node: WalletNode = {
      walletAddress,
      userId,
      nodeId,
      isActive: true,
      operators: [],
      createdAt: new Date().toISOString(),
    };

    this.walletNodes.set(walletAddress, node);
    return node;
  }

  /**
   * Create operator for wallet node
   */
  async createOperator(
    walletAddress: string,
    name: string,
    type: WalletOperator['type'],
    permissions: string[],
    config: Record<string, any> = {}
  ): Promise<WalletOperator> {
    const node = this.walletNodes.get(walletAddress);
    if (!node) {
      throw new Error('Wallet node not found. Register wallet as node first.');
    }

    const operatorId = `operator_${walletAddress}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const operator: WalletOperator = {
      id: operatorId,
      walletAddress,
      name,
      type,
      permissions,
      isActive: true,
      config,
      createdAt: new Date().toISOString(),
    };

    this.operators.set(operatorId, operator);
    node.operators.push(operator);
    this.walletNodes.set(walletAddress, node);

    return operator;
  }

  /**
   * Get wallet node
   */
  getWalletNode(walletAddress: string): WalletNode | null {
    return this.walletNodes.get(walletAddress) || null;
  }

  /**
   * Get operator
   */
  getOperator(operatorId: string): WalletOperator | null {
    return this.operators.get(operatorId) || null;
  }

  /**
   * Get all operators for wallet node
   */
  getWalletOperators(walletAddress: string): WalletOperator[] {
    const node = this.walletNodes.get(walletAddress);
    return node?.operators || [];
  }

  /**
   * Update operator
   */
  async updateOperator(
    operatorId: string,
    updates: Partial<Omit<WalletOperator, 'id' | 'walletAddress' | 'createdAt'>>
  ): Promise<WalletOperator | null> {
    const operator = this.operators.get(operatorId);
    if (!operator) {
      return null;
    }

    const updated = { ...operator, ...updates };
    this.operators.set(operatorId, updated);

    // Update in node
    const node = this.walletNodes.get(operator.walletAddress);
    if (node) {
      const index = node.operators.findIndex(o => o.id === operatorId);
      if (index >= 0) {
        node.operators[index] = updated;
        this.walletNodes.set(operator.walletAddress, node);
      }
    }

    return updated;
  }

  /**
   * Deactivate operator
   */
  async deactivateOperator(operatorId: string): Promise<boolean> {
    const operator = this.operators.get(operatorId);
    if (!operator) {
      return false;
    }

    operator.isActive = false;
    this.operators.set(operatorId, operator);

    // Update in node
    const node = this.walletNodes.get(operator.walletAddress);
    if (node) {
      const index = node.operators.findIndex(o => o.id === operatorId);
      if (index >= 0) {
        node.operators[index] = operator;
        this.walletNodes.set(operator.walletAddress, node);
      }
    }

    return true;
  }
}

export default WalletNodeOperatorService.getInstance();


