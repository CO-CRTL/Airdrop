import { Message, ChatGroup } from '../types/chat';

export interface CacheConfig {
  maxSize: number;
  ttl: number; // Time to live in milliseconds
}

export interface ImageCompressionOptions {
  quality: number; // 0.1 to 1.0
  maxWidth: number;
  maxHeight: number;
  format: 'jpeg' | 'png' | 'webp';
}

export class PerformanceService {
  private static instance: PerformanceService;
  private messageCache: Map<string, { data: Message[]; timestamp: number }> = new Map();
  private chatCache: Map<string, { data: ChatGroup; timestamp: number }> = new Map();
  private imageCache: Map<string, string> = new Map();
  private cacheConfig: CacheConfig = {
    maxSize: 1000,
    ttl: 5 * 60 * 1000, // 5 minutes
  };

  private constructor() {}

  public static getInstance(): PerformanceService {
    if (!PerformanceService.instance) {
      PerformanceService.instance = new PerformanceService();
    }
    return PerformanceService.instance;
  }

  // Message Pagination
  public paginateMessages(
    messages: Message[],
    page: number = 1,
    pageSize: number = 20
  ): { messages: Message[]; hasMore: boolean; totalPages: number } {
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedMessages = messages.slice(startIndex, endIndex);
    const totalPages = Math.ceil(messages.length / pageSize);
    const hasMore = page < totalPages;

    return {
      messages: paginatedMessages,
      hasMore,
      totalPages,
    };
  }

  // Message Caching
  public cacheMessages(chatId: string, messages: Message[]): void {
    this.messageCache.set(chatId, {
      data: messages,
      timestamp: Date.now(),
    });

    this.cleanupCache();
  }

  public getCachedMessages(chatId: string): Message[] | null {
    const cached = this.messageCache.get(chatId);
    if (!cached) return null;

    // Check if cache is still valid
    if (Date.now() - cached.timestamp > this.cacheConfig.ttl) {
      this.messageCache.delete(chatId);
      return null;
    }

    return cached.data;
  }

  public invalidateMessageCache(chatId: string): void {
    this.messageCache.delete(chatId);
  }

  // Chat Caching
  public cacheChat(chatId: string, chat: ChatGroup): void {
    this.chatCache.set(chatId, {
      data: chat,
      timestamp: Date.now(),
    });
  }

  public getCachedChat(chatId: string): ChatGroup | null {
    const cached = this.chatCache.get(chatId);
    if (!cached) return null;

    // Check if cache is still valid
    if (Date.now() - cached.timestamp > this.cacheConfig.ttl) {
      this.chatCache.delete(chatId);
      return null;
    }

    return cached.data;
  }

  // Image Compression
  public async compressImage(
    imageUri: string,
    options: ImageCompressionOptions = {
      quality: 0.7,
      maxWidth: 1080,
      maxHeight: 1080,
      format: 'jpeg',
    }
  ): Promise<string> {
    // Check if image is already compressed and cached
    const cacheKey = `${imageUri}_${options.quality}_${options.maxWidth}_${options.maxHeight}`;
    const cached = this.imageCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // In a real app, you would use a proper image compression library
      // For now, we'll simulate compression
      console.log(`Compressing image: ${imageUri}`);
      
      // Simulate compression delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // In a real implementation, you would:
      // 1. Load the image
      // 2. Resize it to maxWidth/maxHeight while maintaining aspect ratio
      // 3. Compress it with the specified quality
      // 4. Convert to the specified format
      // 5. Return the compressed image URI
      
      const compressedUri = imageUri; // Placeholder - would be actual compressed image
      
      // Cache the compressed image
      this.imageCache.set(cacheKey, compressedUri);
      
      return compressedUri;
    } catch (error) {
      console.error('Error compressing image:', error);
      return imageUri; // Return original if compression fails
    }
  }

  // Lazy Loading
  public createLazyLoadHook<T>(
    loadFunction: () => Promise<T[]>,
    initialData: T[] = []
  ) {
    let data = initialData;
    let isLoading = false;
    let hasMore = true;
    let page = 1;
    const pageSize = 20;

    const loadMore = async (): Promise<T[]> => {
      if (isLoading || !hasMore) return data;

      isLoading = true;
      try {
        const newData = await loadFunction();
        if (newData.length < pageSize) {
          hasMore = false;
        }
        data = [...data, ...newData];
        page++;
        return data;
      } catch (error) {
        console.error('Error loading more data:', error);
        return data;
      } finally {
        isLoading = false;
      }
    };

    const reset = () => {
      data = initialData;
      isLoading = false;
      hasMore = true;
      page = 1;
    };

    return {
      data,
      isLoading,
      hasMore,
      loadMore,
      reset,
    };
  }

  // Message Virtualization
  public virtualizeMessages(
    messages: Message[],
    containerHeight: number,
    itemHeight: number = 80
  ): {
    visibleMessages: Message[];
    startIndex: number;
    endIndex: number;
    totalHeight: number;
    offsetY: number;
  } {
    const totalHeight = messages.length * itemHeight;
    const visibleCount = Math.ceil(containerHeight / itemHeight) + 2; // Add buffer
    const startIndex = 0; // In a real implementation, this would be calculated based on scroll position
    const endIndex = Math.min(startIndex + visibleCount, messages.length);
    const visibleMessages = messages.slice(startIndex, endIndex);
    const offsetY = startIndex * itemHeight;

    return {
      visibleMessages,
      startIndex,
      endIndex,
      totalHeight,
      offsetY,
    };
  }

  // Debouncing
  public debounce<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: NodeJS.Timeout;
    
    return (...args: Parameters<T>) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func(...args), delay);
    };
  }

  // Throttling
  public throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  // Memory Management
  public optimizeMemory(): void {
    // Clean up old caches
    this.cleanupCache();
    
    // Clear image cache if it gets too large
    if (this.imageCache.size > 100) {
      const entries = Array.from(this.imageCache.entries());
      const toDelete = entries.slice(0, 50); // Remove oldest 50 entries
      toDelete.forEach(([key]) => this.imageCache.delete(key));
    }
  }

  // Performance Monitoring
  public measurePerformance<T>(
    name: string,
    operation: () => T
  ): T {
    const startTime = performance.now();
    const result = operation();
    const endTime = performance.now();
    
    console.log(`${name} took ${endTime - startTime} milliseconds`);
    
    return result;
  }

  public async measureAsyncPerformance<T>(
    name: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = performance.now();
    const result = await operation();
    const endTime = performance.now();
    
    console.log(`${name} took ${endTime - startTime} milliseconds`);
    
    return result;
  }

  // Batch Operations
  public batchProcess<T, R>(
    items: T[],
    processor: (item: T) => R,
    batchSize: number = 10
  ): R[] {
    const results: R[] = [];
    
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = batch.map(processor);
      results.push(...batchResults);
      
      // Allow other operations to run between batches
      if (i + batchSize < items.length) {
        // In a real app, you might use requestIdleCallback or similar
        setTimeout(() => {}, 0);
      }
    }
    
    return results;
  }

  // Cache Configuration
  public updateCacheConfig(config: Partial<CacheConfig>): void {
    this.cacheConfig = { ...this.cacheConfig, ...config };
  }

  public getCacheStats(): {
    messageCacheSize: number;
    chatCacheSize: number;
    imageCacheSize: number;
    totalMemoryUsage: number;
  } {
    return {
      messageCacheSize: this.messageCache.size,
      chatCacheSize: this.chatCache.size,
      imageCacheSize: this.imageCache.size,
      totalMemoryUsage: this.messageCache.size + this.chatCache.size + this.imageCache.size,
    };
  }

  private cleanupCache(): void {
    const now = Date.now();
    
    // Clean up expired message cache
    for (const [key, value] of this.messageCache.entries()) {
      if (now - value.timestamp > this.cacheConfig.ttl) {
        this.messageCache.delete(key);
      }
    }
    
    // Clean up expired chat cache
    for (const [key, value] of this.chatCache.entries()) {
      if (now - value.timestamp > this.cacheConfig.ttl) {
        this.chatCache.delete(key);
      }
    }
    
    // Limit cache size
    if (this.messageCache.size > this.cacheConfig.maxSize) {
      const entries = Array.from(this.messageCache.entries());
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
      const toDelete = entries.slice(0, this.messageCache.size - this.cacheConfig.maxSize);
      toDelete.forEach(([key]) => this.messageCache.delete(key));
    }
  }

  public clearAllCaches(): void {
    this.messageCache.clear();
    this.chatCache.clear();
    this.imageCache.clear();
  }
}

export default PerformanceService;
