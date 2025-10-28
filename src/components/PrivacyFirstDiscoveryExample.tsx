import React, { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import PrivacyFirstDiscoveryService from '../services/PrivacyFirstDiscoveryService';
import PrivacyStatusIndicator from './PrivacyStatusIndicator';
import PrivacyWarningModal from './PrivacyWarningModal';

/**
 * Example component demonstrating Privacy-First Discovery System
 * Shows how the privacy-first approach works with user education
 */

const PrivacyFirstDiscoveryExample: React.FC = () => {
  const [discoveryData, setDiscoveryData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPrivacyWarning, setShowPrivacyWarning] = useState(false);
  const [pendingPrivacyLevel, setPendingPrivacyLevel] = useState<string | null>(null);
  
  const discoveryService = PrivacyFirstDiscoveryService.getInstance();
  const [privacyStatus, setPrivacyStatus] = useState(discoveryService.getPrivacyStatus());

  // Load discovery data when privacy level changes
  useEffect(() => {
    loadDiscoveryData();
  }, [privacyStatus.level]);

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
      case 'space': return <Ionicons name="planet" size={16} color="#8B5CF6" />;
      case 'general': return <Ionicons name="information-circle" size={16} color="#6B7280" />;
      default: return <Ionicons name="location" size={16} color="#6B7280" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'event': return 'text-red-600 bg-red-100';
      case 'business': return 'text-blue-600 bg-blue-100';
      case 'space': return 'text-purple-600 bg-purple-100';
      case 'general': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        🔒 Privacy-First Discovery System
      </h2>

      {/* Privacy Status */}
      <div className="mb-6">
        <PrivacyStatusIndicator
          privacyLevel={privacyStatus.level}
          hasConsent={privacyStatus.consent}
          isExpired={privacyStatus.expired}
          dataShared={privacyStatus.dataShared}
          apiCalls={privacyStatus.apiCalls}
          onPrivacySettingsClick={() => console.log('Open privacy settings')}
        />
      </div>

      {/* Privacy Level Selector */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Choose Privacy Level:</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {discoveryService.getPrivacyLevels().map((level) => (
            <button
              key={level.id}
              onClick={() => handlePrivacyLevelChange(level.id)}
              className={`p-4 rounded-lg border-2 transition-colors ${
                privacyStatus.level === level.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-3 mb-2">
                <Ionicons 
                  name={
                    level.id === 'incognito' ? 'shield-checkmark' :
                    level.id === 'vicinity' ? 'warning' :
                    'alert-circle'
                  } 
                  size={24} 
                  color={
                    level.id === 'incognito' ? '#10B981' :
                    level.id === 'vicinity' ? '#F59E0B' :
                    '#EF4444'
                  }
                />
                <h4 className="font-semibold text-gray-900">{level.name}</h4>
              </div>
              <p className="text-sm text-gray-600 mb-2">{level.description}</p>
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  level.riskLevel === 'none' ? 'bg-green-100 text-green-800' :
                  level.riskLevel === 'low' ? 'bg-yellow-100 text-yellow-800' :
                  level.riskLevel === 'medium' ? 'bg-orange-100 text-orange-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {level.riskLevel.toUpperCase()} RISK
                </span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  level.apiCalls ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                }`}>
                  {level.apiCalls ? 'API CALLS' : 'NO API CALLS'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Discovery Data */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">
          Discovery Data ({discoveryData.length})
        </h3>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="ml-3 text-gray-600">Loading discovery data...</span>
          </div>
        ) : (
          <div className="space-y-3">
            {discoveryData.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
              >
                <div className="flex items-start space-x-3">
                  <div className={`p-2 rounded ${getTypeColor(item.type)}`}>
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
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
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy Education */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
          <Ionicons name="information-circle" size={20} className="mr-2 text-blue-600" />
          Privacy Education
        </h3>
        <div className="text-sm text-gray-600 space-y-2">
          <p>
            <strong>🔒 Incognito Mode:</strong> No data sharing, no API calls, completely private. 
            You'll see general area information only.
          </p>
          <p>
            <strong>⚠️ Vicinity Mode:</strong> Shares general area data with external services for local discovery. 
            External services may track you.
          </p>
          <p>
            <strong>🚨 Exact Location:</strong> Shares exact coordinates with external services for navigation. 
            High privacy risk.
          </p>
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
    </div>
  );
};

export default PrivacyFirstDiscoveryExample;
