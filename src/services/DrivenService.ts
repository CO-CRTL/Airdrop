// DrivenService - Aggregates content from Write and Iagon RSS into a unified stream

import DriveService from './DriveService';
import IagonIngestService, { IagonRssConfig, RssItem } from './IagonIngestService';

export type DrivenProviderId = 'write' | 'iagon_rss';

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
  iagon: IagonRssConfig;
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
    const [writeItems, iagonItems] = await Promise.all([
      this.getWriteItems(userId, config.write),
      this.getIagonItems(config.iagon),
    ]);

    return [...writeItems, ...iagonItems].sort(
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

  private async getIagonItems(config: IagonRssConfig): Promise<DrivenItem[]> {
    const rss = IagonIngestService.getInstance();
    const items: RssItem[] = await rss.fetchAll(config);
    return items.map((i) => ({
      id: `iagon-${i.id}`,
      provider: 'iagon_rss',
      title: i.title,
      subtitle: i.description,
      content: undefined,
      mediaUrl: i.imageUrl,
      permalink: i.link,
      timestamp: i.publishedAt,
      author: i.author,
      tags: i.categories,
    }));
  }
}
