import CronService from './CronService';
import DailyEarningsService from './DailyEarningsService';

class AppInitializationService {
  private static instance: AppInitializationService;
  private isInitialized: boolean = false;

  public static getInstance(): AppInitializationService {
    if (!AppInitializationService.instance) {
      AppInitializationService.instance = new AppInitializationService();
    }
    return AppInitializationService.instance;
  }

  /**
   * Initialize all background services when the app starts
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('AppInitializationService already initialized');
      return;
    }

    try {
      console.log('Initializing app services...');

      // Start the cron service for daily settlement
      CronService.start();

      // Show daily earnings notification if user is logged in
      await DailyEarningsService.showDailyEarningsNotification();

      // Initialize other services as needed
      await this.initializeOtherServices();

      this.isInitialized = true;
      console.log('App services initialized successfully');

    } catch (error) {
      console.error('Error initializing app services:', error);
      throw error;
    }
  }

  /**
   * Initialize other background services
   */
  private async initializeOtherServices(): Promise<void> {
    try {
      // Add other service initializations here
      // For example:
      // await NotificationService.initialize();
      // await CacheService.initialize();
      
      console.log('Other services initialized');
    } catch (error) {
      console.error('Error initializing other services:', error);
      throw error;
    }
  }

  /**
   * Shutdown all services when the app closes
   */
  public async shutdown(): Promise<void> {
    try {
      console.log('Shutting down app services...');

      // Stop the cron service
      CronService.stop();

      // Shutdown other services
      await this.shutdownOtherServices();

      this.isInitialized = false;
      console.log('App services shut down successfully');

    } catch (error) {
      console.error('Error shutting down app services:', error);
    }
  }

  /**
   * Shutdown other services
   */
  private async shutdownOtherServices(): Promise<void> {
    try {
      // Add other service shutdowns here
      console.log('Other services shut down');
    } catch (error) {
      console.error('Error shutting down other services:', error);
    }
  }

  /**
   * Get initialization status
   */
  public getStatus(): { isInitialized: boolean; cronStatus: any } {
    return {
      isInitialized: this.isInitialized,
      cronStatus: CronService.getStatus()
    };
  }

  /**
   * Manually trigger settlement (for testing)
   */
  public async triggerSettlement(): Promise<void> {
    console.log('Manually triggering settlement...');
    await CronService.triggerSettlement();
  }
}

export default AppInitializationService.getInstance();
