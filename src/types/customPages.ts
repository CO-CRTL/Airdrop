export type WidgetType = 
  | 'calendar' 
  | 'alarm' 
  | 'restaurant' 
  | 'map' 
  | 'btc-price' 
  | 'work-messages' 
  | 'weather' 
  | 'news' 
  | 'health' 
  | 'travel' 
  | 'wallet' 
  | 'feed' 
  | 'analytics' 
  | 'notes' 
  | 'todo' 
  | 'timer' 
  | 'music' 
  | 'gaming' 
  | 'social' 
  | 'algo-settings'
  | 'app' // App as web component
  | 'custom';

export interface WidgetPosition {
  x: number; // Grid column (0-6)
  y: number; // Grid row (0-3)
  width: number; // Number of columns (1-7)
  height: number; // Number of rows (1-4)
}

export interface WidgetStyle {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderRadius?: number;
  opacity?: number;
  fontSize?: number;
}

export interface WidgetConfig {
  // App widget config
  app?: {
    appId?: string;
    showStats?: boolean;
    showLiveFrom?: boolean;
    loadoutCompatible?: boolean;
    variables?: Record<string, any>;
  };
  [key: string]: any;
  // Widget-specific configs
  calendar?: {
    viewMode?: 'month' | 'week' | 'day';
    showEvents?: boolean;
  };
  weather?: {
    location?: string;
    units?: 'celsius' | 'fahrenheit';
  };
  map?: {
    center?: { lat: number; lng: number };
    zoom?: number;
    markers?: Array<{ lat: number; lng: number; label: string }>;
  };
  restaurant?: {
    location?: string;
    cuisine?: string;
    radius?: number;
  };
  btcPrice?: {
    currency?: string;
    updateInterval?: number;
  };
  alarm?: {
    time?: string;
    repeat?: string[];
    label?: string;
  };
}

export interface Widget {
  id: string;
  type: WidgetType;
  position: WidgetPosition;
  style: WidgetStyle;
  config: WidgetConfig;
  visible: boolean;
  order: number;
  title?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomPage {
  id: string;
  name: string;
  description?: string;
  widgets: Widget[];
  layout: {
    columns: number; // Always 7
    rows: number; // Always 4
    gap: number;
  };
  background?: {
    color?: string;
    image?: string;
  };
  icon?: string;
  color?: string;
  isDefault?: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  // Danger zone integration
  hasDangerZone?: boolean;
  coSignersOnly?: boolean; // Private custom widget screens (co-signers only)
  requiresPassword?: boolean;
  requiresCredentials?: boolean;
  credentialType?: 'password' | 'pin' | 'biometric' | 'wallet_signature';
  walletAddresses?: string[]; // Specific wallets that can access
  // Navigation
  canNavigateTo?: string[]; // Page IDs that can be navigated to from this page
  navigationType?: 'folder' | 'individual';
  // Taskbar icon
  taskbarIcon?: {
    icon: string;
    label: string;
    type: 'folder' | 'individual';
    saved: boolean; // Disappears when you leave unless you save
  };
}

export type SlotStatus = 'done' | 'warning' | 'error' | 'processing' | 'pending';

export interface NavigationSlot {
  id: string;
  screenName: string;
  icon: string;
  label: string;
  color: string;
  order: number;
  isLocked: boolean; // Landing, Settings, + are locked
  isCustomPage?: boolean;
  customPageId?: string;
  isFolder?: boolean;
  folderItems?: NavigationSlot[]; // Items inside folder
  parentFolderId?: string; // If this slot is inside a folder
  status?: SlotStatus; // Status indicator (green/orange/red/gray flashing)
  model?: string; // AI model used (e.g., 'claude', 'gemini')
  context?: string; // Context/parameters
  parameters?: Record<string, any>; // Additional parameters
  metadata?: {
    promptText?: string;
    errorMessage?: string;
    warningMessage?: string;
  };
}

export interface NavigationGrid {
  currentPage: number; // 0-3 (4 pages of 7 slots each)
  totalSlots: number; // 28 (7x4)
  slots: NavigationSlot[];
  expanded: boolean;
}

export interface AIGeneratedWidget {
  type: WidgetType;
  title: string;
  description: string;
  recommendedPosition?: WidgetPosition;
  recommendedStyle?: WidgetStyle;
  config?: WidgetConfig;
}

export interface AIGeneratedPage {
  name: string;
  description: string;
  widgets: AIGeneratedWidget[];
  color?: string;
  icon?: string;
}

