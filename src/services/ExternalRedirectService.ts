/**
 * ExternalRedirectService - Handle external store redirects
 * No cookies policy, premium data approach
 * Tracks clicks for analytics only (no personal data)
 * Includes link validation and security checks
 */

import { Linking } from 'react-native';

export interface ExternalRedirectOptions {
  productId: string;
  provider: string;
  externalUrl: string;
  checkoutUrl?: string;
  productTitle: string;
  price: number;
  currency: string;
}

export interface LinkValidationCallback {
  onValidate: (url: string, domain: string, isSecure: boolean) => Promise<boolean>;
}

export interface RedirectAnalytics {
  productId: string;
  provider: string;
  timestamp: string;
  productTitle: string;
  price: number;
  currency: string;
  // No personal data, no cookies, no tracking
}

class ExternalRedirectService {
  private static instance: ExternalRedirectService;
  private analytics: RedirectAnalytics[] = [];
  private validationCallback?: LinkValidationCallback;
  
  // No cookies policy - premium data approach
  private readonly NO_COOKIES_POLICY = true;
  private readonly PREMIUM_DATA_APPROACH = true;

  private constructor() {}

  public static getInstance(): ExternalRedirectService {
    if (!ExternalRedirectService.instance) {
      ExternalRedirectService.instance = new ExternalRedirectService();
    }
    return ExternalRedirectService.instance;
  }

  /**
   * Set validation callback for external links
   */
  public setValidationCallback(callback: LinkValidationCallback): void {
    this.validationCallback = callback;
  }

  /**
   * Handle product click - redirect to external store with validation
   * No cookies, no personal data collection
   */
  public async handleProductClick(options: ExternalRedirectOptions): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Validate URL first
      const validation = this.validateExternalUrl(options.externalUrl);
      if (!validation.isValid) {
        return {
          success: false,
          error: 'Invalid URL format'
        };
      }

      // Check if validation callback is set and call it
      if (this.validationCallback) {
        const userApproved = await this.validationCallback.onValidate(
          options.externalUrl,
          validation.domain,
          validation.isSecure
        );
        
        if (!userApproved) {
          return {
            success: false,
            error: 'User cancelled external link'
          };
        }
      }

      // Record analytics (no personal data)
      this.recordClickAnalytics(options);

      // Open external URL
      const canOpen = await Linking.canOpenURL(options.externalUrl);
      if (!canOpen) {
        return {
          success: false,
          error: 'Cannot open external URL'
        };
      }

      await Linking.openURL(options.externalUrl);
      
      return { success: true };
    } catch (error) {
      console.error('Error opening external URL:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to open external URL'
      };
    }
  }

  /**
   * Handle direct checkout redirect
   */
  public async handleCheckoutRedirect(options: ExternalRedirectOptions): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      if (!options.checkoutUrl) {
        return {
          success: false,
          error: 'No checkout URL available'
        };
      }

      // Record analytics (no personal data)
      this.recordClickAnalytics({
        ...options,
        externalUrl: options.checkoutUrl
      });

      // Open checkout URL
      const canOpen = await Linking.canOpenURL(options.checkoutUrl);
      if (!canOpen) {
        return {
          success: false,
          error: 'Cannot open checkout URL'
        };
      }

      await Linking.openURL(options.checkoutUrl);
      
      return { success: true };
    } catch (error) {
      console.error('Error opening checkout URL:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to open checkout URL'
      };
    }
  }

  /**
   * Record click analytics (no personal data, no cookies)
   */
  private recordClickAnalytics(options: ExternalRedirectOptions): void {
    const analytics: RedirectAnalytics = {
      productId: options.productId,
      provider: options.provider,
      timestamp: new Date().toISOString(),
      productTitle: options.productTitle,
      price: options.price,
      currency: options.currency
    };

    this.analytics.push(analytics);

    // Keep only last 1000 entries (no persistent storage)
    if (this.analytics.length > 1000) {
      this.analytics = this.analytics.slice(-1000);
    }
  }

  /**
   * Get analytics data (aggregate only, no personal data)
   */
  public getAnalytics(): {
    totalClicks: number;
    providerClicks: { [provider: string]: number };
    categoryClicks: { [category: string]: number };
    averagePrice: number;
    topProducts: { productId: string; title: string; clicks: number }[];
  } {
    const totalClicks = this.analytics.length;
    const providerClicks: { [provider: string]: number } = {};
    const categoryClicks: { [category: string]: number } = {};
    const productClicks: { [productId: string]: { title: string; clicks: number } } = {};
    let totalPrice = 0;

    this.analytics.forEach(analytics => {
      // Count provider clicks
      providerClicks[analytics.provider] = (providerClicks[analytics.provider] || 0) + 1;
      
      // Count category clicks (extract from product title)
      const category = this.extractCategoryFromTitle(analytics.productTitle);
      categoryClicks[category] = (categoryClicks[category] || 0) + 1;
      
      // Count product clicks
      if (!productClicks[analytics.productId]) {
        productClicks[analytics.productId] = {
          title: analytics.productTitle,
          clicks: 0
        };
      }
      productClicks[analytics.productId].clicks++;
      
      totalPrice += analytics.price;
    });

    // Get top products
    const topProducts = Object.entries(productClicks)
      .map(([productId, data]) => ({ productId, title: data.title, clicks: data.clicks }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 10);

    return {
      totalClicks,
      providerClicks,
      categoryClicks,
      averagePrice: totalClicks > 0 ? totalPrice / totalClicks : 0,
      topProducts
    };
  }

  /**
   * Extract category from product title (simple heuristic)
   */
  private extractCategoryFromTitle(title: string): string {
    const titleLower = title.toLowerCase();
    
    if (titleLower.includes('phone') || titleLower.includes('laptop') || titleLower.includes('computer')) {
      return 'Electronics';
    }
    if (titleLower.includes('shirt') || titleLower.includes('dress') || titleLower.includes('shoes')) {
      return 'Clothing';
    }
    if (titleLower.includes('book') || titleLower.includes('magazine')) {
      return 'Books';
    }
    if (titleLower.includes('toy') || titleLower.includes('game')) {
      return 'Toys';
    }
    
    return 'Other';
  }

  /**
   * Clear analytics (no persistent storage)
   */
  public clearAnalytics(): void {
    this.analytics = [];
  }

  /**
   * Get provider-specific redirect URLs
   */
  public getProviderRedirectUrls(provider: string, productId: string, productTitle: string): {
    productUrl: string;
    checkoutUrl?: string;
  } {
    switch (provider) {
      case 'bookio':
        return {
          productUrl: `https://book.io/`,
        };
      case 'amazon':
        return {
          productUrl: `https://amazon.com/dp/${productId}`,
          checkoutUrl: `https://amazon.com/gp/cart/add.html?ASIN=${productId}`
        };
      case 'ebay':
        return {
          productUrl: `https://ebay.com/itm/${productId}`,
          checkoutUrl: `https://ebay.com/itm/${productId}#checkout`
        };
      case 'etsy':
        return {
          productUrl: `https://etsy.com/listing/${productId}`,
          checkoutUrl: `https://etsy.com/listing/${productId}#checkout`
        };
      case 'walmart':
        return {
          productUrl: `https://walmart.com/ip/${productId}`,
          checkoutUrl: `https://walmart.com/cart/add/${productId}`
        };
      case 'target':
        return {
          productUrl: `https://target.com/p/${productId}`,
          checkoutUrl: `https://target.com/cart/add/${productId}`
        };
      case 'shopify':
        return {
          productUrl: `https://your-shop.myshopify.com/products/${productId}`,
          checkoutUrl: `https://your-shop.myshopify.com/cart/add/${productId}`
        };
      case 'tesco':
        return {
          productUrl: `https://tesco.com/groceries/en-GB/products/${productId}`,
          checkoutUrl: `https://tesco.com/groceries/en-GB/products/${productId}#add-to-cart`
        };
      default:
        return {
          productUrl: `https://${provider}.com/product/${productId}`
        };
    }
  }

  /**
   * Validate external URL
   */
  public validateExternalUrl(url: string): {
    isValid: boolean;
    isSecure: boolean;
    domain: string;
  } {
    try {
      const urlObj = new URL(url);
      return {
        isValid: true,
        isSecure: urlObj.protocol === 'https:',
        domain: urlObj.hostname
      };
    } catch (error) {
      return {
        isValid: false,
        isSecure: false,
        domain: ''
      };
    }
  }

  /**
   * Get supported providers
   */
  public getSupportedProviders(): string[] {
    return [
      'amazon',
      'ebay',
      'etsy',
      'walmart',
      'target',
      'shopify',
      'tesco',
      'bookio'
    ];
  }
}

export default ExternalRedirectService;
