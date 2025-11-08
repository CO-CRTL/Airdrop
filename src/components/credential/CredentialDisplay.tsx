/**
 * Credential Display Component
 * 
 * Displays credentials from official wallets
 * Shows citizenship, travel documents, and routes
 * Verifies against official wallet addresses
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Credential {
  id: string;
  country: string;
  documentType: 'passport' | 'visa' | 'citizenship' | 'travel_route';
  officialWallet: string;
  routes: string[];
  mintedAt: string;
  txHash: string;
  imageUrl?: string;
  verified: boolean;
}

interface CredentialDisplayProps {
  credentials: Credential[];
  onCredentialPress?: (credential: Credential) => void;
}

const CredentialDisplay: React.FC<CredentialDisplayProps> = ({
  credentials,
  onCredentialPress,
}) => {
  const getCountryFlag = (country: string): string => {
    // Country code to flag emoji mapping
    const flags: Record<string, string> = {
      FR: '🇫🇷',
      UK: '🇬🇧',
      US: '🇺🇸',
      DE: '🇩🇪',
      IT: '🇮🇹',
      ES: '🇪🇸',
      CA: '🇨🇦',
      AU: '🇦🇺',
      JP: '🇯🇵',
      CN: '🇨🇳',
    };
    return flags[country.toUpperCase()] || '🌍';
  };

  const getDocumentIcon = (type: string): string => {
    switch (type) {
      case 'passport':
        return 'book';
      case 'visa':
        return 'document-text';
      case 'citizenship':
        return 'shield-checkmark';
      case 'travel_route':
        return 'map';
      default:
        return 'document';
    }
  };

  const getDocumentColor = (type: string): string => {
    switch (type) {
      case 'passport':
        return '#3154A5';
      case 'visa':
        return '#10B981';
      case 'citizenship':
        return '#F59E0B';
      case 'travel_route':
        return '#EC4899';
      default:
        return '#6B7280';
    }
  };

  if (credentials.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="document-outline" size={48} color="#9CA3AF" />
        <Text style={styles.emptyText}>No credentials yet</Text>
        <Text style={styles.emptySubtext}>
          Mint credentials from official wallets to display them here
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {credentials.map(credential => (
        <TouchableOpacity
          key={credential.id}
          style={[
            styles.credentialCard,
            !credential.verified && styles.credentialCardUnverified,
          ]}
          onPress={() => onCredentialPress?.(credential)}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.countrySection}>
              <Text style={styles.flag}>{getCountryFlag(credential.country)}</Text>
              <Text style={styles.country}>{credential.country}</Text>
            </View>
            <View style={styles.verifiedBadge}>
              {credential.verified ? (
                <>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  <Text style={styles.verifiedText}>Verified</Text>
                </>
              ) : (
                <>
                  <Ionicons name="alert-circle" size={16} color="#F59E0B" />
                  <Text style={styles.unverifiedText}>Unverified</Text>
                </>
              )}
            </View>
          </View>

          {/* Document Type */}
          <View style={styles.documentTypeSection}>
            <Ionicons
              name={getDocumentIcon(credential.documentType) as any}
              size={20}
              color={getDocumentColor(credential.documentType)}
            />
            <Text
              style={[
                styles.documentType,
                { color: getDocumentColor(credential.documentType) },
              ]}
            >
              {credential.documentType.replace('_', ' ').toUpperCase()}
            </Text>
          </View>

          {/* Image Preview */}
          {credential.imageUrl && (
            <View style={styles.imageSection}>
              <Image
                source={{ uri: credential.imageUrl }}
                style={styles.credentialImage}
                resizeMode="cover"
              />
            </View>
          )}

          {/* Official Wallet */}
          <View style={styles.walletSection}>
            <Ionicons name="wallet-outline" size={14} color="#6B7280" />
            <Text style={styles.walletText} numberOfLines={1}>
              {credential.officialWallet.substring(0, 8)}...
              {credential.officialWallet.substring(credential.officialWallet.length - 8)}
            </Text>
          </View>

          {/* Travel Routes */}
          {credential.routes && credential.routes.length > 0 && (
            <View style={styles.routesSection}>
              <Ionicons name="map-outline" size={14} color="#6B7280" />
              <View style={styles.routesList}>
                {credential.routes.map((route, index) => (
                  <View key={index} style={styles.routeTag}>
                    <Text style={styles.routeText}>{route}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Transaction Hash */}
          <View style={styles.txSection}>
            <Ionicons name="link-outline" size={12} color="#9CA3AF" />
            <Text style={styles.txText} numberOfLines={1}>
              {credential.txHash.substring(0, 16)}...
            </Text>
          </View>

          {/* Minted Date */}
          <Text style={styles.dateText}>
            Minted: {new Date(credential.mintedAt).toLocaleDateString()}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  credentialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  credentialCardUnverified: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  countrySection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flag: {
    fontSize: 24,
  },
  country: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  unverifiedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
  },
  documentTypeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  documentType: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  imageSection: {
    marginBottom: 12,
    borderRadius: 8,
    overflow: 'hidden',
  },
  credentialImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  walletSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  walletText: {
    fontSize: 12,
    color: '#6B7280',
    fontFamily: 'monospace',
  },
  routesSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 8,
  },
  routesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  routeTag: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  routeText: {
    fontSize: 11,
    color: '#4338CA',
    fontWeight: '500',
  },
  txSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  txText: {
    fontSize: 11,
    color: '#9CA3AF',
    fontFamily: 'monospace',
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
});

export default CredentialDisplay;

