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
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../components/AppHeader';
import PropertyBrandService, { BrandGroup } from '../services/PropertyBrandService';
import UnifiedApplianceService, { Appliance, ApplianceBrand } from '../services/UnifiedApplianceService';
import PropertyAPIService, { PropertyData, MortgageData } from '../services/PropertyAPIService';
import { useAuth } from '../context/AuthContext';

interface PropertyKey {
  keyId: string;
  name: string;
  type: 'physical' | 'digital' | 'code' | 'certificate';
  description: string;
  location?: string;
  documents: Array<{
    docId: string;
    name: string;
    type: 'pdf' | 'image' | 'certificate' | 'other';
    url?: string;
    required: boolean;
  }>;
  createdAt: Date;
}

const PropertyScreen: React.FC = () => {
  const { user } = useAuth();
  const [brands, setBrands] = useState<BrandGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<ApplianceBrand | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<Appliance | null>(null);
  const [propertyData, setPropertyData] = useState<PropertyData | null>(null);
  const [mortgageData, setMortgageData] = useState<MortgageData | null>(null);
  const [showPropertySearch, setShowPropertySearch] = useState(false);
  const [propertySearchQuery, setPropertySearchQuery] = useState('');
  const [showKeysModal, setShowKeysModal] = useState(false);
  const [propertyKeys, setPropertyKeys] = useState<PropertyKey[]>([]);
  const [selectedKey, setSelectedKey] = useState<PropertyKey | null>(null);

  const brandService = PropertyBrandService.getInstance();
  const applianceService = UnifiedApplianceService.getInstance();
  const propertyService = PropertyAPIService;

  useEffect(() => {
    loadBrands();
    loadPropertyData();
  }, []);

  const loadPropertyData = async () => {
    try {
      // In production, would get property address from user settings or location
      // For now, just initialize the service
      // Users can search for properties using the search functionality
    } catch (error) {
      console.error('Error loading property data:', error);
    }
  };

  const handlePropertySearch = async () => {
    if (!propertySearchQuery.trim()) {
      return;
    }

    try {
      setLoading(true);
      // Parse address (simple implementation - in production would be more robust)
      const results = await propertyService.searchProperties({
        address: propertySearchQuery,
      });

      if (results.properties.length > 0) {
        const property = results.properties[0];
        setPropertyData(property);

        // Get mortgage data if property found
        if (property.estimatedValue) {
          const mortgage = await propertyService.getMortgageData(
            property.id,
            property.estimatedValue * 0.8, // 80% LTV
            750 // Example credit score
          );
          setMortgageData(mortgage);
        }
      }
    } catch (error) {
      console.error('Error searching property:', error);
    } finally {
      setLoading(false);
    }
  };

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
          
          {/* Property Search */}
          <TouchableOpacity
            style={styles.propertySearchButton}
            onPress={() => setShowPropertySearch(!showPropertySearch)}
          >
            <Ionicons name="search" size={20} color="#3154A5" />
            <Text style={styles.propertySearchText}>
              {propertyData ? `Property: ${propertyData.address.street}` : 'Search Property (FreddieMac/Fannie Mae)'}
            </Text>
          </TouchableOpacity>

          {showPropertySearch && (
            <View style={styles.propertySearchContainer}>
              <View style={styles.searchInputContainer}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Enter property address"
                  value={propertySearchQuery}
                  onChangeText={setPropertySearchQuery}
                  onSubmitEditing={handlePropertySearch}
                />
                <TouchableOpacity
                  style={styles.searchButton}
                  onPress={handlePropertySearch}
                >
                  <Ionicons name="search" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Property Data Display */}
          {propertyData && (
            <View style={styles.propertyCard}>
              <View style={styles.propertyHeader}>
                <Ionicons name="home" size={24} color="#3154A5" />
                <View style={styles.propertyInfo}>
                  <Text style={styles.propertyAddress}>
                    {propertyData.address.street}, {propertyData.address.city}, {propertyData.address.state}
                  </Text>
                  {propertyData.estimatedValue && (
                    <Text style={styles.propertyValue}>
                      Estimated Value: ${propertyData.estimatedValue.toLocaleString()}
                    </Text>
                  )}
                  {propertyData.bedrooms && propertyData.bathrooms && (
                    <Text style={styles.propertyDetails}>
                      {propertyData.bedrooms} bed, {propertyData.bathrooms} bath
                      {propertyData.squareFeet && ` • ${propertyData.squareFeet.toLocaleString()} sq ft`}
                    </Text>
                  )}
                </View>
              </View>

              {mortgageData && (
                <View style={styles.mortgageSection}>
                  <Text style={styles.mortgageTitle}>Mortgage Information</Text>
                  <View style={styles.mortgageDetails}>
                    <View style={styles.mortgageRow}>
                      <Text style={styles.mortgageLabel}>Monthly Payment:</Text>
                      <Text style={styles.mortgageValue}>
                        ${mortgageData.monthlyPayment?.toLocaleString()}
                      </Text>
                    </View>
                    <View style={styles.mortgageRow}>
                      <Text style={styles.mortgageLabel}>Interest Rate:</Text>
                      <Text style={styles.mortgageValue}>
                        {mortgageData.interestRate?.toFixed(2)}%
                      </Text>
                    </View>
                    <View style={styles.mortgageRow}>
                      <Text style={styles.mortgageLabel}>Loan Type:</Text>
                      <Text style={styles.mortgageValue}>
                        {mortgageData.loanType}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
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

      {/* Keys & Documents Modal */}
      <Modal
        visible={showKeysModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowKeysModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Keys & Documents</Text>
              <TouchableOpacity onPress={() => setShowKeysModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              {propertyKeys.length === 0 ? (
                <View style={styles.emptyKeysContainer}>
                  <Ionicons name="key-outline" size={64} color="#D1D5DB" />
                  <Text style={styles.emptyKeysText}>No keys or documents</Text>
                  <Text style={styles.emptyKeysSubtext}>
                    Add keys and required documents for your property
                  </Text>
                </View>
              ) : (
                propertyKeys.map(key => (
                  <TouchableOpacity
                    key={key.keyId}
                    style={styles.keyCard}
                    onPress={() => setSelectedKey(key)}
                  >
                    <View style={styles.keyHeader}>
                      <Ionicons 
                        name={key.type === 'physical' ? 'key' : key.type === 'digital' ? 'lock-closed' : 'document'} 
                        size={24} 
                        color="#3154A5" 
                      />
                      <View style={styles.keyInfo}>
                        <Text style={styles.keyName}>{key.name}</Text>
                        <Text style={styles.keyDescription}>{key.description}</Text>
                        {key.location && (
                          <Text style={styles.keyLocation}>📍 {key.location}</Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.documentsContainer}>
                      <Text style={styles.documentsLabel}>
                        Documents ({key.documents.length})
                      </Text>
                      {key.documents.map(doc => (
                        <View key={doc.docId} style={styles.documentItem}>
                          <Ionicons 
                            name={doc.type === 'pdf' ? 'document-text' : doc.type === 'image' ? 'image' : 'document'} 
                            size={16} 
                            color="#6B7280" 
                          />
                          <Text style={styles.documentName}>{doc.name}</Text>
                          {doc.required && (
                            <View style={styles.requiredBadge}>
                              <Text style={styles.requiredText}>Required</Text>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  </TouchableOpacity>
                ))
              )}

              <TouchableOpacity
                style={styles.addKeyButton}
                onPress={() => {
                  // In production, would open add key form
                  const newKey: PropertyKey = {
                    keyId: `key_${Date.now()}`,
                    name: 'New Key',
                    type: 'physical',
                    description: 'Property key',
                    documents: [],
                    createdAt: new Date(),
                  };
                  setPropertyKeys([...propertyKeys, newKey]);
                }}
              >
                <Ionicons name="add-circle" size={20} color="#FFFFFF" />
                <Text style={styles.addKeyButtonText}>Add Key & Documents</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  propertySearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  propertySearchText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
  },
  propertySearchContainer: {
    marginTop: 12,
  },
  searchInputContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  searchButton: {
    backgroundColor: '#3154A5',
    padding: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  propertyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  propertyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  propertyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  propertyAddress: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  propertyValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 4,
  },
  propertyDetails: {
    fontSize: 12,
    color: '#6B7280',
  },
  mortgageSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  mortgageTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  mortgageDetails: {
    gap: 6,
  },
  mortgageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mortgageLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  mortgageValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  keysButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  keysButtonText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalScroll: {
    padding: 20,
  },
  emptyKeysContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyKeysText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyKeysSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  keyCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
  },
  keyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  keyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  keyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  keyDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  keyLocation: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  documentsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  documentsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  documentName: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  requiredBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  requiredText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#DC2626',
  },
  addKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
    gap: 8,
  },
  addKeyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PropertyScreen;

