/**
 * User Percentage Control Service
 * 
 * User decides what % out of the total
 * Even when no algorithm for that individual, they can only toggle/disable
 * They can control here but the state isn't saved
 */

export interface PercentageControl {
  id: string;
  userId: string;
  category: string; // e.g., 'content', 'notifications', 'automation'
  itemId: string; // Specific item being controlled
  percentage: number; // 0-100, user's choice
  enabled: boolean; // Toggle on/off
  hasAlgorithm: boolean; // Whether algorithm exists for this item
  stateNotSaved: boolean; // State is not saved (temporary control)
}

class UserPercentageControlService {
  private static instance: UserPercentageControlService;
  private controls: Map<string, PercentageControl> = new Map(); // controlId -> PercentageControl
  private userControls: Map<string, string[]> = new Map(); // userId -> controlIds

  private constructor() {}

  public static getInstance(): UserPercentageControlService {
    if (!UserPercentageControlService.instance) {
      UserPercentageControlService.instance = new UserPercentageControlService();
    }
    return UserPercentageControlService.instance;
  }

  /**
   * Set percentage control (state not saved)
   */
  async setPercentageControl(
    userId: string,
    category: string,
    itemId: string,
    percentage: number,
    enabled: boolean = true,
    hasAlgorithm: boolean = false
  ): Promise<PercentageControl> {
    const controlId = `control_${userId}_${category}_${itemId}`;

    const control: PercentageControl = {
      id: controlId,
      userId,
      category,
      itemId,
      percentage: Math.max(0, Math.min(100, percentage)), // Clamp 0-100
      enabled,
      hasAlgorithm,
      stateNotSaved: true, // Always true - state is not saved
    };

    this.controls.set(controlId, control);

    // Track user controls (but don't persist)
    const userControlIds = this.userControls.get(userId) || [];
    if (!userControlIds.includes(controlId)) {
      userControlIds.push(controlId);
      this.userControls.set(userId, userControlIds);
    }

    return control;
  }

  /**
   * Toggle control on/off
   */
  async toggleControl(controlId: string): Promise<PercentageControl | null> {
    const control = this.controls.get(controlId);
    if (!control) {
      return null;
    }

    control.enabled = !control.enabled;
    this.controls.set(controlId, control);

    return control;
  }

  /**
   * Update percentage
   */
  async updatePercentage(
    controlId: string,
    percentage: number
  ): Promise<PercentageControl | null> {
    const control = this.controls.get(controlId);
    if (!control) {
      return null;
    }

    control.percentage = Math.max(0, Math.min(100, percentage));
    this.controls.set(controlId, control);

    return control;
  }

  /**
   * Get control
   */
  getControl(controlId: string): PercentageControl | null {
    return this.controls.get(controlId) || null;
  }

  /**
   * Get controls for user
   */
  getUserControls(userId: string, category?: string): PercentageControl[] {
    const controlIds = this.userControls.get(userId) || [];
    const controls = controlIds
      .map(id => this.controls.get(id))
      .filter((c): c is PercentageControl => c !== undefined);

    if (category) {
      return controls.filter(c => c.category === category);
    }

    return controls;
  }

  /**
   * Get total percentage for category (sum of all enabled controls)
   */
  getTotalPercentage(userId: string, category: string): number {
    const controls = this.getUserControls(userId, category);
    const enabledControls = controls.filter(c => c.enabled);
    return enabledControls.reduce((sum, c) => sum + c.percentage, 0);
  }

  /**
   * Clear controls (state not saved, so clearing is fine)
   */
  async clearUserControls(userId: string): Promise<void> {
    const controlIds = this.userControls.get(userId) || [];
    controlIds.forEach(id => this.controls.delete(id));
    this.userControls.delete(userId);
  }
}

export default UserPercentageControlService.getInstance();


