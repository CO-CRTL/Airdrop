/**
 * Travel System Types
 * Unified travel management with trip planning, favorites, and OAuth integration
 */

export interface ReviewData {
  tripadvisor?: {
    rating: number;
    reviewCount: number;
    url?: string;
  };
  trustpilot?: {
    rating: number;
    reviewCount: number;
    url?: string;
  };
}

export interface TravelLocation {
  id: string;
  name: string;
  address: string;
  city?: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: 'origin' | 'destination' | 'waypoint' | 'hotel' | 'restaurant' | 'attraction';
  notes?: string;
  photos?: string[];
  rating?: number;
  provider?: string; // OAuth provider if synced
  providerId?: string; // ID from OAuth provider
  reviews?: ReviewData; // TripAdvisor and Trustpilot reviews
}

export interface FlightBooking {
  id: string;
  tripId: string;
  provider: 'google' | 'kayak' | 'skyscanner' | 'expedia' | 'booking' | 'manual';
  providerId?: string;
  airline: string;
  flightNumber: string;
  departure: {
    airport: string;
    airportCode: string;
    location: TravelLocation;
    dateTime: Date;
    terminal?: string;
    gate?: string;
  };
  arrival: {
    airport: string;
    airportCode: string;
    location: TravelLocation;
    dateTime: Date;
    terminal?: string;
    gate?: string;
  };
  duration: number; // minutes
  stops: number;
  class: 'economy' | 'premium' | 'business' | 'first';
  price?: number;
  currency?: string;
  confirmationCode?: string;
  seat?: string;
  checkedIn?: boolean;
  baggage?: {
    carryOn: number;
    checked: number;
  };
  status: 'pending' | 'confirmed' | 'delayed' | 'cancelled' | 'completed';
  syncedToCalendar?: boolean;
  calendarEventId?: string;
}

export interface HotelBooking {
  id: string;
  tripId: string;
  provider: 'booking' | 'expedia' | 'hotels' | 'google' | 'airbnb' | 'manual';
  providerId?: string;
  name: string;
  location: TravelLocation;
  checkIn: Date;
  checkOut: Date;
  nights: number;
  rooms: number;
  guests: number;
  roomType?: string;
  amenities?: string[];
  price?: number;
  currency?: string;
  confirmationCode?: string;
  rating?: number;
  photos?: string[];
  cancellationPolicy?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  syncedToCalendar?: boolean;
  calendarEventId?: string;
}

export interface TransportBooking {
  id: string;
  tripId: string;
  provider: 'uber' | 'lyft' | 'taxi' | 'rental' | 'train' | 'bus' | 'manual';
  providerId?: string;
  type: 'pickup' | 'dropoff' | 'rental' | 'transit';
  from: TravelLocation;
  to: TravelLocation;
  scheduledTime?: Date;
  actualTime?: Date;
  estimatedDuration?: number; // minutes
  estimatedCost?: number;
  currency?: string;
  vehicleType?: string;
  driverName?: string;
  driverPhone?: string;
  confirmationCode?: string;
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  syncedToCalendar?: boolean;
  calendarEventId?: string;
}

export interface RestaurantBooking {
  id: string;
  tripId?: string;
  favoriteId?: string;
  provider: 'google' | 'yelp' | 'opentable' | 'resy' | 'tripadvisor' | 'manual';
  providerId?: string;
  name: string;
  location: TravelLocation;
  reservationDate?: Date;
  partySize?: number;
  cuisine?: string;
  priceRange?: string;
  rating?: number;
  reviewCount?: number;
  confirmationCode?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  syncedToCalendar?: boolean;
  calendarEventId?: string;
}

export interface EventBooking {
  id: string;
  tripId?: string;
  provider: 'eventbrite' | 'ticketmaster' | 'stubhub' | 'google' | 'manual';
  providerId?: string;
  name: string;
  location: TravelLocation;
  eventDate: Date;
  eventTime?: string;
  category?: string;
  ticketCount?: number;
  price?: number;
  currency?: string;
  confirmationCode?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  syncedToCalendar?: boolean;
  calendarEventId?: string;
}

export interface CruiseBooking {
  id: string;
  tripId: string;
  provider: 'cruise' | 'expedia' | 'priceline' | 'manual';
  providerId?: string;
  cruiseLine: string;
  shipName: string;
  departure: {
    port: string;
    location: TravelLocation;
    date: Date;
  };
  arrival: {
    port: string;
    location: TravelLocation;
    date: Date;
  };
  itinerary: Array<{
    port: string;
    location: TravelLocation;
    date: Date;
    duration?: number; // hours in port
  }>;
  cabinType?: string;
  guests?: number;
  price?: number;
  currency?: string;
  confirmationCode?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  syncedToCalendar?: boolean;
  calendarEventId?: string;
}

export interface Trip {
  id: string;
  userId: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  origin: TravelLocation;
  destination: TravelLocation;
  waypoints?: TravelLocation[];
  flights: FlightBooking[];
  hotels: HotelBooking[];
  transports: TransportBooking[];
  color?: string;
  coverImage?: string;
  isFavorite?: boolean;
  tags?: string[];
  sharedWith?: string[]; // user IDs
  status: 'planning' | 'booked' | 'active' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
  syncedToCalendar?: boolean;
  calendarEventId?: string;
  totalCost?: {
    amount: number;
    currency: string;
  };
}

export interface FavoritePlace {
  id: string;
  userId: string;
  location: TravelLocation;
  tags?: string[];
  notes?: string;
  lastVisited?: Date;
  visitCount?: number;
  rating?: number;
  createdAt: Date;
  syncedToOAuth?: boolean;
  oauthProvider?: string;
}

export interface JourneyFlow {
  tripId: string;
  segments: JourneySegment[];
  totalDuration: number; // minutes
  totalCost?: {
    amount: number;
    currency: string;
  };
}

export interface JourneySegment {
  id: string;
  type: 'transport' | 'flight' | 'hotel' | 'activity';
  booking: TransportBooking | FlightBooking | HotelBooking;
  startTime: Date;
  endTime: Date;
  duration: number; // minutes
  order: number;
}

export interface OAuthBookingSync {
  userId: string;
  provider: 'google' | 'outlook' | 'apple';
  enabled: boolean;
  lastSynced?: Date;
  syncTrips: boolean;
  syncFlights: boolean;
  syncHotels: boolean;
  syncTransports: boolean;
  calendarId?: string;
}

export interface VisitedPlace {
  id: string;
  userId: string;
  location: TravelLocation;
  visitedDate: Date;
  tripId?: string;
  visitDuration?: number; // days
  visitType: 'city' | 'country' | 'landmark' | 'restaurant' | 'hotel' | 'event' | 'cruise_port' | 'custom';
  color?: string; // Custom color from rainbow palette
  rating?: number;
  notes?: string;
  photos?: string[];
  tags?: string[];
}

export interface WantToGoPlace {
  id: string;
  userId: string;
  location: TravelLocation;
  priority: 'high' | 'medium' | 'low';
  targetDate?: Date;
  estimatedCost?: number;
  currency?: string;
  inspiration?: string;
  color?: string; // Custom color from rainbow palette
  tags?: string[];
  notes?: string;
  photos?: string[];
  sources?: string[]; // AI suggestions, friends, etc.
  createdAt: Date;
  updatedAt: Date;
}

export interface AIResearchResult {
  query: string;
  provider: 'gemini' | 'claude';
  mode: 'reference' | 'research';
  isFree: boolean;
  factSheet?: {
    overview: string;
    bestTimeToVisit?: string;
    weather?: string;
    culturalInfo?: string[];
    practicalInfo?: string[];
  };
  references?: {
    inHouse?: string[]; // References to in-app content
    web?: Array<{
      title: string;
      url: string;
      description?: string;
    }>;
    images?: Array<{
      source: 'google' | 'youtube' | 'internal';
      url: string;
      description?: string;
    }>;
  };
  suggestions: {
    destinations: TravelLocation[];
    flights?: Array<Partial<FlightBooking>>;
    hotels?: Array<Partial<HotelBooking>>;
    restaurants?: Array<Partial<RestaurantBooking>>;
    events?: Array<Partial<EventBooking>>;
    itinerary: Array<{
      day: number;
      activities: string[];
      locations: TravelLocation[];
      suggestions: string[];
    }>;
    budget?: {
      estimated: number;
      currency: string;
      breakdown: Record<string, number>;
    };
    tips: string[];
  };
  timestamp: Date;
}

export interface TripWidget {
  id: string;
  tripId: string;
  widgetType: 'countdown' | 'weather' | 'calendar' | 'map' | 'itinerary' | 'expenses' | 'checklist';
  position: { x: number; y: number; width: number; height: number };
  config: Record<string, any>;
  visible: boolean;
}

