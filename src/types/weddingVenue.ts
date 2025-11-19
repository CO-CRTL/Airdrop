/**
 * Wedding Venue Types
 * Types for AI-powered wedding/party venue search
 */

import { TravelLocation } from './travel';

export interface WeddingRequirements {
  eventType: 'wedding' | 'party' | 'corporate' | 'other';
  location: string; // City, address, or area
  date?: Date;
  guestCount?: number;
  budget?: {
    min?: number;
    max?: number;
    currency?: string;
  };
  style?: string[]; // e.g., ['outdoor', 'rustic', 'modern', 'beach']
  amenities?: string[]; // e.g., ['parking', 'catering', 'dj', 'photography']
  accessibility?: boolean;
  indoorOutdoor?: 'indoor' | 'outdoor' | 'both';
  notes?: string;
}

export interface VenueSearchResult {
  id: string;
  name: string;
  location: TravelLocation;
  price?: {
    estimated: number;
    currency: string;
    priceRange?: string; // e.g., "$$$"
    perPerson?: boolean;
  };
  rating?: number;
  reviewCount?: number;
  capacity?: {
    min?: number;
    max?: number;
  };
  style?: string[];
  amenities?: string[];
  images?: string[];
  description?: string;
  contact?: {
    phone?: string;
    website?: string;
    email?: string;
  };
  availability?: {
    available: boolean;
    nextAvailableDate?: Date;
  };
  distance?: number; // km from search location
  provider?: 'yelp' | 'google' | 'manual';
  providerId?: string;
}

export interface ParkingSpot {
  id: string;
  name: string;
  location: TravelLocation;
  price?: {
    hourly?: number;
    daily?: number;
    currency: string;
  };
  type: 'street' | 'lot' | 'garage' | 'valet';
  availability?: 'available' | 'limited' | 'full' | 'unknown';
  distance: number; // meters from venue
  capacity?: number;
  hours?: string;
  provider?: 'google' | 'yelp' | 'manual';
}

export interface VenueSearchResponse {
  venues: VenueSearchResult[];
  parking: ParkingSpot[];
  routes?: RouteOption[];
  totalFound: number;
  searchLocation: {
    lat: number;
    lng: number;
    address: string;
  };
  aiInsights?: {
    recommendations: string[];
    tips: string[];
    budgetBreakdown?: {
      venue: number;
      parking: number;
      total: number;
      currency: string;
    };
  };
}

export interface RouteOption {
  from: TravelLocation;
  to: TravelLocation;
  mode: 'driving' | 'walking' | 'transit';
  distance: number; // km
  duration: number; // minutes
  provider: 'google' | 'waze' | 'apple' | 'uber' | 'lyft';
  url?: string;
}

