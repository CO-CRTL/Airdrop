import { Platform } from 'react-native';

export interface AccessibilitySettings {
  screenReaderEnabled: boolean;
  highContrastMode: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  reduceMotion: boolean;
  colorBlindMode: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
  keyboardNavigation: boolean;
  voiceOverEnabled: boolean;
}

export interface AccessibilityAnnouncement {
  message: string;
  priority: 'low' | 'normal' | 'high';
  delay?: number;
}

export class AccessibilityService {
  private static instance: AccessibilityService;
  private settings: AccessibilitySettings = {
    screenReaderEnabled: false,
    highContrastMode: false,
    fontSize: 'medium',
    reduceMotion: false,
    colorBlindMode: 'none',
    keyboardNavigation: false,
    voiceOverEnabled: false,
  };
  private announcementQueue: AccessibilityAnnouncement[] = [];
  private isProcessingQueue = false;

  private constructor() {
    this.initializeSettings();
  }

  public static getInstance(): AccessibilityService {
    if (!AccessibilityService.instance) {
      AccessibilityService.instance = new AccessibilityService();
    }
    return AccessibilityService.instance;
  }

  private initializeSettings(): void {
    // In a real app, you would check system accessibility settings
    // For now, we'll use default values
    this.settings = {
      screenReaderEnabled: false,
      highContrastMode: false,
      fontSize: 'medium',
      reduceMotion: false,
      colorBlindMode: 'none',
      keyboardNavigation: false,
      voiceOverEnabled: false,
    };
  }

  public updateSettings(newSettings: Partial<AccessibilitySettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    console.log('Accessibility settings updated:', this.settings);
  }

  public getSettings(): AccessibilitySettings {
    return { ...this.settings };
  }

  public isScreenReaderEnabled(): boolean {
    return this.settings.screenReaderEnabled;
  }

  public isHighContrastMode(): boolean {
    return this.settings.highContrastMode;
  }

  public isReduceMotionEnabled(): boolean {
    return this.settings.reduceMotion;
  }

  public isKeyboardNavigationEnabled(): boolean {
    return this.settings.keyboardNavigation;
  }

  public getFontSize(): string {
    return this.settings.fontSize;
  }

  public getColorBlindMode(): string {
    return this.settings.colorBlindMode;
  }

  // Screen Reader Support
  public announce(message: string, priority: 'low' | 'normal' | 'high' = 'normal'): void {
    if (!this.settings.screenReaderEnabled && !this.settings.voiceOverEnabled) {
      return;
    }

    const announcement: AccessibilityAnnouncement = {
      message,
      priority,
    };

    this.announcementQueue.push(announcement);
    this.processAnnouncementQueue();
  }

  public announceMessage(message: string, sender: string, isCurrentUser: boolean): void {
    const announcement = isCurrentUser 
      ? `You sent: ${message}`
      : `${sender} said: ${message}`;
    
    this.announce(announcement, 'normal');
  }

  public announceTyping(sender: string): void {
    this.announce(`${sender} is typing`, 'low');
  }

  public announceReaction(sender: string, emoji: string, messageText: string): void {
    this.announce(`${sender} reacted ${emoji} to "${messageText}"`, 'low');
  }

  public announceGroupUpdate(updateType: string, details: string): void {
    this.announce(`${updateType}: ${details}`, 'normal');
  }

  public announceError(error: string): void {
    this.announce(`Error: ${error}`, 'high');
  }

  public announceSuccess(message: string): void {
    this.announce(`Success: ${message}`, 'normal');
  }

  private processAnnouncementQueue(): void {
    if (this.isProcessingQueue || this.announcementQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;
    const announcement = this.announcementQueue.shift();
    
    if (announcement) {
      // In a real app, you would use the appropriate accessibility API
      console.log(`Accessibility announcement: ${announcement.message}`);
      
      // Simulate processing delay
      setTimeout(() => {
        this.isProcessingQueue = false;
        this.processAnnouncementQueue();
      }, 100);
    } else {
      this.isProcessingQueue = false;
    }
  }

  // High Contrast Mode
  public getHighContrastColors(): {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    border: string;
    success: string;
    warning: string;
    error: string;
  } {
    if (this.settings.highContrastMode) {
      return {
        primary: '#000000',
        secondary: '#FFFFFF',
        background: '#FFFFFF',
        text: '#000000',
        border: '#000000',
        success: '#00FF00',
        warning: '#FFFF00',
        error: '#FF0000',
      };
    }

    return {
      primary: '#3154A5',
      secondary: '#6B7280',
      background: '#F3F4F6',
      text: '#333333',
      border: '#E5E7EB',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    };
  }

  // Font Size Scaling
  public getFontSizeMultiplier(): number {
    switch (this.settings.fontSize) {
      case 'small':
        return 0.875;
      case 'medium':
        return 1.0;
      case 'large':
        return 1.125;
      case 'extra-large':
        return 1.25;
      default:
        return 1.0;
    }
  }

  public getScaledFontSize(baseSize: number): number {
    return Math.round(baseSize * this.getFontSizeMultiplier());
  }

  // Color Blind Support
  public getColorBlindFriendlyColors(): {
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
  } {
    switch (this.settings.colorBlindMode) {
      case 'protanopia':
        return {
          primary: '#0066CC',
          secondary: '#666666',
          success: '#00AA00',
          warning: '#FFAA00',
          error: '#CC0000',
        };
      case 'deuteranopia':
        return {
          primary: '#0066CC',
          secondary: '#666666',
          success: '#00AA00',
          warning: '#FFAA00',
          error: '#CC0000',
        };
      case 'tritanopia':
        return {
          primary: '#CC0066',
          secondary: '#666666',
          success: '#00AA00',
          warning: '#FFAA00',
          error: '#CC0000',
        };
      default:
        return {
          primary: '#3154A5',
          secondary: '#6B7280',
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
        };
    }
  }

  // Keyboard Navigation
  public generateTabOrder(elements: string[]): string[] {
    if (!this.settings.keyboardNavigation) {
      return elements;
    }

    // In a real app, you would implement proper tab order logic
    return elements;
  }

  public getKeyboardShortcuts(): { [key: string]: string } {
    return {
      'Enter': 'Send message',
      'Escape': 'Cancel/Close',
      'Tab': 'Navigate to next element',
      'Shift+Tab': 'Navigate to previous element',
      'Space': 'Activate button',
      'Arrow Up': 'Previous message',
      'Arrow Down': 'Next message',
      'Ctrl+F': 'Search messages',
      'Ctrl+N': 'New chat',
      'Ctrl+M': 'Mute chat',
    };
  }

  // Motion Reduction
  public shouldReduceMotion(): boolean {
    return this.settings.reduceMotion;
  }

  public getAnimationDuration(): number {
    return this.settings.reduceMotion ? 0 : 300;
  }

  public getAnimationScale(): number {
    return this.settings.reduceMotion ? 0 : 1;
  }

  // Focus Management
  public setFocus(elementId: string): void {
    if (Platform.OS === 'web') {
      const element = document.getElementById(elementId);
      if (element) {
        element.focus();
      }
    }
  }

  public getFocusableElements(containerId: string): string[] {
    if (Platform.OS === 'web') {
      const container = document.getElementById(containerId);
      if (container) {
        const focusableElements = container.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        return Array.from(focusableElements).map(el => el.id).filter(id => id);
      }
    }
    return [];
  }

  // Voice Commands
  public registerVoiceCommand(command: string, action: () => void): void {
    if (this.settings.voiceOverEnabled) {
      // In a real app, you would register voice commands
      console.log(`Voice command registered: ${command}`);
    }
  }

  public processVoiceCommand(command: string): boolean {
    if (!this.settings.voiceOverEnabled) {
      return false;
    }

    // Simple voice command processing
    const normalizedCommand = command.toLowerCase().trim();
    
    switch (normalizedCommand) {
      case 'send message':
        // Trigger send message action
        return true;
      case 'new chat':
        // Trigger new chat action
        return true;
      case 'search':
        // Trigger search action
        return true;
      case 'mute':
        // Trigger mute action
        return true;
      default:
        return false;
    }
  }

  // Accessibility Labels
  public generateAccessibilityLabel(
    type: 'message' | 'button' | 'input' | 'image' | 'chat',
    content: string,
    additionalInfo?: string
  ): string {
    const baseLabel = content;
    
    if (additionalInfo) {
      return `${baseLabel}, ${additionalInfo}`;
    }
    
    return baseLabel;
  }

  public generateMessageAccessibilityLabel(
    message: string,
    sender: string,
    timestamp: Date,
    isCurrentUser: boolean,
    hasReactions: boolean,
    hasAttachments: boolean
  ): string {
    const timeStr = timestamp.toLocaleTimeString();
    const senderStr = isCurrentUser ? 'You' : sender;
    const reactionsStr = hasReactions ? ', has reactions' : '';
    const attachmentsStr = hasAttachments ? ', has attachments' : '';
    
    return `${senderStr} at ${timeStr}: ${message}${reactionsStr}${attachmentsStr}`;
  }

  // Testing and Debugging
  public simulateScreenReader(): void {
    this.settings.screenReaderEnabled = true;
    this.settings.voiceOverEnabled = true;
    console.log('Screen reader simulation enabled');
  }

  public disableScreenReader(): void {
    this.settings.screenReaderEnabled = false;
    this.settings.voiceOverEnabled = false;
    console.log('Screen reader simulation disabled');
  }

  public getAccessibilityReport(): {
    settings: AccessibilitySettings;
    announcementQueueLength: number;
    isProcessingQueue: boolean;
  } {
    return {
      settings: this.settings,
      announcementQueueLength: this.announcementQueue.length,
      isProcessingQueue: this.isProcessingQueue,
    };
  }
}

export default AccessibilityService;
