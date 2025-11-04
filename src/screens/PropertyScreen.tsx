/**
 * PropertyScreen - Manage property appliances organized by brand
 * Each brand section shows their physical appliances
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../components/AppHeader';
import PropertyBrandService, { BrandGroup } from '../services/PropertyBrandService';
import UnifiedApplianceService, { Appliance, ApplianceBrand } from '../services/UnifiedApplianceService';

const PropertyScreen: React.FC = () => {
  const [brands, setBrands] = useState<BrandGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<ApplianceBrand | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<Appliance | null>(null);

  const brandService = PropertyBrandService.getInstance();
  const applianceService = UnifiedApplianceService.getInstance();

  useEffect(() => {
    loadBrands();
  }, []);

  const loadBrands = async () => {
    try {
      setLoading(true);
      const brandGroups = await brandService.getBrandsWithDevices();
      setBrands(brandGroups);
    } catch (error) {
      console.error('Error loading brands:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBrands();
    setRefreshing(false);
  };

  const handleDeviceAction = async (device: Appliance, action: 'turnOn' | 'turnOff' | 'setLevel') => {
    try {
      const result = await applianceService.executeAction({
        deviceId: device.id,
        brand: device.brand,
        action,
        value: action === 'setLevel' ? 50 : undefined
      });

      if (result.success) {
        await loadBrands(); // Refresh
      }
    } catch (error) {
      console.error('Error executing action:', error);
    }
  };

  const getDeviceIcon = (type: string) => {
    const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
      light: 'bulb',
      thermostat: 'thermometer',
      lock: 'lock-closed',
      camera: 'videocam',
      speaker: 'volume-high',
      switch: 'power',
      sensor: 'radio',
      doorbell: 'notifications',
      fan: 'leaf',
      vacuum: 'trash',
      refrigerator: 'cube',
      oven: 'flame',
      washer: 'water',
      dryer: 'flame-outline',
      appliance: 'home'
    };
    return icons[type] || 'cube';
  };

  const getDeviceColor = (type: string) => {
    const colors: Record<string, string> = {
      light: '#F59E0B',
      thermostat: '#EF4444',
      lock: '#8B5CF6',
      camera: '#3B82F6',
      speaker: '#10B981',
      switch: '#6B7280',
      sensor: '#06B6D4',
      doorbell: '#EC4899',
      fan: '#14B8A6',
      vacuum: '#F97316',
      refrigerator: '#84CC16',
      oven: '#DC2626',
      washer: '#3B82F6',
      dryer: '#F59E0B',
      appliance: '#6366F1'
    };
    return colors[type] || '#6B7280';
  };

  const renderBrandCard = (brandGroup: BrandGroup) => (
    <View key={brandGroup.brand} style={styles.brandCard}>
      <TouchableOpacity
        style={styles.brandHeader}
        onPress={() => setSelectedBrand(selectedBrand === brandGroup.brand ? null : brandGroup.brand)}
      >
        <View style={styles.brandHeaderLeft}>
          <Text style={styles.brandLogo}>{brandGroup.brandInfo.logo || '🏠'}</Text>
          <View style={styles.brandInfo}>
            <Text style={styles.brandName}>{brandGroup.brandInfo.name}</Text>
            <Text style={styles.brandDescription}>{brandGroup.brandInfo.description}</Text>
          </View>
        </View>
        <View style={styles.brandStats}>
          <Text style={styles.deviceCount}>{brandGroup.deviceCount}</Text>
          <Text style={styles.deviceLabel}>devices</Text>
          <Ionicons
            name={selectedBrand === brandGroup.brand ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </View>
      </TouchableOpacity>

      {selectedBrand === brandGroup.brand && (
        <View style={styles.devicesContainer}>
          {brandGroup.devices.length === 0 ? (
            <View style={styles.emptyBrandContainer}>
              <Ionicons name="cube-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyBrandText}>No devices connected</Text>
              <Text style={styles.emptyBrandSubtext}>
                Connect {brandGroup.brandInfo.name} to see appliances
              </Text>
            </View>
          ) : (
            <View style={styles.devicesGrid}>
              {brandGroup.devices.map(device => (
                <TouchableOpacity
                  key={device.id}
                  style={[styles.deviceCard, { borderLeftColor: getDeviceColor(device.type) }]}
                  onPress={() => setSelectedDevice(device)}
                >
                  <View style={styles.deviceHeader}>
                    <View style={[styles.deviceIconContainer, { backgroundColor: getDeviceColor(device.type) + '20' }]}>
                      <Ionicons name={getDeviceIcon(device.type)} size={24} color={getDeviceColor(device.type)} />
                    </View>
                    <View style={styles.deviceInfo}>
                      <Text style={styles.deviceName}>{device.name}</Text>
                      <Text style={styles.deviceRoom}>{device.room || 'No room'}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: device.status === 'online' ? '#10B98120' : '#EF444420' }]}>
                      <View style={[styles.statusDot, { backgroundColor: device.status === 'online' ? '#10B981' : '#EF4444' }]} />
                      <Text style={[styles.statusText, { color: device.status === 'online' ? '#10B981' : '#EF4444' }]}>
                        {device.status}
                      </Text>
                    </View>
                  </View>

                  {device.isOn !== undefined && (
                    <View style={styles.deviceControls}>
                      <TouchableOpacity
                        style={[styles.controlButton, device.isOn ? styles.controlButtonOn : styles.controlButtonOff]}
                        onPress={() => handleDeviceAction(device, device.isOn ? 'turnOff' : 'turnOn')}
                      >
                        <Ionicons name={device.isOn ? 'power' : 'power-outline'} size={16} color="#FFFFFF" />
                        <Text style={styles.controlButtonText}>{device.isOn ? 'On' : 'Off'}</Text>
                      </TouchableOpacity>
                      
                      {device.level !== undefined && (
                        <View style={styles.levelContainer}>
                          <Text style={styles.levelLabel}>Level: {device.level}%</Text>
                        </View>
                      )}

                      {device.temperature !== undefined && (
                        <View style={styles.tempContainer}>
                          <Text style={styles.tempLabel}>{device.temperature}°C</Text>
                        </View>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Device Types Summary */}
          {brandGroup.types.length > 0 && (
            <View style={styles.typesContainer}>
              <Text style={styles.typesLabel}>Device Types:</Text>
              <View style={styles.typesChips}>
                {brandGroup.types.map(type => (
                  <View key={type} style={styles.typeChip}>
                    <Text style={styles.typeChipText}>{type}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Property" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading appliances...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Property" />
      
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Smart Home Appliances</Text>
          <Text style={styles.subtitle}>
            Manage your property appliances organized by brand
          </Text>
        </View>

        {/* Brands List */}
        {brands.length > 0 ? (
          <View style={styles.brandsContainer}>
            {brands.map(renderBrandCard)}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="home-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No brands connected</Text>
            <Text style={styles.emptySubtitle}>
              Connect smart home brands to manage your appliances
            </Text>
          </View>
        )}

        {/* Available Brands */}
        <View style={styles.availableBrandsSection}>
          <Text style={styles.sectionTitle}>Available Brands</Text>
          <Text style={styles.sectionSubtitle}>
            Connect these brands to manage their appliances
          </Text>
          <View style={styles.availableBrandsGrid}>
            {brandService.getAllBrands().map(brand => (
              <TouchableOpacity
                key={brand.id}
                style={styles.availableBrandCard}
                onPress={() => {
                  // In production, would open OAuth flow
                  console.log('Connect', brand.name);
                }}
              >
                <Text style={styles.availableBrandLogo}>{brand.logo || '🏠'}</Text>
                <Text style={styles.availableBrandName}>{brand.name}</Text>
                <Text style={styles.availableBrandTypes}>
                  {brand.supportedTypes.length} types
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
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
    padding: 16,
    marginBottom: 8,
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
  brandsContainer: {
    padding: 16,
    gap: 12,
  },
  brandCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  brandLogo: {
    fontSize: 32,
    marginRight: 12,
  },
  brandInfo: {
    flex: 1,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  brandDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  brandStats: {
    alignItems: 'flex-end',
  },
  deviceCount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3154A5',
  },
  deviceLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  devicesContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  emptyBrandContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyBrandText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 4,
  },
  emptyBrandSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  devicesGrid: {
    gap: 12,
  },
  deviceCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    marginBottom: 8,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  deviceIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  deviceRoom: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  deviceControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  controlButtonOn: {
    backgroundColor: '#10B981',
  },
  controlButtonOff: {
    backgroundColor: '#6B7280',
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  levelContainer: {
    flex: 1,
  },
  levelLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  tempContainer: {
    paddingHorizontal: 8,
  },
  tempLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
  typesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  typesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  typesChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  typeChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeChipText: {
    fontSize: 11,
    color: '#374151',
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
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
  },
  availableBrandsSection: {
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 16,
  },
  availableBrandsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  availableBrandCard: {
    width: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  availableBrandLogo: {
    fontSize: 32,
    marginBottom: 8,
  },
  availableBrandName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  availableBrandTypes: {
    fontSize: 10,
    color: '#6B7280',
  },
});

export default PropertyScreen;

