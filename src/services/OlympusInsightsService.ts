import { parseStringPromise } from 'xml2js';

export interface OlympusCourseItem {
  id: string;
  title: string;
  link: string;
  description?: string;
  publishedAt?: string;
  author?: string;
  imageUrl?: string;
  categories?: string[];
}

export interface OlympusRssConfig {
  sources: string[];
  maxItems?: number;
}

export default class OlympusInsightsService {
  private static instance: OlympusInsightsService;

  public static getInstance(): OlympusInsightsService {
    if (!OlympusInsightsService.instance) {
      OlympusInsightsService.instance = new OlympusInsightsService();
    }
    return OlympusInsightsService.instance;
  }

  public async fetchRss(url: string): Promise<OlympusCourseItem[]> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch Olympus RSS: ${url}`);
    const xml = await res.text();
    const data = await parseStringPromise(xml, { explicitArray: false });

    const items = data?.rss?.channel?.item || data?.feed?.entry || [];

    const normalize = (entry: any): OlympusCourseItem => {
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
      };
    };

    const arr = Array.isArray(items) ? items : [items];
    return arr.map(normalize).filter(i => i.link);
  }

  public async fetchAll(config: OlympusRssConfig): Promise<OlympusCourseItem[]> {
    const urls = config.sources || [];
    const maxItems = typeof config.maxItems === 'number' ? config.maxItems : 100;
    const results = await Promise.allSettled(urls.map(u => this.fetchRss(u)));
    const items: OlympusCourseItem[] = [];
    for (const r of results) {
      if (r.status === 'fulfilled') items.push(...r.value);
    }
    const dedup = new Map<string, OlympusCourseItem>();
    for (const it of items) {
      if (!dedup.has(it.id)) dedup.set(it.id, it);
    }
    return Array.from(dedup.values()).slice(0, maxItems);
  }
}


