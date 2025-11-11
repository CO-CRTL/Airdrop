/**
 * EV Charging Point Types
 * Comprehensive types for EV charging infrastructure
 */

export type ChargingPortType = 
  | 'CCS1'      // Combined Charging System Type 1 (North America)
  | 'CCS2'      // Combined Charging System Type 2 (Europe)
  | 'CHAdeMO'   // CHAdeMO (Japan/Asia)
  | 'Type2'     // Type 2 AC (Europe)
  | 'Type1'     // Type 1 AC (North America)
  | 'Tesla'     // Tesla Supercharger
  | 'GB/T'      // GB/T (China)
  | 'Universal'; // Universal adapter available

export type PaymentType = 
  | 'credit_card'
  | 'debit_card'
  | 'mobile_app'
  | 'rfid_card'
  | 'contactless'
  | 'cryptocurrency'
  | 'subscription'
  | 'free';

export type ChargingStatus = 
  | 'available'
  | 'in_use'
  | 'out_of_order'
  | 'reserved'
  | 'unknown';

export interface ChargingPort {
  id: string;
  portNumber: number;
  type: ChargingPortType;
  power: number; // kW
  status: ChargingStatus;
  currentUser?: {
    userId: string;
    userName?: string;
    startTime: Date;
    estimatedEndTime?: Date;
    vehicleType?: string;
  };
  pricePerKwh?: number;
  pricePerMinute?: number;
  pricePerSession?: number;
  currency: string;
}

export interface EVChargingPoint {
  id: string;
  name: string;
  operator: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  ports: ChargingPort[];
  totalPorts: number;
  availablePorts: number;
  
  // Pricing
  pricing: {
    perKwh?: number;
    perMinute?: number;
    perSession?: number;
    currency: string;
    paymentTypes: PaymentType[];
    subscriptionRequired?: boolean;
    subscriptionProvider?: string;
  };
  
  // Environmental
  environmentalScore: {
    renewableEnergyPercentage: number; // 0-100
    carbonOffset: boolean;
    greenCertification?: string; // e.g., 'LEED', 'Green Energy'
    score: number; // 0-100 overall green score
  };
  
  // Amenities
  amenities: {
    restroom: boolean;
    food: boolean;
    shopping: boolean;
    wifi: boolean;
    parking: boolean;
    accessibility: boolean;
    [key: string]: boolean | string;
  };
  
  // Operating hours
  hours?: {
    monday?: string;
    tuesday?: string;
    wednesday?: string;
    thursday?: string;
    friday?: string;
    saturday?: string;
    sunday?: string;
    [key: string]: string | undefined;
  };
  
  // Additional info
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  photos?: string[];
  
  // QR Code
  qrCode?: string; // URL or data for QR code
  
  // Social features
  social: {
    usersGoing: Array<{
      userId: string;
      userName?: string;
      arrivalTime?: Date;
      vehicleType?: string;
    }>;
    checkIns: number;
    favorites: number;
  };
  
  // Metadata
  lastUpdated: Date;
  dataSource: string; // API provider
  verified: boolean;
}

export interface ChargingJourneySegment {
  id: string;
  chargingPoint: EVChargingPoint;
  order: number;
  estimatedArrival: Date;
  estimatedChargingTime: number; // minutes
  estimatedCost: {
    amount: number;
    currency: string;
  };
  requiredCharge: number; // percentage needed
  notes?: string;
}

export interface ChargingRoute {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  vehicleRange: number; // km
  currentCharge: number; // percentage
  segments: ChargingJourneySegment[];
  totalDistance: number; // km
  totalChargingTime: number; // minutes
  totalCost: {
    amount: number;
    currency: string;
  };
  alternativeRoutes?: ChargingRoute[];
}

export interface ChargingPointFilter {
  portTypes?: ChargingPortType[];
  minPower?: number; // kW
  maxPrice?: number;
  paymentTypes?: PaymentType[];
  minEnvironmentalScore?: number;
  amenities?: string[];
  availableOnly?: boolean;
  operator?: string;
}

export interface ChargingPointSearchResult {
  chargingPoints: EVChargingPoint[];
  total: number;
  filters: ChargingPointFilter;
  searchRadius: number; // km
}


