// DrivenService - Aggregates content from Write into a unified stream
// Note: Iagon RSS removed - they can reach out for integration

import DriveService from './DriveService';

export type DrivenProviderId = 'write';

export interface DrivenItem {
  id: string;
  provider: DrivenProviderId;
  title: string;
  subtitle?: string;
  content?: string;
  mediaUrl?: string;
  permalink?: string;
  timestamp?: string;
  author?: string;
  tags?: string[];
}

export interface WriteSettings {
  includeDrafts: boolean;
  includePublished: boolean;
}

export interface DrivenConfig {
  write: WriteSettings;
}

export default class DrivenService {
  private static instance: DrivenService;

  private constructor() {}

  public static getInstance(): DrivenService {
    if (!DrivenService.instance) {
      DrivenService.instance = new DrivenService();
    }
    return DrivenService.instance;
  }

  public async getItems(userId: string, config: DrivenConfig): Promise<DrivenItem[]> {
    const writeItems = await this.getWriteItems(userId, config.write);

    return writeItems.sort(
      (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
    );
  }

  private async getWriteItems(userId: string, settings: WriteSettings): Promise<DrivenItem[]> {
    const drive = DriveService.getInstance();

    const [documents, presentations] = await Promise.all([
      settings.includePublished ? drive.getDriveDocuments(userId) : Promise.resolve([]),
      settings.includePublished ? drive.getDrivePresentations(userId) : Promise.resolve([]),
    ]);

    // drafts would be a separate collection; placeholder: reuse documents if includeDrafts
    const drafts = settings.includeDrafts ? [] : [];

    const mapDoc = (d: any): DrivenItem => ({
      id: `write-doc-${d.id}`,
      provider: 'write',
      title: d.title || d.name || 'Untitled Document',
      subtitle: d.description || undefined,
      content: undefined,
      mediaUrl: undefined,
      permalink: undefined,
      timestamp: d.updatedAt || d.createdAt,
      author: d.ownerName || undefined,
      tags: d.tags || [],
    });

    const mapShow = (p: any): DrivenItem => ({
      id: `write-show-${p.id}`,
      provider: 'write',
      title: p.title || p.name || 'Untitled Presentation',
      subtitle: p.description || undefined,
      content: undefined,
      mediaUrl: p.coverImage || undefined,
      permalink: undefined,
      timestamp: p.updatedAt || p.createdAt,
      author: p.ownerName || undefined,
      tags: p.tags || [],
    });

    return [
      ...documents.map(mapDoc),
      ...presentations.map(mapShow),
      ...drafts,
    ];
  }

}
