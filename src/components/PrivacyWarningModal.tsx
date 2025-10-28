import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { PrivacyWarning, PrivacyLevel } from '../services/PrivacyFirstDiscoveryService';

interface PrivacyWarningModalProps {
  visible: boolean;
  warning: PrivacyWarning;
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
}

const PrivacyWarningModal: React.FC<PrivacyWarningModalProps> = ({
  visible,
  warning,
  onAccept,
  onDecline,
  onClose
}) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!visible) return null;

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'none': return 'text-green-600 bg-green-100';
      case 'low': return 'text-yellow-600 bg-yellow-100';
      case 'medium': return 'text-orange-600 bg-orange-100';
      case 'high': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case 'none': return 'shield-checkmark';
      case 'low': return 'warning';
      case 'medium': return 'warning';
      case 'high': return 'alert-circle';
      default: return 'information-circle';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-full ${getRiskColor(warning.level)}`}>
                <Ionicons name={getRiskIcon(warning.level) as any} size={24} />
              </div>
              <h2 className="text-xl font-bold text-gray-900">{warning.title}</h2>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <Ionicons name="close" size={24} />
            </button>
          </div>
          <p className="mt-3 text-gray-600">{warning.description}</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Risks */}
          {warning.risks.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-red-600 mb-3 flex items-center">
                <Ionicons name="alert-circle" size={20} className="mr-2" />
                Privacy Risks
              </h3>
              <ul className="space-y-2">
                {warning.risks.map((risk, index) => (
                  <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                    <Ionicons name="close-circle" size={16} color="#EF4444" className="mt-0.5 flex-shrink-0" />
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Benefits */}
          {warning.benefits.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-green-600 mb-3 flex items-center">
                <Ionicons name="checkmark-circle" size={20} className="mr-2" />
                Benefits
              </h3>
              <ul className="space-y-2">
                {warning.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" className="mt-0.5 flex-shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Alternatives */}
          {warning.alternatives.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-blue-600 mb-3 flex items-center">
                <Ionicons name="information-circle" size={20} className="mr-2" />
                Alternatives
              </h3>
              <ul className="space-y-2">
                {warning.alternatives.map((alternative, index) => (
                  <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                    <Ionicons name="arrow-forward" size={16} color="#3B82F6" className="mt-0.5 flex-shrink-0" />
                    <span>{alternative}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Additional Details */}
          <div className="border-t border-gray-200 pt-4">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 transition-colors"
            >
              <Ionicons name={showDetails ? "chevron-up" : "chevron-down"} size={16} />
              <span className="text-sm font-medium">
                {showDetails ? 'Hide' : 'Show'} Additional Details
              </span>
            </button>
            
            {showDetails && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                <p className="mb-2">
                  <strong>Data Sharing:</strong> When you enable location sharing, your data is sent to external services like Google, Foursquare, and Yelp. These services may track you and store your data.
                </p>
                <p className="mb-2">
                  <strong>Your Control:</strong> You can revoke consent at any time and return to incognito mode. Your consent expires after 24 hours for security.
                </p>
                <p>
                  <strong>Our Promise:</strong> We never store your location data. We only pass it to external services when you explicitly consent.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex space-x-3">
            <button
              onClick={onDecline}
              className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Keep Private
            </button>
            <button
              onClick={onAccept}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              I Understand the Risks
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            You can change this setting anytime in your privacy preferences
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyWarningModal;
