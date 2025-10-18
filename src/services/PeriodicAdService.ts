import { Platform } from 'react-native';

// Extend Window interface for AdSense
declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

interface PeriodicAdConfig {
  minInterval: number; // 10 minutes in milliseconds
  maxInterval: number; // 30 minutes in milliseconds
  adSlotId: string;
  clientId: string;
}

interface PeriodicAdState {
  isAdAvailable: boolean;
  lastAdShown: number;
  nextAdTime: number;
  adElement: HTMLElement | null;
}

class PeriodicAdService {
  private static instance: PeriodicAdService;
  private config: PeriodicAdConfig;
  private state: PeriodicAdState;
  private intervalTimer: NodeJS.Timeout | null = null;
  private adContainer: HTMLElement | null = null;

  private constructor() {
    this.config = {
      minInterval: 10 * 60 * 1000, // 10 minutes
      maxInterval: 30 * 60 * 1000, // 30 minutes
      adSlotId: 'ca-app-pub-3940256099942544/6300978111', // Test AdSense slot
      clientId: 'ca-pub-3940256099942544' // Test AdSense client ID
    };

    this.state = {
      isAdAvailable: false,
      lastAdShown: 0,
      nextAdTime: 0,
      adElement: null
    };

    this.initializePeriodicAds();
  }

  public static getInstance(): PeriodicAdService {
    if (!PeriodicAdService.instance) {
      PeriodicAdService.instance = new PeriodicAdService();
    }
    return PeriodicAdService.instance;
  }

  private async initializePeriodicAds() {
    if (Platform.OS !== 'web') {
      console.log('Periodic ads only supported on web platform');
      return;
    }

    try {
      // Load AdSense script if not already loaded
      if (!window.adsbygoogle) {
        await this.loadAdSenseScript();
      }

      // Calculate next ad time
      this.calculateNextAdTime();
      
      // Start the periodic ad timer
      this.startPeriodicAdTimer();

      console.log('Periodic AdSense ads initialized');
    } catch (error) {
      console.error('Error initializing periodic ads:', error);
    }
  }

  private async loadAdSenseScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') {
        reject(new Error('Window not available'));
        return;
      }

      // Check if script already exists
      if (document.querySelector('script[src*="adsbygoogle.js"]')) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${this.config.clientId}`;
      script.crossOrigin = 'anonymous';
      
      script.onload = () => {
        console.log('AdSense script loaded for periodic ads');
        resolve();
      };
      
      script.onerror = () => {
        console.error('Failed to load AdSense script for periodic ads');
        reject(new Error('Failed to load AdSense script'));
      };
      
      document.head.appendChild(script);
    });
  }

  private calculateNextAdTime() {
    const now = Date.now();
    const randomInterval = Math.random() * (this.config.maxInterval - this.config.minInterval) + this.config.minInterval;
    this.state.nextAdTime = now + randomInterval;
    this.state.isAdAvailable = false;
  }

  private startPeriodicAdTimer() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
    }

    this.intervalTimer = setInterval(() => {
      const now = Date.now();
      if (now >= this.state.nextAdTime && !this.state.isAdAvailable) {
        this.state.isAdAvailable = true;
        this.state.lastAdShown = now;
        console.log('Periodic ad is now available');
        
        // Notify components that ad is available
        this.notifyAdAvailable();
      }
    }, 1000); // Check every second
  }

  private notifyAdAvailable() {
    // Dispatch custom event for components to listen to
    const event = new CustomEvent('periodicAdAvailable', {
      detail: { adSlotId: this.config.adSlotId, clientId: this.config.clientId }
    });
    window.dispatchEvent(event);
  }

  public isAdAvailable(): boolean {
    return this.state.isAdAvailable;
  }

  public getTimeUntilNextAd(): number {
    const now = Date.now();
    return Math.max(0, this.state.nextAdTime - now);
  }

  public async showPeriodicAd(containerId: string): Promise<boolean> {
    if (Platform.OS !== 'web') {
      console.log('Periodic ads only supported on web platform');
      return false;
    }

    // Check if user has ad-free status
    try {
      const DonationAdFreeService = (await import('./DonationAdFreeService')).default as any;
      const donationService = DonationAdFreeService.getInstance();
      
      // For now, we'll assume userId is available from context
      const userId = 'current_user'; // This should come from your auth context
      const isAdFree = await donationService.isUserAdFree(userId);
      
      if (isAdFree) {
        console.log('User has ad-free status, skipping periodic ad');
        return false;
      }
    } catch (error) {
      console.error('Error checking ad-free status:', error);
    }

    // By default, don't show periodic ads - encourage donations instead
    console.log('Periodic ads disabled by default. Encourage users to donate to support content creators.');
    return false;

    // The following code is kept for reference but disabled by default
    /*
    if (!this.state.isAdAvailable) {
      console.log('No periodic ad available yet');
      return false;
    }

    try {
      const container = document.getElementById(containerId);
      if (!container) {
        console.error('Ad container not found:', containerId);
        return false;
      }

      // Clear any existing ad
      container.innerHTML = '';

      // Create new ad element
      const adElement = document.createElement('ins');
      adElement.className = 'adsbygoogle';
      adElement.style.display = 'block';
      adElement.style.width = '100%';
      adElement.style.minHeight = '250px';
      adElement.setAttribute('data-ad-client', this.config.clientId);
      adElement.setAttribute('data-ad-slot', this.config.adSlotId);
      adElement.setAttribute('data-ad-format', 'auto');
      adElement.setAttribute('data-full-width-responsive', 'true');

      container.appendChild(adElement);

      // Push ad to AdSense
      (window.adsbygoogle = window.adsbygoogle || []).push({});

      this.state.adElement = adElement;
      this.state.isAdAvailable = false;

      // Calculate next ad time
      this.calculateNextAdTime();

      console.log('Periodic ad displayed successfully');
      return true;
    } catch (error) {
      console.error('Error showing periodic ad:', error);
      return false;
    }
  }

  public hidePeriodicAd(containerId: string) {
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = '';
    }
    this.state.adElement = null;
  }

  public destroy() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    
    if (this.state.adElement) {
      this.state.adElement.remove();
      this.state.adElement = null;
    }
  }
}

export default PeriodicAdService;
