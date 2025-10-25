import React, { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import UnifiedMapService from '../services/UnifiedMapService';
import NASAAPIService from '../services/NASAAPIService';

/**
 * Example component showing how to use the Enhanced Maps System
 * This demonstrates the basic usage patterns for all three map modes
 */

const MapSystemExample: React.FC = () => {
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [spaceObjects, setSpaceObjects] = useState<any[]>([]);
  const [worldLocations, setWorldLocations] = useState<any[]>([]);
  const [vicinityLocations, setVicinityLocations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapService = UnifiedMapService.getInstance();
  const nasaService = NASAAPIService.getInstance();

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
          // Default to New York
          setCurrentLocation({ lat: 40.7128, lng: -74.0060 });
        }
      );
    }
  }, []);

  // Load all map data when location is available
  useEffect(() => {
    if (currentLocation) {
      loadAllMapData();
    }
  }, [currentLocation]);

  const loadAllMapData = async () => {
    if (!currentLocation) return;

    setIsLoading(true);
    setError(null);

    try {
      // Load space objects (universe mode)
      const spaceData = await mapService.getSpaceObjects(currentLocation);
      setSpaceObjects(spaceData);

      // Load world locations (world mode)
      const worldData = await mapService.getWorldLocations(
        { center: currentLocation, zoom: 10 },
        undefined,
        ['google'] // Only use Google for this example
      );
      setWorldLocations(worldData);

      // Load vicinity locations (vicinity mode)
      const vicinityData = await mapService.getVicinityLocations(
        currentLocation,
        1000, // 1km radius
        undefined,
        ['google'] // Only use Google for this example
      );
      setVicinityLocations(vicinityData);

    } catch (err: any) {
      setError(err.message || 'Failed to load map data');
      console.error('Error loading map data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getISSPosition = async () => {
    try {
      const issPosition = await nasaService.getISSPosition();
      alert(`ISS is at ${issPosition.latitude.toFixed(4)}, ${issPosition.longitude.toFixed(4)} - ${issPosition.altitude.toFixed(0)}km altitude`);
    } catch (err: any) {
      alert('Failed to get ISS position: ' + err.message);
    }
  };

  const getAstronomyPicture = async () => {
    try {
      const apod = await nasaService.getAstronomyPictureOfTheDay();
      alert(`Today's APOD: ${apod.title}\n${apod.explanation.substring(0, 200)}...`);
    } catch (err: any) {
      alert('Failed to get APOD: ' + err.message);
    }
  };

  const searchAllModes = async (query: string) => {
    if (!currentLocation) return;

    try {
      const results = await mapService.searchAllModes(
        query,
        currentLocation,
        ['universe', 'world', 'vicinity']
      );

      alert(`Search results for "${query}":\n` +
        `Universe: ${results.universe.length} objects\n` +
        `World: ${results.world.length} locations\n` +
        `Vicinity: ${results.vicinity.length} places`);
    } catch (err: any) {
      alert('Search failed: ' + err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-3 text-gray-600">Loading map data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        🗺️ Enhanced Maps System Example
      </h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Universe Mode */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            🌌 Universe Mode
          </h3>
          <p className="text-sm text-blue-700 mb-3">
            Real-time space objects and cosmic events
          </p>
          <div className="space-y-2">
            <div className="text-sm">
              <strong>Objects found:</strong> {spaceObjects.length}
            </div>
            <button
              onClick={getISSPosition}
              className="w-full px-3 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
            >
              Get ISS Position
            </button>
            <button
              onClick={getAstronomyPicture}
              className="w-full px-3 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
            >
              Astronomy Picture of Day
            </button>
          </div>
        </div>

        {/* World Mode */}
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-green-900 mb-2">
            🌍 World Mode
          </h3>
          <p className="text-sm text-green-700 mb-3">
            Global locations and navigation
          </p>
          <div className="space-y-2">
            <div className="text-sm">
              <strong>Locations found:</strong> {worldLocations.length}
            </div>
            <div className="text-xs text-green-600">
              OAuth: Google Maps
            </div>
          </div>
        </div>

        {/* Vicinity Mode */}
        <div className="bg-red-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-red-900 mb-2">
            🏘️ Vicinity Mode
          </h3>
          <p className="text-sm text-red-700 mb-3">
            Privacy-first local discovery
          </p>
          <div className="space-y-2">
            <div className="text-sm">
              <strong>Places found:</strong> {vicinityLocations.length}
            </div>
            <div className="text-xs text-red-600">
              Privacy: Location anonymized
            </div>
          </div>
        </div>
      </div>

      {/* Search Example */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          🔍 Search All Modes
        </h3>
        <div className="flex space-x-2">
          <input
            type="text"
            placeholder="Search for places, objects, or events..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                searchAllModes((e.target as HTMLInputElement).value);
              }
            }}
          />
          <button
            onClick={() => {
              const input = document.querySelector('input') as HTMLInputElement;
              if (input.value) {
                searchAllModes(input.value);
              }
            }}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
          >
            Search
          </button>
        </div>
      </div>

      {/* Current Location */}
      {currentLocation && (
        <div className="mb-4 p-3 bg-gray-100 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-1">📍 Current Location</h4>
          <p className="text-sm text-gray-600">
            {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
          </p>
        </div>
      )}

      {/* API Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-3 bg-gray-100 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-1">🚀 NASA API Status</h4>
          <p className="text-sm text-gray-600">
            {nasaService.isAPIAvailable() ? '✅ Available' : '❌ Not configured'}
          </p>
        </div>
        <div className="p-3 bg-gray-100 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-1">🔗 OAuth Status</h4>
          <p className="text-sm text-gray-600">
            Google: ✅ | Mapbox: ❌ | Foursquare: ❌
          </p>
        </div>
      </div>

      {/* Usage Instructions */}
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h4 className="font-semibold text-yellow-900 mb-2">💡 Usage Instructions</h4>
        <ul className="text-sm text-yellow-800 space-y-1">
          <li>• Universe mode works without OAuth (uses free NASA APIs)</li>
          <li>• World and Vicinity modes require OAuth provider connections</li>
          <li>• Location data is anonymized for privacy in Vicinity mode</li>
          <li>• All data is processed locally when possible</li>
        </ul>
      </div>
    </div>
  );
};

export default MapSystemExample;
