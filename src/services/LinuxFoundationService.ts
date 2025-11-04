import { parseStringPromise } from 'xml2js';
import Constants from 'expo-constants';

export interface LinuxFoundationItem {
	id: string;
	title: string;
	link: string;
	description?: string;
	publishedAt?: string;
	author?: string;
	imageUrl?: string;
	categories?: string[];
}

export interface LinuxFoundationRssConfig {
	sources: string[];
	maxItems?: number;
}

export default class LinuxFoundationService {
	private static instance: LinuxFoundationService;

	public static getInstance(): LinuxFoundationService {
		if (!LinuxFoundationService.instance) {
			LinuxFoundationService.instance = new LinuxFoundationService();
		}
		return LinuxFoundationService.instance;
	}

	public getDefaultSources(): string[] {
		const extra = (Constants as any)?.expoConfig?.extra || (Constants as any)?.manifest?.extra || {};
		const fromConfig: string[] | undefined = extra?.lfRssSources;
		if (Array.isArray(fromConfig) && fromConfig.length) return fromConfig;
		return [
			// Linux Foundation Training & Certification feeds (common defaults)
			'https://training.linuxfoundation.org/feed/',
			'https://training.linuxfoundation.org/certification/feed/'
		];
	}

	public async fetchRss(url: string): Promise<LinuxFoundationItem[]> {
		const res = await fetch(url);
		if (!res.ok) throw new Error(`Failed to fetch Linux Foundation RSS: ${url}`);
		const xml = await res.text();
		const data = await parseStringPromise(xml, { explicitArray: false });

		const items = data?.rss?.channel?.item || data?.feed?.entry || [];

		const normalize = (entry: any): LinuxFoundationItem => {
			const id = entry.guid?.["_"] || entry.guid || entry.id || entry.link;
			const title = entry.title?._ || entry.title || 'Untitled';
			const link = entry.link?.href || entry.link || entry.url || '';
			const desc = entry.description?._ || entry.description || entry.summary || undefined;
			const pub = entry.pubDate || entry.published || entry.updated || undefined;
			const author = entry['dc:creator'] || entry.author?.name || 'Linux Foundation';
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

	public async fetchAll(config?: LinuxFoundationRssConfig): Promise<LinuxFoundationItem[]> {
		const urls = (config?.sources && config.sources.length ? config.sources : this.getDefaultSources());
		const maxItems = typeof config?.maxItems === 'number' ? config!.maxItems! : 200;
		const results = await Promise.allSettled(urls.map(u => this.fetchRss(u)));
		const items: LinuxFoundationItem[] = [];
		for (const r of results) {
			if (r.status === 'fulfilled') items.push(...r.value);
		}
		const dedup = new Map<string, LinuxFoundationItem>();
		for (const it of items) {
			if (!dedup.has(it.id)) dedup.set(it.id, it);
		}
		return Array.from(dedup.values()).slice(0, maxItems);
	}
}


