/**
 * Travel Service
 * Unified travel management with trip planning, favorites, and OAuth integration
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Trip,
  TravelLocation,
  FlightBooking,
  HotelBooking,
  TransportBooking,
  RestaurantBooking,
  EventBooking,
  CruiseBooking,
  FavoritePlace,
  VisitedPlace,
  JourneyFlow,
  JourneySegment,
  OAuthBookingSync,
  AIResearchResult,
  TripWidget,
} from '../types/travel';
import ClaudeAIService from './ClaudeAIService';

class TravelService {
  private static instance: TravelService;
  private readonly TRIPS_KEY = 'user_trips';
  private readonly FAVORITES_KEY = 'user_favorite_places';
  private readonly OAUTH_SYNC_KEY = 'oauth_booking_sync';
  private readonly VISITED_PLACES_KEY = 'visited_places';
  private readonly WANT_TO_GO_KEY = 'want_to_go_places';
  private readonly TRIP_WIDGETS_KEY = 'trip_widgets';
  private readonly AI_RESEARCH_KEY = 'ai_research_cache';
  private claudeService: ClaudeAIService;
  private geminiService: GeminiFlashService;
  private tokenService: TokenOptimizationService;

  public static getInstance(): TravelService {
    if (!TravelService.instance) {
      TravelService.instance = new TravelService();
    }
    return TravelService.instance;
  }

  private constructor() {
    this.claudeService = ClaudeAIService.getInstance();
    this.geminiService = GeminiFlashService.getInstance();
    this.tokenService = TokenOptimizationService.getInstance();
  }

  // ==================== TRIPS ====================

  /**
   * Create a new trip
   */
  public async createTrip(userId: string, tripData: Partial<Trip>): Promise<Trip> {
    try {
      const trips = await this.getTrips(userId);
      const newTrip: Trip = {
        id: `trip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        title: tripData.title || 'Untitled Trip',
        description: tripData.description,
        startDate: tripData.startDate || new Date(),
        endDate: tripData.endDate || new Date(),
        origin: tripData.origin!,
        destination: tripData.destination!,
        waypoints: tripData.waypoints || [],
        flights: tripData.flights || [],
        hotels: tripData.hotels || [],
        transports: tripData.transports || [],
        color: tripData.color || '#3154A5',
        coverImage: tripData.coverImage,
        isFavorite: tripData.isFavorite || false,
        tags: tripData.tags || [],
        sharedWith: tripData.sharedWith || [],
        status: 'planning',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      trips.push(newTrip);
      await this.saveTrips(userId, trips);
      return newTrip;
    } catch (error) {
      console.error('Error creating trip:', error);
      throw error;
    }
  }

  /**
   * Get all trips for a user
   */
  public async getTrips(userId: string): Promise<Trip[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.TRIPS_KEY}_${userId}`);
      if (stored) {
        const trips = JSON.parse(stored);
        // Convert date strings back to Date objects
        return trips.map((trip: any) => ({
          ...trip,
          startDate: new Date(trip.startDate),
          endDate: new Date(trip.endDate),
          createdAt: new Date(trip.createdAt),
          updatedAt: new Date(trip.updatedAt),
          flights: trip.flights?.map((f: any) => ({
            ...f,
            departure: { ...f.departure, dateTime: new Date(f.departure.dateTime) },
            arrival: { ...f.arrival, dateTime: new Date(f.arrival.dateTime) },
          })),
          hotels: trip.hotels?.map((h: any) => ({
            ...h,
            checkIn: new Date(h.checkIn),
            checkOut: new Date(h.checkOut),
          })),
          transports: trip.transports?.map((t: any) => ({
            ...t,
            scheduledTime: t.scheduledTime ? new Date(t.scheduledTime) : undefined,
            actualTime: t.actualTime ? new Date(t.actualTime) : undefined,
          })),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting trips:', error);
      return [];
    }
  }

  /**
   * Get a single trip
   */
  public async getTrip(userId: string, tripId: string): Promise<Trip | null> {
    const trips = await this.getTrips(userId);
    return trips.find(t => t.id === tripId) || null;
  }

  /**
   * Update a trip
   */
  public async updateTrip(userId: string, tripId: string, updates: Partial<Trip>): Promise<Trip> {
    try {
      const trips = await this.getTrips(userId);
      const index = trips.findIndex(t => t.id === tripId);
      
      if (index === -1) {
        throw new Error('Trip not found');
      }

      trips[index] = {
        ...trips[index],
        ...updates,
        updatedAt: new Date(),
      };

      await this.saveTrips(userId, trips);
      return trips[index];
    } catch (error) {
      console.error('Error updating trip:', error);
      throw error;
    }
  }

  /**
   * Delete a trip
   */
  public async deleteTrip(userId: string, tripId: string): Promise<void> {
    try {
      const trips = await this.getTrips(userId);
      const filtered = trips.filter(t => t.id !== tripId);
      await this.saveTrips(userId, filtered);
    } catch (error) {
      console.error('Error deleting trip:', error);
      throw error;
    }
  }

  /**
   * Get journey flow for a trip
   */
  public async getJourneyFlow(userId: string, tripId: string): Promise<JourneyFlow | null> {
    const trip = await this.getTrip(userId, tripId);
    if (!trip) return null;

    const segments: JourneySegment[] = [];
    let order = 0;

    // Sort all bookings by time
    const allBookings: Array<{ type: 'transport' | 'flight' | 'hotel'; booking: any; time: Date }> = [];

    // Add transports
    trip.transports.forEach(t => {
      if (t.scheduledTime) {
        allBookings.push({
          type: 'transport',
          booking: t,
          time: t.scheduledTime,
        });
      }
    });

    // Add flights
    trip.flights.forEach(f => {
      allBookings.push({
        type: 'flight',
        booking: f,
        time: f.departure.dateTime,
      });
    });

    // Add hotels
    trip.hotels.forEach(h => {
      allBookings.push({
        type: 'hotel',
        booking: h,
        time: h.checkIn,
      });
    });

    // Sort by time
    allBookings.sort((a, b) => a.time.getTime() - b.time.getTime());

    // Create segments
    allBookings.forEach(booking => {
      let endTime: Date;
      let duration: number;

      if (booking.type === 'flight') {
        endTime = (booking.booking as FlightBooking).arrival.dateTime;
        duration = (booking.booking as FlightBooking).duration;
      } else if (booking.type === 'hotel') {
        endTime = (booking.booking as HotelBooking).checkOut;
        duration = (booking.booking as HotelBooking).nights * 24 * 60;
      } else {
        endTime = booking.time;
        duration = (booking.booking as TransportBooking).estimatedDuration || 30;
      }

      segments.push({
        id: `segment_${order}`,
        type: booking.type,
        booking: booking.booking,
        startTime: booking.time,
        endTime,
        duration,
        order: order++,
      });
    });

    // Calculate total duration
    const totalDuration = segments.reduce((sum, seg) => sum + seg.duration, 0);

    // Calculate total cost
    const totalCost = this.calculateTripCost(trip);

    return {
      tripId,
      segments,
      totalDuration,
      totalCost,
    };
  }

  /**
   * Calculate total cost of a trip
   */
  private calculateTripCost(trip: Trip): { amount: number; currency: string } | undefined {
    let total = 0;
    let currency = 'USD';

    trip.flights.forEach(f => {
      if (f.price) {
        total += f.price;
        currency = f.currency || currency;
      }
    });

    trip.hotels.forEach(h => {
      if (h.price) {
        total += h.price;
        currency = h.currency || currency;
      }
    });

    trip.transports.forEach(t => {
      if (t.estimatedCost) {
        total += t.estimatedCost;
        currency = t.currency || currency;
      }
    });

    return total > 0 ? { amount: total, currency } : undefined;
  }

  // ==================== FAVORITES ====================

  /**
   * Add favorite place
   */
  public async addFavoritePlace(userId: string, location: TravelLocation, tags?: string[], notes?: string): Promise<FavoritePlace> {
    try {
      const favorites = await this.getFavoritePlaces(userId);
      const newFavorite: FavoritePlace = {
        id: `fav_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        location,
        tags: tags || [],
        notes,
        createdAt: new Date(),
        visitCount: 0,
      };

      favorites.push(newFavorite);
      await this.saveFavoritePlaces(userId, favorites);
      return newFavorite;
    } catch (error) {
      console.error('Error adding favorite place:', error);
      throw error;
    }
  }

  /**
   * Get favorite places
   */
  public async getFavoritePlaces(userId: string): Promise<FavoritePlace[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.FAVORITES_KEY}_${userId}`);
      if (stored) {
        const favorites = JSON.parse(stored);
        return favorites.map((fav: any) => ({
          ...fav,
          createdAt: new Date(fav.createdAt),
          lastVisited: fav.lastVisited ? new Date(fav.lastVisited) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting favorite places:', error);
      return [];
    }
  }

  /**
   * Update favorite place
   */
  public async updateFavoritePlace(userId: string, favoriteId: string, updates: Partial<FavoritePlace>): Promise<FavoritePlace> {
    try {
      const favorites = await this.getFavoritePlaces(userId);
      const index = favorites.findIndex(f => f.id === favoriteId);
      
      if (index === -1) {
        throw new Error('Favorite place not found');
      }

      favorites[index] = { ...favorites[index], ...updates };
      await this.saveFavoritePlaces(userId, favorites);
      return favorites[index];
    } catch (error) {
      console.error('Error updating favorite place:', error);
      throw error;
    }
  }

  /**
   * Record visit to favorite place
   */
  public async recordVisit(userId: string, favoriteId: string): Promise<void> {
    const favorite = await this.getFavoritePlace(userId, favoriteId);
    if (favorite) {
      await this.updateFavoritePlace(userId, favoriteId, {
        lastVisited: new Date(),
        visitCount: (favorite.visitCount || 0) + 1,
      });
    }
  }

  /**
   * Get single favorite place
   */
  public async getFavoritePlace(userId: string, favoriteId: string): Promise<FavoritePlace | null> {
    const favorites = await this.getFavoritePlaces(userId);
    return favorites.find(f => f.id === favoriteId) || null;
  }

  /**
   * Delete favorite place
   */
  public async deleteFavoritePlace(userId: string, favoriteId: string): Promise<void> {
    try {
      const favorites = await this.getFavoritePlaces(userId);
      const filtered = favorites.filter(f => f.id !== favoriteId);
      await this.saveFavoritePlaces(userId, filtered);
    } catch (error) {
      console.error('Error deleting favorite place:', error);
      throw error;
    }
  }

  // ==================== BOOKINGS ====================

  /**
   * Add flight booking to trip
   */
  public async addFlightBooking(userId: string, tripId: string, flight: Omit<FlightBooking, 'id' | 'tripId'>): Promise<FlightBooking> {
    const trip = await this.getTrip(userId, tripId);
    if (!trip) throw new Error('Trip not found');

    const newFlight: FlightBooking = {
      id: `flight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tripId,
      ...flight,
    };

    trip.flights.push(newFlight);
    await this.updateTrip(userId, tripId, { flights: trip.flights });
    return newFlight;
  }

  /**
   * Add hotel booking to trip
   */
  public async addHotelBooking(userId: string, tripId: string, hotel: Omit<HotelBooking, 'id' | 'tripId'>): Promise<HotelBooking> {
    const trip = await this.getTrip(userId, tripId);
    if (!trip) throw new Error('Trip not found');

    const newHotel: HotelBooking = {
      id: `hotel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tripId,
      ...hotel,
    };

    trip.hotels.push(newHotel);
    await this.updateTrip(userId, tripId, { hotels: trip.hotels });
    return newHotel;
  }

  /**
   * Add transport booking to trip
   */
  public async addTransportBooking(userId: string, tripId: string, transport: Omit<TransportBooking, 'id' | 'tripId'>): Promise<TransportBooking> {
    const trip = await this.getTrip(userId, tripId);
    if (!trip) throw new Error('Trip not found');

    const newTransport: TransportBooking = {
      id: `transport_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tripId,
      ...transport,
    };

    trip.transports.push(newTransport);
    await this.updateTrip(userId, tripId, { transports: trip.transports });
    return newTransport;
  }

  // ==================== OAUTH SYNC ====================

  /**
   * Get OAuth sync settings
   */
  public async getOAuthSyncSettings(userId: string): Promise<OAuthBookingSync[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.OAUTH_SYNC_KEY}_${userId}`);
      if (stored) {
        const settings = JSON.parse(stored);
        return settings.map((s: any) => ({
          ...s,
          lastSynced: s.lastSynced ? new Date(s.lastSynced) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting OAuth sync settings:', error);
      return [];
    }
  }

  /**
   * Update OAuth sync settings
   */
  public async updateOAuthSyncSettings(userId: string, provider: 'google' | 'outlook' | 'apple', settings: Partial<OAuthBookingSync>): Promise<OAuthBookingSync> {
    try {
      const allSettings = await this.getOAuthSyncSettings(userId);
      const existing = allSettings.find(s => s.provider === provider);

      const updated: OAuthBookingSync = {
        userId,
        provider,
        enabled: settings.enabled ?? existing?.enabled ?? false,
        syncTrips: settings.syncTrips ?? existing?.syncTrips ?? true,
        syncFlights: settings.syncFlights ?? existing?.syncFlights ?? true,
        syncHotels: settings.syncHotels ?? existing?.syncHotels ?? true,
        syncTransports: settings.syncTransports ?? existing?.syncTransports ?? true,
        calendarId: settings.calendarId ?? existing?.calendarId,
        lastSynced: existing?.lastSynced,
      };

      const filtered = allSettings.filter(s => s.provider !== provider);
      filtered.push(updated);
      await AsyncStorage.setItem(`${this.OAUTH_SYNC_KEY}_${userId}`, JSON.stringify(filtered));

      return updated;
    } catch (error) {
      console.error('Error updating OAuth sync settings:', error);
      throw error;
    }
  }

  /**
   * Sync trip to calendar via OAuth
   */
  public async syncTripToCalendar(userId: string, tripId: string, provider: 'google' | 'outlook' | 'apple'): Promise<boolean> {
    try {
      const trip = await this.getTrip(userId, tripId);
      if (!trip) return false;

      // This would integrate with Calendar services
      // For now, we'll mark it as synced
      await this.updateTrip(userId, tripId, {
        syncedToCalendar: true,
      });

      // TODO: Implement actual calendar sync with OutlookEmailService, Google Calendar API, etc.
      return true;
    } catch (error) {
      console.error('Error syncing trip to calendar:', error);
      return false;
    }
  }

  // ==================== STORAGE HELPERS ====================

  private async saveTrips(userId: string, trips: Trip[]): Promise<void> {
    await AsyncStorage.setItem(`${this.TRIPS_KEY}_${userId}`, JSON.stringify(trips));
  }

  private async saveFavoritePlaces(userId: string, favorites: FavoritePlace[]): Promise<void> {
    await AsyncStorage.setItem(`${this.FAVORITES_KEY}_${userId}`, JSON.stringify(favorites));
  }

  // ==================== VISITED PLACES ====================

  /**
   * Mark a place as visited
   */
  public async markPlaceVisited(
    userId: string,
    location: TravelLocation,
    visitType: VisitedPlace['visitType'],
    options?: {
      tripId?: string;
      visitDuration?: number;
      rating?: number;
      notes?: string;
      photos?: string[];
      tags?: string[];
      color?: string;
    }
  ): Promise<VisitedPlace> {
    try {
      const visitedPlaces = await this.getVisitedPlaces(userId);
      const newVisited: VisitedPlace = {
        id: `visited_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        location,
        visitedDate: new Date(),
        visitType,
        tripId: options?.tripId,
        visitDuration: options?.visitDuration,
        rating: options?.rating,
        notes: options?.notes,
        photos: options?.photos,
        tags: options?.tags,
        color: options?.color || this.getColorForVisitType(visitType),
      };

      visitedPlaces.push(newVisited);
      await this.saveVisitedPlaces(userId, visitedPlaces);
      return newVisited;
    } catch (error) {
      console.error('Error marking place as visited:', error);
      throw error;
    }
  }

  /**
   * Get visited places
   */
  public async getVisitedPlaces(userId: string): Promise<VisitedPlace[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.VISITED_PLACES_KEY}_${userId}`);
      if (stored) {
        const visited = JSON.parse(stored);
        return visited.map((v: any) => ({
          ...v,
          visitedDate: new Date(v.visitedDate),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting visited places:', error);
      return [];
    }
  }

  /**
   * Get visited places by country for globe map visualization
   */
  public async getVisitedCountries(userId: string): Promise<Map<string, { count: number; color: string; places: VisitedPlace[] }>> {
    const visitedPlaces = await this.getVisitedPlaces(userId);
    const countryMap = new Map<string, { count: number; color: string; places: VisitedPlace[] }>();

    visitedPlaces.forEach(place => {
      const country = place.location.country;
      const existing = countryMap.get(country);
      
      if (existing) {
        existing.count++;
        existing.places.push(place);
        // Use most common color or first color
        existing.color = place.color || existing.color;
      } else {
        countryMap.set(country, {
          count: 1,
          color: place.color || '#3154A5',
          places: [place],
        });
      }
    });

    return countryMap;
  }

  /**
   * Remove visited place
   */
  public async removeVisitedPlace(userId: string, visitedId: string): Promise<void> {
    try {
      const visitedPlaces = await this.getVisitedPlaces(userId);
      const filtered = visitedPlaces.filter(v => v.id !== visitedId);
      await this.saveVisitedPlaces(userId, filtered);
    } catch (error) {
      console.error('Error removing visited place:', error);
      throw error;
    }
  }

  /**
   * Update visited place
   */
  public async updateVisitedPlace(userId: string, visitedId: string, updates: Partial<VisitedPlace>): Promise<VisitedPlace> {
    try {
      const visitedPlaces = await this.getVisitedPlaces(userId);
      const index = visitedPlaces.findIndex(v => v.id === visitedId);
      
      if (index === -1) {
        throw new Error('Visited place not found');
      }

      visitedPlaces[index] = { ...visitedPlaces[index], ...updates };
      await this.saveVisitedPlaces(userId, visitedPlaces);
      return visitedPlaces[index];
    } catch (error) {
      console.error('Error updating visited place:', error);
      throw error;
    }
  }

  private async saveVisitedPlaces(userId: string, places: VisitedPlace[]): Promise<void> {
    await AsyncStorage.setItem(`${this.VISITED_PLACES_KEY}_${userId}`, JSON.stringify(places));
  }

  private getColorForVisitType(visitType: VisitedPlace['visitType']): string {
    // Default colors - users can customize with rainbow palette
    const colorMap: Record<VisitedPlace['visitType'], string> = {
      city: '#3B82F6',
      country: '#10B981',
      landmark: '#F59E0B',
      restaurant: '#EF4444',
      hotel: '#8B5CF6',
      event: '#EC4899',
      cruise_port: '#06B6D4',
      custom: '#6B7280',
    };
    return colorMap[visitType] || '#3154A5';
  }

  /**
   * Get rainbow color palette for user customization
   */
  public getRainbowColorPalette(): string[] {
    return [
      '#EF4444', // Red
      '#F97316', // Orange
      '#F59E0B', // Amber
      '#EAB308', // Yellow
      '#84CC16', // Lime
      '#10B981', // Green
      '#14B8A6', // Teal
      '#06B6D4', // Cyan
      '#3B82F6', // Blue
      '#6366F1', // Indigo
      '#8B5CF6', // Purple
      '#A855F7', // Violet
      '#EC4899', // Pink
      '#F43F5E', // Rose
      '#6B7280', // Gray
      '#3154A5', // Default blue
    ];
  }

  // ==================== WANT TO GO PLACES ====================

  /**
   * Add a place to "want to go" list
   */
  public async addWantToGoPlace(
    userId: string,
    location: TravelLocation,
    options?: {
      priority?: 'high' | 'medium' | 'low';
      targetDate?: Date;
      estimatedCost?: number;
      currency?: string;
      inspiration?: string;
      color?: string; // Custom color from rainbow palette
      notes?: string;
      photos?: string[];
      tags?: string[];
      sources?: string[];
    }
  ): Promise<WantToGoPlace> {
    try {
      const wantToGo = await this.getWantToGoPlaces(userId);
      const newPlace: WantToGoPlace = {
        id: `want_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        location,
        priority: options?.priority || 'medium',
        targetDate: options?.targetDate,
        estimatedCost: options?.estimatedCost,
        currency: options?.currency || 'USD',
        inspiration: options?.inspiration,
        color: options?.color || this.getColorForPriority(options?.priority || 'medium'),
        tags: options?.tags || [],
        notes: options?.notes,
        photos: options?.photos,
        sources: options?.sources || [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      wantToGo.push(newPlace);
      await this.saveWantToGoPlaces(userId, wantToGo);
      return newPlace;
    } catch (error) {
      console.error('Error adding want to go place:', error);
      throw error;
    }
  }

  /**
   * Get "want to go" places
   */
  public async getWantToGoPlaces(userId: string): Promise<WantToGoPlace[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.WANT_TO_GO_KEY}_${userId}`);
      if (stored) {
        const places = JSON.parse(stored);
        return places.map((p: any) => ({
          ...p,
          createdAt: new Date(p.createdAt),
          updatedAt: new Date(p.updatedAt),
          targetDate: p.targetDate ? new Date(p.targetDate) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting want to go places:', error);
      return [];
    }
  }

  /**
   * Move place from "want to go" to "visited"
   */
  public async markWantToGoAsVisited(
    userId: string,
    wantToGoId: string,
    visitType: VisitedPlace['visitType'],
    visitDate?: Date,
    customColor?: string
  ): Promise<VisitedPlace> {
    try {
      const wantToGo = await this.getWantToGoPlaces(userId);
      const place = wantToGo.find(p => p.id === wantToGoId);
      
      if (!place) {
        throw new Error('Want to go place not found');
      }

      // Mark as visited with custom color if provided
      const visited = await this.markPlaceVisited(
        userId,
        place.location,
        visitType,
        {
          visitDuration: place.targetDate ? 
            Math.ceil(((visitDate || new Date()).getTime() - place.targetDate.getTime()) / (1000 * 60 * 60 * 24)) : 
            undefined,
          notes: place.notes,
          photos: place.photos,
          tags: place.tags,
          color: customColor || place.color || this.getColorForVisitType(visitType),
        }
      );

      // Remove from want to go list
      const filtered = wantToGo.filter(p => p.id !== wantToGoId);
      await this.saveWantToGoPlaces(userId, filtered);

      return visited;
    } catch (error) {
      console.error('Error marking want to go as visited:', error);
      throw error;
    }
  }

  /**
   * Remove want to go place
   */
  public async removeWantToGoPlace(userId: string, wantToGoId: string): Promise<void> {
    try {
      const wantToGo = await this.getWantToGoPlaces(userId);
      const filtered = wantToGo.filter(p => p.id !== wantToGoId);
      await this.saveWantToGoPlaces(userId, filtered);
    } catch (error) {
      console.error('Error removing want to go place:', error);
      throw error;
    }
  }

  /**
   * Update want to go place
   */
  public async updateWantToGoPlace(
    userId: string,
    wantToGoId: string,
    updates: Partial<WantToGoPlace>
  ): Promise<WantToGoPlace> {
    try {
      const wantToGo = await this.getWantToGoPlaces(userId);
      const index = wantToGo.findIndex(p => p.id === wantToGoId);
      
      if (index === -1) {
        throw new Error('Want to go place not found');
      }

      wantToGo[index] = {
        ...wantToGo[index],
        ...updates,
        updatedAt: new Date(),
      };

      await this.saveWantToGoPlaces(userId, wantToGo);
      return wantToGo[index];
    } catch (error) {
      console.error('Error updating want to go place:', error);
      throw error;
    }
  }

  /**
   * Get want to go places by country for globe map visualization
   */
  public async getWantToGoCountries(userId: string): Promise<Map<string, { count: number; color: string; places: WantToGoPlace[] }>> {
    const wantToGo = await this.getWantToGoPlaces(userId);
    const countryMap = new Map<string, { count: number; color: string; places: WantToGoPlace[] }>();

    wantToGo.forEach(place => {
      const country = place.location.country;
      const existing = countryMap.get(country);
      
      if (existing) {
        existing.count++;
        existing.places.push(place);
        // Use high priority color or first color
        if (place.priority === 'high') {
          existing.color = place.color || existing.color;
        }
      } else {
        countryMap.set(country, {
          count: 1,
          color: place.color || '#F59E0B',
          places: [place],
        });
      }
    });

    return countryMap;
  }

  private async saveWantToGoPlaces(userId: string, places: WantToGoPlace[]): Promise<void> {
    await AsyncStorage.setItem(`${this.WANT_TO_GO_KEY}_${userId}`, JSON.stringify(places));
  }

  private getColorForPriority(priority: 'high' | 'medium' | 'low'): string {
    const colorMap = {
      high: '#EF4444', // Red - urgent
      medium: '#F59E0B', // Orange - interested
      low: '#6B7280', // Gray - maybe someday
    };
    return colorMap[priority];
  }

  // ==================== AI RESEARCH ====================

  /**
   * Research and organize a trip using AI
   * Uses dual AI: Gemini Flash (Free) + Claude (Paid)
   * Reference mode: Gemini Flash (Free) + Claude Haiku 4.5 (Paid)
   * Research mode: Gemini Flash (Free - images), Claude Sonnet 4.5 (Paid), Gemini Pro (Paid)
   */
  public async researchTrip(
    userId: string,
    query: string,
    mode: 'reference' | 'research' = 'reference',
    existingTrip?: Partial<Trip>
  ): Promise<AIResearchResult> {
    try {
      // Check cache first
      const cacheKey = `research_${userId}_${mode}_${query}`;
      const cached = await AsyncStorage.getItem(`${this.AI_RESEARCH_KEY}_${cacheKey}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Date.now() - new Date(parsed.timestamp).getTime() < 24 * 60 * 60 * 1000) {
          return parsed; // Cache valid for 24 hours
        }
      }

      // Check if user has tokens for paid features
      const isLoggedIn = userId && !userId.startsWith('guest');
      const userTokens = isLoggedIn ? await this.tokenService.getUserTokens(userId) : null;
      const hasTokens = userTokens && userTokens.remainingTokens > 0.001;

      let result: AIResearchResult;
      let isFree = false;
      let provider: 'gemini' | 'claude' = 'claude';

      // Build AI prompt with reference/research requirements
      const prompt = this.buildTripResearchPrompt(query, mode, existingTrip);

      // FREE tier - Gemini Flash (for both reference and research with images)
      if (!hasTokens && this.geminiService.isAvailable()) {
        try {
          const geminiType = mode === 'reference' ? 'reveal' : 'reference';
          const geminiResponse = await this.geminiService.generateResponse({
            message: prompt,
            type: geminiType,
          });

          if (geminiResponse.success) {
            result = this.parseAIResearchResponse(geminiResponse.content, query, 'gemini', mode, true);
            provider = 'gemini';
            isFree = true;
          } else {
            throw new Error(geminiResponse.error || 'Gemini failed');
          }
        } catch (error) {
          console.error('Gemini research failed:', error);
          // Continue to Claude fallback or return error
        }
      }

      // PAID tier - Claude (Haiku for reference, Sonnet for research)
      if (!result || (hasTokens && mode === 'research')) {
        if (!hasTokens) {
          // Return suggestion to get tokens or use free Gemini
          return {
            query,
            provider: 'gemini',
            mode,
            isFree: this.geminiService.isAvailable(),
            suggestions: {
              destinations: [],
              itinerary: [],
              tips: [
                this.geminiService.isAvailable()
                  ? 'Try free Gemini Flash research, or create an account and purchase tokens for Claude AI research with advanced capabilities.'
                  : 'Create an account and purchase tokens to use AI trip research with Claude.',
              ],
            },
            timestamp: new Date(),
          };
        }

        // Use tokens for Claude
        const tokenCost = mode === 'reference' ? 0.001 : 0.005; // Reference cheaper, research more expensive
        const tokenResult = await this.tokenService.useTokens(
          userId,
          `travel_ai_${mode}`,
          tokenCost,
          true
        );

        if (!tokenResult.success) {
          throw new Error('Not enough tokens for AI research');
        }

        const claudeResponse = await this.claudeService.processQuery({
          message: prompt,
          userId,
          serverId: 'travel_research',
        });

        if (!claudeResponse) {
          throw new Error('AI research failed');
        }

        result = this.parseAIResearchResponse(claudeResponse.content, query, 'claude', mode, false);
        provider = 'claude';
        isFree = false;
      }

      // If still no result, return fallback
      if (!result) {
        result = {
          query,
          provider: 'gemini',
          mode,
          isFree: true,
          suggestions: {
            destinations: [],
            itinerary: [],
            tips: ['Research failed. Please try again or provide more details.'],
          },
          timestamp: new Date(),
        };
      }

      // Cache result
      result.provider = provider;
      result.mode = mode;
      result.isFree = isFree;
      await AsyncStorage.setItem(`${this.AI_RESEARCH_KEY}_${cacheKey}`, JSON.stringify(result));

      return result;
    } catch (error) {
      console.error('Error researching trip:', error);
      return {
        query,
        provider: 'gemini',
        mode,
        isFree: true,
        suggestions: {
          destinations: [],
          itinerary: [],
          tips: ['Research failed. Please try again or provide more details.'],
        },
        timestamp: new Date(),
      };
    }
  }

  private buildTripResearchPrompt(
    query: string,
    mode: 'reference' | 'research',
    existingTrip?: Partial<Trip>
  ): string {
    let prompt = '';

    if (mode === 'reference') {
      // Reference mode: Quick fact sheet with cross-references
      prompt = `You are a travel reference assistant. Provide a quick, comprehensive fact sheet about: "${query}".\n\n`;
      prompt += `Provide:
1. QUICK OVERVIEW: Brief summary (2-3 sentences)
2. FACT SHEET:
   - Best time to visit (seasons, weather)
   - Weather patterns
   - Cultural highlights
   - Practical information (visa, currency, language)
3. REFERENCES: Where to find more info (internal app features, web resources, images)
4. KEY DESTINATIONS: Top 3-5 must-see places with brief descriptions

Format as JSON:
{
  "overview": "...",
  "bestTimeToVisit": "...",
  "weather": "...",
  "culturalInfo": ["...", "..."],
  "practicalInfo": ["...", "..."],
  "references": {
    "inHouse": ["Maps screen", "Weather screen", "Calendar integration"],
    "web": [{"title": "...", "url": "...", "description": "..."}],
    "images": [{"source": "google|youtube|internal", "url": "...", "description": "..."}]
  },
  "destinations": [{"name": "...", "country": "...", "type": "city|landmark"}],
  "tips": ["...", "..."]
}`;
    } else {
      // Research mode: Deep analysis with comprehensive planning
      prompt = `You are an expert travel research assistant. Provide comprehensive, in-depth research about: "${query}".\n\n`;

      if (existingTrip) {
        prompt += `Existing trip details:\n`;
        prompt += `- Title: ${existingTrip.title}\n`;
        prompt += `- Destination: ${existingTrip.destination?.name || 'Not specified'}\n`;
        prompt += `- Dates: ${existingTrip.startDate ? new Date(existingTrip.startDate).toLocaleDateString() : 'Not set'} to ${existingTrip.endDate ? new Date(existingTrip.endDate).toLocaleDateString() : 'Not set'}\n`;
      }

      prompt += `\nProvide COMPREHENSIVE research including:

1. FACT SHEET:
   - Detailed overview
   - Best time to visit with seasonal breakdown
   - Weather patterns and climate
   - Cultural information and highlights
   - Practical information (visas, currency, language, transportation)

2. REFERENCES & SOURCES:
   - In-house app features that can help (Maps, Weather, Calendar, Events)
   - Web resources with URLs and descriptions
   - Image/video sources (Google Images, YouTube, internal resources)

3. DETAILED ITINERARY:
   - Day-by-day activities
   - Location recommendations
   - Activity suggestions

4. BOOKING SUGGESTIONS:
   - Flight recommendations
   - Hotel options
   - Restaurant suggestions
   - Event opportunities

5. BUDGET BREAKDOWN:
   - Estimated costs with detailed breakdown

Format as JSON:
{
  "overview": "...",
  "bestTimeToVisit": "...",
  "weather": "...",
  "culturalInfo": ["...", "..."],
  "practicalInfo": ["...", "..."],
  "references": {
    "inHouse": ["...", "..."],
    "web": [{"title": "...", "url": "...", "description": "..."}],
    "images": [{"source": "google|youtube|internal", "url": "...", "description": "..."}]
  },
  "destinations": [{"name": "...", "country": "...", "type": "city|landmark"}],
  "itinerary": [{"day": 1, "activities": [...], "locations": [...]}],
  "budget": {"estimated": number, "currency": "USD", "breakdown": {...}},
  "tips": ["...", "..."]
}`;
    }

    return prompt;
  }

  private parseAIResearchResponse(
    content: string,
    query: string,
    provider: 'gemini' | 'claude',
    mode: 'reference' | 'research',
    isFree: boolean
  ): AIResearchResult {
    try {
      // Try to extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        return {
          query,
          provider,
          mode,
          isFree,
          factSheet: parsed.overview ? {
            overview: parsed.overview,
            bestTimeToVisit: parsed.bestTimeToVisit,
            weather: parsed.weather,
            culturalInfo: parsed.culturalInfo || [],
            practicalInfo: parsed.practicalInfo || [],
          } : undefined,
          references: parsed.references ? {
            inHouse: parsed.references.inHouse || [],
            web: parsed.references.web || [],
            images: parsed.references.images || [],
          } : undefined,
          suggestions: {
            destinations: parsed.destinations || [],
            flights: parsed.flights,
            hotels: parsed.hotels,
            restaurants: parsed.restaurants,
            events: parsed.events,
            itinerary: parsed.itinerary || [],
            budget: parsed.budget,
            tips: parsed.tips || [],
          },
          timestamp: new Date(),
        };
      }
    } catch (error) {
      console.error('Error parsing AI response:', error);
    }

    // Fallback: extract structured info from text
    return {
      query,
      provider,
      mode,
      isFree,
      suggestions: {
        destinations: [],
        itinerary: [],
        tips: [content.substring(0, 500)], // Use first 500 chars as tip
      },
      timestamp: new Date(),
    };
  }

  // ==================== BROWSE TRIPS ====================

  /**
   * Search/discover trips (for browsing)
   */
  public async browseTrips(
    userId: string,
    filters?: {
      query?: string;
      destination?: string;
      startDate?: Date;
      endDate?: Date;
      status?: Trip['status'][];
      tags?: string[];
    }
  ): Promise<Trip[]> {
    try {
      const allTrips = await this.getTrips(userId);
      let filtered = allTrips;

      if (filters) {
        if (filters.query) {
          const queryLower = filters.query.toLowerCase();
          filtered = filtered.filter(trip =>
            trip.title.toLowerCase().includes(queryLower) ||
            trip.description?.toLowerCase().includes(queryLower) ||
            trip.destination.name.toLowerCase().includes(queryLower) ||
            trip.origin.name.toLowerCase().includes(queryLower) ||
            trip.tags?.some(tag => tag.toLowerCase().includes(queryLower))
          );
        }

        if (filters.destination) {
          filtered = filtered.filter(trip =>
            trip.destination.name.toLowerCase().includes(filters.destination!.toLowerCase()) ||
            trip.destination.country.toLowerCase().includes(filters.destination!.toLowerCase())
          );
        }

        if (filters.startDate) {
          filtered = filtered.filter(trip => trip.startDate >= filters.startDate!);
        }

        if (filters.endDate) {
          filtered = filtered.filter(trip => trip.endDate <= filters.endDate!);
        }

        if (filters.status && filters.status.length > 0) {
          filtered = filtered.filter(trip => filters.status!.includes(trip.status));
        }

        if (filters.tags && filters.tags.length > 0) {
          filtered = filtered.filter(trip =>
            trip.tags?.some(tag => filters.tags!.includes(tag))
          );
        }
      }

      // Sort by most recent first
      return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error browsing trips:', error);
      return [];
    }
  }

  // ==================== NEW BOOKING TYPES ====================

  /**
   * Add restaurant booking
   */
  public async addRestaurantBooking(
    userId: string,
    tripId: string | undefined,
    restaurant: Omit<RestaurantBooking, 'id' | 'tripId'>
  ): Promise<RestaurantBooking> {
    const newRestaurant: RestaurantBooking = {
      id: `restaurant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tripId,
      ...restaurant,
    };

    if (tripId) {
      // Add to trip's restaurant list (would need to extend Trip interface)
      const trip = await this.getTrip(userId, tripId);
      if (trip) {
        // Store separately for now
        await this.saveRestaurantBooking(userId, newRestaurant);
      }
    } else {
      await this.saveRestaurantBooking(userId, newRestaurant);
    }

    return newRestaurant;
  }

  /**
   * Add event booking
   */
  public async addEventBooking(
    userId: string,
    tripId: string | undefined,
    event: Omit<EventBooking, 'id' | 'tripId'>
  ): Promise<EventBooking> {
    const newEvent: EventBooking = {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tripId,
      ...event,
    };

    await this.saveEventBooking(userId, newEvent);
    return newEvent;
  }

  /**
   * Add cruise booking
   */
  public async addCruiseBooking(
    userId: string,
    tripId: string,
    cruise: Omit<CruiseBooking, 'id' | 'tripId'>
  ): Promise<CruiseBooking> {
    const newCruise: CruiseBooking = {
      id: `cruise_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tripId,
      ...cruise,
    };

    await this.saveCruiseBooking(userId, newCruise);
    return newCruise;
  }

  private async saveRestaurantBooking(userId: string, booking: RestaurantBooking): Promise<void> {
    const key = `restaurants_${userId}`;
    const stored = await AsyncStorage.getItem(key);
    const bookings = stored ? JSON.parse(stored) : [];
    bookings.push(booking);
    await AsyncStorage.setItem(key, JSON.stringify(bookings));
  }

  private async saveEventBooking(userId: string, booking: EventBooking): Promise<void> {
    const key = `events_${userId}`;
    const stored = await AsyncStorage.getItem(key);
    const bookings = stored ? JSON.parse(stored) : [];
    bookings.push(booking);
    await AsyncStorage.setItem(key, JSON.stringify(bookings));
  }

  private async saveCruiseBooking(userId: string, booking: CruiseBooking): Promise<void> {
    const key = `cruises_${userId}`;
    const stored = await AsyncStorage.getItem(key);
    const bookings = stored ? JSON.parse(stored) : [];
    bookings.push(booking);
    await AsyncStorage.setItem(key, JSON.stringify(bookings));
  }

  // ==================== TRIP WIDGETS ====================

  /**
   * Get widgets for a trip
   */
  public async getTripWidgets(userId: string, tripId: string): Promise<TripWidget[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.TRIP_WIDGETS_KEY}_${userId}_${tripId}`);
      if (stored) {
        return JSON.parse(stored);
      }
      return [];
    } catch (error) {
      console.error('Error getting trip widgets:', error);
      return [];
    }
  }

  /**
   * Save trip widgets
   */
  public async saveTripWidgets(userId: string, tripId: string, widgets: TripWidget[]): Promise<void> {
    await AsyncStorage.setItem(`${this.TRIP_WIDGETS_KEY}_${userId}_${tripId}`, JSON.stringify(widgets));
  }
}

export default TravelService;

