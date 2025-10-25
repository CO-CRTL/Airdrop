import React, { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import UnifiedMapService, { MapMode, SpaceObject, WorldLocation, VicinityLocation } from '../services/UnifiedMapService';
import NASAAPIService from '../services/NASAAPIService';

interface Route {
  distance: string;
  duration: string;
  steps: string[];
  mode: 'driving' | 'walking' | 'cycling' | 'transit';
}

interface MapFilters {
  types?: string[];
  rating?: { min: number; max: number };
  distance?: number;
  priceLevel?: number;
}

const EnhancedMapsScreen: React.FC = () => {
  // Core state
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [mapMode, setMapMode] = useState<'universe' | 'world' | 'vicinity'>('world');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Map data
  const [spaceObjects, setSpaceObjects] = useState<SpaceObject[]>([]);
  const [worldLocations, setWorldLocations] = useState<WorldLocation[]>([]);
  const [vicinityLocations, setVicinityLocations] = useState<VicinityLocation[]>([]);
  
  // UI state
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<MapFilters>({});
  const [showOAuthModal, setShowOAuthModal] = useState(false);
  const [connectedProviders, setConnectedProviders] = useState<string[]>(['google']);
  
  // Services
  const mapService = UnifiedMapService.getInstance();
  const nasaService = NASAAPIService.getInstance();
  const mapRef = useRef<HTMLDivElement>(null);

  // Map modes configuration
  const mapModes: MapMode[] = mapService.getMapModes();

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          // Default to New York if location access denied
          setCurrentLocation({ lat: 40.7128, lng: -74.0060 });
        }
      );
    }
  }, []);

  // Load data when map mode changes
  useEffect(() => {
    loadMapData();
  }, [mapMode, currentLocation]);

  const loadMapData = async () => {
    if (!currentLocation) return;

    setIsLoading(true);
    try {
      switch (mapMode) {
        case 'universe':
          const spaceData = await mapService.getSpaceObjects(currentLocation, filters);
          setSpaceObjects(spaceData);
          break;
        case 'world':
          const worldData = await mapService.getWorldLocations(
            { center: currentLocation, zoom: 10 },
            filters,
            connectedProviders
          );
          setWorldLocations(worldData);
          break;
        case 'vicinity':
          const vicinityData = await mapService.getVicinityLocations(
            currentLocation,
            filters.distance || 1000,
            filters,
            connectedProviders
          );
          setVicinityLocations(vicinityData);
          break;
      }
    } catch (error) {
      console.error('Error loading map data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    if (!query.trim() || !currentLocation) return;

    setIsLoading(true);
    try {
      const results = await mapService.searchAllModes(
        query,
        currentLocation,
        [mapMode]
      );

      switch (mapMode) {
        case 'universe':
          setSpaceObjects(results.universe);
          break;
        case 'world':
          setWorldLocations(results.world);
          break;
        case 'vicinity':
          setVicinityLocations(results.vicinity);
          break;
      }
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      // Space objects
      case 'satellite': return <Ionicons name="satellite" size={16} color="#3B82F6" />;
      case 'spacecraft': return <Ionicons name="rocket" size={16} color="#8B5CF6" />;
      case 'asteroid': return <Ionicons name="planet" size={16} color="#F59E0B" />;
      case 'natural_event': return <Ionicons name="flash" size={16} color="#EF4444" />;
      
      // World locations
      case 'landmark': return <Ionicons name="flag" size={16} color="#10B981" />;
      case 'city': return <Ionicons name="business" size={16} color="#6366F1" />;
      case 'country': return <Ionicons name="globe" size={16} color="#8B5CF6" />;
      case 'natural_feature': return <Ionicons name="leaf" size={16} color="#059669" />;
      
      // Vicinity locations
      case 'restaurant': return <Ionicons name="restaurant" size={16} color="#10B981" />;
      case 'store': return <Ionicons name="storefront" size={16} color="#3B82F6" />;
      case 'service': return <Ionicons name="construct" size={16} color="#F59E0B" />;
      case 'event': return <Ionicons name="calendar" size={16} color="#EF4444" />;
      
      default: return <Ionicons name="location" size={16} color="#6B7280" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'satellite': return 'text-blue-600 bg-blue-100';
      case 'spacecraft': return 'text-purple-600 bg-purple-100';
      case 'asteroid': return 'text-yellow-600 bg-yellow-100';
      case 'natural_event': return 'text-red-600 bg-red-100';
      case 'landmark': return 'text-green-600 bg-green-100';
      case 'restaurant': return 'text-green-600 bg-green-100';
      case 'store': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const renderSpaceObject = (obj: SpaceObject) => (
    <div
      key={obj.id}
      onClick={() => setSelectedItem(obj)}
      className={`
        p-3 rounded-lg border cursor-pointer transition-colors
        ${selectedItem?.id === obj.id 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
        }
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <div className={`p-1 rounded ${getTypeColor(obj.type)}`}>
              {getTypeIcon(obj.type)}
            </div>
            <h4 className="font-medium text-gray-900">{obj.name}</h4>
            {obj.visible && (
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                Visible
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2">{obj.description}</p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span>Type: {obj.type}</span>
            {obj.magnitude && <span>Magnitude: {obj.magnitude.toFixed(1)}</span>}
            <span>{new Date(obj.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderWorldLocation = (loc: WorldLocation) => (
    <div
      key={loc.id}
      onClick={() => setSelectedItem(loc)}
      className={`
        p-3 rounded-lg border cursor-pointer transition-colors
        ${selectedItem?.id === loc.id 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
        }
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <div className={`p-1 rounded ${getTypeColor(loc.type)}`}>
              {getTypeIcon(loc.type)}
            </div>
            <h4 className="font-medium text-gray-900">{loc.name}</h4>
            {loc.rating && (
              <div className="flex items-center space-x-1">
                <Ionicons name="star" size={12} color="#FBBF24" />
                <span className="text-sm">{loc.rating}</span>
              </div>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2">{loc.address}</p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span>Source: {loc.oauthSource}</span>
            <span>Type: {loc.type}</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderVicinityLocation = (loc: VicinityLocation) => (
    <div
      key={loc.id}
      onClick={() => setSelectedItem(loc)}
      className={`
        p-3 rounded-lg border cursor-pointer transition-colors
        ${selectedItem?.id === loc.id 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
        }
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <div className={`p-1 rounded ${getTypeColor(loc.type)}`}>
              {getTypeIcon(loc.type)}
            </div>
            <h4 className="font-medium text-gray-900">{loc.name}</h4>
            {loc.rating && (
              <div className="flex items-center space-x-1">
                <Ionicons name="star" size={12} color="#FBBF24" />
                <span className="text-sm">{loc.rating}</span>
              </div>
            )}
            {loc.anonymized && (
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                Privacy Protected
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2">
            {loc.distance.toFixed(0)}m away • {loc.type}
          </p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span>Source: {loc.oauthSource}</span>
            {loc.priceLevel && (
              <span>Price: {'$'.repeat(loc.priceLevel)}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const getCurrentData = () => {
    switch (mapMode) {
      case 'universe': return spaceObjects;
      case 'world': return worldLocations;
      case 'vicinity': return vicinityLocations;
      default: return [];
    }
  };

  const getCurrentMode = () => mapModes.find(mode => mode.id === mapMode);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Enhanced Maps</h1>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Ionicons name="filter" size={20} color="#6B7280" />
            </button>
            <button
              onClick={() => setShowOAuthModal(true)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Ionicons name="settings" size={20} color="#6B7280" />
            </button>
          </div>
        </div>

        {/* Map Mode Selector */}
        <div className="mt-4 flex items-center space-x-2">
          <span className="text-sm text-gray-600">Map Mode:</span>
          <div className="flex space-x-1">
            {mapModes.map((mode) => (
              <button
                key={mode.id}
                onClick={() => setMapMode(mode.id as any)}
                className={`
                  flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors
                  ${mapMode === mode.id 
                    ? `bg-${mode.color.replace('#', '')} text-white` 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
                style={{
                  backgroundColor: mapMode === mode.id ? mode.color : undefined,
                  color: mapMode === mode.id ? 'white' : undefined
                }}
              >
                <Ionicons name={mode.icon as any} size={16} />
                <span>{mode.name}</span>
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
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
              placeholder={`Search ${getCurrentMode()?.name.toLowerCase()}...`}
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

        {/* Mode Description */}
        <div className="mt-2 text-sm text-gray-600">
          {getCurrentMode()?.description}
          {getCurrentMode()?.requiresOAuth && (
            <span className="ml-2 text-blue-600">
              • OAuth Required: {getCurrentMode()?.oauthProviders.join(', ')}
            </span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Map Area */}
        <div className="flex-1 relative">
          <div
            ref={mapRef}
            className="w-full h-full bg-gray-200 flex items-center justify-center"
          >
            {/* Placeholder for actual map integration */}
            <div className="text-center text-gray-500">
              <Ionicons name={getCurrentMode()?.icon as any} size={64} color="#9CA3AF" />
              <p className="text-lg font-medium">{getCurrentMode()?.name} Map</p>
              <p className="text-sm">
                {mapMode === 'universe' && 'Real-time space objects and cosmic events'}
                {mapMode === 'world' && 'Global locations and navigation'}
                {mapMode === 'vicinity' && 'Privacy-first local discovery'}
              </p>
              {currentLocation && (
                <p className="text-xs mt-2">
                  Current: {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                </p>
              )}
              {isLoading && (
                <div className="mt-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="text-sm mt-2">Loading {getCurrentMode()?.name.toLowerCase()} data...</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
          {/* Filters */}
          {showFilters && (
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-3">Filters</h3>
              <div className="space-y-2">
                <div>
                  <label className="text-sm text-gray-600">Distance (meters)</label>
                  <input
                    type="range"
                    min="100"
                    max="5000"
                    value={filters.distance || 1000}
                    onChange={(e) => setFilters({...filters, distance: parseInt(e.target.value)})}
                    className="w-full"
                  />
                  <span className="text-xs text-gray-500">{filters.distance || 1000}m</span>
                </div>
                {mapMode === 'vicinity' && (
                  <div>
                    <label className="text-sm text-gray-600">Price Level</label>
                    <select
                      value={filters.priceLevel || 0}
                      onChange={(e) => setFilters({...filters, priceLevel: parseInt(e.target.value)})}
                      className="w-full p-2 border rounded"
                    >
                      <option value={0}>Any Price</option>
                      <option value={1}>$</option>
                      <option value={2}>$$</option>
                      <option value={3}>$$$</option>
                      <option value={4}>$$$$</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Data List */}
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-3">
              {getCurrentMode()?.name} Data ({getCurrentData().length})
            </h3>
            <div className="space-y-3">
              {getCurrentData().length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <Ionicons name="search" size={32} color="#9CA3AF" />
                  <p className="text-sm mt-2">No data available</p>
                  {mapMode !== 'universe' && (
                    <p className="text-xs text-gray-400">
                      Connect OAuth providers to see more data
                    </p>
                  )}
                </div>
              ) : (
                getCurrentData().map((item: any) => {
                  if (mapMode === 'universe') return renderSpaceObject(item);
                  if (mapMode === 'world') return renderWorldLocation(item);
                  if (mapMode === 'vicinity') return renderVicinityLocation(item);
                  return null;
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* OAuth Modal Placeholder */}
      {showOAuthModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Connect Map Services</h3>
            <p className="text-gray-600 mb-4">
              Connect OAuth providers to access more map data and features.
            </p>
            <div className="space-y-2">
              {getCurrentMode()?.oauthProviders.map(provider => (
                <div key={provider} className="flex items-center justify-between p-2 border rounded">
                  <span className="capitalize">{provider}</span>
                  <button className="px-3 py-1 bg-blue-500 text-white rounded text-sm">
                    Connect
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowOAuthModal(false)}
              className="w-full mt-4 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedMapsScreen;
