/**
 * SoftwareShopService - Manages software products in the shop
 * All products are labeled as "Free" and can be connected via OAuth
 */

export interface SoftwareProduct {
  id: string;
  name: string;
  type: 'vpn' | 'password_manager' | 'authenticator' | 'security' | 'software';
  description: string;
  url: string;
  icon: string;
  oauthProvider?: string; // OAuth provider needed to connect (if applicable)
  isFree: boolean; // Always true for these products
  category: 'vpn' | 'password_manager' | 'authenticator' | 'security' | 'other';
}

class SoftwareShopService {
  private static instance: SoftwareShopService;
  private products: SoftwareProduct[] = [];

  private constructor() {
    this.initializeProducts();
  }

  public static getInstance(): SoftwareShopService {
    if (!SoftwareShopService.instance) {
      SoftwareShopService.instance = new SoftwareShopService();
    }
    return SoftwareShopService.instance;
  }

  private initializeProducts(): void {
    this.products = [
      // VPN Products
      {
        id: 'nordvpn',
        name: 'NordVPN',
        type: 'vpn',
        description: 'VPN service with data removal',
        url: 'https://nordvpn.com/',
        icon: 'shield-half',
        category: 'vpn',
        isFree: true,
      },
      {
        id: 'surfshark',
        name: 'Surfshark',
        type: 'vpn',
        description: 'Incogni data removal + VPN',
        url: 'https://surfshark.com/',
        icon: 'water',
        category: 'vpn',
        isFree: true,
      },
      {
        id: 'mullvad',
        name: 'Mullvad',
        type: 'vpn',
        description: 'Privacy-focused VPN',
        url: 'https://mullvad.net/',
        icon: 'lock-closed',
        category: 'vpn',
        isFree: true,
      },
      {
        id: 'protonvpn',
        name: 'Proton VPN',
        type: 'vpn',
        description: 'Secure VPN service',
        url: 'https://protonvpn.com/',
        icon: 'key',
        category: 'vpn',
        isFree: true,
      },
      {
        id: 'ivpn',
        name: 'IVPN',
        type: 'vpn',
        description: 'Privacy-first VPN',
        url: 'https://www.ivpn.net/',
        icon: 'shield',
        category: 'vpn',
        isFree: true,
      },
      {
        id: 'warp',
        name: 'Cloudflare WARP',
        type: 'vpn',
        description: 'Fast and secure VPN',
        url: 'https://1.1.1.1/',
        icon: 'cloud',
        category: 'vpn',
        isFree: true,
      },
      
      // Password Managers
      {
        id: 'nordvpn-pm',
        name: 'NordVPN Password Manager',
        type: 'password_manager',
        description: 'Secure password management',
        url: 'https://nordpass.com/',
        icon: 'key-outline',
        category: 'password_manager',
        isFree: true,
        oauthProvider: 'nordvpn',
      },
      {
        id: 'surfshark-pm',
        name: 'Surfshark Password Manager',
        type: 'password_manager',
        description: 'Password manager with VPN',
        url: 'https://surfshark.com/password-manager',
        icon: 'key-outline',
        category: 'password_manager',
        isFree: true,
        oauthProvider: 'surfshark',
      },
      {
        id: 'google-pm',
        name: 'Google Password Manager',
        type: 'password_manager',
        description: 'Built-in Google password management',
        url: 'https://passwords.google.com/',
        icon: 'logo-google',
        category: 'password_manager',
        isFree: true,
        oauthProvider: 'google',
      },
      {
        id: 'microsoft-pm',
        name: 'Microsoft Password Manager',
        type: 'password_manager',
        description: 'Microsoft account password management',
        url: 'https://account.microsoft.com/security',
        icon: 'logo-microsoft',
        category: 'password_manager',
        isFree: true,
        oauthProvider: 'microsoft',
      },
      
      // Authenticators
      {
        id: 'google-auth',
        name: 'Google Authenticator',
        type: 'authenticator',
        description: 'Two-factor authentication app',
        url: 'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2',
        icon: 'shield-checkmark',
        category: 'authenticator',
        isFree: true,
        oauthProvider: 'google',
      },
      {
        id: 'microsoft-auth',
        name: 'Microsoft Authenticator',
        type: 'authenticator',
        description: 'Microsoft 2FA app',
        url: 'https://www.microsoft.com/en-us/security/mobile-authenticator-app',
        icon: 'shield-checkmark',
        category: 'authenticator',
        isFree: true,
        oauthProvider: 'microsoft',
      },
      
      // Security Software
      {
        id: 'norton-360',
        name: 'Norton 360',
        type: 'security',
        description: 'Comprehensive security suite',
        url: 'https://us.norton.com/products/norton-360',
        icon: 'shield',
        category: 'security',
        isFree: true,
      },
      {
        id: 'strategy-software',
        name: 'Strategy Software',
        type: 'software',
        description: 'Strategic planning and management tools',
        url: '#',
        icon: 'analytics',
        category: 'other',
        isFree: true,
      },
    ];
  }

  /**
   * Get all software products
   */
  public getAllProducts(): SoftwareProduct[] {
    return this.products;
  }

  /**
   * Get products by category
   */
  public getProductsByCategory(category: SoftwareProduct['category']): SoftwareProduct[] {
    return this.products.filter(p => p.category === category);
  }

  /**
   * Get products by type
   */
  public getProductsByType(type: SoftwareProduct['type']): SoftwareProduct[] {
    return this.products.filter(p => p.type === type);
  }

  /**
   * Get VPN products
   */
  public getVPNProducts(): SoftwareProduct[] {
    return this.getProductsByCategory('vpn');
  }

  /**
   * Get password manager products
   */
  public getPasswordManagerProducts(): SoftwareProduct[] {
    return this.getProductsByCategory('password_manager');
  }

  /**
   * Get authenticator products
   */
  public getAuthenticatorProducts(): SoftwareProduct[] {
    return this.getProductsByCategory('authenticator');
  }

  /**
   * Get product by ID
   */
  public getProductById(id: string): SoftwareProduct | undefined {
    return this.products.find(p => p.id === id);
  }

  /**
   * Search products by name
   */
  public searchProducts(query: string): SoftwareProduct[] {
    const lowerQuery = query.toLowerCase();
    return this.products.filter(p => 
      p.name.toLowerCase().includes(lowerQuery) ||
      p.description.toLowerCase().includes(lowerQuery)
    );
  }
}

export default SoftwareShopService;


