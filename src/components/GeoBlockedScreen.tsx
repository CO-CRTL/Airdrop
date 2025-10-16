import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface GeoBlockedScreenProps {
  reason: 'SANCTIONED' | 'HIGH_RISK' | 'UNKNOWN' | 'GEO_BLOCKED';
  country?: string;
  onRetry?: () => void;
  onContactSupport?: () => void;
}

const GeoBlockedScreen: React.FC<GeoBlockedScreenProps> = ({
  reason,
  country,
  onRetry,
  onContactSupport,
}) => {
  const { theme } = useTheme();
  const { t } = useLanguage();

  const getReasonText = () => {
    switch (reason) {
      case 'SANCTIONED':
        return {
          title: 'Access Restricted',
          subtitle: 'Sanctioned Jurisdiction',
          description: 'We are unable to provide services in your jurisdiction due to international sanctions.',
          icon: 'ban-outline',
        };
      case 'HIGH_RISK':
        return {
          title: 'Enhanced Verification Required',
          subtitle: 'High-Risk Jurisdiction',
          description: 'Additional verification is required for users in your jurisdiction. Please contact support.',
          icon: 'shield-outline',
        };
      case 'GEO_BLOCKED':
        return {
          title: 'Service Unavailable',
          subtitle: 'Geographic Restriction',
          description: 'Our services are not available in your region at this time.',
          icon: 'location-outline',
        };
      default:
        return {
          title: 'Access Restricted',
          subtitle: 'Unable to Verify Location',
          description: 'We are unable to verify your location. Please try again or contact support.',
          icon: 'warning-outline',
        };
    }
  };

  const reasonInfo = getReasonText();

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: theme.colors.error + '20' }]}>
            <Ionicons 
              name={reasonInfo.icon as any} 
              size={48} 
              color={theme.colors.error} 
            />
          </View>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {reasonInfo.title}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {reasonInfo.subtitle}
          </Text>
        </View>

        {/* Description */}
        <View style={styles.descriptionContainer}>
          <Text style={[styles.description, { color: theme.colors.text }]}>
            {reasonInfo.description}
          </Text>
          
          {country && (
            <View style={[styles.countryInfo, { backgroundColor: theme.colors.card }]}>
              <Ionicons name="globe-outline" size={20} color={theme.colors.textSecondary} />
              <Text style={[styles.countryText, { color: theme.colors.textSecondary }]}>
                Detected Country: {country}
              </Text>
            </View>
          )}
        </View>

        {/* Compliance Notice */}
        <View style={[styles.complianceNotice, { backgroundColor: theme.colors.card }]}>
          <Ionicons name="information-circle-outline" size={24} color={theme.colors.primary} />
          <View style={styles.complianceText}>
            <Text style={[styles.complianceTitle, { color: theme.colors.text }]}>
              Compliance Notice
            </Text>
            <Text style={[styles.complianceDescription, { color: theme.colors.textSecondary }]}>
              This restriction is in place to ensure compliance with international regulations and sanctions.
              We are committed to operating within legal frameworks worldwide.
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          {onRetry && (
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
              onPress={onRetry}
            >
              <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Try Again</Text>
            </TouchableOpacity>
          )}
          
          {onContactSupport && (
            <TouchableOpacity
              style={[styles.supportButton, { backgroundColor: theme.colors.secondary }]}
              onPress={onContactSupport}
            >
              <Ionicons name="mail-outline" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Contact Support</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
            If you believe this is an error, please contact our support team.
          </Text>
          <Text style={[styles.footerEmail, { color: theme.colors.primary }]}>
            support@cardanoonline.app
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  descriptionContainer: {
    marginBottom: 24,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 16,
  },
  countryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  countryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  complianceNotice: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
    gap: 12,
  },
  complianceText: {
    flex: 1,
  },
  complianceTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  complianceDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 32,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  footerEmail: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default GeoBlockedScreen;
