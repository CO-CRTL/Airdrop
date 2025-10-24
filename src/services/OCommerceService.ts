export interface OCommerceProduct {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  description: string;
  price: number; // USD
  category: string;
  images: string[];
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  salesCount: number;
  rating: number;
  reviews: number;
  acceptedCrypto: string[]; // Based on seller's watchlist
  // IRL Ticket specific fields
  productType: 'digital' | 'nft' | 'irl_ticket';
  ticketDetails?: IRLTicketDetails;
}

export interface IRLTicketDetails {
  eventName: string;
  eventDate: string; // ISO string
  eventTime: string;
  venue: string;
  venueAddress: string;
  city: string;
  state: string;
  country: string;
  ticketType: 'general' | 'vip' | 'backstage' | 'meet_greet' | 'premium';
  seatSection?: string;
  seatNumber?: string;
  ageRestriction?: number;
  refundPolicy: 'no_refund' | 'partial_refund' | 'full_refund';
  transferable: boolean;
  maxTransfers?: number;
  qrCode?: string; // Generated after purchase
  barcode?: string; // Alternative to QR code
  validFrom: string; // ISO string - when ticket becomes valid
  validUntil: string; // ISO string - when ticket expires
  specialInstructions?: string;
  contactInfo: {
    organizerName: string;
    organizerEmail: string;
    organizerPhone?: string;
    supportEmail: string;
  };
}

export interface OCommerceOrder {
  id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  amount: number; // USD
  cryptoAmount: number; // Crypto equivalent
  cryptoType: string; // Any crypto from seller's watchlist
  transactionHash: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  completedAt?: string;
  receipt: OCommerceReceipt;
}

export interface OCommerceReceipt {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  productTitle: string;
  amount: number;
  platformFee: number; // 5% of total sale
  cnftharveyFee: number; // 1% of total sale
  sellerAmount: number; // 4% of total sale
  transactionHash: string;
  timestamp: string;
}

export interface OCommerceStats {
  totalSales: number;
  totalRevenue: number;
  platformRevenue: number;
  cnftharveyRevenue: number;
  sellerRevenue: number;
  activeProducts: number;
  activeSellers: number;
}

class OCommerceService {
  private static instance: OCommerceService;
  
  // Revenue splits - Updated burn mechanics
  private readonly PLATFORM_FEE_PERCENT = 0.05; // 5% of total sale
  private readonly CNFTHARVEY_FEE_PERCENT = 0.01; // 1% of total sale
  private readonly SELLER_FEE_PERCENT = 0.04; // 4% of total sale (goes to seller)
  private readonly CNFTHARVEY_WALLET = '$cnftharvey';
  private readonly SNEK_BURN_WALLET = '$SNEKBURN';
  
  private constructor() {}

  public static getInstance(): OCommerceService {
    if (!OCommerceService.instance) {
      OCommerceService.instance = new OCommerceService();
    }
    return OCommerceService.instance;
  }

  /**
   * Create a new product listing
   */
  public async createProduct(
    sellerId: string,
    productData: {
      title: string;
      description: string;
      price: number;
      category: string;
      images: string[];
      tags: string[];
      productType?: 'digital' | 'nft' | 'irl_ticket';
      ticketDetails?: IRLTicketDetails;
    }
  ): Promise<{
    success: boolean;
    product?: OCommerceProduct;
    error?: string;
  }> {
    try {
      const productId = `product_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Get seller's watchlist for accepted crypto
      const sellerWatchlist = await this.getSellerWatchlist(sellerId);
      
      const product: OCommerceProduct = {
        id: productId,
        sellerId,
        sellerName: await this.getSellerName(sellerId),
        title: productData.title,
        description: productData.description,
        price: productData.price,
        category: productData.category,
        images: productData.images,
        tags: productData.tags,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        salesCount: 0,
        rating: 0,
        reviews: 0,
        acceptedCrypto: sellerWatchlist,
        productType: productData.productType || 'digital',
        ticketDetails: productData.ticketDetails
      };

      // Store product
      await this.storeProduct(product);

      return {
        success: true,
        product
      };
    } catch (error) {
      console.error('Error creating product:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create product'
      };
    }
  }

  /**
   * Purchase a product
   */
  public async purchaseProduct(
    buyerId: string,
    productId: string,
    cryptoType: string, // Any crypto from seller's watchlist
    transactionHash: string
  ): Promise<{
    success: boolean;
    order?: OCommerceOrder;
    error?: string;
  }> {
    try {
      const product = await this.getProduct(productId);
      if (!product) {
        return {
          success: false,
          error: 'Product not found'
        };
      }

      if (!product.isActive) {
        return {
          success: false,
          error: 'Product is no longer available'
        };
      }

      // Check if crypto type is accepted by seller
      if (!product.acceptedCrypto.includes(cryptoType)) {
        return {
          success: false,
          error: `Seller does not accept ${cryptoType}. Accepted currencies: ${product.acceptedCrypto.join(', ')}`
        };
      }

      // Calculate fees
      const platformFee = product.price * this.PLATFORM_FEE_PERCENT;
      const cnftharveyFee = product.price * this.CNFTHARVEY_FEE_PERCENT;
      const sellerAmount = product.price * this.SELLER_FEE_PERCENT;

      const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const order: OCommerceOrder = {
        id: orderId,
        buyerId,
        sellerId: product.sellerId,
        productId,
        amount: product.price,
        cryptoAmount: await this.convertToCrypto(product.price, cryptoType),
        cryptoType,
        transactionHash,
        status: 'pending',
        createdAt: new Date().toISOString(),
        receipt: {
          id: `receipt_${orderId}`,
          orderId,
          buyerId,
          sellerId: product.sellerId,
          productTitle: product.title,
          amount: product.price,
          platformFee,
          cnftharveyFee,
          sellerAmount,
          transactionHash,
          timestamp: new Date().toISOString()
        }
      };

      // Store order
      await this.storeOrder(order);

      // Process payment distribution
      await this.processPaymentDistribution(order);

      // Update product sales count
      await this.updateProductSales(productId);

      return {
        success: true,
        order
      };
    } catch (error) {
      console.error('Error purchasing product:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to purchase product'
      };
    }
  }

  /**
   * Get products by category or search
   */
  public async getProducts(filters?: {
    category?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    sellerId?: string;
  }): Promise<OCommerceProduct[]> {
    try {
      // This would query the database with filters
      // For now, return empty array as placeholder
      return [];
    } catch (error) {
      console.error('Error getting products:', error);
      return [];
    }
  }

  /**
   * Get seller's products
   */
  public async getSellerProducts(sellerId: string): Promise<OCommerceProduct[]> {
    try {
      return await this.getProducts({ sellerId });
    } catch (error) {
      console.error('Error getting seller products:', error);
      return [];
    }
  }

  /**
   * Get user's purchase history
   */
  public async getUserPurchaseHistory(userId: string): Promise<OCommerceOrder[]> {
    try {
      // This would query the database for user's orders
      return [];
    } catch (error) {
      console.error('Error getting user purchase history:', error);
      return [];
    }
  }

  /**
   * Get seller's sales history
   */
  public async getSellerSalesHistory(sellerId: string): Promise<OCommerceOrder[]> {
    try {
      // This would query the database for seller's orders
      return [];
    } catch (error) {
      console.error('Error getting seller sales history:', error);
      return [];
    }
  }

  /**
   * Get platform statistics
   */
  public async getPlatformStats(): Promise<OCommerceStats> {
    try {
      // This would calculate platform statistics
      return {
        totalSales: 0,
        totalRevenue: 0,
        platformRevenue: 0,
        cnftharveyRevenue: 0,
        sellerRevenue: 0,
        activeProducts: 0,
        activeSellers: 0
      };
    } catch (error) {
      console.error('Error getting platform stats:', error);
      return {
        totalSales: 0,
        totalRevenue: 0,
        platformRevenue: 0,
        cnftharveyRevenue: 0,
        sellerRevenue: 0,
        activeProducts: 0,
        activeSellers: 0
      };
    }
  }

  /**
   * Process payment distribution
   */
  private async processPaymentDistribution(order: OCommerceOrder): Promise<void> {
    try {
      // Distribute platform fee (5%)
      await this.distributePayment({
        recipient: 'platform_wallet',
        amount: order.receipt.platformFee,
        transactionHash: order.transactionHash,
        description: `Platform fee for order ${order.id}`
      });

      // Distribute to $cnftharvey (1%)
      await this.distributePayment({
        recipient: this.CNFTHARVEY_WALLET,
        amount: order.receipt.cnftharveyFee,
        transactionHash: order.transactionHash,
        description: `$cnftharvey fee for order ${order.id}`
      });

      // Distribute to seller (4%)
      await this.distributePayment({
        recipient: order.sellerId,
        amount: order.receipt.sellerAmount,
        transactionHash: order.transactionHash,
        description: `Seller payment for order ${order.id}`
      });
    } catch (error) {
      console.error('Error processing payment distribution:', error);
      throw error;
    }
  }

  /**
   * Convert USD to crypto
   */
  private async convertToCrypto(usdAmount: number, cryptoType: string): Promise<number> {
    try {
      // This would integrate with a price API
      // For now, return placeholder values
      const rates: { [key: string]: number } = {
        'ADA': 0.5,
        'BTC': 0.000025,
        'ETH': 0.0004,
        'USDC': 1
      };
      
      return usdAmount * (rates[cryptoType] || 1);
    } catch (error) {
      console.error('Error converting to crypto:', error);
      return usdAmount;
    }
  }

  /**
   * Get seller name
   */
  private async getSellerName(sellerId: string): Promise<string> {
    try {
      // This would query user data
      return `Seller_${sellerId.substring(0, 8)}`;
    } catch (error) {
      console.error('Error getting seller name:', error);
      return 'Unknown Seller';
    }
  }

  /**
   * Get seller's crypto watchlist
   */
  private async getSellerWatchlist(sellerId: string): Promise<string[]> {
    try {
      // This would query user's watchlist from their profile
      // Default watchlist: ADA, BTC, SNEK, PY, CO, USDC, USDT, USDM
      const defaultWatchlist = ['ADA', 'BTC', 'SNEK', 'PY', 'CO', 'USDC', 'USDT', 'USDM'];
      
      // For now, return default watchlist
      // In production, this would query the user's actual watchlist
      return defaultWatchlist;
    } catch (error) {
      console.error('Error getting seller watchlist:', error);
      return ['ADA', 'BTC', 'SNEK', 'PY', 'CO', 'USDC', 'USDT', 'USDM']; // Fallback to default
    }
  }

  /**
   * Update seller's crypto watchlist
   */
  public async updateSellerWatchlist(
    sellerId: string,
    watchlist: string[]
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Validate crypto types
      const validCryptos = ['ADA', 'BTC', 'ETH', 'USDC', 'USDT', 'DOGE', 'MATIC', 'SOL'];
      const invalidCryptos = watchlist.filter(crypto => !validCryptos.includes(crypto));
      
      if (invalidCryptos.length > 0) {
        return {
          success: false,
          error: `Invalid crypto types: ${invalidCryptos.join(', ')}. Valid types: ${validCryptos.join(', ')}`
        };
      }

      // Store updated watchlist
      await this.storeSellerWatchlist(sellerId, watchlist);

      // Update all active products to reflect new accepted crypto
      await this.updateProductAcceptedCrypto(sellerId, watchlist);

      return {
        success: true
      };
    } catch (error) {
      console.error('Error updating seller watchlist:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update watchlist'
      };
    }
  }

  /**
   * Get available crypto types for seller
   */
  public getAvailableCryptoTypes(): string[] {
    return ['ADA', 'BTC', 'ETH', 'USDC', 'USDC+', 'USDT', 'USDT+', 'DOGE', 'MATIC', 'SOL'];
  }

  /**
   * Get crypto type info including bridged status
   */
  public getCryptoTypeInfo(cryptoType: string): {
    name: string;
    symbol: string;
    isBridged: boolean;
    bridgeInfo?: string;
    icon: string;
  } {
    const cryptoInfo: { [key: string]: any } = {
      'ADA': { name: 'Cardano', symbol: 'ADA', isBridged: false, icon: '₳' },
      'BTC': { name: 'Bitcoin', symbol: 'BTC', isBridged: false, icon: '₿' },
      'ETH': { name: 'Ethereum', symbol: 'ETH', isBridged: false, icon: 'Ξ' },
      'USDC': { name: 'USD Coin', symbol: 'USDC', isBridged: false, icon: '💵' },
      'USDC+': { 
        name: 'USD Coin (Bridged)', 
        symbol: 'USDC+', 
        isBridged: true, 
        bridgeInfo: 'Bridged to Cardano via Milkomeda or other bridge',
        icon: '💵+' 
      },
      'USDT': { name: 'Tether', symbol: 'USDT', isBridged: false, icon: '💵' },
      'USDT+': { 
        name: 'Tether (Bridged)', 
        symbol: 'USDT+', 
        isBridged: true, 
        bridgeInfo: 'Bridged to Cardano via Milkomeda or other bridge',
        icon: '💵+' 
      },
      'DOGE': { name: 'Dogecoin', symbol: 'DOGE', isBridged: false, icon: '🐕' },
      'MATIC': { name: 'Polygon', symbol: 'MATIC', isBridged: false, icon: '🔷' },
      'SOL': { name: 'Solana', symbol: 'SOL', isBridged: false, icon: '☀️' }
    };

    return cryptoInfo[cryptoType] || {
      name: cryptoType,
      symbol: cryptoType,
      isBridged: false,
      icon: '💰'
    };
  }

  /**
   * Validate bridged crypto types
   */
  public validateBridgedCrypto(cryptoType: string): {
    isValid: boolean;
    isBridged: boolean;
    bridgeInfo?: string;
    error?: string;
  } {
    const cryptoInfo = this.getCryptoTypeInfo(cryptoType);
    
    if (cryptoInfo.isBridged) {
      // Additional validation for bridged tokens
      if (cryptoType.endsWith('+')) {
        return {
          isValid: true,
          isBridged: true,
          bridgeInfo: cryptoInfo.bridgeInfo
        };
      } else {
        return {
          isValid: false,
          isBridged: false,
          error: 'Bridged token must end with + (e.g., USDC+ instead of USDC)'
        };
      }
    }

    return {
      isValid: true,
      isBridged: false
    };
  }

  /**
   * Store product
   */
  private async storeProduct(product: OCommerceProduct): Promise<void> {
    console.log('Storing product:', product);
  }

  /**
   * Get product
   */
  private async getProduct(productId: string): Promise<OCommerceProduct | null> {
    console.log('Getting product:', productId);
    return null; // Placeholder
  }

  /**
   * Store order
   */
  private async storeOrder(order: OCommerceOrder): Promise<void> {
    console.log('Storing order:', order);
  }

  /**
   * Update product sales count
   */
  private async updateProductSales(productId: string): Promise<void> {
    console.log('Updating product sales for:', productId);
  }

  /**
   * Distribute payment
   */
  private async distributePayment(payment: {
    recipient: string;
    amount: number;
    transactionHash: string;
    description: string;
  }): Promise<void> {
    console.log('Distributing payment:', payment);
  }

  /**
   * Store seller watchlist
   */
  private async storeSellerWatchlist(sellerId: string, watchlist: string[]): Promise<void> {
    console.log('Storing seller watchlist:', sellerId, watchlist);
  }

  /**
   * Update product accepted crypto
   */
  private async updateProductAcceptedCrypto(sellerId: string, watchlist: string[]): Promise<void> {
    console.log('Updating product accepted crypto for seller:', sellerId, watchlist);
  }

  /**
   * Get revenue breakdown for order
   */
  public getRevenueBreakdown(orderAmount: number): {
    platformFee: number;
    cnftharveyFee: number;
    sellerAmount: number;
    total: number;
  } {
    const platformFee = orderAmount * this.PLATFORM_FEE_PERCENT;
    const cnftharveyFee = orderAmount * this.CNFTHARVEY_FEE_PERCENT;
    const sellerAmount = orderAmount * this.SELLER_FEE_PERCENT;
    
    return {
      platformFee,
      cnftharveyFee,
      sellerAmount,
      total: platformFee + cnftharveyFee + sellerAmount
    };
  }

  /**
   * Process payment with new burn mechanics
   * SNEK: 100% to $SNEKBURN
   * All other currencies: 100% to $cnftharvey
   */
  public async processPaymentWithBurnMechanics(
    currency: string,
    amount: number,
    transactionHash: string,
    description: string
  ): Promise<{
    success: boolean;
    burnAddress: string;
    burnAmount: number;
    error?: string;
  }> {
    try {
      let burnAddress: string;
      let burnAmount: number;

      if (currency === 'SNEK') {
        // 100% of SNEK goes to $SNEKBURN
        burnAddress = this.SNEK_BURN_WALLET;
        burnAmount = amount;
      } else {
        // 100% of all other currencies go to $cnftharvey
        burnAddress = this.CNFTHARVEY_WALLET;
        burnAmount = amount;
      }

      // Process the burn transaction
      await this.distributePayment({
        recipient: burnAddress,
        amount: burnAmount,
        transactionHash,
        description: `${description} - ${currency} burn`
      });

      return {
        success: true,
        burnAddress,
        burnAmount
      };
    } catch (error) {
      return {
        success: false,
        burnAddress: '',
        burnAmount: 0,
        error: error instanceof Error ? error.message : 'Payment processing failed'
      };
    }
  }

  /**
   * Validate product data
   */
  public validateProductData(data: any): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    
    if (!data.title || data.title.length < 3) {
      errors.push('Title must be at least 3 characters');
    }
    
    if (!data.description || data.description.length < 10) {
      errors.push('Description must be at least 10 characters');
    }
    
    if (!data.price || data.price <= 0) {
      errors.push('Price must be greater than 0');
    }
    
    if (!data.category) {
      errors.push('Category is required');
    }
    
    if (!data.images || data.images.length === 0) {
      errors.push('At least one image is required');
    }

    // IRL Ticket specific validation
    if (data.productType === 'irl_ticket' && data.ticketDetails) {
      const ticketErrors = this.validateTicketDetails(data.ticketDetails);
      errors.push(...ticketErrors);
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate IRL ticket details
   */
  public validateTicketDetails(ticketDetails: IRLTicketDetails): string[] {
    const errors: string[] = [];
    
    if (!ticketDetails.eventName || ticketDetails.eventName.length < 3) {
      errors.push('Event name must be at least 3 characters');
    }
    
    if (!ticketDetails.eventDate) {
      errors.push('Event date is required');
    } else {
      const eventDate = new Date(ticketDetails.eventDate);
      const now = new Date();
      if (eventDate <= now) {
        errors.push('Event date must be in the future');
      }
    }
    
    if (!ticketDetails.venue || ticketDetails.venue.length < 3) {
      errors.push('Venue name must be at least 3 characters');
    }
    
    if (!ticketDetails.venueAddress || ticketDetails.venueAddress.length < 10) {
      errors.push('Venue address must be at least 10 characters');
    }
    
    if (!ticketDetails.city || ticketDetails.city.length < 2) {
      errors.push('City is required');
    }
    
    if (!ticketDetails.country || ticketDetails.country.length < 2) {
      errors.push('Country is required');
    }
    
    if (!ticketDetails.contactInfo?.organizerName || ticketDetails.contactInfo.organizerName.length < 2) {
      errors.push('Organizer name is required');
    }
    
    if (!ticketDetails.contactInfo?.organizerEmail || !this.isValidEmail(ticketDetails.contactInfo.organizerEmail)) {
      errors.push('Valid organizer email is required');
    }
    
    if (!ticketDetails.contactInfo?.supportEmail || !this.isValidEmail(ticketDetails.contactInfo.supportEmail)) {
      errors.push('Valid support email is required');
    }
    
    return errors;
  }

  /**
   * Generate QR code for IRL ticket
   */
  public async generateTicketQRCode(ticketId: string, orderId: string): Promise<string> {
    try {
      // In a real implementation, this would generate a QR code
      // For now, return a mock QR code data URL
      const qrData = {
        ticketId,
        orderId,
        timestamp: new Date().toISOString(),
        verification: this.generateVerificationHash(ticketId, orderId)
      };
      
      // Mock QR code generation - in production, use a QR code library
      return `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==`;
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  /**
   * Generate barcode for IRL ticket
   */
  public async generateTicketBarcode(ticketId: string, orderId: string): Promise<string> {
    try {
      // In a real implementation, this would generate a barcode
      // For now, return a mock barcode
      return `${ticketId}-${orderId}-${Date.now()}`;
    } catch (error) {
      console.error('Error generating barcode:', error);
      throw new Error('Failed to generate barcode');
    }
  }

  /**
   * Validate ticket at venue
   */
  public async validateTicketAtVenue(ticketId: string, orderId: string): Promise<{
    isValid: boolean;
    ticket?: OCommerceProduct;
    order?: OCommerceOrder;
    error?: string;
  }> {
    try {
      // In a real implementation, this would check the database
      // For now, return mock validation
      return {
        isValid: true,
        ticket: undefined, // Would be populated from database
        order: undefined   // Would be populated from database
      };
    } catch (error) {
      console.error('Error validating ticket:', error);
      return {
        isValid: false,
        error: 'Failed to validate ticket'
      };
    }
  }

  /**
   * Get IRL tickets by event date range
   */
  public async getIRLTicketsByDateRange(
    startDate: string,
    endDate: string,
    filters?: {
      city?: string;
      country?: string;
      ticketType?: string;
      maxPrice?: number;
    }
  ): Promise<OCommerceProduct[]> {
    try {
      // In a real implementation, this would query the database
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Error getting IRL tickets by date range:', error);
      return [];
    }
  }

  /**
   * Get IRL tickets by location
   */
  public async getIRLTicketsByLocation(
    city: string,
    country: string,
    radiusKm?: number
  ): Promise<OCommerceProduct[]> {
    try {
      // In a real implementation, this would query the database with location filtering
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Error getting IRL tickets by location:', error);
      return [];
    }
  }

  /**
   * Helper method to validate email
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Helper method to generate verification hash
   */
  private generateVerificationHash(ticketId: string, orderId: string): string {
    // In a real implementation, this would generate a secure hash
    // For now, return a mock hash
    return `${ticketId}-${orderId}-${Date.now()}`.split('').reverse().join('');
  }
}

export default OCommerceService;
