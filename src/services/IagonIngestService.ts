// DEPRECATED: IagonIngestService - Removed from platform
// Iagon removed from all services. If Iagon wants to integrate, they can reach out.
// This file is kept for reference only and is no longer used.
//
// Original purpose: RSS ingestion for Iagon content
// Provides simple RSS pull + normalization for Driven feed

import { parseStringPromise } from 'xml2js';

export interface RssItem {
  id: string;
  title: string;
  link: string;
  description?: string;
  publishedAt?: string;
  author?: string;
  imageUrl?: string;
  categories?: string[];
  source: 'iagon_rss';
}

export interface IagonRssConfig {
  sources: string[]; // RSS URLs
  maxItems?: number;
  includeImages?: boolean;
}

export default class IagonIngestService {
  private static instance: IagonIngestService;

  private constructor() {}

  public static getInstance(): IagonIngestService {
    if (!IagonIngestService.instance) {
      IagonIngestService.instance = new IagonIngestService();
    }
    return IagonIngestService.instance;
  }

  public async fetchRss(url: string): Promise<RssItem[]> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch RSS: ${url}`);
    const xml = await res.text();
    const data = await parseStringPromise(xml, { explicitArray: false });

    const items =
      data?.rss?.channel?.item ||
      data?.feed?.entry ||
      [];

    const normalize = (entry: any): RssItem => {
      const id = entry.guid?.["_"] || entry.guid || entry.id || entry.link;
      const title = entry.title?._ || entry.title || 'Untitled';
      const link = entry.link?.href || entry.link || entry.url || '';
      const desc = entry.description?._ || entry.description || entry.summary || undefined;
      const pub = entry.pubDate || entry.published || entry.updated || undefined;
      const author = entry['dc:creator'] || entry.author?.name || undefined;
      const image = entry.enclosure?.url || entry.thumbnail?.url || undefined;
      const categories = Array.isArray(entry.category)
        ? entry.category.map((c: any) => (typeof c === 'string' ? c : c._ || c.$?.term)).filter(Boolean)
        : entry.category
        ? [entry.category]
        : [];

      return {
        id: String(id || `${title}-${pub || Date.now()}`),
        title: String(title),
        link: String(link),
        description: desc ? String(desc) : undefined,
        publishedAt: pub ? String(pub) : undefined,
        author: author ? String(author) : undefined,
        imageUrl: image ? String(image) : undefined,
        categories,
        source: 'iagon_rss',
      };
    };

    const arr = Array.isArray(items) ? items : [items];
    return arr.map(normalize).filter(i => i.link);
  }

  public async fetchAll(config: IagonRssConfig): Promise<RssItem[]> {
    const urls = config.sources || [];
    const results: RssItem[] = [];
    for (const url of urls) {
      try {
        const items = await this.fetchRss(url);
        results.push(...items);
      } catch (e) {
        // skip failed feed
      }
    }
    const max = config.maxItems || 100;
    return results.sort((a, b) => (new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime())).slice(0, max);
  }
}
