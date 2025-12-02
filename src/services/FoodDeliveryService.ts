/**
 * Food Delivery Service
 * 
 * Enhanced food delivery with:
 * - Discovery page for browsing menus and what's in the area
 * - Ready meals from supermarkets (cheap lunch, on-the-go, construction workers, quick in-oven at home)
 * - Ghost kitchens
 * - Healthy in-the-oven and premade ready meals
 * - Integration with Deliveroo, Starbucks, McDonald's, Uber Eats
 * - Use maps for local ones from map APIs
 * - Frive meals as Parent OAuth
 * - Discovery and shopping integration
 */

export interface FoodDeliveryProvider {
  id: string;
  name: string;
  type: 'restaurant' | 'fast_food' | 'cafe' | 'ghost_kitchen' | 'supermarket' | 'ready_meal';
  logo?: string;
  description?: string;
  cuisines: string[];
  rating?: number;
  deliveryTime?: string;
  minimumOrder?: number;
  deliveryFee?: number;
  isOpen: boolean;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
  };
  integrationType: 'deliveroo' | 'uber_eats' | 'starbucks' | 'mcdonalds' | 'local' | 'supermarket' | 'ghost_kitchen';
  menuUrl?: string;
  apiKey?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  category: string;
  image?: string;
  dietaryInfo?: string[]; // e.g., ['vegetarian', 'vegan', 'gluten-free']
  available: boolean;
  preparationTime?: number; // minutes
}

export interface Menu {
  providerId: string;
  providerName: string;
  items: MenuItem[];
  categories: string[];
  lastUpdated: string;
}

export interface ReadyMeal extends MenuItem {
  type: 'microwave' | 'oven' | 'cold' | 'hot';
  shelfLife?: number; // days
  nutritionalInfo?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  };
  suitableFor: string[]; // e.g., ['on-the-go', 'construction', 'office', 'home']
}

export interface DeliveryOrder {
  id: string;
  providerId: string;
  items: Array<{
    itemId: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  currency: string;
  deliveryAddress: {
    lat: number;
    lng: number;
    address: string;
  };
  estimatedDeliveryTime: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  createdAt: string;
  userId: string;
  paymentMethod?: string;
  splitPayment?: boolean; // Card splits for delivery
}

export interface DiscoveryFilter {
  cuisine?: string[];
  priceRange?: { min: number; max: number };
  dietaryRequirements?: string[];
  deliveryTime?: number; // max minutes
  rating?: number; // minimum rating
  type?: FoodDeliveryProvider['type'][];
  readyMealType?: ReadyMeal['type'][];
  suitableFor?: string[];
  location?: {
    lat: number;
    lng: number;
    radius: number; // km
  };
}

class FoodDeliveryService {
  private static instance: FoodDeliveryService;
  private providers: Map<string, FoodDeliveryProvider> = new Map();
  private menus: Map<string, Menu> = new Map();
  private readyMeals: Map<string, ReadyMeal[]> = new Map();
  private orders: Map<string, DeliveryOrder> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): FoodDeliveryService {
    if (!FoodDeliveryService.instance) {
      FoodDeliveryService.instance = new FoodDeliveryService();
    }
    return FoodDeliveryService.instance;
  }

  /**
   * Initialize delivery providers
   */
  private initializeProviders(): void {
    // Deliveroo integration
    this.providers.set('deliveroo', {
      id: 'deliveroo',
      name: 'Deliveroo',
      type: 'restaurant',
      cuisines: ['all'],
      isOpen: true,
      location: { lat: 0, lng: 0, address: '', city: '' },
      integrationType: 'deliveroo',
    });

    // Uber Eats integration
    this.providers.set('uber_eats', {
      id: 'uber_eats',
      name: 'Uber Eats',
      type: 'restaurant',
      cuisines: ['all'],
      isOpen: true,
      location: { lat: 0, lng: 0, address: '', city: '' },
      integrationType: 'uber_eats',
    });

    // Starbucks integration
    this.providers.set('starbucks', {
      id: 'starbucks',
      name: 'Starbucks',
      type: 'cafe',
      cuisines: ['coffee', 'pastries', 'sandwiches'],
      isOpen: true,
      location: { lat: 0, lng: 0, address: '', city: '' },
      integrationType: 'starbucks',
    });

    // McDonald's integration
    this.providers.set('mcdonalds', {
      id: 'mcdonalds',
      name: "McDonald's",
      type: 'fast_food',
      cuisines: ['burgers', 'fries', 'breakfast'],
      isOpen: true,
      location: { lat: 0, lng: 0, address: '', city: '' },
      integrationType: 'mcdonalds',
    });
  }

  /**
   * Discover food delivery options in area
   * Uses map APIs for local ones
   */
  async discoverFood(options: {
    location: { lat: number; lng: number };
    radius?: number; // km, default 5
    filters?: DiscoveryFilter;
  }): Promise<{
    providers: FoodDeliveryProvider[];
    readyMeals: ReadyMeal[];
    localRestaurants: FoodDeliveryProvider[];
  }> {
    try {
      const radius = options.radius || 5;
      const filters = options.filters || {};

      // Get providers from integrated services
      const integratedProviders = await this.getIntegratedProviders(options.location, radius, filters);

      // Get local restaurants from map APIs
      const localRestaurants = await this.getLocalRestaurantsFromMaps(options.location, radius, filters);

      // Get ready meals from supermarkets
      const readyMeals = await this.getReadyMeals(options.location, radius, filters);

      // Get ghost kitchens
      const ghostKitchens = await this.getGhostKitchens(options.location, radius, filters);

      return {
        providers: [...integratedProviders, ...ghostKitchens],
        readyMeals,
        localRestaurants,
      };
    } catch (error) {
      console.error('Error discovering food:', error);
      return {
        providers: [],
        readyMeals: [],
        localRestaurants: [],
      };
    }
  }

  /**
   * Get integrated providers (Deliveroo, Uber Eats, etc.)
   */
  private async getIntegratedProviders(
    location: { lat: number; lng: number },
    radius: number,
    filters: DiscoveryFilter
  ): Promise<FoodDeliveryProvider[]> {
    const providers: FoodDeliveryProvider[] = [];

    // In production, would call actual APIs
    // For now, return configured providers
    for (const provider of this.providers.values()) {
      if (provider.integrationType === 'deliveroo' || provider.integrationType === 'uber_eats') {
        providers.push({
          ...provider,
          location: {
            ...provider.location,
            lat: location.lat,
            lng: location.lng,
            address: 'Near you',
            city: 'Your area',
          },
        });
      }
    }

    return this.applyFilters(providers, filters);
  }

  /**
   * Get local restaurants from map APIs
   */
  private async getLocalRestaurantsFromMaps(
    location: { lat: number; lng: number },
    radius: number,
    filters: DiscoveryFilter
  ): Promise<FoodDeliveryProvider[]> {
    try {
      // In production, would use Google Maps Places API or similar
      // For now, return mock data
      return [];
    } catch (error) {
      console.error('Error getting local restaurants:', error);
      return [];
    }
  }

  /**
   * Get ready meals from supermarkets
   * Cheap lunch, on-the-go, construction workers, quick in-oven at home
   */
  async getReadyMeals(
    location: { lat: number; lng: number },
    radius: number,
    filters?: DiscoveryFilter
  ): Promise<ReadyMeal[]> {
    try {
      // In production, would query supermarket APIs (Kroger, Target, etc.)
      const readyMeals: ReadyMeal[] = [];

      // Example ready meals
      const exampleMeals: ReadyMeal[] = [
        {
          id: 'meal_1',
          name: 'Chicken & Rice Bowl',
          description: 'Pre-cooked chicken with rice and vegetables',
          price: 4.99,
          currency: 'USD',
          category: 'ready_meal',
          type: 'microwave',
          shelfLife: 3,
          available: true,
          suitableFor: ['on-the-go', 'construction', 'office'],
          nutritionalInfo: {
            calories: 450,
            protein: 25,
            carbs: 45,
            fat: 12,
          },
        },
        {
          id: 'meal_2',
          name: 'Pasta Bake',
          description: 'Ready to heat pasta bake',
          price: 5.99,
          currency: 'USD',
          category: 'ready_meal',
          type: 'oven',
          shelfLife: 5,
          available: true,
          suitableFor: ['home', 'office'],
          nutritionalInfo: {
            calories: 520,
            protein: 20,
            carbs: 60,
            fat: 18,
          },
        },
      ];

      return this.applyReadyMealFilters(exampleMeals, filters);
    } catch (error) {
      console.error('Error getting ready meals:', error);
      return [];
    }
  }

  /**
   * Get ghost kitchens
   */
  private async getGhostKitchens(
    location: { lat: number; lng: number },
    radius: number,
    filters: DiscoveryFilter
  ): Promise<FoodDeliveryProvider[]> {
    // Ghost kitchens are delivery-only restaurants
    return [];
  }

  /**
   * Get menu for a provider
   */
  async getMenu(providerId: string): Promise<Menu | null> {
    try {
      // Check cache first
      const cached = this.menus.get(providerId);
      if (cached) {
        return cached;
      }

      // Fetch menu from provider API
      const provider = this.providers.get(providerId);
      if (!provider) {
        return null;
      }

      // In production, would call actual provider APIs
      const menu: Menu = {
        providerId,
        providerName: provider.name,
        items: [],
        categories: [],
        lastUpdated: new Date().toISOString(),
      };

      this.menus.set(providerId, menu);
      return menu;
    } catch (error) {
      console.error('Error getting menu:', error);
      return null;
    }
  }

  /**
   * Create delivery order
   */
  async createOrder(params: {
    providerId: string;
    items: Array<{ itemId: string; quantity: number }>;
    deliveryAddress: { lat: number; lng: number; address: string };
    userId: string;
    paymentMethod?: string;
    splitPayment?: boolean;
  }): Promise<{ success: boolean; order?: DeliveryOrder; error?: string }> {
    try {
      const provider = this.providers.get(params.providerId);
      if (!provider) {
        return { success: false, error: 'Provider not found' };
      }

      const menu = await this.getMenu(params.providerId);
      if (!menu) {
        return { success: false, error: 'Menu not found' };
      }

      // Calculate total
      let totalAmount = 0;
      const orderItems: DeliveryOrder['items'] = [];

      for (const item of params.items) {
        const menuItem = menu.items.find(m => m.id === item.itemId);
        if (!menuItem || !menuItem.available) {
          return { success: false, error: `Item ${item.itemId} not available` };
        }

        const itemTotal = menuItem.price * item.quantity;
        totalAmount += itemTotal;

        orderItems.push({
          itemId: item.itemId,
          name: menuItem.name,
          quantity: item.quantity,
          price: itemTotal,
        });
      }

      // Add delivery fee
      if (provider.deliveryFee) {
        totalAmount += provider.deliveryFee;
      }

      const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const order: DeliveryOrder = {
        id: orderId,
        providerId: params.providerId,
        items: orderItems,
        totalAmount,
        currency: 'USD',
        deliveryAddress: params.deliveryAddress,
        estimatedDeliveryTime: provider.deliveryTime || '30-45 minutes',
        status: 'pending',
        createdAt: new Date().toISOString(),
        userId: params.userId,
        paymentMethod: params.paymentMethod,
        splitPayment: params.splitPayment,
      };

      this.orders.set(orderId, order);

      return { success: true, order };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create order',
      };
    }
  }

  /**
   * Apply filters to providers
   */
  private applyFilters(providers: FoodDeliveryProvider[], filters: DiscoveryFilter): FoodDeliveryProvider[] {
    let filtered = [...providers];

    if (filters.type && filters.type.length > 0) {
      filtered = filtered.filter(p => filters.type!.includes(p.type));
    }

    if (filters.rating) {
      filtered = filtered.filter(p => (p.rating || 0) >= filters.rating!);
    }

    if (filters.cuisine && filters.cuisine.length > 0) {
      filtered = filtered.filter(p =>
        p.cuisines.some(c => filters.cuisine!.some(fc => c.toLowerCase().includes(fc.toLowerCase())))
      );
    }

    return filtered;
  }

  /**
   * Apply filters to ready meals
   */
  private applyReadyMealFilters(meals: ReadyMeal[], filters?: DiscoveryFilter): ReadyMeal[] {
    if (!filters) return meals;

    let filtered = [...meals];

    if (filters.readyMealType && filters.readyMealType.length > 0) {
      filtered = filtered.filter(m => filters.readyMealType!.includes(m.type));
    }

    if (filters.suitableFor && filters.suitableFor.length > 0) {
      filtered = filtered.filter(m =>
        m.suitableFor.some(s => filters.suitableFor!.includes(s))
      );
    }

    if (filters.priceRange) {
      filtered = filtered.filter(
        m => m.price >= filters.priceRange!.min && m.price <= filters.priceRange!.max
      );
    }

    return filtered;
  }

  /**
   * Get order by ID
   */
  getOrder(orderId: string): DeliveryOrder | undefined {
    return this.orders.get(orderId);
  }

  /**
   * Get user orders
   */
  getUserOrders(userId: string): DeliveryOrder[] {
    return Array.from(this.orders.values()).filter(o => o.userId === userId);
  }
}

export default FoodDeliveryService.getInstance();

