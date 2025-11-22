/**
 * Folder Management Service
 * Manages folders with status indicators (green/orange/red/gray flashing)
 * Supports nested folders and prompt-based organization
 */

import DecentralizedStorageService from './DecentralizedStorageService';

export type FolderStatus = 'done' | 'warning' | 'error' | 'processing' | 'pending';

export interface FolderItem {
  id: string;
  name: string;
  type: 'folder' | 'prompt' | 'flow' | 'page';
  status: FolderStatus;
  icon?: string; // Generated or custom icon
  model?: string; // AI model used (e.g., 'claude', 'gemini')
  context?: string; // Context/parameters
  parameters?: Record<string, any>;
  parentFolderId?: string; // For nested folders
  children?: FolderItem[]; // Items inside folder
  createdAt: Date;
  updatedAt: Date;
  metadata?: {
    promptText?: string;
    flowId?: string;
    pageId?: string;
    errorMessage?: string;
    warningMessage?: string;
  };
}

export interface FolderStructure {
  userId: string;
  rootFolders: FolderItem[];
  maxDepth: number; // Maximum nesting depth
}

class FolderManagementService {
  private static instance: FolderManagementService;
  private folders: Map<string, FolderStructure> = new Map();
  private storageService: DecentralizedStorageService;
  private statusUpdateCallbacks: Map<string, (item: FolderItem) => void> = new Map();

  private constructor() {
    this.storageService = DecentralizedStorageService.getInstance();
  }

  public static getInstance(): FolderManagementService {
    if (!FolderManagementService.instance) {
      FolderManagementService.instance = new FolderManagementService();
    }
    return FolderManagementService.instance;
  }

  /**
   * Create a new folder
   */
  public async createFolder(
    userId: string,
    name: string,
    parentFolderId?: string,
    model?: string,
    context?: string
  ): Promise<FolderItem> {
    const folder: FolderItem = {
      id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      type: 'folder',
      status: 'pending',
      model,
      context,
      parentFolderId,
      children: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await this.addItemToStructure(userId, folder, parentFolderId);
    await this.saveFolderStructure(userId);

    return folder;
  }

  /**
   * Create a prompt item (not a folder, but an item in a folder)
   */
  public async createPromptItem(
    userId: string,
    name: string,
    promptText: string,
    model: string,
    context: string,
    parameters: Record<string, any>,
    parentFolderId?: string
  ): Promise<FolderItem> {
    const item: FolderItem = {
      id: `prompt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      type: 'prompt',
      status: 'processing',
      model,
      context,
      parameters,
      parentFolderId,
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: {
        promptText,
      },
    };

    await this.addItemToStructure(userId, item, parentFolderId);
    await this.saveFolderStructure(userId);

    return item;
  }

  /**
   * Add item to folder structure
   */
  private async addItemToStructure(
    userId: string,
    item: FolderItem,
    parentFolderId?: string
  ): Promise<void> {
    let structure = this.folders.get(userId);
    if (!structure) {
      structure = {
        userId,
        rootFolders: [],
        maxDepth: 5, // Allow up to 5 levels of nesting
      };
      this.folders.set(userId, structure);
    }

    if (parentFolderId) {
      // Add to parent folder
      const parent = this.findItemById(structure.rootFolders, parentFolderId);
      if (parent && parent.type === 'folder') {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(item);
        parent.updatedAt = new Date();
      }
    } else {
      // Add to root
      structure.rootFolders.push(item);
    }
  }

  /**
   * Find item by ID in folder structure
   */
  private findItemById(items: FolderItem[], id: string): FolderItem | null {
    for (const item of items) {
      if (item.id === id) {
        return item;
      }
      if (item.children) {
        const found = this.findItemById(item.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * Update item status
   */
  public async updateItemStatus(
    userId: string,
    itemId: string,
    status: FolderStatus,
    metadata?: { errorMessage?: string; warningMessage?: string }
  ): Promise<boolean> {
    const structure = this.folders.get(userId);
    if (!structure) return false;

    const item = this.findItemById(structure.rootFolders, itemId);
    if (!item) return false;

    item.status = status;
    item.updatedAt = new Date();
    if (metadata) {
      item.metadata = { ...item.metadata, ...metadata };
    }

    await this.saveFolderStructure(userId);

    // Notify callbacks
    const callback = this.statusUpdateCallbacks.get(`${userId}_${itemId}`);
    if (callback) {
      callback(item);
    }

    return true;
  }

  /**
   * Get folder structure for user
   */
  public getFolderStructure(userId: string): FolderStructure | null {
    return this.folders.get(userId) || null;
  }

  /**
   * Get items in a folder
   */
  public getFolderItems(userId: string, folderId?: string): FolderItem[] {
    const structure = this.folders.get(userId);
    if (!structure) return [];

    if (folderId) {
      const folder = this.findItemById(structure.rootFolders, folderId);
      return folder?.children || [];
    }

    return structure.rootFolders;
  }

  /**
   * Organize by model, context, and parameters
   * Creates folders automatically based on these criteria
   */
  public async organizeByModelContext(
    userId: string,
    model: string,
    context: string,
    parameters: Record<string, any>
  ): Promise<FolderItem> {
    // Find or create folder structure: Model > Context > Parameters
    const structure = this.folders.get(userId) || {
      userId,
      rootFolders: [],
      maxDepth: 5,
    };

    // Find or create model folder
    let modelFolder = structure.rootFolders.find(
      (f) => f.type === 'folder' && f.name === model && !f.parentFolderId
    );

    if (!modelFolder) {
      modelFolder = await this.createFolder(userId, model);
    }

    // Find or create context folder inside model folder
    const contextKey = context.substring(0, 50); // Limit length
    let contextFolder = modelFolder.children?.find(
      (f) => f.type === 'folder' && f.name === contextKey && f.parentFolderId === modelFolder!.id
    );

    if (!contextFolder) {
      contextFolder = await this.createFolder(userId, contextKey, modelFolder.id, model, context);
    }

    // Find or create parameters folder inside context folder
    const paramsKey = JSON.stringify(parameters).substring(0, 50);
    let paramsFolder = contextFolder.children?.find(
      (f) => f.type === 'folder' && f.name === paramsKey && f.parentFolderId === contextFolder!.id
    );

    if (!paramsFolder) {
      paramsFolder = await this.createFolder(
        userId,
        paramsKey,
        contextFolder.id,
        model,
        context
      );
      paramsFolder.parameters = parameters;
    }

    return paramsFolder;
  }

  /**
   * Save folder structure to storage
   */
  private async saveFolderStructure(userId: string): Promise<void> {
    const structure = this.folders.get(userId);
    if (!structure) return;

    await this.storageService.saveData(
      userId,
      `folder_structure_${userId}`,
      JSON.stringify(structure, null, 2)
    );
  }

  /**
   * Load folder structure from storage
   */
  public async loadFolderStructure(userId: string): Promise<FolderStructure | null> {
    try {
      const data = await this.storageService.getData(userId, `folder_structure_${userId}`);
      if (data) {
        const structure = JSON.parse(data) as FolderStructure;
        // Convert date strings back to Date objects
        this.parseDates(structure);
        this.folders.set(userId, structure);
        return structure;
      }
    } catch (error) {
      console.error('Error loading folder structure:', error);
    }
    return null;
  }

  /**
   * Parse date strings to Date objects
   */
  private parseDates(structure: FolderStructure): void {
    const parseItem = (item: FolderItem) => {
      item.createdAt = new Date(item.createdAt);
      item.updatedAt = new Date(item.updatedAt);
      if (item.children) {
        item.children.forEach(parseItem);
      }
    };
    structure.rootFolders.forEach(parseItem);
  }

  /**
   * Register callback for status updates
   */
  public onStatusUpdate(
    userId: string,
    itemId: string,
    callback: (item: FolderItem) => void
  ): () => void {
    const key = `${userId}_${itemId}`;
    this.statusUpdateCallbacks.set(key, callback);

    // Return unsubscribe function
    return () => {
      this.statusUpdateCallbacks.delete(key);
    };
  }

  /**
   * Delete item or folder
   */
  public async deleteItem(userId: string, itemId: string): Promise<boolean> {
    const structure = this.folders.get(userId);
    if (!structure) return false;

    const removeFromArray = (items: FolderItem[], id: string): boolean => {
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) {
        items.splice(index, 1);
        return true;
      }
      for (const item of items) {
        if (item.children && removeFromArray(item.children, id)) {
          return true;
        }
      }
      return false;
    };

    const removed = removeFromArray(structure.rootFolders, itemId);
    if (removed) {
      await this.saveFolderStructure(userId);
    }
    return removed;
  }
}

export default FolderManagementService;

