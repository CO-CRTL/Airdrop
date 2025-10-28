import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { PrivacyLevel } from '../services/PrivacyFirstDiscoveryService';

interface PrivacySettingsModalProps {
  visible: boolean;
  currentLevel: PrivacyLevel['id'];
  onLevelChange: (level: PrivacyLevel['id']) => void;
  onClose: () => void;
}

const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  visible,
  currentLevel,
  onLevelChange,
  onClose
}) => {
  const [selectedLevel, setSelectedLevel] = useState<PrivacyLevel['id']>(currentLevel);

  if (!visible) return null;

  const privacyLevels: PrivacyLevel[] = [
    {
      id: 'incognito',
      name: 'Incognito Mode',
      description: 'No data sharing, completely private',
      riskLevel: 'none',
      dataShared: [],
      apiCalls: false,
      locationRequired: false
    },
    {
      id: 'vicinity',
      name: 'Vicinity Mode',
      description: 'Share general area data for local discovery',
      riskLevel: 'medium',
      dataShared: ['General location area', 'IP address'],
      apiCalls: true,
      locationRequired: true
    },
    {
      id: 'exact',
      name: 'Exact Location',
      description: 'Share exact location for navigation',
      riskLevel: 'high',
      dataShared: ['Exact coordinates', 'IP address', 'Device info'],
      apiCalls: true,
      locationRequired: true
    }
  ];

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'none': return 'text-green-600 bg-green-100';
      case 'low': return 'text-yellow-600 bg-yellow-100';
      case 'medium': return 'text-orange-600 bg-orange-100';
      case 'high': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskIcon = (riskLevel: string) => {
    switch (riskLevel) {
      case 'none': return 'shield-checkmark';
      case 'low': return 'warning';
      case 'medium': return 'warning';
      case 'high': return 'alert-circle';
      default: return 'information-circle';
    }
  };

  const handleSave = () => {
    onLevelChange(selectedLevel);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Privacy Settings</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <Ionicons name="close" size={24} />
            </button>
          </div>
          <p className="mt-2 text-gray-600">
            Choose your privacy level. Higher levels share more data but provide more features.
          </p>
        </div>

        {/* Privacy Levels */}
        <div className="p-6 space-y-4">
          {privacyLevels.map((level) => (
            <div
              key={level.id}
              className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                selectedLevel === level.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedLevel(level.id)}
            >
              <div className="flex items-start space-x-3">
                <div className={`p-2 rounded-full ${getRiskColor(level.riskLevel)}`}>
                  <Ionicons name={getRiskIcon(level.riskLevel) as any} size={20} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-semibold text-gray-900">{level.name}</h3>
                    {selectedLevel === level.id && (
                      <Ionicons name="checkmark-circle" size={20} color="#3B82F6" />
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{level.description}</p>
                  
                  {/* Risk Level */}
                  <div className="mt-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(level.riskLevel)}`}>
                      {level.riskLevel.toUpperCase()} RISK
                    </span>
                  </div>

                  {/* Data Shared */}
                  {level.dataShared.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-medium text-gray-700 mb-1">Data Shared:</p>
                      <div className="flex flex-wrap gap-1">
                        {level.dataShared.map((data, index) => (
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
                  {level.dataShared.length === 0 && (
                    <div className="mt-2 flex items-center space-x-1 text-green-600">
                      <Ionicons name="shield-checkmark" size={16} />
                      <span className="text-xs">No data shared</span>
                    </div>
                  )}

                  {/* API Calls Status */}
                  <div className="mt-2 flex items-center space-x-1 text-sm">
                    <Ionicons 
                      name={level.apiCalls ? "cloud-upload" : "cloud-offline"} 
                      size={16} 
                      color={level.apiCalls ? "#EF4444" : "#10B981"} 
                    />
                    <span className={level.apiCalls ? "text-red-600" : "text-green-600"}>
                      {level.apiCalls ? "External API calls" : "No external API calls"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Privacy Education */}
        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900 flex items-center">
              <Ionicons name="information-circle" size={20} className="mr-2 text-blue-600" />
              Privacy Education
            </h3>
            <div className="text-sm text-gray-600 space-y-2">
              <p>
                <strong>Incognito Mode:</strong> No data sharing, no API calls, completely private. You'll see general area information only.
              </p>
              <p>
                <strong>Vicinity Mode:</strong> Shares general area data with external services for local discovery. External services may track you.
              </p>
              <p>
                <strong>Exact Location:</strong> Shares exact coordinates with external services for navigation. High privacy risk.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              Save Settings
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            You can change these settings anytime
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacySettingsModal;
