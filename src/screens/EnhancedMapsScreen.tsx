import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import PrivacyFirstDiscoveryService, { DiscoveryData } from '../services/PrivacyFirstDiscoveryService';
import PrivacyWarningModal from '../components/PrivacyWarningModal';
import PrivacyStatusIndicator from '../components/PrivacyStatusIndicator';
import PrivacySettingsModal from '../components/PrivacySettingsModal';
import SpaceMapVisualization from '../components/SpaceMapVisualization';
import UnifiedMapService, { SpaceObject, WorldLocation } from '../services/UnifiedMapService';
import MapboxService from '../services/MapboxService';
import WazeService from '../services/WazeService';
import YelpService, { YelpBusiness } from '../services/YelpService';
import FoursquareService, { FoursquareVenue } from '../services/FoursquareService';
import MapProviderService, { MapProvider } from '../services/MapProviderService';
import RideBookingService, { RideEstimate, RideProvider } from '../services/RideBookingService';
import SocialLocationService from '../services/SocialLocationService';
import CountryHolidayCard from '../components/CountryHolidayCard';
import ESGService, { ESGScore } from '../services/ESGService';
import EVChargingService from '../services/EVChargingService';
import { EVChargingPoint } from '../types/evCharging';
import EVChargingPointCard from '../components/EVChargingPointCard';
import ReviewBadgesWeb from '../components/travel/ReviewBadgesWeb';
import MapPulseService, { PulseSource, PulseVisualization } from '../services/MapPulseService';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthService from '../services/OAuthService';
import HistoricalArchiveService from '../services/HistoricalArchiveService';

// Utility functions for debouncing and throttling
const debounce = <T extends (...args: any[]) => any>(func: T, wait: number): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

const throttle = <T extends (...args: any[]) => any>(func: T, limit: number): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};


const EnhancedMapsScreen: React.FC = () => {
  // Core state
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Discovery data
  const [discoveryData, setDiscoveryData] = useState<DiscoveryData[]>([]);
  
  // UI state
  const [selectedItem, setSelectedItem] = useState<DiscoveryData | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showPrivacyWarning, setShowPrivacyWarning] = useState(false);
  const [pendingPrivacyLevel, setPendingPrivacyLevel] = useState<string | null>(null);
  
  // Map mode state
  const [currentMapMode, setCurrentMapMode] = useState<'universe' | 'world' | 'vicinity'>('universe');
  const [spaceObjects, setSpaceObjects] = useState<SpaceObject[]>([]);
  const [selectedSpaceObject, setSelectedSpaceObject] = useState<SpaceObject | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | undefined>();
  const [worldLocations, setWorldLocations] = useState<WorldLocation[]>([]);
  const [selectedCountryLocation, setSelectedCountryLocation] = useState<WorldLocation | null>(null);
  
  // Services
  const discoveryService = PrivacyFirstDiscoveryService.getInstance();
  const unifiedMapService = UnifiedMapService.getInstance();
  const mapboxService = MapboxService.getInstance();
  const wazeService = WazeService.getInstance();
  const yelpService = YelpService.getInstance();
  const foursquareService = FoursquareService.getInstance();
  const mapProviderService = MapProviderService.getInstance();
  const rideBookingService = RideBookingService.getInstance();
  const socialLocationService = SocialLocationService.getInstance();
  const esgService = ESGService.getInstance();
  const evChargingService = EVChargingService.getInstance();
  const mapPulseService = MapPulseService.getInstance();
  const historicalArchiveService = HistoricalArchiveService.getInstance();
  const { user } = useAuth();
  const mapRef = useRef<HTMLDivElement>(null);
  
  // Pulse visualization state
  const [pulses, setPulses] = useState<PulseSource[]>([]);
  const [pulseVisualization, setPulseVisualization] = useState<PulseVisualization | null>(null);
  const [showPulses, setShowPulses] = useState(true);
  
  // ESG state
  const [esgScores, setEsgScores] = useState<ESGScore[]>([]);
  
  // Historical archives state
  const [historicalArchives, setHistoricalArchives] = useState<any[]>([]);
  const [showArchiveMarkers, setShowArchiveMarkers] = useState(true);

  // Map provider state
  const [currentMapProvider, setCurrentMapProvider] = useState<MapProvider>('waze');
  const [showProviderSelector, setShowProviderSelector] = useState(false);
  
  // Ride booking state
  const [rideEstimates, setRideEstimates] = useState<RideEstimate[]>([]);
  const [showRideBooking, setShowRideBooking] = useState(false);
  const [rideDestination, setRideDestination] = useState<{ lat: number; lng: number; address?: string } | null>(null);

  // State for map mode specific data
  const [yelpBusinesses, setYelpBusinesses] = useState<YelpBusiness[]>([]);
  const [foursquareVenues, setFoursquareVenues] = useState<FoursquareVenue[]>([]);
  
  // EV Charging points state
  const [chargingPoints, setChargingPoints] = useState<EVChargingPoint[]>([]);
  const [selectedChargingPoint, setSelectedChargingPoint] = useState<EVChargingPoint | null>(null);
  const [showChargingPoints, setShowChargingPoints] = useState(true);

  // Lights state (for map visualization)
  const [showLights, setShowLights] = useState(true);
  const [mapLights, setMapLights] = useState<Array<{ id: string; lat: number; lng: number; intensity: number; color: string }>>([]);

  // Privacy state
  const [privacyStatus, setPrivacyStatus] = useState(discoveryService.getPrivacyStatus());

  // Load discovery data
  useEffect(() => {
    loadDiscoveryData();
  }, [privacyStatus.level]);

  // Load data based on map mode
  useEffect(() => {
    if (currentMapMode === 'universe') {
      loadSpaceObjects();
    } else if (currentMapMode === 'world') {
      loadWorldMap();
      loadESGScores();
      if (showChargingPoints && currentLocation) {
        loadChargingPoints();
      }
      if (showPulses && user?.userId) {
        loadPulses();
      }
      if (showLights && currentLocation) {
        loadMapLights();
      }
      if (showArchiveMarkers && currentLocation) {
        loadHistoricalArchives();
      }
    } else if (currentMapMode === 'vicinity') {
      loadVicinityData();
      if (currentLocation) {
        loadESGScores();
        if (showChargingPoints) {
          loadChargingPoints();
        }
      }
      if (showPulses && user?.userId) {
        loadPulses();
      }
      if (showLights && currentLocation) {
        loadMapLights();
      }
    }
  }, [currentMapMode, currentLocation, showChargingPoints, showPulses, showLights, user?.userId]);

  // Load pulse visualization
  const loadPulses = async () => {
    if (!user?.userId) return;
    try {
      // Get user's OAuth providers
      const oauthService = OAuthService.getInstance();
      const oauthProviders = await oauthService.getConnectedProviders(user.userId);
      
      // Get OAuth data center pulses
      const oauthPulses = await mapPulseService.getOAuthDataCenterPulses(user.userId, oauthProviders);
      
      // Get chain pulses (Cardano, Ergo)
      const chainPulses = await mapPulseService.getChainPulses(['cardano', 'ergo']);
      
      // Get operator pulses (placeholder - would get from actual operators)
      const operatorPulses = await mapPulseService.getOperatorPulses(['iagon', 'nunet']);
      
      // Combine all pulses
      const allPulses = [...oauthPulses, ...chainPulses, ...operatorPulses];
      setPulses(allPulses);
      
      // Create combined energy visualization
      const visualization = mapPulseService.combinePulses(allPulses);
      setPulseVisualization(visualization);
    } catch (error) {
      console.error('Error loading pulses:', error);
    }
  };

  // Load ESG scores for companies in view
  const loadESGScores = async () => {
    try {
      if (currentLocation) {
        const scores = await esgService.getCompaniesByLocation(currentLocation, 50);
        setEsgScores(scores);
      }
    } catch (error) {
      console.error('Error loading ESG scores:', error);
    }
  };

  // Load map lights (city lights, infrastructure, etc.)
  const loadMapLights = async () => {
    try {
      if (!currentLocation) return;
      
      // Generate lights based on location (city lights, infrastructure, etc.)
      // In production, this would come from a real data source
      const lights = [
        { id: 'light1', lat: currentLocation.lat + 0.01, lng: currentLocation.lng + 0.01, intensity: 0.8, color: '#FFD700' },
        { id: 'light2', lat: currentLocation.lat - 0.01, lng: currentLocation.lng + 0.01, intensity: 0.6, color: '#FFA500' },
        { id: 'light3', lat: currentLocation.lat + 0.01, lng: currentLocation.lng - 0.01, intensity: 0.7, color: '#FFFF00' },
        { id: 'light4', lat: currentLocation.lat - 0.01, lng: currentLocation.lng - 0.01, intensity: 0.9, color: '#FFD700' },
      ];
      setMapLights(lights);
    } catch (error) {
      console.error('Error loading map lights:', error);
    }
  };

  // Get user location and set default provider
  useEffect(() => {
    const initializeLocationAndProvider = async () => {
      // Get default map provider (Waze)
      const defaultProvider = await mapProviderService.getDefaultProvider();
      setCurrentMapProvider(defaultProvider);

      // Get user location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const location = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            setCurrentLocation(location);
            discoveryService.setLocation(location);
          },
          (error) => {
            console.log('Geolocation error:', error);
          }
        );
      }
    };

    initializeLocationAndProvider();
  }, []);

  const loadDiscoveryData = async () => {
    setIsLoading(true);
    try {
      const data = await discoveryService.getDiscoveryData();
      setDiscoveryData(data);
    } catch (error) {
      console.error('Error loading discovery data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSpaceObjects = async () => {
    setIsLoading(true);
    try {
      const objects = await unifiedMapService.getSpaceObjects(currentLocation);
      setSpaceObjects(objects);
    } catch (error) {
      console.error('Error loading space objects:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadWorldMap = async () => {
    setIsLoading(true);
    try {
      if (currentLocation && mapboxService.isConfigured()) {
        // Mapbox globe would be loaded here
        console.log('Loading Mapbox globe for:', currentLocation);
        
        // Load world locations with holidays
        const locations = await unifiedMapService.getWorldLocations({
          center: currentLocation,
          zoom: 5
        });
        setWorldLocations(locations);
      }
    } catch (error) {
      console.error('Error loading world map:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadHistoricalArchives = async () => {
    if (!currentLocation) return;
    try {
      // Load archives near current location (with privacy - no exact coordinates exposed)
      const archives = await historicalArchiveService.getArchivesByLocation({
        lat: currentLocation.lat,
        lng: currentLocation.lng,
        radius: 50, // 50km radius
      });
      // Round coordinates to protect privacy (show general area only)
      const privacySafeArchives = archives.map(arch => ({
        ...arch,
        location: {
          ...arch.location,
          // Round to ~1km precision to protect exact location
          lat: Math.round(arch.location.lat * 100) / 100,
          lng: Math.round(arch.location.lng * 100) / 100,
        },
      }));
      setHistoricalArchives(privacySafeArchives);
    } catch (error) {
      console.error('Error loading historical archives:', error);
    }
  };

  const loadVicinityData = async (forceRefresh: boolean = false) => {
    if (!currentLocation) return;
    
    setIsLoading(true);
    try {
      // Load Yelp businesses (cached for 15 minutes)
      if (yelpService.isConfigured()) {
        const yelpResults = await yelpService.searchNearby(
          currentLocation.lat,
          currentLocation.lng,
          1600, // 1 mile radius
          ['restaurants', 'food', 'cafes'],
          forceRefresh
        );
        setYelpBusinesses(yelpResults);
      }

      // Load Foursquare venues (cached for 15 minutes)
      if (foursquareService.isConfigured()) {
        const foursquareResults = await foursquareService.searchNearby(
          currentLocation.lat,
          currentLocation.lng,
          1000,
          undefined,
          forceRefresh
        );
        setFoursquareVenues(foursquareResults);
      }
    } catch (error) {
      console.error('Error loading vicinity data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load EV charging points
  const loadChargingPoints = async () => {
    if (!currentLocation) return;
    
    try {
      const searchResult = await evChargingService.searchChargingPoints(
        currentLocation,
        50 // 50km radius
      );
      setChargingPoints(searchResult.chargingPoints);
    } catch (error) {
      console.error('Error loading charging points:', error);
    }
  };

  // Throttled version of loadVicinityData for viewport changes (max once per 2 seconds)
  const throttledLoadVicinityData = useRef(
    throttle(loadVicinityData, 2000)
  ).current;

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      // Reset to full discovery data when search is cleared
      loadDiscoveryData();
      return;
    }

    setIsLoading(true);
    try {
      // Use UnifiedMapService searchAllModes which is cached
      const searchResults = await unifiedMapService.searchAllModes(
        query,
        currentLocation,
        ['universe', 'world', 'vicinity']
      );
      
      // Merge search results into discovery data
      const searchData: DiscoveryData[] = [
        ...searchResults.universe.map(obj => ({
          id: obj.id,
          name: obj.name,
          type: 'general',
          description: obj.description || `Space object: ${obj.type}`,
          source: 'api',
          privacyLevel: 'none' as const,
          location: obj.coordinates.lat && obj.coordinates.lng 
            ? { lat: obj.coordinates.lat, lng: obj.coordinates.lng }
            : undefined
        })),
        ...searchResults.world.map(loc => ({
          id: loc.id,
          name: loc.name,
          type: 'general',
          description: loc.description || loc.address,
          source: 'api',
          privacyLevel: 'low' as const,
          location: loc.coordinates
        })),
        ...searchResults.vicinity.map(loc => ({
          id: loc.id,
          name: loc.name,
          type: 'general',
          description: `${loc.type} - ${loc.distance.toFixed(0)}m away`,
          source: 'api',
          privacyLevel: 'high' as const,
          location: loc.coordinates
        }))
      ];
      
      setDiscoveryData(searchData);
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Debounced version of handleSearch (wait 400ms after user stops typing)
  const debouncedHandleSearch = useRef(
    debounce(handleSearch, 400)
  ).current;

  const handlePrivacyLevelChange = async (level: string) => {
    const privacyLevel = level as 'incognito' | 'vicinity' | 'exact';
    
    if (privacyLevel === 'incognito') {
      // No warning needed for incognito mode
      await discoveryService.setPrivacyLevel(privacyLevel, true);
      setPrivacyStatus(discoveryService.getPrivacyStatus());
      await loadDiscoveryData();
    } else {
      // Show privacy warning for other levels
      setPendingPrivacyLevel(privacyLevel);
      setShowPrivacyWarning(true);
    }
  };

  const handlePrivacyWarningAccept = async () => {
    if (pendingPrivacyLevel) {
      const success = await discoveryService.setPrivacyLevel(
        pendingPrivacyLevel as 'vicinity' | 'exact',
        true
      );
      
      if (success) {
        setPrivacyStatus(discoveryService.getPrivacyStatus());
        await loadDiscoveryData();
      }
      
      setShowPrivacyWarning(false);
      setPendingPrivacyLevel(null);
    }
  };

  const handlePrivacyWarningDecline = () => {
    setShowPrivacyWarning(false);
    setPendingPrivacyLevel(null);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'event': return <Ionicons name="calendar" size={16} color="#EF4444" />;
      case 'business': return <Ionicons name="storefront" size={16} color="#3B82F6" />;
      case 'space': return <Ionicons name="planet" size={16} color="#8B7280" />;
      case 'general': return <Ionicons name="information-circle" size={16} color="#6B7280" />;
      case 'ride': return <Ionicons name="car" size={16} color="#10B981" />;
      case 'social': return <Ionicons name="people" size={16} color="#8B5CF6" />;
      default: return <Ionicons name="location" size={16} color="#6B7280" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'event': return 'text-red-600 bg-red-100';
      case 'business': return 'text-blue-600 bg-blue-100';
      case 'space': return 'text-purple-600 bg-purple-100';
      case 'general': return 'text-gray-600 bg-gray-100';
      case 'ride': return 'text-green-600 bg-green-100';
      case 'social': return 'text-purple-600 bg-purple-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const handleProviderChange = async (provider: MapProvider) => {
    try {
      await mapProviderService.setDefaultProvider(provider);
      setCurrentMapProvider(provider);
      setShowProviderSelector(false);
    } catch (error) {
      console.error('Error changing map provider:', error);
    }
  };

  const handleRideBooking = async (destination?: { lat: number; lng: number; address?: string }) => {
    if (!currentLocation) return;

    const dest = destination || rideDestination || currentLocation;
    setRideDestination(dest);
    
    setIsLoading(true);
    try {
      const estimates = await rideBookingService.getRideEstimates(
        currentLocation,
        dest,
        { maxRadius: 25, preferLowerCost: true }
      );
      setRideEstimates(estimates);
      setShowRideBooking(true);
    } catch (error) {
      console.error('Error getting ride estimates:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestRide = async (provider: RideProvider) => {
    if (!currentLocation || !rideDestination) return;

    try {
      await rideBookingService.requestRide(provider, currentLocation, rideDestination);
      setShowRideBooking(false);
      alert(`Opening ${provider} app for booking...`);
    } catch (error) {
      console.error('Error requesting ride:', error);
      alert('Failed to request ride. Please try again.');
    }
  };

  const renderDiscoveryItem = (item: DiscoveryData) => (
    <div
      key={item.id}
      onClick={() => setSelectedItem(item)}
      className={`
        p-3 rounded-lg border cursor-pointer transition-colors
        ${selectedItem?.id === item.id 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
        }
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <div className={`p-1 rounded ${getTypeColor(item.type)}`}>
              {getTypeIcon(item.type)}
            </div>
            <h4 className="font-medium text-gray-900">{item.name}</h4>
            <span className={`text-xs px-2 py-1 rounded ${
              item.privacyLevel === 'incognito' ? 'bg-green-100 text-green-800' :
              item.privacyLevel === 'vicinity' ? 'bg-orange-100 text-orange-800' :
              'bg-red-100 text-red-800'
            }`}>
              {item.privacyLevel}
            </span>
          </div>
          <p className="text-sm text-gray-600 mb-2">{item.description}</p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span>Type: {item.type}</span>
            <span>Source: {item.source}</span>
            {item.metadata?.provider && (
              <span className="text-blue-600">Provider: {item.metadata.provider}</span>
            )}
            {item.metadata?.price && (
              <span className="text-green-600">${item.metadata.price}</span>
            )}
            {item.metadata?.eventDate && (
              <span>{new Date(item.metadata.eventDate).toLocaleDateString()}</span>
            )}
          </div>
          {/* ESG Score Display */}
          {esgScores.find(s => 
            s.companyName.toLowerCase().includes(item.name.toLowerCase()) ||
            item.name.toLowerCase().includes(s.companyName.toLowerCase())
          ) && (() => {
            const esg = esgScores.find(s => 
              s.companyName.toLowerCase().includes(item.name.toLowerCase()) ||
              item.name.toLowerCase().includes(s.companyName.toLowerCase())
            );
            if (!esg) return null;
            return (
              <div className="mt-2 p-2 bg-gradient-to-r from-green-50 to-blue-50 rounded border border-green-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-700">ESG Score:</span>
                  <span 
                    className="text-xs font-bold px-2 py-1 rounded"
                    style={{ 
                      backgroundColor: esgService.getESGColor(esg.overall) + '20',
                      color: esgService.getESGColor(esg.overall)
                    }}
                  >
                    {esg.overall}/100 - {esgService.getESGRating(esg.overall)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-1 text-xs">
                  <div>
                    <span className="text-gray-600">E: </span>
                    <span style={{ color: esgService.getESGColor(esg.environmental) }}>
                      {esg.environmental}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">S: </span>
                    <span style={{ color: esgService.getESGColor(esg.social) }}>
                      {esg.social}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">G: </span>
                    <span style={{ color: esgService.getESGColor(esg.governance) }}>
                      {esg.governance}
                    </span>
                  </div>
                </div>
                {esg.co2Emissions !== undefined && (
                  <div className="mt-1 text-xs text-gray-600">
                    CO₂: {esg.co2Emissions.toLocaleString()} tonnes/year
                  </div>
                )}
              </div>
            );
          })()}
          {item.type === 'ride' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleRideBooking(item.location);
              }}
              className="mt-2 px-3 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
            >
              Book Ride
            </button>
          )}
          {item.type === 'event' && item.metadata?.url && (
            <a
              href={item.metadata.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="mt-2 inline-block px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
            >
              View Event
            </a>
          )}
          {/* TripAdvisor and Trustpilot Reviews */}
          {item.reviews && (item.reviews.tripadvisor || item.reviews.trustpilot) && (
            <div onClick={(e) => e.stopPropagation()}>
              <ReviewBadgesWeb
                reviews={item.reviews}
                locationName={item.name}
                locationAddress={item.location?.address}
                compact={true}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const getCurrentMode = () => {
    const levels = discoveryService.getPrivacyLevels();
    return levels.find(level => level.id === privacyStatus.level);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Discovery Maps</h1>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleRideBooking()}
              className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center space-x-1"
              title="Book a ride"
            >
              <Ionicons name="car" size={16} />
              <span className="text-sm">Ride</span>
            </button>
            <button
              onClick={() => setShowProviderSelector(!showProviderSelector)}
              className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-1"
              title="Change map provider"
            >
              <Ionicons name="map" size={16} />
              <span className="text-sm">{currentMapProvider}</span>
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Ionicons name="filter" size={20} color="#6B7280" />
            </button>
            <button
              onClick={() => setShowPrivacySettings(true)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Ionicons name="settings" size={20} color="#6B7280" />
            </button>
          </div>
        </div>

        {/* Map Provider Selector */}
        {showProviderSelector && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-blue-900">Select Map Provider (Default: Waze)</span>
              <button onClick={() => setShowProviderSelector(false)}>
                <Ionicons name="close" size={20} color="#1E40AF" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {mapProviderService.getAvailableProviders().map((provider) => (
                <button
                  key={provider.id}
                  onClick={() => handleProviderChange(provider.id)}
                  className={`
                    flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors
                    ${currentMapProvider === provider.id
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-700 hover:bg-blue-100 border border-blue-200'
                    }
                  `}
                  title={provider.description}
                >
                  <Ionicons name={provider.icon as any} size={16} />
                  <span>{provider.name}</span>
                  {currentMapProvider === provider.id && (
                    <Ionicons name="checkmark" size={16} />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Map Mode Selector */}
        <div className="mt-4 flex items-center space-x-2">
          <span className="text-sm text-gray-600">View Mode:</span>
          <div className="flex space-x-1">
            {unifiedMapService.getMapModes().map((mode) => (
              <button
                key={mode.id}
                onClick={() => setCurrentMapMode(mode.id)}
                style={currentMapMode === mode.id ? { backgroundColor: mode.color, color: 'white' } : {}}
                className={`
                  flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors
                  ${currentMapMode === mode.id 
                    ? '' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
              >
                <Ionicons name={mode.icon as any} size={16} />
                <span>{mode.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Privacy Level Selector */}
        <div className="mt-4 flex items-center space-x-2">
          <span className="text-sm text-gray-600">Privacy Level:</span>
          <div className="flex space-x-1">
            {discoveryService.getPrivacyLevels().map((level) => (
              <button
                key={level.id}
                onClick={() => handlePrivacyLevelChange(level.id)}
                className={`
                  flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors
                  ${privacyStatus.level === level.id 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
              >
                <Ionicons name={
                  level.id === 'incognito' ? 'shield-checkmark' :
                  level.id === 'vicinity' ? 'warning' :
                  'alert-circle'
                } size={16} />
                <span>{level.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-4 relative">
          <div className="flex items-center bg-gray-100 rounded-lg px-4 py-2">
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const query = e.target.value;
                setSearchQuery(query);
                // Use debounced search to reduce API calls (waits 400ms after user stops typing)
                debouncedHandleSearch(query);
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
              placeholder="Search discovery data... (debounced for efficiency)"
              className="flex-1 bg-transparent outline-none text-gray-700"
            />
            <button
              onClick={() => handleSearch(searchQuery)}
              disabled={isLoading}
              className="ml-2 px-4 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {/* Privacy Status */}
        <div className="mt-4">
          <PrivacyStatusIndicator
            privacyLevel={privacyStatus.level}
            hasConsent={privacyStatus.consent}
            isExpired={privacyStatus.expired}
            dataShared={privacyStatus.dataShared}
            apiCalls={privacyStatus.apiCalls}
            onPrivacySettingsClick={() => setShowPrivacySettings(true)}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Map Area */}
        <div className="flex-1 relative">
          <div
            ref={mapRef}
            className="w-full h-full"
          >
            {currentMapMode === 'universe' ? (
              <SpaceMapVisualization
                spaceObjects={spaceObjects}
                currentLocation={currentLocation}
                selectedObject={selectedSpaceObject}
                onObjectSelect={setSelectedSpaceObject}
              />
            ) : currentMapMode === 'world' ? (
              <div className="w-full h-full bg-gray-200 flex flex-col p-4 overflow-y-auto">
                <div className="text-center text-gray-500 mb-4">
                  <Ionicons name="map" size={64} color="#9CA3AF" />
                  <p className="text-lg font-medium mt-4">World Map</p>
                  <p className="text-sm mb-4">Waze Navigation & Mapbox Globe</p>
                  {mapboxService.isConfigured() && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                      <p className="text-sm text-blue-800">✓ Mapbox configured</p>
                      <a 
                        href={wazeService.getLiveMapUrl(currentLocation)} 
                        target="_blank"
                        className="inline-block mt-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                      >
                        Open Waze Live Map
                      </a>
                    </div>
                  )}
                </div>
                
                {/* Historical Archive Markers */}
                {showArchiveMarkers && historicalArchives.length > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-700">Historical Archives</h3>
                      <button
                        onClick={() => setShowArchiveMarkers(!showArchiveMarkers)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        {showArchiveMarkers ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {historicalArchives.map((archive) => (
                        <div
                          key={archive.id}
                          className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                          onClick={() => {
                            // Show archive details without exposing exact location
                            alert(`Archive: ${archive.title}\n\n${archive.description || 'No description'}\n\nBy: ${archive.minterName}\n\nLocation: General area (privacy protected)`);
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Ionicons name="document-text" size={16} color="#3154A5" />
                                <h4 className="font-medium text-gray-900">{archive.title}</h4>
                              </div>
                              {archive.description && (
                                <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                                  {archive.description}
                                </p>
                              )}
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Ionicons name="person" size={12} />
                                  {archive.minterName}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Ionicons name="eye" size={12} />
                                  {archive.viewCount} views
                                </span>
                                {archive.onChainTxHash && (
                                  <span className="flex items-center gap-1 text-green-600">
                                    <Ionicons name="checkmark-circle" size={12} />
                                    On-chain
                                  </span>
                                )}
                              </div>
                            </div>
                            <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Country Holiday Cards */}
                {worldLocations.filter(loc => loc.type === 'country').length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      Countries & Special Days
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {worldLocations
                        .filter(loc => loc.type === 'country' && (loc.holidays?.length || loc.upcomingHolidays?.length))
                        .map(location => (
                          <CountryHolidayCard
                            key={location.id}
                            location={location}
                            onSelect={() => setSelectedCountryLocation(location)}
                            researchSeed={searchQuery}
                          />
                        ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full h-full bg-gray-200 flex flex-col items-center justify-center p-4">
                <div className="text-center text-gray-500">
                  <Ionicons name="location" size={64} color="#9CA3AF" />
                  <p className="text-lg font-medium mt-4">Vicinity Discovery</p>
                  <p className="text-sm mb-4">Yelp & Foursquare Integration</p>
                  <div className="flex flex-col gap-2 mt-4">
                    {yelpService.isConfigured() && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <p className="text-sm text-green-800">✓ Yelp configured - {yelpBusinesses.length} businesses found</p>
                      </div>
                    )}
                    {foursquareService.isConfigured() && (
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                        <p className="text-sm text-purple-800">✓ Foursquare configured - {foursquareVenues.length} venues found</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
          {/* Privacy Education */}
          {showFilters && (
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-3">Privacy Education</h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="p-3 bg-green-50 rounded-lg">
                  <h4 className="font-medium text-green-800 mb-1">🔒 Incognito Mode</h4>
                  <p>No data sharing, no API calls, completely private. You'll see general area information only.</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg">
                  <h4 className="font-medium text-orange-800 mb-1">⚠️ Vicinity Mode</h4>
                  <p>Shares general area data with external services for local discovery. External services may track you.</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg">
                  <h4 className="font-medium text-red-800 mb-1">🚨 Exact Location</h4>
                  <p>Shares exact coordinates with external services for navigation. High privacy risk.</p>
                </div>
              </div>
            </div>
          )}

          {/* EV Charging Points Section */}
          {(currentMapMode === 'world' || currentMapMode === 'vicinity') && (
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Ionicons name="flash" size={20} color="#3B82F6" />
                  EV Charging Points ({chargingPoints.length})
                </h3>
                <button
                  onClick={() => setShowChargingPoints(!showChargingPoints)}
                  className={`p-1 rounded ${showChargingPoints ? 'bg-blue-100' : 'bg-gray-100'}`}
                >
                  <Ionicons 
                    name={showChargingPoints ? 'eye' : 'eye-off'} 
                    size={18} 
                    color={showChargingPoints ? '#3B82F6' : '#6B7280'} 
                  />
                </button>
              </div>
              {/* Lights Toggle */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Ionicons name="bulb" size={20} color="#FFD700" />
                  Map Lights ({mapLights.length})
                </h3>
                <button
                  onClick={() => setShowLights(!showLights)}
                  className={`p-1 rounded ${showLights ? 'bg-yellow-100' : 'bg-gray-100'}`}
                >
                  <Ionicons 
                    name={showLights ? 'eye' : 'eye-off'} 
                    size={18} 
                    color={showLights ? '#FFD700' : '#6B7280'} 
                  />
                </button>
              </div>
              {showChargingPoints && (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {chargingPoints.length === 0 ? (
                    <div className="text-center text-gray-500 py-4">
                      <Ionicons name="flash-outline" size={32} color="#9CA3AF" />
                      <p className="text-sm mt-2">No charging points found</p>
                    </div>
                  ) : (
                    chargingPoints.map((point) => (
                      <div
                        key={point.id}
                        className="border border-gray-200 rounded-lg p-3 hover:border-blue-500 transition-colors cursor-pointer"
                        onClick={() => setSelectedChargingPoint(point)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Ionicons name="flash" size={16} color="#3B82F6" />
                              <h4 className="font-semibold text-gray-900 text-sm">
                                {point.name}
                              </h4>
                            </div>
                            <p className="text-xs text-gray-600 mb-1">{point.operator}</p>
                            <p className="text-xs text-gray-500">{point.address}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <div className={`px-2 py-1 rounded text-xs font-semibold ${
                              point.availablePorts > 0 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {point.availablePorts}/{point.totalPorts}
                            </div>
                            {point.rating && (
                              <div className="flex items-center gap-1">
                                <Ionicons name="star" size={12} color="#FBBF24" />
                                <span className="text-xs text-gray-600">{point.rating.toFixed(1)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          {point.ports.slice(0, 3).map((port, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded"
                            >
                              {port.type} {port.power}kW
                            </span>
                          ))}
                          {point.ports.length > 3 && (
                            <span className="text-xs text-gray-500">
                              +{point.ports.length - 3} more
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <Ionicons name="leaf" size={12} color={point.environmentalScore.score >= 80 ? '#10B981' : '#F59E0B'} />
                          <span className="text-xs text-gray-600">
                            {point.environmentalScore.score}% Green
                          </span>
                          {point.pricing.perKwh && (
                            <>
                              <span className="text-xs text-gray-400">•</span>
                              <span className="text-xs text-gray-600">
                                ${point.pricing.perKwh.toFixed(2)}/kWh
                              </span>
                            </>
                          )}
                        </div>
                        {point.social.usersGoing.length > 0 && (
                          <div className="mt-2 flex items-center gap-1">
                            <Ionicons name="people" size={12} color="#3B82F6" />
                            <span className="text-xs text-blue-600">
                              {point.social.usersGoing.length} going here
                            </span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Discovery Data List */}
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-3">
              Discovery Data ({discoveryData.length})
            </h3>
            <div className="space-y-3">
              {discoveryData.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <Ionicons name="search" size={32} color="#9CA3AF" />
                  <p className="text-sm mt-2">No data available</p>
                  <p className="text-xs text-gray-400">
                    Change privacy level to see more data
                  </p>
                </div>
              ) : (
                discoveryData.map(renderDiscoveryItem)
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Warning Modal */}
      {showPrivacyWarning && pendingPrivacyLevel && (
        <PrivacyWarningModal
          visible={showPrivacyWarning}
          warning={discoveryService.getPrivacyWarning(pendingPrivacyLevel as any)}
          onAccept={handlePrivacyWarningAccept}
          onDecline={handlePrivacyWarningDecline}
          onClose={() => setShowPrivacyWarning(false)}
        />
      )}

      {/* Privacy Settings Modal */}
      {showPrivacySettings && (
        <PrivacySettingsModal
          visible={showPrivacySettings}
          currentLevel={privacyStatus.level}
          onLevelChange={handlePrivacyLevelChange}
          onClose={() => setShowPrivacySettings(false)}
        />
      )}

      {/* EV Charging Point Detail Modal */}
      {selectedChargingPoint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Charging Point Details</h3>
              <button
                onClick={() => setSelectedChargingPoint(null)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </button>
            </div>
            <div className="p-4">
              <EVChargingPointCard
                chargingPoint={selectedChargingPoint}
                onNavigate={() => {
                  // Navigate to charging point
                  const url = unifiedMapService.getNavigationUrl(selectedChargingPoint.coordinates);
                  window.open(url, '_blank');
                }}
                onPlanJourney={() => {
                  // This would integrate with travel planning
                  setSelectedChargingPoint(null);
                  // Could navigate to travel screen with this charging point
                }}
                showQRCode={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* Ride Booking Modal */}
      {showRideBooking && rideEstimates.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Ride Options</h3>
              <button
                onClick={() => setShowRideBooking(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </button>
            </div>
            <div className="space-y-3 mb-4">
              {rideEstimates.map((estimate) => (
                <div
                  key={`${estimate.provider}-${estimate.productId}`}
                  className="border border-gray-200 rounded-lg p-4 hover:border-green-500 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-gray-900 capitalize">
                          {estimate.provider}
                        </span>
                        <span className="text-sm text-gray-600">{estimate.productName}</span>
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {estimate.estimatedDuration} min • {estimate.estimatedDistance.toFixed(1)} mi
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">
                        {estimate.estimatedCost.display}
                      </div>
                      {estimate.surgeMultiplier && estimate.surgeMultiplier > 1 && (
                        <div className="text-xs text-red-600">
                          {estimate.surgeMultiplier}x surge
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRequestRide(estimate.provider)}
                    className="w-full mt-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                    disabled={!estimate.available}
                  >
                    {estimate.available ? 'Book Ride' : 'Not Available'}
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 text-center">
              Booking will open {rideEstimates[0]?.provider} app
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedMapsScreen;
