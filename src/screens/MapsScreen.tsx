import React, { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import ReviewBadgesWeb from '../components/travel/ReviewBadgesWeb';
import { ReviewData } from '../types/travel';
import LocationAirdropService, { POICategory } from '../services/LocationAirdropService';
import GeoGuesserService from '../services/GeoGuesserService';

interface Location {
  id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  type: 'store' | 'restaurant' | 'gas_station' | 'atm' | 'hospital' | 'school' | 'bank';
  rating: number;
  distance?: number;
  phone?: string;
  hours?: string;
  website?: string;
  reviews?: ReviewData; // TripAdvisor and Trustpilot reviews
}

interface Route {
  distance: string;
  duration: string;
  steps: string[];
  mode: 'driving' | 'walking' | 'cycling' | 'transit';
}

const MapsScreen: React.FC = () => {
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [travelMode, setTravelMode] = useState<'driving' | 'walking' | 'cycling' | 'transit'>('driving');
  const [showFilters, setShowFilters] = useState(false);
  const [filteredTypes, setFilteredTypes] = useState<string[]>([]);
  const [mapView, setMapView] = useState<'standard' | 'satellite' | 'terrain'>('standard');
  const [isNavigating, setIsNavigating] = useState(false);
  const [showAirdropMenu, setShowAirdropMenu] = useState(false);
  const [showAirdropSection, setShowAirdropSection] = useState(false);
  const [selectedPOICategories, setSelectedPOICategories] = useState<POICategory[]>([]);
  const [airdropMode, setAirdropMode] = useState<'physical' | 'digital' | 'both'>('both');
  const mapRef = useRef<HTMLDivElement>(null);
  const airdropService = LocationAirdropService.getInstance();
  const geoGuesserService = GeoGuesserService.getInstance();

  // Sample locations data
  const locations: Location[] = [
    {
      id: '1',
      name: 'Tech Store Central',
      address: '123 Main St, Downtown',
      coordinates: { lat: 40.7128, lng: -74.0060 },
      type: 'store',
      rating: 4.5,
      phone: '+1 (555) 123-4567',
      hours: 'Mon-Fri: 9AM-9PM, Sat-Sun: 10AM-8PM',
      website: 'https://techstore.com'
    },
    {
      id: '2',
      name: 'Coffee Corner',
      address: '456 Oak Ave, Midtown',
      coordinates: { lat: 40.7589, lng: -73.9851 },
      type: 'restaurant',
      rating: 4.2,
      phone: '+1 (555) 234-5678',
      hours: 'Daily: 6AM-10PM'
    },
    {
      id: '3',
      name: 'Gas Station Plus',
      address: '789 Pine St, Uptown',
      coordinates: { lat: 40.7831, lng: -73.9712 },
      type: 'gas_station',
      rating: 3.8,
      phone: '+1 (555) 345-6789',
      hours: '24/7'
    }
  ];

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

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    // In a real implementation, this would search through locations
    const results = locations.filter(loc => 
      loc.name.toLowerCase().includes(query.toLowerCase()) ||
      loc.address.toLowerCase().includes(query.toLowerCase())
    );
    if (results.length > 0) {
      setSelectedLocation(results[0]);
    }
  };

  const calculateRoute = (destination: Location) => {
    if (!currentLocation) return;

    // Simulate route calculation
    const distance = Math.random() * 10 + 1; // Random distance 1-11 miles
    const duration = Math.random() * 30 + 10; // Random duration 10-40 minutes

    setRoute({
      distance: `${distance.toFixed(1)} mi`,
      duration: `${Math.round(duration)} min`,
      steps: [
        'Head north on Main St',
        'Turn right on Oak Ave',
        'Continue for 2.3 miles',
        'Turn left on Pine St',
        'Destination on your right'
      ],
      mode: travelMode
    });
  };

  const startNavigation = () => {
    if (selectedLocation && route) {
      setIsNavigating(true);
      // In a real implementation, this would start turn-by-turn navigation
      console.log('Starting navigation to:', selectedLocation.name);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'store': return <Ionicons name="storefront" size={16} color="#3B82F6" />;
      case 'restaurant': return <Ionicons name="restaurant" size={16} color="#10B981" />;
      case 'gas_station': return <Ionicons name="car" size={16} color="#F59E0B" />;
      case 'atm': return <Ionicons name="card" size={16} color="#8B5CF6" />;
      case 'hospital': return <Ionicons name="medical" size={16} color="#EF4444" />;
      case 'school': return <Ionicons name="school" size={16} color="#6366F1" />;
      case 'bank': return <Ionicons name="business" size={16} color="#6B7280" />;
      default: return <Ionicons name="location" size={16} color="#6B7280" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'store': return 'text-blue-600 bg-blue-100';
      case 'restaurant': return 'text-green-600 bg-green-100';
      case 'gas_station': return 'text-yellow-600 bg-yellow-100';
      case 'atm': return 'text-purple-600 bg-purple-100';
      case 'hospital': return 'text-red-600 bg-red-100';
      case 'school': return 'text-indigo-600 bg-indigo-100';
      case 'bank': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const handleCreateVicinityAirdrop = async () => {
    if (!currentLocation) {
      alert('Location not available');
      return;
    }
    try {
      // Implementation for creating vicinity airdrop
      alert('Vicinity Airdrop: Feature coming soon!');
    } catch (error) {
      console.error('Error creating vicinity airdrop:', error);
    }
  };

  const handleCreateRandomAirdrop = async () => {
    if (!currentLocation) {
      alert('Location not available');
      return;
    }
    try {
      // Implementation for creating random airdrop
      alert('Random Airdrop: Feature coming soon!');
    } catch (error) {
      console.error('Error creating random airdrop:', error);
    }
  };

  const handleCreateTouristSpotAirdrop = async () => {
    if (!currentLocation) {
      alert('Location not available');
      return;
    }
    try {
      // Implementation for creating tourist spot airdrop
      alert('Tourist Spot Airdrop: Feature coming soon!');
    } catch (error) {
      console.error('Error creating tourist spot airdrop:', error);
    }
  };

  const handleRandomAirdrop = async () => {
    if (!currentLocation) {
      alert('Location not available');
      return;
    }
    try {
      // Implementation for random airdrop
      alert('Random Airdrop: Feature coming soon!');
    } catch (error) {
      console.error('Error creating random airdrop:', error);
    }
  };

  const handleCreateGeoGuesserGame = async () => {
    if (!currentLocation) {
      alert('Location not available');
      return;
    }
    try {
      // Implementation for creating GeoGuesser game with wager
      alert('GeoGuesser Game: Feature coming soon!');
    } catch (error) {
      console.error('Error creating GeoGuesser game:', error);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Maps</h1>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Ionicons name="filter" size={20} color="#6B7280" />
            </button>
            <button
              onClick={() => setShowAirdropMenu(!showAirdropMenu)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors relative"
            >
              <Ionicons name="gift" size={20} color="#6B7280" />
            </button>
            <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <Ionicons name="settings" size={20} color="#6B7280" />
            </button>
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
              placeholder="Search for places, addresses, or businesses..."
              className="flex-1 bg-transparent outline-none text-gray-700"
            />
            <button
              onClick={() => handleSearch(searchQuery)}
              className="ml-2 px-4 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
            >
              Search
            </button>
          </div>
        </div>

        {/* Airdrop Dropdown Menu */}
        {showAirdropMenu && (
          <div className="absolute top-20 right-4 bg-white rounded-lg shadow-lg p-4 z-50 min-w-64">
            <h3 className="font-semibold mb-3 text-gray-900">Airdrop Options</h3>
            <button
              onClick={() => handleCreateVicinityAirdrop()}
              className="w-full text-left p-2 hover:bg-gray-100 rounded flex items-center space-x-2"
            >
              <Ionicons name="location" size={16} color="#3B82F6" />
              <span>Vicinity Airdrop (100m radius)</span>
            </button>
            <button
              onClick={() => handleCreateRandomAirdrop()}
              className="w-full text-left p-2 hover:bg-gray-100 rounded flex items-center space-x-2"
            >
              <Ionicons name="dice" size={16} color="#8B5CF6" />
              <span>Random Airdrop (2-5 miles)</span>
            </button>
            <button
              onClick={() => handleCreateTouristSpotAirdrop()}
              className="w-full text-left p-2 hover:bg-gray-100 rounded flex items-center space-x-2"
            >
              <Ionicons name="map" size={16} color="#10B981" />
              <span>Tourist Spot Airdrop</span>
            </button>
            <button
              onClick={() => setShowAirdropSection(!showAirdropSection)}
              className="w-full text-left p-2 hover:bg-gray-100 rounded flex items-center space-x-2"
            >
              <Ionicons name="settings" size={16} color="#6B7280" />
              <span>Configure POI Categories</span>
            </button>
            <div className="mt-3 pt-3 border-t border-gray-200">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Mode</label>
              <div className="flex space-x-2">
                {(['physical', 'digital', 'both'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setAirdropMode(mode)}
                    className={`px-3 py-1 rounded text-sm ${
                      airdropMode === mode
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {mode === 'physical' ? '📍 Physical' : mode === 'digital' ? '💻 Digital' : '🌐 Both'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Travel Mode Selector */}
        <div className="mt-4 flex items-center space-x-2">
          <span className="text-sm text-gray-600">Travel by:</span>
          <div className="flex space-x-1">
            {[
              { mode: 'driving', icon: 'car', label: 'Drive' },
              { mode: 'walking', icon: 'walk', label: 'Walk' },
              { mode: 'cycling', icon: 'bicycle', label: 'Bike' },
              { mode: 'transit', icon: 'train', label: 'Transit' }
            ].map(({ mode, icon, label }) => (
              <button
                key={mode}
                onClick={() => setTravelMode(mode as any)}
                className={`
                  flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-colors
                  ${travelMode === mode 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
              >
                <Ionicons name={icon as any} size={16} color={travelMode === mode ? 'white' : '#374151'} />
                <span>{label}</span>
              </button>
            ))}
          </div>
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
            {/* Placeholder for actual map integration (Google Maps, Mapbox, etc.) */}
            <div className="text-center text-gray-500">
              <Ionicons name="map" size={64} color="#9CA3AF" />
              <p className="text-lg font-medium">Interactive Map</p>
              <p className="text-sm">Map integration would go here</p>
              {currentLocation && (
                <p className="text-xs mt-2">
                  Current: {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                </p>
              )}
            </div>
          </div>

          {/* Navigation Controls */}
          {isNavigating && (
            <div className="absolute top-4 left-4 bg-white rounded-lg shadow-lg p-4 max-w-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900">Navigation Active</h3>
                <button
                  onClick={() => setIsNavigating(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
              {route && (
                <div className="space-y-2">
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span>Distance: {route.distance}</span>
                    <span>Time: {route.duration}</span>
                  </div>
                  <div className="text-sm">
                    <p className="font-medium">Next: {route.steps[0]}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
          {/* Filters */}
          {showFilters && (
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-3">Filter by Type</h3>
              <div className="space-y-2">
                {['store', 'restaurant', 'gas_station', 'atm', 'hospital', 'school', 'bank'].map(type => (
                  <label key={type} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={filteredTypes.includes(type)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFilteredTypes([...filteredTypes, type]);
                        } else {
                          setFilteredTypes(filteredTypes.filter(t => t !== type));
                        }
                      }}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700 capitalize">{type.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Locations List */}
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Nearby Places</h3>
            <div className="space-y-3">
              {locations
                .filter(loc => filteredTypes.length === 0 || filteredTypes.includes(loc.type))
                .map(location => (
                  <div
                    key={location.id}
                    onClick={() => {
                      setSelectedLocation(location);
                      calculateRoute(location);
                    }}
                    className={`
                      p-3 rounded-lg border cursor-pointer transition-colors
                      ${selectedLocation?.id === location.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }
                    `}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <div className={`p-1 rounded ${getTypeColor(location.type)}`}>
                            {getTypeIcon(location.type)}
                          </div>
                          <h4 className="font-medium text-gray-900">{location.name}</h4>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{location.address}</p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <div className="flex items-center space-x-1">
                            <Ionicons name="star" size={12} color="#FBBF24" />
                            <span>{location.rating}</span>
                          </div>
                          {location.distance && (
                            <span>{location.distance} mi</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Location Details */}
                    {selectedLocation?.id === location.id && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="space-y-2 text-sm">
                          {location.phone && (
                            <div className="flex items-center space-x-2 text-gray-600">
                              <Ionicons name="call" size={16} color="#6B7280" />
                              <span>{location.phone}</span>
                            </div>
                          )}
                          {location.hours && (
                            <div className="flex items-center space-x-2 text-gray-600">
                              <Ionicons name="time" size={16} color="#6B7280" />
                              <span>{location.hours}</span>
                            </div>
                          )}
                          {location.website && (
                            <div className="flex items-center space-x-2 text-gray-600">
                              <Ionicons name="globe" size={16} color="#6B7280" />
                              <a href={location.website} className="text-blue-500 hover:underline">
                                Website
                              </a>
                            </div>
                          )}
                        </div>

                        {/* TripAdvisor and Trustpilot Reviews */}
                        {location.reviews && (location.reviews.tripadvisor || location.reviews.trustpilot) && (
                          <div className="mt-3">
                            <ReviewBadgesWeb
                              reviews={location.reviews}
                              locationName={location.name}
                              locationAddress={location.address}
                              compact={false}
                            />
                          </div>
                        )}

                        {/* Route Information */}
                        {route && (
                          <div className="mt-3 p-2 bg-gray-50 rounded">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">Route:</span>
                              <span className="font-medium">{route.distance} • {route.duration}</span>
                            </div>
                            <button
                              onClick={startNavigation}
                              className="w-full mt-2 flex items-center justify-center space-x-2 px-3 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
                            >
                              <Ionicons name="navigate" size={16} color="white" />
                              <span>Start Navigation</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Airdrop Section (Bottom Right) */}
        {showAirdropSection && (
          <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg p-4 w-80 z-50 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">Airdrop Settings</h3>
              <button 
                onClick={() => setShowAirdropSection(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            
            {/* Country Headers */}
            <div className="mb-3">
              <label className="text-sm font-medium text-gray-700 block mb-1">Country</label>
              <select className="w-full mt-1 p-2 border border-gray-300 rounded text-sm">
                <option>All Countries</option>
                <option>United States</option>
                <option>United Kingdom</option>
                <option>Canada</option>
                <option>Australia</option>
                {/* Add more countries */}
              </select>
            </div>

            {/* POI Category Selection */}
            <div className="mb-3">
              <label className="text-sm font-medium text-gray-700 block mb-2">Point of Interest Categories</label>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {([
                  'museum', 'national_park', 'cycle_route', 'walking_route',
                  'running_route', 'driving_route', 'property_sale', 'community_fridge',
                  'food_shelter', 'eco_cafe', 'threads_location', 'charging_point',
                  'supermarket', 'tourist_attraction', 'monument', 'restaurant', 'hotel'
                ] as POICategory[]).map(category => (
                  <label key={category} className="flex items-center space-x-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedPOICategories.includes(category)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPOICategories([...selectedPOICategories, category]);
                        } else {
                          setSelectedPOICategories(selectedPOICategories.filter(c => c !== category));
                        }
                      }}
                      className="rounded border-gray-300"
                    />
                    <span className="text-gray-700 capitalize">{category.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Random Dice Button */}
            <button
              onClick={handleRandomAirdrop}
              className="w-full p-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center justify-center space-x-2"
            >
              <Ionicons name="dice" size={16} color="white" />
              <span>Random Airdrop</span>
            </button>

            {/* GeoGuesser Wager Button */}
            <button
              onClick={handleCreateGeoGuesserGame}
              className="w-full mt-2 p-2 bg-purple-500 text-white rounded hover:bg-purple-600 flex items-center justify-center space-x-2"
            >
              <Ionicons name="map" size={16} color="white" />
              <span>Create GeoGuesser (Wager)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapsScreen;
