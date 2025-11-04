/**
 * UtilitiesTab - Manage energy and car providers in wallet
 * Shows connected utilities with savings and management options
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UtilityProviderService, { ConnectedUtility } from '../../services/UtilityProviderService';
import EnergySavingsService from '../../services/EnergySavingsService';
import SecurityProviderService, { ConnectedSecurityProvider } from '../../services/SecurityProviderService';
import GoogleHomeService, { GoogleHomeDevice } from '../../services/GoogleHomeService';

const UtilitiesTab: React.FC = () => {
  const [utilities, setUtilities] = useState<ConnectedUtility[]>([]);
  const [securityProviders, setSecurityProviders] = useState<ConnectedSecurityProvider[]>([]);
  const [googleDevices, setGoogleDevices] = useState<GoogleHomeDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const utilityService = UtilityProviderService.getInstance();
  const energyService = EnergySavingsService.getInstance();
  const securityService = SecurityProviderService.getInstance();
  const googleHomeService = GoogleHomeService.getInstance();

  useEffect(() => {
    loadUtilities();
  }, []);

  const loadUtilities = async () => {
    try {
      setLoading(true);
      const connected = await utilityService.getConnectedUtilities();
      setUtilities(connected.filter(u => u.isActive));
      
      // Load security providers
      const security = await securityService.getConnectedProviders();
      setSecurityProviders(security.filter(p => p.isActive));
      
      // Load Google Home devices
      if (googleHomeService.isConfigured()) {
        const devices = await googleHomeService.getDevices();
        setGoogleDevices(devices);
      }
    } catch (error) {
      console.error('Error loading utilities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectEnergy = async (providerId: string) => {
    try {
      const result = await utilityService.connectEnergyProvider(providerId);
      if (result.success) {
        Alert.alert('Success', `Connected to ${providerId}`);
        await loadUtilities();
        setShowAddModal(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to connect');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect provider');
    }
  };

  const handleConnectCar = async (providerId: string) => {
    try {
      const result = await utilityService.connectCarProvider(providerId);
      if (result.success) {
        Alert.alert('Success', `Connected to ${providerId}`);
        await loadUtilities();
        setShowAddModal(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to connect');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect provider');
    }
  };

  const handleDisconnect = async (utilityId: string, utilityName: string) => {
    Alert.alert(
      'Disconnect Utility',
      `Disconnect from ${utilityName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            await utilityService.disconnectUtility(utilityId);
            await loadUtilities();
          }
        }
      ]
    );
  };

  const renderUtilityCard = (utility: ConnectedUtility) => {
    const getIcon = () => {
      switch (utility.type) {
        case 'energy': return 'flash';
        case 'car': return 'car-sport';
        case 'heating': return 'thermometer';
        case 'internet': return 'wifi';
        case 'insurance': return 'shield';
        default: return 'home';
      }
    };

    const getColor = () => {
      switch (utility.type) {
        case 'energy': return '#F59E0B';
        case 'car': return '#3B82F6';
        case 'heating': return '#EF4444';
        case 'internet': return '#10B981';
        case 'insurance': return '#8B5CF6';
        default: return '#6B7280';
      }
    };

    return (
      <View key={utility.id} style={[styles.utilityCard, { borderLeftColor: getColor() }]}>
        <View style={styles.utilityHeader}>
          <View style={styles.utilityIconContainer}>
            <Ionicons name={getIcon() as any} size={24} color={getColor()} />
          </View>
          <View style={styles.utilityInfo}>
            <Text style={styles.utilityName}>{utility.providerName}</Text>
            <Text style={styles.utilityType}>{utility.type.toUpperCase()}</Text>
            {utility.accountNumber && (
              <Text style={styles.accountNumber}>Account: {utility.accountNumber}</Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => handleDisconnect(utility.id, utility.providerName)}
            style={styles.disconnectButton}
          >
            <Ionicons name="close-circle" size={24} color="#EF4444" />
          </TouchableOpacity>
        </View>
        
        {utility.type === 'energy' && utility.metadata?.savings && (
          <View style={styles.savingsInfo}>
            <Ionicons name="leaf" size={16} color="#10B981" />
            <Text style={styles.savingsText}>
              Annual savings: {utility.metadata.savings.annual?.toFixed(2)} {utility.metadata.currency || 'GBP'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3154A5" />
        <Text style={styles.loadingText}>Loading utilities...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Utilities & Providers</Text>
          <Text style={styles.subtitle}>Manage your energy, car, and service providers</Text>
        </View>

        {/* Connected Utilities */}
        {utilities.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Connected Providers ({utilities.length})</Text>
            {utilities.map(renderUtilityCard)}
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="flash-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No utilities connected</Text>
            <Text style={styles.emptySubtitle}>
              Connect energy providers, car services, and more to manage everything in one place
            </Text>
          </View>
        )}

        {/* Add Utility Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add-circle" size={24} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Add Utility Provider</Text>
        </TouchableOpacity>

        {/* Energy Providers Section */}
        <View style={styles.providersSection}>
          <Text style={styles.sectionTitle}>Available Energy Providers</Text>
          {energyService.getProvidersForCountry('GB').map(provider => (
            <TouchableOpacity
              key={provider.id}
              style={styles.providerItem}
              onPress={() => handleConnectEnergy(provider.id)}
            >
              <Ionicons name="flash" size={20} color="#F59E0B" />
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{provider.name}</Text>
                <Text style={styles.providerDetails}>
                  {provider.pricePerKwh.toFixed(2)} {provider.currency}/kWh
                  {provider.feedInTariff && ` • Feed-in: ${provider.feedInTariff} ${provider.currency}/kWh`}
                </Text>
              </View>
              {utilities.some(u => u.providerId === provider.id) ? (
                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
              ) : (
                <Ionicons name="add-circle-outline" size={24} color="#3154A5" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Car Providers Section */}
        <View style={styles.providersSection}>
          <Text style={styles.sectionTitle}>Available Car Providers</Text>
          {utilityService.getCarProviders('GB').map(provider => (
            <TouchableOpacity
              key={provider.id}
              style={styles.providerItem}
              onPress={() => handleConnectCar(provider.id)}
            >
              <Text style={styles.carIcon}>{provider.logo || '🚗'}</Text>
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{provider.name}</Text>
                <Text style={styles.providerDetails}>
                  {provider.services.join(', ')}
                </Text>
              </View>
              {utilities.some(u => u.providerId === provider.id) ? (
                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
              ) : (
                <Ionicons name="add-circle-outline" size={24} color="#3154A5" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Security Providers Section */}
        <View style={styles.providersSection}>
          <Text style={styles.sectionTitle}>Security & Cameras</Text>
          {securityProviders.length > 0 && (
            <View style={styles.section}>
              {securityProviders.map(provider => (
                <View key={provider.id} style={styles.utilityCard}>
                  <View style={styles.utilityHeader}>
                    <Ionicons name="shield-checkmark" size={24} color="#8B5CF6" />
                    <View style={styles.utilityInfo}>
                      <Text style={styles.utilityName}>{provider.providerName}</Text>
                      <Text style={styles.utilityType}>{provider.devices.length} devices</Text>
                    </View>
                  </View>
                  {provider.devices.map(device => (
                    <View key={device.id} style={styles.deviceItem}>
                      <Ionicons name="videocam" size={16} color="#6B7280" />
                      <Text style={styles.deviceName}>{device.name}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: device.status === 'online' ? '#10B98120' : '#EF444420' }]}>
                        <Text style={[styles.statusText, { color: device.status === 'online' ? '#10B981' : '#EF4444' }]}>
                          {device.status}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
          {securityService.getAvailableProviders().map(provider => (
            <TouchableOpacity
              key={provider.id}
              style={styles.providerItem}
              onPress={async () => {
                const result = await securityService.connectProvider(provider.id);
                if (result.success) {
                  Alert.alert('Success', `Connected to ${provider.name}`);
                  await loadUtilities();
                }
              }}
            >
              <Ionicons name="shield-checkmark" size={20} color="#8B5CF6" />
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{provider.name}</Text>
                <Text style={styles.providerDetails}>
                  {provider.features.join(', ')}
                </Text>
              </View>
              {securityProviders.some(p => p.providerId === provider.id) ? (
                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
              ) : (
                <Ionicons name="add-circle-outline" size={24} color="#3154A5" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Google Home Devices Section */}
        {googleHomeService.isConfigured() && (
          <View style={styles.providersSection}>
            <Text style={styles.sectionTitle}>Google Home Devices</Text>
            {googleDevices.length > 0 ? (
              googleDevices.map(device => (
                <View key={device.id} style={styles.utilityCard}>
                  <View style={styles.utilityHeader}>
                    <Ionicons name={device.type === 'light' ? 'bulb' : device.type === 'thermostat' ? 'thermometer' : 'home'} size={24} color="#4285F4" />
                    <View style={styles.utilityInfo}>
                      <Text style={styles.utilityName}>{device.name}</Text>
                      <Text style={styles.utilityType}>{device.room || 'No room'} • {device.type}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: device.status === 'online' ? '#10B98120' : '#EF444420' }]}>
                      <Text style={[styles.statusText, { color: device.status === 'online' ? '#10B981' : '#EF4444' }]}>
                        {device.status}
                      </Text>
                    </View>
                  </View>
                  {device.isOn !== undefined && (
                    <TouchableOpacity
                      style={styles.toggleButton}
                      onPress={async () => {
                        await googleHomeService.toggleDevice(device.id, !device.isOn);
                        await loadUtilities();
                      }}
                    >
                      <Text style={styles.toggleButtonText}>
                        {device.isOn ? 'Turn Off' : 'Turn On'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No Google Home devices found</Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 24,
    marginBottom: 12,
  },
  utilityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  utilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  utilityIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  utilityInfo: {
    flex: 1,
  },
  utilityName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  utilityType: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 2,
  },
  accountNumber: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  disconnectButton: {
    padding: 4,
  },
  savingsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  savingsText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '500',
    marginLeft: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    marginBottom: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  providersSection: {
    marginTop: 24,
  },
  providerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  carIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  providerDetails: {
    fontSize: 12,
    color: '#6B7280',
  },
  deviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
  },
  deviceName: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  toggleButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  toggleButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 16,
  },
});

export default UtilitiesTab;

