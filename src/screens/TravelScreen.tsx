import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
// Navigation will be integrated when Maps/Calendar navigation is implemented
import AppHeader from '../components/AppHeader';
import TravelService from '../services/TravelService';
import EVChargingService from '../services/EVChargingService';
import {
  Trip,
  TravelLocation,
  FavoritePlace,
  VisitedPlace,
  WantToGoPlace,
  JourneyFlow,
  JourneySegment,
  FlightBooking,
  HotelBooking,
  TransportBooking,
  RestaurantBooking,
  EventBooking,
  CruiseBooking,
  AIResearchResult,
  TripWidget,
} from '../types/travel';
import { ChargingRoute, EVChargingPoint } from '../types/evCharging';
import TripWidgetComponent from '../components/travel/TripWidget';
import EVChargingPointCard from '../components/EVChargingPointCard';
import ReviewBadges from '../components/travel/ReviewBadges';
import * as Linking from 'expo-linking';

const { width } = Dimensions.get('window');

type TravelTab = 'trips' | 'browse' | 'favorites' | 'wantToGo' | 'visited' | 'journey' | 'bookings' | 'venues';
type TripView = 'list' | 'detail' | 'create' | 'edit';

const TravelScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TravelTab>('trips');
  const [tripView, setTripView] = useState<TripView>('list');
  const [trips, setTrips] = useState<Trip[]>([]);
  const [browsedTrips, setBrowsedTrips] = useState<Trip[]>([]);
  const [favorites, setFavorites] = useState<FavoritePlace[]>([]);
  const [wantToGoPlaces, setWantToGoPlaces] = useState<WantToGoPlace[]>([]);
  const [visitedPlaces, setVisitedPlaces] = useState<VisitedPlace[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [journeyFlow, setJourneyFlow] = useState<JourneyFlow | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFavoriteModal, setShowFavoriteModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [showVisitedModal, setShowVisitedModal] = useState(false);
  const [showWantToGoModal, setShowWantToGoModal] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [colorPickerContext, setColorPickerContext] = useState<'wantToGo' | 'visited' | null>(null);
  const [colorPickerPlaceId, setColorPickerPlaceId] = useState<string | null>(null);
  const [aiResearchResult, setAIResearchResult] = useState<AIResearchResult | null>(null);
  const [aiMode, setAiMode] = useState<'reference' | 'research'>('reference');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiQuery, setAIQuery] = useState('');
  const [tripWidgets, setTripWidgets] = useState<TripWidget[]>([]);

  const travelService = TravelService.getInstance();
  const evChargingService = EVChargingService.getInstance();
  const userId = user?.id || 'guest';
  
  // EV Charging state
  const [showChargingPlan, setShowChargingPlan] = useState(false);
  const [chargingRoute, setChargingRoute] = useState<ChargingRoute | null>(null);
  const [vehicleRange, setVehicleRange] = useState(400); // km
  const [currentCharge, setCurrentCharge] = useState(100); // percentage
  const [selectedChargingPoint, setSelectedChargingPoint] = useState<EVChargingPoint | null>(null);

  // New trip form state
  const [newTrip, setNewTrip] = useState({
    title: '',
    description: '',
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    origin: '',
    destination: '',
  });

  // New favorite form state
  const [newFavorite, setNewFavorite] = useState({
    name: '',
    address: '',
    city: '',
    country: '',
    notes: '',
  });

  useEffect(() => {
    loadTrips();
    loadFavorites();
    loadWantToGoPlaces();
    loadVisitedPlaces();
  }, []);

  useEffect(() => {
    if (activeTab === 'browse') {
      loadBrowsedTrips();
    }
  }, [activeTab, searchQuery]);

  useEffect(() => {
    if (selectedTrip) {
      loadTripWidgets(selectedTrip.id);
    }
  }, [selectedTrip]);

  useEffect(() => {
    if (selectedTrip) {
      loadJourneyFlow(selectedTrip.id);
    }
  }, [selectedTrip]);

  const loadTrips = async () => {
    try {
      setLoading(true);
      const tripsData = await travelService.getTrips(userId);
      setTrips(tripsData);
    } catch (error) {
      console.error('Error loading trips:', error);
      Alert.alert('Error', 'Failed to load trips');
    } finally {
      setLoading(false);
    }
  };

  const loadFavorites = async () => {
    try {
      const favoritesData = await travelService.getFavoritePlaces(userId);
      setFavorites(favoritesData);
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const loadWantToGoPlaces = async () => {
    try {
      const places = await travelService.getWantToGoPlaces(userId);
      setWantToGoPlaces(places);
    } catch (error) {
      console.error('Error loading want to go places:', error);
    }
  };

  const loadVisitedPlaces = async () => {
    try {
      const visitedData = await travelService.getVisitedPlaces(userId);
      setVisitedPlaces(visitedData);
    } catch (error) {
      console.error('Error loading visited places:', error);
    }
  };

  const loadBrowsedTrips = async () => {
    try {
      setLoading(true);
      const browsed = await travelService.browseTrips(userId, {
        query: searchQuery || undefined,
      });
      setBrowsedTrips(browsed);
    } catch (error) {
      console.error('Error browsing trips:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTripWidgets = async (tripId: string) => {
    try {
      const widgets = await travelService.getTripWidgets(userId, tripId);
      setTripWidgets(widgets);
    } catch (error) {
      console.error('Error loading trip widgets:', error);
    }
  };

  const handleAIResearch = async () => {
    if (!aiQuery.trim()) {
      Alert.alert('Error', 'Please enter a search query');
      return;
    }

    try {
      setLoading(true);
      const result = await travelService.researchTrip(
        userId,
        aiQuery,
        aiMode,
        selectedTrip || undefined
      );
      setAIResearchResult(result);
    } catch (error) {
      console.error('Error researching trip:', error);
      Alert.alert('Error', 'AI research failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePlaceColor = async (color: string) => {
    if (!colorPickerContext || !colorPickerPlaceId) return;

    try {
      if (colorPickerContext === 'wantToGo') {
        await travelService.updateWantToGoPlace(userId, colorPickerPlaceId, { color });
        await loadWantToGoPlaces();
      } else if (colorPickerContext === 'visited') {
        const place = visitedPlaces.find(p => p.id === colorPickerPlaceId);
        if (place) {
          // Update visited place color (would need update method)
          await loadVisitedPlaces();
        }
      }
      setShowColorPicker(false);
      setColorPickerContext(null);
      setColorPickerPlaceId(null);
    } catch (error) {
      console.error('Error updating color:', error);
      Alert.alert('Error', 'Failed to update color');
    }
  };

  const handleMarkVisited = async (location: TravelLocation, visitType: VisitedPlace['visitType']) => {
    try {
      await travelService.markPlaceVisited(userId, location, visitType, {
        tripId: selectedTrip?.id,
      });
      await loadVisitedPlaces();
      Alert.alert('Success', 'Place marked as visited!');
    } catch (error) {
      console.error('Error marking place as visited:', error);
      Alert.alert('Error', 'Failed to mark place as visited');
    }
  };

  const loadJourneyFlow = async (tripId: string) => {
    try {
      const flow = await travelService.getJourneyFlow(userId, tripId);
      setJourneyFlow(flow);
    } catch (error) {
      console.error('Error loading journey flow:', error);
    }
  };

  // Plan charging route for trip
  const planChargingRoute = async () => {
    if (!selectedTrip) {
      Alert.alert('Error', 'Please select a trip first');
      return;
    }

    try {
      setLoading(true);
      const route = await evChargingService.planChargingRoute(
        selectedTrip.origin.coordinates,
        selectedTrip.destination.coordinates,
        vehicleRange,
        currentCharge
      );
      setChargingRoute(route);
      setShowChargingPlan(true);
    } catch (error) {
      console.error('Error planning charging route:', error);
      Alert.alert('Error', 'Failed to plan charging route');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTrip = async () => {
    if (!newTrip.title || !newTrip.origin || !newTrip.destination) {
      Alert.alert('Validation', 'Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      
      // Create location objects (in a real app, you'd geocode these addresses)
      const origin: TravelLocation = {
        id: 'origin_1',
        name: newTrip.origin,
        address: newTrip.origin,
        country: 'Unknown',
        coordinates: { lat: 0, lng: 0 }, // Would be geocoded
        type: 'origin',
      };

      const destination: TravelLocation = {
        id: 'dest_1',
        name: newTrip.destination,
        address: newTrip.destination,
        country: 'Unknown',
        coordinates: { lat: 0, lng: 0 }, // Would be geocoded
        type: 'destination',
      };

      const trip = await travelService.createTrip(userId, {
        title: newTrip.title,
        description: newTrip.description,
        startDate: newTrip.startDate,
        endDate: newTrip.endDate,
        origin,
        destination,
      });

      await loadTrips();
      setShowCreateModal(false);
      setSelectedTrip(trip);
      setTripView('detail');
      setNewTrip({
        title: '',
        description: '',
        startDate: new Date(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        origin: '',
        destination: '',
      });
    } catch (error) {
      console.error('Error creating trip:', error);
      Alert.alert('Error', 'Failed to create trip');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFavorite = async () => {
    if (!newFavorite.name || !newFavorite.address) {
      Alert.alert('Validation', 'Please fill in name and address');
      return;
    }

    try {
      const location: TravelLocation = {
        id: 'fav_' + Date.now(),
        name: newFavorite.name,
        address: newFavorite.address,
        city: newFavorite.city,
        country: newFavorite.country,
        coordinates: { lat: 0, lng: 0 }, // Would be geocoded
        type: 'attraction',
      };

      await travelService.addFavoritePlace(userId, location, [], newFavorite.notes);
      await loadFavorites();
      setShowFavoriteModal(false);
      setNewFavorite({
        name: '',
        address: '',
        city: '',
        country: '',
        notes: '',
      });
    } catch (error) {
      console.error('Error adding favorite:', error);
      Alert.alert('Error', 'Failed to add favorite place');
    }
  };

  const handleOpenMaps = (location: TravelLocation) => {
    // Navigate to Maps screen with location
    // This would use your navigation to switch to Maps tab
    Alert.alert('Open Maps', `Would open Maps for ${location.name}`, [
      { text: 'OK' },
    ]);
  };

  const handleOpenCalendar = (trip: Trip) => {
    // Navigate to Calendar screen
    Alert.alert('Open Calendar', `Would sync trip "${trip.title}" to calendar`, [
      { text: 'OK' },
    ]);
  };

  const handleBookingSearch = (type: 'hotel' | 'flight' | 'transport', location?: TravelLocation) => {
    const searchQuery = location?.name || location?.address || '';
    let url = '';

    if (type === 'hotel') {
      url = `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(searchQuery)}`;
    } else if (type === 'flight') {
      url = `https://www.google.com/travel/flights?q=Flights%20${encodeURIComponent(searchQuery)}`;
    } else {
      url = 'https://m.uber.com';
    }

    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open booking site');
    });
  };

  const renderTripCard = (trip: Trip) => (
    <TouchableOpacity
      key={trip.id}
      style={[styles.tripCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={() => {
        setSelectedTrip(trip);
        setTripView('detail');
      }}
    >
      <View style={styles.tripCardHeader}>
        <View style={styles.tripCardInfo}>
          <Text style={[styles.tripTitle, { color: theme.text }]}>{trip.title}</Text>
          <Text style={[styles.tripDates, { color: theme.textSecondary }]}>
            {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
      </View>
      <View style={styles.tripCardBody}>
        <View style={styles.tripRoute}>
          <Ionicons name="location" size={16} color={theme.primary} />
          <Text style={[styles.tripLocation, { color: theme.text }]} numberOfLines={1}>
            {trip.origin.name} → {trip.destination.name}
          </Text>
        </View>
        <View style={styles.tripStats}>
          {trip.flights.length > 0 && (
            <View style={styles.tripStat}>
              <Ionicons name="airplane" size={14} color={theme.textSecondary} />
              <Text style={[styles.tripStatText, { color: theme.textSecondary }]}>
                {trip.flights.length} flight{trip.flights.length > 1 ? 's' : ''}
              </Text>
            </View>
          )}
          {trip.hotels.length > 0 && (
            <View style={styles.tripStat}>
              <Ionicons name="bed" size={14} color={theme.textSecondary} />
              <Text style={[styles.tripStatText, { color: theme.textSecondary }]}>
                {trip.hotels.length} hotel{trip.hotels.length > 1 ? 's' : ''}
              </Text>
            </View>
          )}
          {trip.transports.length > 0 && (
            <View style={styles.tripStat}>
              <Ionicons name="car" size={14} color={theme.textSecondary} />
              <Text style={[styles.tripStatText, { color: theme.textSecondary }]}>
                {trip.transports.length} transport{trip.transports.length > 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>
      </View>
      {trip.totalCost && (
        <View style={styles.tripCost}>
          <Text style={[styles.tripCostText, { color: theme.primary }]}>
            {trip.totalCost.currency} {trip.totalCost.amount.toFixed(2)}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderJourneyFlow = () => {
    if (!journeyFlow || journeyFlow.segments.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="map-outline" size={64} color={theme.textSecondary} />
          <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
            No journey segments yet. Add flights, hotels, and transport to see your journey flow.
          </Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.journeyContainer}>
        {journeyFlow.segments.map((segment, index) => {
          const isTransport = segment.type === 'transport';
          const isFlight = segment.type === 'flight';
          const isHotel = segment.type === 'hotel';

          return (
            <View key={segment.id} style={styles.segmentContainer}>
              {index > 0 && (
                <View style={[styles.segmentConnector, { backgroundColor: theme.border }]} />
              )}
              
              <View style={[styles.segmentCard, { backgroundColor: theme.surface }]}>
                <View style={styles.segmentHeader}>
                  <View style={[styles.segmentIcon, { backgroundColor: theme.primary + '20' }]}>
                    <Ionicons
                      name={
                        isTransport ? 'car' :
                        isFlight ? 'airplane' :
                        'bed'
                      }
                      size={24}
                      color={theme.primary}
                    />
                  </View>
                  <View style={styles.segmentInfo}>
                    <Text style={[styles.segmentType, { color: theme.text }]}>
                      {isTransport ? 'Transport' : isFlight ? 'Flight' : 'Hotel Stay'}
                    </Text>
                    <Text style={[styles.segmentTime, { color: theme.textSecondary }]}>
                      {new Date(segment.startTime).toLocaleString()} - {new Date(segment.endTime).toLocaleString()}
                    </Text>
                  </View>
                </View>

                {isFlight && (
                  <View style={styles.segmentDetails}>
                    <Text style={[styles.segmentDetail, { color: theme.text }]}>
                      {(segment.booking as FlightBooking).departure.airport} → {(segment.booking as FlightBooking).arrival.airport}
                    </Text>
                    <Text style={[styles.segmentDetailSmall, { color: theme.textSecondary }]}>
                      {(segment.booking as FlightBooking).airline} {(segment.booking as FlightBooking).flightNumber}
                    </Text>
                  </View>
                )}

                {isHotel && (
                  <View style={styles.segmentDetails}>
                    <Text style={[styles.segmentDetail, { color: theme.text }]}>
                      {(segment.booking as HotelBooking).name}
                    </Text>
                    <Text style={[styles.segmentDetailSmall, { color: theme.textSecondary }]}>
                      {(segment.booking as HotelBooking).checkIn.toLocaleDateString()} - {(segment.booking as HotelBooking).checkOut.toLocaleDateString()}
                    </Text>
                  </View>
                )}

                {isTransport && (
                  <View style={styles.segmentDetails}>
                    <Text style={[styles.segmentDetail, { color: theme.text }]}>
                      {(segment.booking as TransportBooking).from.name} → {(segment.booking as TransportBooking).to.name}
                    </Text>
                    <Text style={[styles.segmentDetailSmall, { color: theme.textSecondary }]}>
                      {(segment.booking as TransportBooking).provider} • {segment.duration} min
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}

        {journeyFlow.totalCost && (
          <View style={[styles.totalCostCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.totalCostLabel, { color: theme.textSecondary }]}>Total Cost</Text>
            <Text style={[styles.totalCostAmount, { color: theme.primary }]}>
              {journeyFlow.totalCost.currency} {journeyFlow.totalCost.amount.toFixed(2)}
            </Text>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderTripDetail = () => {
    if (!selectedTrip) return null;

    return (
      <ScrollView style={styles.detailContainer}>
        <View style={styles.detailHeader}>
          <TouchableOpacity
            onPress={() => {
              setTripView('list');
              setSelectedTrip(null);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.detailTitle, { color: theme.text }]}>{selectedTrip.title}</Text>
          <TouchableOpacity onPress={() => handleOpenCalendar(selectedTrip)}>
            <Ionicons name="calendar-outline" size={24} color={theme.primary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.detailCard, { backgroundColor: theme.surface }]}>
          <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Route</Text>
          <View style={styles.routeInfo}>
            <View style={styles.routePoint}>
              <Ionicons name="location" size={20} color={theme.primary} />
              <View style={styles.routeText}>
                <Text style={[styles.routeLabel, { color: theme.textSecondary }]}>From</Text>
                <Text style={[styles.routeValue, { color: theme.text }]}>{selectedTrip.origin.name}</Text>
              </View>
              <TouchableOpacity onPress={() => handleOpenMaps(selectedTrip.origin)}>
                <Ionicons name="map-outline" size={20} color={theme.primary} />
              </TouchableOpacity>
            </View>
            <View style={styles.routeConnector}>
              <Ionicons name="arrow-down" size={16} color={theme.textSecondary} />
            </View>
            <View style={styles.routePoint}>
              <Ionicons name="location" size={20} color={theme.primary} />
              <View style={styles.routeText}>
                <Text style={[styles.routeLabel, { color: theme.textSecondary }]}>To</Text>
                        <Text style={[styles.routeValue, { color: theme.text }]}>{selectedTrip.destination.name}</Text>
                      </View>
                      <View style={styles.routeActions}>
                        <TouchableOpacity onPress={() => handleOpenMaps(selectedTrip.destination)}>
                          <Ionicons name="map-outline" size={20} color={theme.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleMarkVisited(selectedTrip.destination, 'city')}
                          style={[styles.markVisitedButton, { backgroundColor: theme.primary + '20' }]}
                        >
                          <Ionicons name="checkmark-circle" size={20} color={theme.primary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>

        <View style={[styles.bookingSection, { backgroundColor: theme.surface }]}>
          <View style={styles.bookingHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Bookings</Text>
            <TouchableOpacity onPress={() => setActiveTab('journey')}>
              <Text style={[styles.viewAll, { color: theme.primary }]}>View Journey</Text>
            </TouchableOpacity>
          </View>

          {selectedTrip.flights.length === 0 && selectedTrip.hotels.length === 0 && selectedTrip.transports.length === 0 ? (
            <View style={styles.emptyBookings}>
              <Text style={[styles.emptyBookingsText, { color: theme.textSecondary }]}>
                No bookings yet. Add flights, hotels, and transport to organize your trip.
              </Text>
            </View>
          ) : (
            <>
              {selectedTrip.flights.length > 0 && (
                <View style={styles.bookingCategory}>
                  <Text style={[styles.bookingCategoryTitle, { color: theme.text }]}>
                    Flights ({selectedTrip.flights.length})
                  </Text>
                  {selectedTrip.flights.map(flight => (
                    <View key={flight.id} style={[styles.bookingItem, { borderLeftColor: theme.primary }]}>
                      <Text style={[styles.bookingItemText, { color: theme.text }]}>
                        {flight.departure.airport} → {flight.arrival.airport}
                      </Text>
                      <Text style={[styles.bookingItemSub, { color: theme.textSecondary }]}>
                        {flight.airline} {flight.flightNumber}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {selectedTrip.hotels.length > 0 && (
                <View style={styles.bookingCategory}>
                  <Text style={[styles.bookingCategoryTitle, { color: theme.text }]}>
                    Hotels ({selectedTrip.hotels.length})
                  </Text>
                  {selectedTrip.hotels.map(hotel => (
                    <View key={hotel.id} style={[styles.bookingItem, { borderLeftColor: theme.primary }]}>
                      <Text style={[styles.bookingItemText, { color: theme.text }]}>{hotel.name}</Text>
                      <Text style={[styles.bookingItemSub, { color: theme.textSecondary }]}>
                        {hotel.checkIn.toLocaleDateString()} - {hotel.checkOut.toLocaleDateString()}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {selectedTrip.transports.length > 0 && (
                <View style={styles.bookingCategory}>
                  <Text style={[styles.bookingCategoryTitle, { color: theme.text }]}>
                    Transport ({selectedTrip.transports.length})
                  </Text>
                  {selectedTrip.transports.map(transport => (
                    <View key={transport.id} style={[styles.bookingItem, { borderLeftColor: theme.primary }]}>
                      <Text style={[styles.bookingItemText, { color: theme.text }]}>
                        {transport.from.name} → {transport.to.name}
                      </Text>
                      <Text style={[styles.bookingItemSub, { color: theme.textSecondary }]}>
                        {transport.provider}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}

          <View style={styles.bookingActions}>
            <TouchableOpacity
              style={[styles.bookingAction, { backgroundColor: theme.primary + '20' }]}
              onPress={() => handleBookingSearch('flight', selectedTrip.destination)}
            >
              <Ionicons name="airplane" size={20} color={theme.primary} />
              <Text style={[styles.bookingActionText, { color: theme.primary }]}>Add Flight</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bookingAction, { backgroundColor: theme.primary + '20' }]}
              onPress={() => handleBookingSearch('hotel', selectedTrip.destination)}
            >
              <Ionicons name="bed" size={20} color={theme.primary} />
              <Text style={[styles.bookingActionText, { color: theme.primary }]}>Add Hotel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bookingAction, { backgroundColor: theme.primary + '20' }]}
              onPress={() => handleBookingSearch('transport', selectedTrip.destination)}
            >
              <Ionicons name="car" size={20} color={theme.primary} />
              <Text style={[styles.bookingActionText, { color: theme.primary }]}>Add Transport</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <AppHeader
        userPYBalance={0}
        showSettings={false}
        showFriendsChip={false}
      />

      {tripView === 'detail' ? (
        renderTripDetail()
      ) : tripView === 'list' && activeTab === 'journey' && selectedTrip ? (
        <View style={styles.content}>
          <View style={styles.journeyHeader}>
            <TouchableOpacity
              onPress={() => setTripView('detail')}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.screenTitle, { color: theme.text }]}>
              {selectedTrip.title} Journey
            </Text>
            <TouchableOpacity onPress={() => handleOpenMaps(selectedTrip.destination)}>
              <Ionicons name="map-outline" size={24} color={theme.primary} />
            </TouchableOpacity>
          </View>
          {renderJourneyFlow()}
        </View>
      ) : (
        <>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>Travel</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Organize trips, save favorites, view journey
            </Text>
          </View>

          {/* Tab Selector - Scrollable */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.tabContainer}
            contentContainerStyle={styles.tabContainerContent}
          >
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'trips' && styles.activeTab,
                activeTab === 'trips' && { backgroundColor: theme.primary }
              ]}
              onPress={() => setActiveTab('trips')}
            >
              <Ionicons
                name={activeTab === 'trips' ? 'airplane' : 'airplane-outline'}
                size={20}
                color={activeTab === 'trips' ? '#fff' : theme.textSecondary}
              />
              <Text style={[
                styles.tabText,
                { color: activeTab === 'trips' ? '#fff' : theme.textSecondary }
              ]}>
                Trips
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'browse' && styles.activeTab,
                activeTab === 'browse' && { backgroundColor: theme.primary }
              ]}
              onPress={() => setActiveTab('browse')}
            >
              <Ionicons
                name={activeTab === 'browse' ? 'search' : 'search-outline'}
                size={20}
                color={activeTab === 'browse' ? '#fff' : theme.textSecondary}
              />
              <Text style={[
                styles.tabText,
                { color: activeTab === 'browse' ? '#fff' : theme.textSecondary }
              ]}>
                Browse
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'favorites' && styles.activeTab,
                activeTab === 'favorites' && { backgroundColor: theme.primary }
              ]}
              onPress={() => setActiveTab('favorites')}
            >
              <Ionicons
                name={activeTab === 'favorites' ? 'heart' : 'heart-outline'}
                size={20}
                color={activeTab === 'favorites' ? '#fff' : theme.textSecondary}
              />
              <Text style={[
                styles.tabText,
                { color: activeTab === 'favorites' ? '#fff' : theme.textSecondary }
              ]}>
                Favorites
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'wantToGo' && styles.activeTab,
                activeTab === 'wantToGo' && { backgroundColor: theme.primary }
              ]}
              onPress={() => setActiveTab('wantToGo')}
            >
              <Ionicons
                name={activeTab === 'wantToGo' ? 'star' : 'star-outline'}
                size={20}
                color={activeTab === 'wantToGo' ? '#fff' : theme.textSecondary}
              />
              <Text style={[
                styles.tabText,
                { color: activeTab === 'wantToGo' ? '#fff' : theme.textSecondary }
              ]}>
                Want to Go
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'visited' && styles.activeTab,
                activeTab === 'visited' && { backgroundColor: theme.primary }
              ]}
              onPress={() => setActiveTab('visited')}
            >
              <Ionicons
                name={activeTab === 'visited' ? 'checkmark-circle' : 'checkmark-circle-outline'}
                size={20}
                color={activeTab === 'visited' ? '#fff' : theme.textSecondary}
              />
              <Text style={[
                styles.tabText,
                { color: activeTab === 'visited' ? '#fff' : theme.textSecondary }
              ]}>
                Visited
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'journey' && styles.activeTab,
                activeTab === 'journey' && { backgroundColor: theme.primary }
              ]}
              onPress={() => {
                if (!selectedTrip && trips.length > 0) {
                  setSelectedTrip(trips[0]);
                }
                setActiveTab('journey');
              }}
            >
              <Ionicons
                name={activeTab === 'journey' ? 'map' : 'map-outline'}
                size={20}
                color={activeTab === 'journey' ? '#fff' : theme.textSecondary}
              />
              <Text style={[
                styles.tabText,
                { color: activeTab === 'journey' ? '#fff' : theme.textSecondary }
              ]}>
                Journey
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Content */}
          <ScrollView style={styles.content}>
            {activeTab === 'trips' && (
              <View style={styles.tabContent}>
                {loading ? (
                  <ActivityIndicator size="large" color={theme.primary} />
                ) : trips.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="airplane-outline" size={64} color={theme.textSecondary} />
                    <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
                      No trips yet. Create your first trip to get started!
                    </Text>
                    <TouchableOpacity
                      style={[styles.createButton, { backgroundColor: theme.primary }]}
                      onPress={() => setShowCreateModal(true)}
                    >
                      <Ionicons name="add" size={20} color="#fff" />
                      <Text style={styles.createButtonText}>Create Trip</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    {trips.map(renderTripCard)}
                    <TouchableOpacity
                      style={[styles.addButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                      onPress={() => setShowCreateModal(true)}
                    >
                      <Ionicons name="add-circle-outline" size={24} color={theme.primary} />
                      <Text style={[styles.addButtonText, { color: theme.primary }]}>Add New Trip</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}

            {activeTab === 'browse' && (
              <View style={styles.tabContent}>
                <View style={styles.searchSection}>
                  <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Ionicons name="search" size={20} color={theme.textSecondary} />
                    <TextInput
                      style={[styles.searchInput, { color: theme.text }]}
                      placeholder="Search trips..."
                      placeholderTextColor={theme.textSecondary}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                      <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={20} color={theme.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity
                    style={[styles.aiButton, { backgroundColor: theme.primary }]}
                    onPress={() => setShowAIModal(true)}
                  >
                    <Ionicons name="sparkles" size={20} color="#fff" />
                    <Text style={styles.aiButtonText}>AI Research</Text>
                  </TouchableOpacity>
                </View>

                {loading ? (
                  <ActivityIndicator size="large" color={theme.primary} />
                ) : browsedTrips.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="search-outline" size={64} color={theme.textSecondary} />
                    <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
                      {searchQuery ? 'No trips found. Try a different search.' : 'Search or browse your trips'}
                    </Text>
                  </View>
                ) : (
                  browsedTrips.map(renderTripCard)
                )}
              </View>
            )}

            {activeTab === 'favorites' && (
              <View style={styles.tabContent}>
                {favorites.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="heart-outline" size={64} color={theme.textSecondary} />
                    <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
                      No favorite places yet. Save places you love!
                    </Text>
                    <TouchableOpacity
                      style={[styles.createButton, { backgroundColor: theme.primary }]}
                      onPress={() => setShowFavoriteModal(true)}
                    >
                      <Ionicons name="add" size={20} color="#fff" />
                      <Text style={styles.createButtonText}>Add Favorite</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    {favorites.map(fav => (
                      <TouchableOpacity
                        key={fav.id}
                        style={[styles.favoriteCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                        onPress={() => handleOpenMaps(fav.location)}
                      >
                        <Ionicons name="location" size={24} color={theme.primary} />
                        <View style={styles.favoriteInfo}>
                          <Text style={[styles.favoriteName, { color: theme.text }]}>{fav.location.name}</Text>
                          <Text style={[styles.favoriteAddress, { color: theme.textSecondary }]}>
                            {fav.location.address}
                          </Text>
                          {fav.notes && (
                            <Text style={[styles.favoriteNotes, { color: theme.textSecondary }]}>{fav.notes}</Text>
                          )}
                          {fav.location.reviews && (fav.location.reviews.tripadvisor || fav.location.reviews.trustpilot) && (
                            <View style={styles.reviewBadgesContainer}>
                              <ReviewBadges
                                reviews={fav.location.reviews}
                                locationName={fav.location.name}
                                locationAddress={fav.location.address}
                                compact={true}
                              />
                            </View>
                          )}
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      style={[styles.addButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                      onPress={() => setShowFavoriteModal(true)}
                    >
                      <Ionicons name="add-circle-outline" size={24} color={theme.primary} />
                      <Text style={[styles.addButtonText, { color: theme.primary }]}>Add Favorite</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}

            {activeTab === 'wantToGo' && (
              <View style={styles.tabContent}>
                <TouchableOpacity
                  style={[styles.viewGlobeButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    Alert.alert('Globe Map', 'Open Maps screen in World/Globe mode to see want-to-go places color-coded', [
                      { text: 'OK' },
                    ]);
                  }}
                >
                  <Ionicons name="globe" size={20} color="#fff" />
                  <Text style={styles.viewGlobeButtonText}>View on Globe Map</Text>
                </TouchableOpacity>

                {wantToGoPlaces.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="star-outline" size={64} color={theme.textSecondary} />
                    <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
                      No places in your "want to go" list yet. Add destinations you'd like to visit!
                    </Text>
                    <TouchableOpacity
                      style={[styles.createButton, { backgroundColor: theme.primary }]}
                      onPress={() => setShowWantToGoModal(true)}
                    >
                      <Ionicons name="add" size={20} color="#fff" />
                      <Text style={styles.createButtonText}>Add Want to Go</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <View style={styles.wantToGoStats}>
                      <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.statNumber, { color: theme.primary }]}>{wantToGoPlaces.length}</Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Places to Visit</Text>
                      </View>
                      <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.statNumber, { color: '#EF4444' }]}>
                          {wantToGoPlaces.filter(p => p.priority === 'high').length}
                        </Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>High Priority</Text>
                      </View>
                    </View>

                    {wantToGoPlaces.map(place => (
                      <TouchableOpacity
                        key={place.id}
                        style={[styles.wantToGoCard, { backgroundColor: theme.surface, borderLeftColor: place.color || theme.primary }]}
                        onPress={() => handleOpenMaps(place.location)}
                      >
                        <View style={[styles.wantToGoIcon, { backgroundColor: (place.color || theme.primary) + '20' }]}>
                          <Ionicons 
                            name={
                              place.priority === 'high' ? 'star' :
                              place.priority === 'medium' ? 'star-half' :
                              'star-outline'
                            }
                            size={24}
                            color={place.color || theme.primary}
                          />
                        </View>
                        <View style={styles.wantToGoInfo}>
                          <View style={styles.wantToGoHeader}>
                            <Text style={[styles.wantToGoName, { color: theme.text }]}>
                              {place.location.name}
                            </Text>
                            <View style={[styles.priorityBadge, { backgroundColor: (place.color || theme.primary) + '20' }]}>
                              <Text style={[styles.priorityText, { color: place.color || theme.primary }]}>
                                {place.priority.toUpperCase()}
                              </Text>
                            </View>
                          </View>
                          <Text style={[styles.wantToGoLocation, { color: theme.textSecondary }]}>
                            {place.location.city || ''} {place.location.country}
                          </Text>
                          {place.inspiration && (
                            <Text style={[styles.wantToGoInspiration, { color: theme.textSecondary }]} numberOfLines={2}>
                              💭 {place.inspiration}
                            </Text>
                          )}
                          {place.targetDate && (
                            <Text style={[styles.wantToGoDate, { color: theme.textSecondary }]}>
                              Target: {new Date(place.targetDate).toLocaleDateString()}
                            </Text>
                          )}
                          {place.location.reviews && (place.location.reviews.tripadvisor || place.location.reviews.trustpilot) && (
                            <View style={styles.reviewBadgesContainer}>
                              <ReviewBadges
                                reviews={place.location.reviews}
                                locationName={place.location.name}
                                locationAddress={place.location.address}
                                compact={true}
                              />
                            </View>
                          )}
                        </View>
                        <View style={styles.wantToGoActions}>
                          <TouchableOpacity
                            onPress={() => {
                              setColorPickerContext('wantToGo');
                              setColorPickerPlaceId(place.id);
                              setShowColorPicker(true);
                            }}
                            style={[styles.colorPickerButton, { backgroundColor: (place.color || theme.primary) + '20' }]}
                          >
                            <View style={[styles.colorDot, { backgroundColor: place.color || theme.primary }]} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={async () => {
                              await travelService.markWantToGoAsVisited(userId, place.id, 'city');
                              await loadWantToGoPlaces();
                              await loadVisitedPlaces();
                              Alert.alert('Success', 'Place moved to visited list!');
                            }}
                            style={[styles.markVisitedButton, { backgroundColor: theme.primary + '20' }]}
                          >
                            <Ionicons name="checkmark-circle" size={20} color={theme.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => {
                              Alert.alert(
                                'Remove',
                                'Remove from want to go list?',
                                [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Remove',
                                    style: 'destructive',
                                    onPress: async () => {
                                      await travelService.removeWantToGoPlace(userId, place.id);
                                      loadWantToGoPlaces();
                                    },
                                  },
                                ]
                              );
                            }}
                          >
                            <Ionicons name="close-circle-outline" size={20} color={theme.textSecondary} />
                          </TouchableOpacity>
                        </View>
                      </TouchableOpacity>
                    ))}

                    <TouchableOpacity
                      style={[styles.addButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                      onPress={() => setShowWantToGoModal(true)}
                    >
                      <Ionicons name="add-circle-outline" size={24} color={theme.primary} />
                      <Text style={[styles.addButtonText, { color: theme.primary }]}>Add Want to Go</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}

            {activeTab === 'visited' && (
              <View style={styles.tabContent}>
                <TouchableOpacity
                  style={[styles.viewGlobeButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    Alert.alert('Globe Map', 'Open Maps screen in World/Globe mode to see visited places color-coded', [
                      { text: 'OK' },
                    ]);
                  }}
                >
                  <Ionicons name="globe" size={20} color="#fff" />
                  <Text style={styles.viewGlobeButtonText}>View on Globe Map</Text>
                </TouchableOpacity>

                {visitedPlaces.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="checkmark-circle-outline" size={64} color={theme.textSecondary} />
                    <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
                      No visited places yet. Mark places as visited to track your travels!
                    </Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.visitedStats}>
                      <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.statNumber, { color: theme.primary }]}>{visitedPlaces.length}</Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Places Visited</Text>
                      </View>
                      <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.statNumber, { color: theme.primary }]}>
                          {new Set(visitedPlaces.map(p => p.location.country)).size}
                        </Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Countries</Text>
                      </View>
                    </View>

                    {visitedPlaces.map(visited => (
                      <TouchableOpacity
                        key={visited.id}
                        style={[styles.visitedCard, { backgroundColor: theme.surface, borderLeftColor: visited.color || theme.primary }]}
                        onPress={() => handleOpenMaps(visited.location)}
                      >
                        <View style={[styles.visitedIcon, { backgroundColor: (visited.color || theme.primary) + '20' }]}>
                          <Ionicons 
                            name={
                              visited.visitType === 'city' ? 'business' :
                              visited.visitType === 'country' ? 'flag' :
                              visited.visitType === 'landmark' ? 'star' :
                              visited.visitType === 'restaurant' ? 'restaurant' :
                              visited.visitType === 'hotel' ? 'bed' :
                              visited.visitType === 'event' ? 'calendar' :
                              'location'
                            }
                            size={24}
                            color={visited.color || theme.primary}
                          />
                        </View>
                        <View style={styles.visitedInfo}>
                          <Text style={[styles.visitedName, { color: theme.text }]}>
                            {visited.location.name}
                          </Text>
                          <Text style={[styles.visitedLocation, { color: theme.textSecondary }]}>
                            {visited.location.city || ''} {visited.location.country}
                          </Text>
                          <Text style={[styles.visitedDate, { color: theme.textSecondary }]}>
                            {new Date(visited.visitedDate).toLocaleDateString()}
                          </Text>
                          {visited.location.reviews && (visited.location.reviews.tripadvisor || visited.location.reviews.trustpilot) && (
                            <View style={styles.reviewBadgesContainer}>
                              <ReviewBadges
                                reviews={visited.location.reviews}
                                locationName={visited.location.name}
                                locationAddress={visited.location.address}
                                compact={true}
                              />
                            </View>
                          )}
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            Alert.alert(
                              'Remove Visit',
                              'Remove this visited place?',
                              [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Remove',
                                  style: 'destructive',
                                  onPress: async () => {
                                    await travelService.removeVisitedPlace(userId, visited.id);
                                    loadVisitedPlaces();
                                  },
                                },
                              ]
                            );
                          }}
                        >
                          <Ionicons name="close-circle-outline" size={20} color={theme.textSecondary} />
                        </TouchableOpacity>
                      </TouchableOpacity>
                    ))}
                  </>
                )}
              </View>
            )}

            {activeTab === 'journey' && selectedTrip && (
              <View style={styles.tabContent}>
                <TouchableOpacity
                  onPress={() => setSelectedTrip(null)}
                  style={styles.tripSelector}
                >
                  <Text style={[styles.tripSelectorText, { color: theme.primary }]}>
                    Select a trip to view journey
                  </Text>
                </TouchableOpacity>
                {renderJourneyFlow()}
              </View>
            )}
          </ScrollView>
        </>
      )}

      {/* Create Trip Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Create New Trip</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Trip Title"
                placeholderTextColor={theme.textSecondary}
                value={newTrip.title}
                onChangeText={(text) => setNewTrip({ ...newTrip, title: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Description (optional)"
                placeholderTextColor={theme.textSecondary}
                value={newTrip.description}
                onChangeText={(text) => setNewTrip({ ...newTrip, description: text })}
                multiline
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Origin (e.g., New York, NY)"
                placeholderTextColor={theme.textSecondary}
                value={newTrip.origin}
                onChangeText={(text) => setNewTrip({ ...newTrip, origin: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Destination (e.g., San Francisco, CA)"
                placeholderTextColor={theme.textSecondary}
                value={newTrip.destination}
                onChangeText={(text) => setNewTrip({ ...newTrip, destination: text })}
              />

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleCreateTrip}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonText}>Create Trip</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* AI Research Modal */}
      <Modal
        visible={showAIModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAIModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>AI Trip Research</Text>
              <TouchableOpacity onPress={() => setShowAIModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <View style={styles.aiModeSelector}>
                <TouchableOpacity
                  style={[
                    styles.aiModeButton,
                    aiMode === 'reference' && { backgroundColor: theme.primary },
                    { borderColor: theme.border }
                  ]}
                  onPress={() => setAiMode('reference')}
                >
                  <Ionicons name="flash" size={16} color={aiMode === 'reference' ? '#fff' : theme.textSecondary} />
                  <Text style={[styles.aiModeText, { color: aiMode === 'reference' ? '#fff' : theme.textSecondary }]}>
                    Reference (Fast)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.aiModeButton,
                    aiMode === 'research' && { backgroundColor: theme.primary },
                    { borderColor: theme.border }
                  ]}
                  onPress={() => setAiMode('research')}
                >
                  <Ionicons name="search" size={16} color={aiMode === 'research' ? '#fff' : theme.textSecondary} />
                  <Text style={[styles.aiModeText, { color: aiMode === 'research' ? '#fff' : theme.textSecondary }]}>
                    Research (Deep)
                  </Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Describe your trip... (e.g., 'Weekend trip to Paris', 'Adventure in Japan')"
                placeholderTextColor={theme.textSecondary}
                value={aiQuery}
                onChangeText={setAIQuery}
                multiline
              />

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleAIResearch}
                disabled={loading || !aiQuery.trim()}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={20} color="#fff" />
                    <Text style={styles.modalButtonText}>
                      {aiMode === 'reference' ? 'Quick Reference' : 'Deep Research'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {aiResearchResult && (
                <View style={[styles.aiProviderBadge, { backgroundColor: aiResearchResult.isFree ? '#10B981' : theme.primary + '20' }]}>
                  <Text style={[styles.aiProviderText, { color: aiResearchResult.isFree ? '#fff' : theme.primary }]}>
                    {aiResearchResult.provider === 'gemini' ? '🆓 Gemini Flash (Free)' : '💰 Claude ' + (aiMode === 'reference' ? 'Haiku' : 'Sonnet') + ' (Paid)'}
                  </Text>
                </View>
              )}

              {aiResearchResult && (
                <View style={[styles.aiResult, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.aiResultTitle, { color: theme.text }]}>Research Results</Text>
                  
                  {aiResearchResult.factSheet && (
                    <View style={styles.aiSection}>
                      <Text style={[styles.aiSectionTitle, { color: theme.text }]}>📋 Fact Sheet</Text>
                      <Text style={[styles.aiItemText, { color: theme.text }]}>{aiResearchResult.factSheet.overview}</Text>
                      {aiResearchResult.factSheet.bestTimeToVisit && (
                        <Text style={[styles.aiItemText, { color: theme.textSecondary, marginTop: 8 }]}>
                          ⏰ Best Time: {aiResearchResult.factSheet.bestTimeToVisit}
                        </Text>
                      )}
                      {aiResearchResult.factSheet.weather && (
                        <Text style={[styles.aiItemText, { color: theme.textSecondary }]}>
                          🌤️ Weather: {aiResearchResult.factSheet.weather}
                        </Text>
                      )}
                      {aiResearchResult.factSheet.culturalInfo && aiResearchResult.factSheet.culturalInfo.length > 0 && (
                        <View style={styles.aiSubsection}>
                          <Text style={[styles.aiSubsectionTitle, { color: theme.text }]}>Cultural Highlights:</Text>
                          {aiResearchResult.factSheet.culturalInfo.map((info, idx) => (
                            <Text key={idx} style={[styles.aiItemText, { color: theme.textSecondary }]}>• {info}</Text>
                          ))}
                        </View>
                      )}
                    </View>
                  )}

                  {aiResearchResult.references && (
                    <View style={styles.aiSection}>
                      <Text style={[styles.aiSectionTitle, { color: theme.text }]}>🔗 References</Text>
                      {aiResearchResult.references.inHouse && aiResearchResult.references.inHouse.length > 0 && (
                        <View style={styles.aiSubsection}>
                          <Text style={[styles.aiSubsectionTitle, { color: theme.text }]}>In-App:</Text>
                          {aiResearchResult.references.inHouse.map((ref, idx) => (
                            <Text key={idx} style={[styles.aiItemText, { color: theme.primary }]}>📍 {ref}</Text>
                          ))}
                        </View>
                      )}
                      {aiResearchResult.references.web && aiResearchResult.references.web.length > 0 && (
                        <View style={styles.aiSubsection}>
                          <Text style={[styles.aiSubsectionTitle, { color: theme.text }]}>Web Resources:</Text>
                          {aiResearchResult.references.web.map((ref, idx) => (
                            <TouchableOpacity key={idx} onPress={() => Linking.openURL(ref.url)}>
                              <Text style={[styles.aiItemText, { color: theme.primary }]}>🌐 {ref.title}</Text>
                              {ref.description && (
                                <Text style={[styles.aiItemText, { color: theme.textSecondary, fontSize: 12 }]}>
                                  {ref.description}
                                </Text>
                              )}
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                      {aiResearchResult.references.images && aiResearchResult.references.images.length > 0 && (
                        <View style={styles.aiSubsection}>
                          <Text style={[styles.aiSubsectionTitle, { color: theme.text }]}>Images/Videos:</Text>
                          {aiResearchResult.references.images.map((img, idx) => (
                            <TouchableOpacity key={idx} onPress={() => img.url && Linking.openURL(img.url)}>
                              <Text style={[styles.aiItemText, { color: theme.primary }]}>
                                {img.source === 'google' ? '🖼️ Google Images' : img.source === 'youtube' ? '📺 YouTube' : '📱 Internal'}: {img.description || img.url}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </View>
                  )}
                  
                  {aiResearchResult.suggestions.destinations.length > 0 && (
                    <View style={styles.aiSection}>
                      <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Destinations</Text>
                      {aiResearchResult.suggestions.destinations.map((dest, idx) => (
                        <View key={idx} style={styles.aiItem}>
                          <Ionicons name="location" size={16} color={theme.primary} />
                          <Text style={[styles.aiItemText, { color: theme.text }]}>
                            {dest.name}, {dest.country}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {aiResearchResult.suggestions.itinerary.length > 0 && (
                    <View style={styles.aiSection}>
                      <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Suggested Itinerary</Text>
                      {aiResearchResult.suggestions.itinerary.map((day, idx) => (
                        <View key={idx} style={styles.aiItem}>
                          <Text style={[styles.aiDayLabel, { color: theme.primary }]}>Day {day.day}</Text>
                          <Text style={[styles.aiItemText, { color: theme.text }]}>
                            {day.activities.join(', ')}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {aiResearchResult.suggestions.tips.length > 0 && (
                    <View style={styles.aiSection}>
                      <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Tips</Text>
                      {aiResearchResult.suggestions.tips.map((tip, idx) => (
                        <View key={idx} style={styles.aiItem}>
                          <Ionicons name="bulb" size={16} color={theme.primary} />
                          <Text style={[styles.aiItemText, { color: theme.text }]}>{tip}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {aiResearchResult.suggestions.budget && (
                    <View style={styles.aiSection}>
                      <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Estimated Budget</Text>
                      <Text style={[styles.aiBudget, { color: theme.primary }]}>
                        {aiResearchResult.suggestions.budget.currency} {aiResearchResult.suggestions.budget.estimated.toFixed(2)}
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: theme.primary, marginTop: 16 }]}
                    onPress={() => {
                      // Create trip from AI results
                      Alert.alert('Create Trip', 'Would you like to create a trip from these suggestions?', [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Create',
                          onPress: () => {
                            setShowAIModal(false);
                            // Pre-fill trip form with AI data
                            if (aiResearchResult.suggestions.destinations.length > 0) {
                              const dest = aiResearchResult.suggestions.destinations[0];
                              setNewTrip({
                                ...newTrip,
                                title: aiQuery || 'AI Planned Trip',
                                destination: `${dest.name}, ${dest.country}`,
                              });
                              setShowCreateModal(true);
                            }
                          },
                        },
                      ]);
                    }}
                  >
                    <Text style={styles.modalButtonText}>Create Trip from Research</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Favorite Modal */}
      <Modal
        visible={showFavoriteModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFavoriteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add Favorite Place</Text>
              <TouchableOpacity onPress={() => setShowFavoriteModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Name"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.name}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, name: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Address"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.address}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, address: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="City (optional)"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.city}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, city: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Country (optional)"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.country}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, country: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Notes (optional)"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.notes}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, notes: text })}
                multiline
              />

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleAddFavorite}
              >
                <Text style={styles.modalButtonText}>Add Favorite</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Want to Go Modal */}
      <Modal
        visible={showWantToGoModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowWantToGoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add Want to Go Place</Text>
              <TouchableOpacity onPress={() => setShowWantToGoModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Place Name"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.name}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, name: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Address"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.address}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, address: text })}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Why do you want to go here? (inspiration)"
                placeholderTextColor={theme.textSecondary}
                value={newFavorite.notes}
                onChangeText={(text) => setNewFavorite({ ...newFavorite, notes: text })}
                multiline
              />

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={async () => {
                  if (!newFavorite.name || !newFavorite.address) {
                    Alert.alert('Validation', 'Please fill in name and address');
                    return;
                  }

                  try {
                    const location: TravelLocation = {
                      id: 'want_' + Date.now(),
                      name: newFavorite.name,
                      address: newFavorite.address,
                      city: newFavorite.city,
                      country: newFavorite.country,
                      coordinates: { lat: 0, lng: 0 },
                      type: 'attraction',
                    };

                    await travelService.addWantToGoPlace(userId, location, {
                      priority: 'medium',
                      inspiration: newFavorite.notes,
                    });
                    await loadWantToGoPlaces();
                    setShowWantToGoModal(false);
                    setNewFavorite({
                      name: '',
                      address: '',
                      city: '',
                      country: '',
                      notes: '',
                    });
                  } catch (error) {
                    console.error('Error adding want to go place:', error);
                    Alert.alert('Error', 'Failed to add want to go place');
                  }
                }}
              >
                <Text style={styles.modalButtonText}>Add to Want to Go</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Color Picker Modal */}
      <Modal
        visible={showColorPicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowColorPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background, maxWidth: 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Choose Color</Text>
              <TouchableOpacity onPress={() => setShowColorPicker(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.colorPickerGrid}>
              {travelService.getRainbowColorPalette().map((color, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.colorPickerItem, { backgroundColor: color }]}
                  onPress={() => handleUpdatePlaceColor(color)}
                >
                  <View style={[styles.colorPickerCircle, { backgroundColor: color }]} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* EV Charging Plan Modal */}
      <Modal
        visible={showChargingPlan}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChargingPlan(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>EV Charging Plan</Text>
              <TouchableOpacity onPress={() => setShowChargingPlan(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {/* Vehicle Settings */}
              <View style={[styles.inputGroup, { backgroundColor: theme.surface, padding: 16, borderRadius: 12, marginBottom: 16 }]}>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Vehicle Range (km)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  value={vehicleRange.toString()}
                  onChangeText={(text) => setVehicleRange(parseInt(text) || 400)}
                  keyboardType="numeric"
                />
                <Text style={[styles.inputLabel, { color: theme.text, marginTop: 12 }]}>Current Charge (%)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  value={currentCharge.toString()}
                  onChangeText={(text) => setCurrentCharge(parseInt(text) || 100)}
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: theme.primary, marginTop: 12 }]}
                  onPress={planChargingRoute}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonText}>Update Plan</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Charging Route */}
              {chargingRoute && (
                <View>
                  <View style={[styles.routeSummary, { backgroundColor: theme.surface, padding: 16, borderRadius: 12, marginBottom: 16 }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 12 }]}>Route Summary</Text>
                    <View style={styles.routeSummaryRow}>
                      <Text style={[styles.routeSummaryLabel, { color: theme.textSecondary }]}>Total Distance:</Text>
                      <Text style={[styles.routeSummaryValue, { color: theme.text }]}>
                        {chargingRoute.totalDistance.toFixed(1)} km
                      </Text>
                    </View>
                    <View style={styles.routeSummaryRow}>
                      <Text style={[styles.routeSummaryLabel, { color: theme.textSecondary }]}>Charging Stops:</Text>
                      <Text style={[styles.routeSummaryValue, { color: theme.text }]}>
                        {chargingRoute.segments.length}
                      </Text>
                    </View>
                    <View style={styles.routeSummaryRow}>
                      <Text style={[styles.routeSummaryLabel, { color: theme.textSecondary }]}>Total Charging Time:</Text>
                      <Text style={[styles.routeSummaryValue, { color: theme.text }]}>
                        {Math.floor(chargingRoute.totalChargingTime / 60)}h {chargingRoute.totalChargingTime % 60}m
                      </Text>
                    </View>
                    <View style={styles.routeSummaryRow}>
                      <Text style={[styles.routeSummaryLabel, { color: theme.textSecondary }]}>Estimated Cost:</Text>
                      <Text style={[styles.routeSummaryValue, { color: theme.primary }]}>
                        {chargingRoute.totalCost.currency} {chargingRoute.totalCost.amount.toFixed(2)}
                      </Text>
                    </View>
                  </View>

                  {/* Charging Segments */}
                  {chargingRoute.segments.length > 0 ? (
                    <View>
                      <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 12 }]}>Charging Stops</Text>
                      {chargingRoute.segments.map((segment, index) => (
                        <TouchableOpacity
                          key={segment.id}
                          style={[styles.chargingSegmentCard, { backgroundColor: theme.surface, borderColor: theme.border, padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1 }]}
                          onPress={() => setSelectedChargingPoint(segment.chargingPoint)}
                        >
                          <View style={styles.segmentHeader}>
                            <View style={[styles.segmentNumber, { backgroundColor: theme.primary, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }]}>
                              <Text style={[styles.segmentNumberText, { color: '#fff', fontSize: 14, fontWeight: 'bold' }]}>{segment.order}</Text>
                            </View>
                            <View style={styles.segmentInfo}>
                              <Text style={[styles.segmentName, { color: theme.text, fontSize: 16, fontWeight: '600' }]}>
                                {segment.chargingPoint.name}
                              </Text>
                              <Text style={[styles.segmentAddress, { color: theme.textSecondary, fontSize: 12 }]}>
                                {segment.chargingPoint.address}
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.segmentDetails, { flexDirection: 'row', gap: 16, marginTop: 12 }]}>
                            <View style={[styles.segmentDetailItem, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                              <Ionicons name="time" size={16} color={theme.primary} />
                              <Text style={[styles.segmentDetailText, { color: theme.text, fontSize: 12 }]}>
                                {segment.estimatedChargingTime} min
                              </Text>
                            </View>
                            <View style={[styles.segmentDetailItem, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                              <Ionicons name="cash" size={16} color={theme.primary} />
                              <Text style={[styles.segmentDetailText, { color: theme.text, fontSize: 12 }]}>
                                {segment.estimatedCost.currency} {segment.estimatedCost.amount.toFixed(2)}
                              </Text>
                            </View>
                            <View style={[styles.segmentDetailItem, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                              <Ionicons name="flash" size={16} color={theme.primary} />
                              <Text style={[styles.segmentDetailText, { color: theme.text, fontSize: 12 }]}>
                                {segment.requiredCharge.toFixed(0)}% charge
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.segmentPorts, { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }]}>
                            {segment.chargingPoint.ports.slice(0, 3).map((port, idx) => (
                              <View key={idx} style={[styles.portBadge, { backgroundColor: theme.primary + '20', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }]}>
                                <Text style={[styles.portBadgeText, { color: theme.primary, fontSize: 10, fontWeight: '600' }]}>
                                  {port.type} {port.power}kW
                                </Text>
                              </View>
                            ))}
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : (
                    <View style={[styles.noChargingNeeded, { alignItems: 'center', padding: 32 }]}>
                      <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                      <Text style={[styles.noChargingText, { color: theme.text, fontSize: 18, fontWeight: '600', marginTop: 12 }]}>
                        No charging needed for this trip!
                      </Text>
                      <Text style={[styles.noChargingSubtext, { color: theme.textSecondary, fontSize: 14, marginTop: 4 }]}>
                        Your current charge is sufficient.
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Charging Point Detail Modal */}
      {selectedChargingPoint && (
        <Modal
          visible={!!selectedChargingPoint}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setSelectedChargingPoint(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Charging Point</Text>
                <TouchableOpacity onPress={() => setSelectedChargingPoint(null)}>
                  <Ionicons name="close" size={24} color={theme.text} />
                </TouchableOpacity>
              </View>
              <ScrollView>
                <EVChargingPointCard
                  chargingPoint={selectedChargingPoint}
                  showQRCode={true}
                />
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  tabContainer: {
    paddingVertical: 10,
  },
  tabContainerContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    gap: 6,
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  tabContent: {
    gap: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  tripCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  tripCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripCardInfo: {
    flex: 1,
  },
  tripTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  tripDates: {
    fontSize: 14,
  },
  tripCardBody: {
    gap: 8,
  },
  tripRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tripLocation: {
    fontSize: 14,
    flex: 1,
  },
  tripStats: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  tripStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tripStatText: {
    fontSize: 12,
  },
  tripCost: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  tripCostText: {
    fontSize: 16,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    gap: 8,
    marginTop: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  favoriteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  favoriteInfo: {
    flex: 1,
    gap: 4,
  },
  favoriteName: {
    fontSize: 16,
    fontWeight: '600',
  },
  favoriteAddress: {
    fontSize: 14,
  },
  favoriteNotes: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  reviewBadgesContainer: {
    marginTop: 8,
  },
  journeyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  journeyContainer: {
    padding: 20,
  },
  segmentContainer: {
    marginBottom: 16,
    position: 'relative',
  },
  segmentConnector: {
    width: 2,
    height: 20,
    marginLeft: 24,
    marginBottom: 4,
  },
  segmentCard: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  segmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  segmentIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentInfo: {
    flex: 1,
  },
  segmentType: {
    fontSize: 16,
    fontWeight: '600',
  },
  segmentTime: {
    fontSize: 12,
    marginTop: 2,
  },
  segmentDetails: {
    marginLeft: 60,
    gap: 4,
  },
  segmentDetail: {
    fontSize: 14,
    fontWeight: '500',
  },
  segmentDetailSmall: {
    fontSize: 12,
  },
  totalCostCard: {
    padding: 20,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
  },
  totalCostLabel: {
    fontSize: 16,
  },
  totalCostAmount: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  detailContainer: {
    flex: 1,
    padding: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  detailTitle: {
    flex: 1,
    fontSize: 24,
    fontWeight: 'bold',
  },
  detailCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  routeInfo: {
    gap: 12,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  routeText: {
    flex: 1,
  },
  routeLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  routeValue: {
    fontSize: 16,
  },
  routeConnector: {
    alignItems: 'center',
    marginLeft: 32,
  },
  routeActions: {
    flexDirection: 'row',
    gap: 8,
  },
  markVisitedButton: {
    padding: 4,
    borderRadius: 8,
  },
  bookingSection: {
    padding: 16,
    borderRadius: 12,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  viewAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyBookings: {
    padding: 20,
    alignItems: 'center',
  },
  emptyBookingsText: {
    fontSize: 14,
    textAlign: 'center',
  },
  bookingCategory: {
    marginBottom: 20,
  },
  bookingCategoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  bookingItem: {
    padding: 12,
    borderLeftWidth: 3,
    marginBottom: 8,
    gap: 4,
  },
  bookingItemText: {
    fontSize: 14,
    fontWeight: '500',
  },
  bookingItemSub: {
    fontSize: 12,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  bookingAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 6,
  },
  bookingActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tripSelector: {
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  tripSelectorText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  input: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  modalButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  searchSection: {
    marginBottom: 20,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  aiButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  viewGlobeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
  },
  viewGlobeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  wantToGoStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  wantToGoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    gap: 12,
  },
  wantToGoIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wantToGoInfo: {
    flex: 1,
    gap: 4,
  },
  wantToGoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  wantToGoName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  wantToGoLocation: {
    fontSize: 14,
  },
  wantToGoInspiration: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  wantToGoDate: {
    fontSize: 12,
    marginTop: 2,
  },
  wantToGoActions: {
    flexDirection: 'row',
    gap: 8,
  },
  colorPickerButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  colorPickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 16,
  },
  colorPickerItem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorPickerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
  },
  visitedStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  visitedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    gap: 12,
  },
  visitedIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitedInfo: {
    flex: 1,
    gap: 4,
  },
  visitedName: {
    fontSize: 16,
    fontWeight: '600',
  },
  visitedLocation: {
    fontSize: 14,
  },
  visitedDate: {
    fontSize: 12,
  },
  aiModeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  aiModeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  aiModeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  aiProviderBadge: {
    padding: 8,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  aiProviderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  aiResult: {
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  aiResultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  aiSection: {
    marginBottom: 16,
  },
  aiSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  aiSubsection: {
    marginTop: 8,
    marginLeft: 16,
  },
  aiSubsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  aiItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  aiItemText: {
    flex: 1,
    fontSize: 14,
  },
  aiDayLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  aiBudget: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});

export default TravelScreen;

