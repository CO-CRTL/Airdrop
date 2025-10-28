import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { PrivacyLevel } from '../services/PrivacyFirstDiscoveryService';

interface PrivacyStatusIndicatorProps {
  privacyLevel: PrivacyLevel['id'];
  hasConsent: boolean;
  isExpired: boolean;
  dataShared: string[];
  apiCalls: boolean;
  onPrivacySettingsClick: () => void;
}

const PrivacyStatusIndicator: React.FC<PrivacyStatusIndicatorProps> = ({
  privacyLevel,
  hasConsent,
  isExpired,
  dataShared,
  apiCalls,
  onPrivacySettingsClick
}) => {
  const getStatusColor = (level: PrivacyLevel['id']) => {
    switch (level) {
      case 'incognito': return 'text-green-600 bg-green-100';
      case 'vicinity': return 'text-orange-600 bg-orange-100';
      case 'exact': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (level: PrivacyLevel['id']) => {
    switch (level) {
      case 'incognito': return 'shield-checkmark';
      case 'vicinity': return 'warning';
      case 'exact': return 'alert-circle';
      default: return 'information-circle';
    }
  };

  const getStatusText = (level: PrivacyLevel['id']) => {
    switch (level) {
      case 'incognito': return 'Incognito Mode';
      case 'vicinity': return 'Vicinity Mode';
      case 'exact': return 'Exact Location';
      default: return 'Unknown';
    }
  };

  const getStatusDescription = (level: PrivacyLevel['id']) => {
    switch (level) {
      case 'incognito': return 'No data sharing, completely private';
      case 'vicinity': return 'General area data shared with external services';
      case 'exact': return 'Exact location shared with external services';
      default: return 'Unknown privacy level';
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-full ${getStatusColor(privacyLevel)}`}>
            <Ionicons name={getStatusIcon(privacyLevel) as any} size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{getStatusText(privacyLevel)}</h3>
            <p className="text-sm text-gray-600">{getStatusDescription(privacyLevel)}</p>
          </div>
        </div>
        <button
          onClick={onPrivacySettingsClick}
          className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <Ionicons name="settings" size={20} />
        </button>
      </div>

      {/* Status Details */}
      <div className="mt-3 space-y-2">
        {/* Consent Status */}
        <div className="flex items-center space-x-2 text-sm">
          <Ionicons 
            name={hasConsent ? "checkmark-circle" : "close-circle"} 
            size={16} 
            color={hasConsent ? "#10B981" : "#EF4444"} 
          />
          <span className={hasConsent ? "text-green-600" : "text-red-600"}>
            {hasConsent ? "Consent Given" : "No Consent"}
          </span>
          {isExpired && (
            <span className="text-orange-600 text-xs">(Expired)</span>
          )}
        </div>

        {/* API Calls Status */}
        <div className="flex items-center space-x-2 text-sm">
          <Ionicons 
            name={apiCalls ? "cloud-upload" : "cloud-offline"} 
            size={16} 
            color={apiCalls ? "#EF4444" : "#10B981"} 
          />
          <span className={apiCalls ? "text-red-600" : "text-green-600"}>
            {apiCalls ? "API Calls Active" : "No API Calls"}
          </span>
        </div>

        {/* Data Shared */}
        {dataShared.length > 0 && (
          <div className="mt-2">
            <p className="text-sm font-medium text-gray-700 mb-1">Data Shared:</p>
            <div className="flex flex-wrap gap-1">
              {dataShared.map((data, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full"
                >
                  {data}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* No Data Shared */}
        {dataShared.length === 0 && (
          <div className="flex items-center space-x-2 text-sm text-green-600">
            <Ionicons name="shield-checkmark" size={16} />
            <span>No data shared</span>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-4 pt-3 border-t border-gray-200">
        <div className="flex space-x-2">
          {privacyLevel !== 'incognito' && (
            <button
              onClick={() => {
                // This would revoke consent and return to incognito
                console.log('Revoke consent');
              }}
              className="flex-1 px-3 py-2 bg-gray-500 text-white text-sm rounded-md hover:bg-gray-600 transition-colors"
            >
              Return to Incognito
            </button>
          )}
          <button
            onClick={onPrivacySettingsClick}
            className="flex-1 px-3 py-2 bg-blue-500 text-white text-sm rounded-md hover:bg-blue-600 transition-colors"
          >
            Privacy Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrivacyStatusIndicator;
