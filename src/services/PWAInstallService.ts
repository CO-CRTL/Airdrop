import AsyncStorage from '@react-native-async-storage/async-storage';

interface InstallationStatus {
  isInstalled: boolean;
  hasBookmarked: boolean;
  hasDismissed: boolean;
  dismissedAt?: string;
  installedAt?: string;
  bookmarkedAt?: string;
}

class PWAInstallService {
  private static instance: PWAInstallService;
  private deferredPrompt: any = null;
  private installationStatus: InstallationStatus | null = null;
  private readonly STORAGE_KEY = 'pwa_installation_status';

  private constructor() {
    if (typeof window !== 'undefined') {
      this.initialize();
    }
  }

  static getInstance(): PWAInstallService {
    if (!PWAInstallService.instance) {
      PWAInstallService.instance = new PWAInstallService();
    }
    return PWAInstallService.instance;
  }

  private async initialize(): Promise<void> {
    await this.loadInstallationStatus();
    this.checkInstallationStatus();
    this.setupEventListeners();
  }

  private async loadInstallationStatus(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.installationStatus = JSON.parse(stored);
      } else {
        this.installationStatus = {
          isInstalled: false,
          hasBookmarked: false,
          hasDismissed: false,
        };
      }
    } catch (error) {
      console.error('Error loading installation status:', error);
      this.installationStatus = {
        isInstalled: false,
        hasBookmarked: false,
        hasDismissed: false,
      };
    }
  }

  private async saveInstallationStatus(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify(this.installationStatus)
      );
    } catch (error) {
      console.error('Error saving installation status:', error);
    }
  }

  private checkInstallationStatus(): void {
    if (!this.installationStatus) return;

    // Check if app is running in standalone mode (installed)
    if (window.matchMedia('(display-mode: standalone)').matches) {
      if (!this.installationStatus.isInstalled) {
        this.installationStatus.isInstalled = true;
        this.installationStatus.installedAt = new Date().toISOString();
        this.saveInstallationStatus();
      }
    }

    // Check if app was launched from home screen (iOS)
    if ((window.navigator as any).standalone === true) {
      if (!this.installationStatus.isInstalled) {
        this.installationStatus.isInstalled = true;
        this.installationStatus.installedAt = new Date().toISOString();
        this.saveInstallationStatus();
      }
    }
  }

  private setupEventListeners(): void {
    // Listen for beforeinstallprompt event (Chrome, Edge, etc.)
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
    });

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      if (this.installationStatus) {
        this.installationStatus.isInstalled = true;
        this.installationStatus.installedAt = new Date().toISOString();
        this.saveInstallationStatus();
      }
      this.deferredPrompt = null;
      console.log('PWA was installed');
    });

    // Check for bookmark status (heuristic - if user has visited multiple times)
    this.checkBookmarkStatus();
  }

  private checkBookmarkStatus(): void {
    // Heuristic: Check if user has visited multiple times (likely bookmarked)
    // This is not perfect but helps avoid showing prompt repeatedly
    const visitCount = parseInt(
      localStorage.getItem('pwa_visit_count') || '0',
      10
    );
    localStorage.setItem('pwa_visit_count', String(visitCount + 1));

    if (visitCount > 3 && this.installationStatus && !this.installationStatus.hasBookmarked) {
      // User has visited multiple times, likely bookmarked
      this.installationStatus.hasBookmarked = true;
      this.installationStatus.bookmarkedAt = new Date().toISOString();
      this.saveInstallationStatus();
    }
  }

  public canInstall(): boolean {
    return this.deferredPrompt !== null && !this.isInstalled();
  }

  public isInstalled(): boolean {
    return this.installationStatus?.isInstalled ?? false;
  }

  public hasBookmarked(): boolean {
    return this.installationStatus?.hasBookmarked ?? false;
  }

  public hasDismissed(): boolean {
    return this.installationStatus?.hasDismissed ?? false;
  }

  public async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false;
    }

    try {
      // Show the installation prompt
      this.deferredPrompt.prompt();

      // Wait for user response
      const { outcome } = await this.deferredPrompt.userChoice;

      this.deferredPrompt = null;

      if (outcome === 'accepted') {
        if (this.installationStatus) {
          this.installationStatus.isInstalled = true;
          this.installationStatus.installedAt = new Date().toISOString();
          await this.saveInstallationStatus();
        }
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error showing install prompt:', error);
      return false;
    }
  }

  public async markAsBookmarked(): Promise<void> {
    if (this.installationStatus) {
      this.installationStatus.hasBookmarked = true;
      this.installationStatus.bookmarkedAt = new Date().toISOString();
      await this.saveInstallationStatus();
    }
  }

  public async dismissPrompt(permanently: boolean = false): Promise<void> {
    if (this.installationStatus) {
      this.installationStatus.hasDismissed = permanently;
      this.installationStatus.dismissedAt = new Date().toISOString();
      await this.saveInstallationStatus();
    }
  }

  public resetDismissal(): void {
    if (this.installationStatus) {
      this.installationStatus.hasDismissed = false;
      this.installationStatus.dismissedAt = undefined;
      this.saveInstallationStatus();
    }
  }

  public showBookmarkInstructions(): string {
    // Platform-specific bookmark instructions
    const userAgent = navigator.userAgent.toLowerCase();
    let instructions = '';

    if (userAgent.indexOf('chrome') > -1 || userAgent.indexOf('edge') > -1) {
      instructions =
        'To bookmark: Click the star icon in the address bar, or press Ctrl+D (Cmd+D on Mac).\n\nTo install: Click the menu (⋮) → "Install COHW" or look for the install icon in the address bar.';
    } else if (userAgent.indexOf('firefox') > -1) {
      instructions =
        'To bookmark: Press Ctrl+D (Cmd+D on Mac) or click the star icon.\n\nTo install: Click the menu (☰) → "Install Site" or look for the install icon in the address bar.';
    } else if (userAgent.indexOf('safari') > -1) {
      instructions =
        'To add to home screen: Click Share (□↑) → "Add to Home Screen".\n\nTo bookmark: Press Cmd+D or click the Share button → "Add Bookmark".';
    } else {
      instructions =
        'Use your browser\'s menu to install or bookmark this app. Look for "Install" or "Add to Home Screen" options.';
    }

    return instructions;
  }

  public getInstallationStatus(): {
    isInstalled: boolean;
    canInstall: boolean;
    hasBookmarked: boolean;
    hasDismissed: boolean;
  } {
    return {
      isInstalled: this.isInstalled(),
      canInstall: this.canInstall(),
      hasBookmarked: this.hasBookmarked(),
      hasDismissed: this.hasDismissed(),
    };
  }

  public shouldShowPrompt(userPreferenceEnabled: boolean = true): boolean {
    // Don't show if user disabled it in settings
    if (!userPreferenceEnabled) {
      return false;
    }

    // Don't show if already installed
    if (this.isInstalled()) {
      return false;
    }

    // Don't show if permanently dismissed
    if (this.hasDismissed()) {
      return false;
    }

    // Show if can install or hasn't bookmarked yet
    return this.canInstall() || !this.hasBookmarked();
  }

  public getAutoLaunchInstructions(): string {
    const userAgent = navigator.userAgent.toLowerCase();
    let instructions = '';

    if (userAgent.indexOf('chrome') > -1 || userAgent.indexOf('edge') > -1) {
      instructions =
        'After installation, the app will open in its own window. To set it to auto-launch:\n\nWindows: Right-click the app icon → Properties → Set to run at startup\nMac: System Preferences → Users & Groups → Login Items → Add COHW';
    } else if (userAgent.indexOf('safari') > -1) {
      instructions =
        'After adding to home screen, the app will launch from your home screen. iOS handles auto-launch through the home screen.';
    } else {
      instructions =
        'After installation, configure auto-launch through your operating system\'s startup settings.';
    }

    return instructions;
  }
}

export default PWAInstallService;











