/**
 * EV Charging Point Card Component
 * Displays charging point information with I C R TM cards, QR codes, pricing, payment types, environmental info, and social features
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { EVChargingPoint, ChargingPortType, PaymentType } from '../types/evCharging';
import EVChargingService from '../services/EVChargingService';
import UniversalAccessService from '../services/UniversalAccessService';

interface EVChargingPointCardProps {
  chargingPoint: EVChargingPoint;
  onPress?: () => void;
  onNavigate?: () => void;
  onPlanJourney?: () => void;
  showQRCode?: boolean;
  compact?: boolean;
}

const EVChargingPointCard: React.FC<EVChargingPointCardProps> = ({
  chargingPoint,
  onPress,
  onNavigate,
  onPlanJourney,
  showQRCode = true,
  compact = false
) => {
  const { theme } = useTheme();
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [showMintAccess, setShowMintAccess] = useState(false);
  const chargingService = EVChargingService.getInstance();
  const accessService = UniversalAccessService.getInstance();

  // Generate QR code on mount
  React.useEffect(() => {
    if (showQRCode) {
      const qrData = chargingService.generateQRCodeData(chargingPoint, undefined, true); // Include minting option
      setQrCodeData(qrData);
    }
  }, [chargingPoint, showQRCode]);

  const getPortTypeIcon = (type: ChargingPortType): string => {
    const icons: Record<ChargingPortType, string> = {
      'CCS1': 'flash',
      'CCS2': 'flash',
      'CHAdeMO': 'flash',
      'Type2': 'flash-outline',
      'Type1': 'flash-outline',
      'Tesla': 'car-sport',
      'GB/T': 'flash',
      'Universal': 'apps'
    };
    return icons[type] || 'flash';
  };

  const getPortTypeColor = (type: ChargingPortType): string => {
    const colors: Record<ChargingPortType, string> = {
      'CCS1': '#3B82F6',
      'CCS2': '#3B82F6',
      'CHAdeMO': '#10B981',
      'Type2': '#8B5CF6',
      'Type1': '#8B5CF6',
      'Tesla': '#EF4444',
      'GB/T': '#F59E0B',
      'Universal': '#6366F1'
    };
    return colors[type] || theme.primary;
  };

  const getPaymentIcon = (type: PaymentType): string => {
    const icons: Record<PaymentType, string> = {
      'credit_card': 'card',
      'debit_card': 'card-outline',
      'mobile_app': 'phone-portrait',
      'rfid_card': 'radio',
      'contactless': 'radio-button-on',
      'cryptocurrency': 'logo-bitcoin',
      'subscription': 'repeat',
      'free': 'gift'
    };
    return icons[type] || 'card';
  };

  const getEnvironmentalColor = (score: number): string => {
    if (score >= 80) return '#10B981'; // Green
    if (score >= 60) return '#F59E0B'; // Yellow
    return '#EF4444'; // Red
  };

  const formatPrice = (amount?: number, currency: string = 'USD'): string => {
    if (amount === undefined || amount === null) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  // I C R TM Cards - Information, Compatibility, Rating, Time, Money
  const renderICRTMCards = () => (
    <View style={styles.icrtmContainer}>
      {/* I - Information Card */}
      <View style={[styles.icrtmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="information-circle" size={24} color={theme.primary} />
        <Text style={[styles.icrtmTitle, { color: theme.text }]}>Info</Text>
        <Text style={[styles.icrtmValue, { color: theme.textSecondary }]}>
          {chargingPoint.totalPorts} ports
        </Text>
        <Text style={[styles.icrtmSubValue, { color: theme.textSecondary }]}>
          {chargingPoint.availablePorts} available
        </Text>
      </View>

      {/* C - Compatibility Card */}
      <View style={[styles.icrtmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="flash" size={24} color={getPortTypeColor(chargingPoint.ports[0]?.type || 'Universal')} />
        <Text style={[styles.icrtmTitle, { color: theme.text }]}>Ports</Text>
        <View style={styles.portTypesContainer}>
          {Array.from(new Set(chargingPoint.ports.map(p => p.type))).slice(0, 2).map((type, idx) => (
            <View key={idx} style={[styles.portTypeBadge, { backgroundColor: getPortTypeColor(type) + '20' }]}>
              <Text style={[styles.portTypeText, { color: getPortTypeColor(type) }]}>{type}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* R - Rating Card */}
      <View style={[styles.icrtmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="star" size={24} color="#FBBF24" />
        <Text style={[styles.icrtmTitle, { color: theme.text }]}>Rating</Text>
        <Text style={[styles.icrtmValue, { color: theme.text }]}>
          {chargingPoint.rating?.toFixed(1) || 'N/A'}
        </Text>
        <Text style={[styles.icrtmSubValue, { color: theme.textSecondary }]}>
          {chargingPoint.reviewCount || 0} reviews
        </Text>
      </View>

      {/* T - Time Card */}
      <View style={[styles.icrtmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="time" size={24} color={theme.primary} />
        <Text style={[styles.icrtmTitle, { color: theme.text }]}>Time</Text>
        <Text style={[styles.icrtmValue, { color: theme.text }]}>
          {chargingPoint.hours?.monday || '24/7'}
        </Text>
      </View>

      {/* M - Money Card */}
      <View style={[styles.icrtmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="cash" size={24} color="#10B981" />
        <Text style={[styles.icrtmTitle, { color: theme.text }]}>Price</Text>
        <Text style={[styles.icrtmValue, { color: theme.text }]}>
          {formatPrice(chargingPoint.pricing.perKwh, chargingPoint.pricing.currency)}/kWh
        </Text>
      </View>
    </View>
  );

  if (compact) {
    return (
      <TouchableOpacity
        style={[styles.compactCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
        onPress={onPress}
      >
        <View style={styles.compactHeader}>
          <Ionicons name="flash" size={20} color={theme.primary} />
          <Text style={[styles.compactName, { color: theme.text }]} numberOfLines={1}>
            {chargingPoint.name}
          </Text>
          <View style={[styles.statusBadge, { 
            backgroundColor: chargingPoint.availablePorts > 0 ? '#10B98120' : '#EF444420' 
          }]}>
            <Text style={[styles.statusText, { 
              color: chargingPoint.availablePorts > 0 ? '#10B981' : '#EF4444' 
            }]}>
              {chargingPoint.availablePorts}/{chargingPoint.totalPorts}
            </Text>
          </View>
        </View>
        <Text style={[styles.compactAddress, { color: theme.textSecondary }]} numberOfLines={1}>
          {chargingPoint.address}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconContainer, { backgroundColor: theme.primary + '20' }]}>
            <Ionicons name="flash" size={24} color={theme.primary} />
          </View>
          <View style={styles.headerInfo}>
            <Text style={[styles.name, { color: theme.text }]}>{chargingPoint.name}</Text>
            <Text style={[styles.operator, { color: theme.textSecondary }]}>
              {chargingPoint.operator}
            </Text>
          </View>
        </View>
        {chargingPoint.rating && (
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color="#FBBF24" />
            <Text style={[styles.rating, { color: theme.text }]}>
              {chargingPoint.rating.toFixed(1)}
            </Text>
          </View>
        )}
      </View>

      {/* Address */}
      <Text style={[styles.address, { color: theme.textSecondary }]}>
        {chargingPoint.address}
      </Text>

      {/* I C R TM Cards */}
      {renderICRTMCards()}

      {/* Charging Ports */}
      <View style={styles.portsSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Available Ports</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.portsList}>
          {chargingPoint.ports.map((port) => (
            <View
              key={port.id}
              style={[
                styles.portCard,
                {
                  backgroundColor: port.status === 'available' ? '#10B98120' : '#EF444420',
                  borderColor: getPortTypeColor(port.type)
                }
              ]}
            >
              <Ionicons
                name={getPortTypeIcon(port.type)}
                size={20}
                color={getPortTypeColor(port.type)}
              />
              <Text style={[styles.portType, { color: theme.text }]}>{port.type}</Text>
              <Text style={[styles.portPower, { color: theme.textSecondary }]}>
                {port.power} kW
              </Text>
              <View style={[
                styles.portStatus,
                {
                  backgroundColor: port.status === 'available' ? '#10B981' : '#EF4444'
                }
              ]}>
                <Text style={styles.portStatusText}>
                  {port.status === 'available' ? 'Available' : 'In Use'}
                </Text>
              </View>
              {port.currentUser && (
                <Text style={[styles.portUser, { color: theme.textSecondary }]}>
                  {port.currentUser.userName || 'User'} charging
                </Text>
              )}
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Pricing & Payment */}
      <View style={styles.pricingSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Pricing & Payment</Text>
        <View style={styles.pricingInfo}>
          {chargingPoint.pricing.perKwh && (
            <View style={styles.pricingItem}>
              <Ionicons name="cash" size={16} color={theme.primary} />
              <Text style={[styles.pricingText, { color: theme.text }]}>
                {formatPrice(chargingPoint.pricing.perKwh, chargingPoint.pricing.currency)}/kWh
              </Text>
            </View>
          )}
          {chargingPoint.pricing.perMinute && (
            <View style={styles.pricingItem}>
              <Ionicons name="time" size={16} color={theme.primary} />
              <Text style={[styles.pricingText, { color: theme.text }]}>
                {formatPrice(chargingPoint.pricing.perMinute, chargingPoint.pricing.currency)}/min
              </Text>
            </View>
          )}
        </View>
        <View style={styles.paymentTypesContainer}>
          {chargingPoint.pricing.paymentTypes.map((type, idx) => (
            <View key={idx} style={[styles.paymentTypeBadge, { backgroundColor: theme.primary + '20' }]}>
              <Ionicons name={getPaymentIcon(type)} size={14} color={theme.primary} />
              <Text style={[styles.paymentTypeText, { color: theme.primary }]}>
                {type.replace('_', ' ')}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Environmental Score */}
      <View style={styles.environmentalSection}>
        <View style={styles.environmentalHeader}>
          <Ionicons name="leaf" size={20} color={getEnvironmentalColor(chargingPoint.environmentalScore.score)} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Environmental Impact</Text>
        </View>
        <View style={styles.environmentalScoreContainer}>
          <View style={styles.scoreCircle}>
            <Text style={[styles.scoreValue, { color: getEnvironmentalColor(chargingPoint.environmentalScore.score) }]}>
              {chargingPoint.environmentalScore.score}
            </Text>
            <Text style={[styles.scoreLabel, { color: theme.textSecondary }]}>Score</Text>
          </View>
          <View style={styles.environmentalDetails}>
            <View style={styles.environmentalItem}>
              <Text style={[styles.environmentalLabel, { color: theme.textSecondary }]}>
                Renewable Energy
              </Text>
              <Text style={[styles.environmentalValue, { color: theme.text }]}>
                {chargingPoint.environmentalScore.renewableEnergyPercentage}%
              </Text>
            </View>
            {chargingPoint.environmentalScore.carbonOffset && (
              <View style={styles.environmentalItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={[styles.environmentalValue, { color: '#10B981' }]}>
                  Carbon Offset
                </Text>
              </View>
            )}
            {chargingPoint.environmentalScore.greenCertification && (
              <View style={styles.environmentalItem}>
                <Ionicons name="ribbon" size={16} color="#10B981" />
                <Text style={[styles.environmentalValue, { color: theme.text }]}>
                  {chargingPoint.environmentalScore.greenCertification}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Social Features - Users Going */}
      {chargingPoint.social.usersGoing.length > 0 && (
        <View style={styles.socialSection}>
          <View style={styles.socialHeader}>
            <Ionicons name="people" size={20} color={theme.primary} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Others Going Here
            </Text>
          </View>
          {chargingPoint.social.usersGoing.map((user, idx) => (
            <View key={idx} style={styles.userGoingItem}>
              <Ionicons name="person-circle" size={24} color={theme.primary} />
              <View style={styles.userGoingInfo}>
                <Text style={[styles.userGoingName, { color: theme.text }]}>
                  {user.userName || 'User'}
                </Text>
                {user.arrivalTime && (
                  <Text style={[styles.userGoingTime, { color: theme.textSecondary }]}>
                    Arriving: {new Date(user.arrivalTime).toLocaleTimeString()}
                  </Text>
                )}
                {user.vehicleType && (
                  <Text style={[styles.userGoingVehicle, { color: theme.textSecondary }]}>
                    {user.vehicleType}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* QR Code */}
      {showQRCode && qrCodeData && (
        <View style={styles.qrSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>QR Code</Text>
          <View style={[styles.qrContainer, { backgroundColor: theme.background }]}>
            <Text style={[styles.qrText, { color: theme.textSecondary }]}>
              Scan to access charging point
            </Text>
            {/* In production, use a QR code library like react-native-qrcode-svg */}
            <View style={[styles.qrPlaceholder, { borderColor: theme.border }]}>
              <Ionicons name="qr-code" size={64} color={theme.textSecondary} />
              <Text style={[styles.qrData, { color: theme.textSecondary }]}>
                {chargingPoint.id}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.mintAccessButton, { backgroundColor: theme.primary }]}
              onPress={() => setShowMintAccess(true)}
            >
              <Ionicons name="flash" size={16} color="#fff" />
              <Text style={styles.mintAccessButtonText}>
                Mint Access NFT (0 fees on ERGO)
              </Text>
            </TouchableOpacity>
            <Text style={[styles.mintAccessSubtext, { color: theme.textSecondary }]}>
              Create universal access card for this charging point. On-chain, you own your data.
            </Text>
          </View>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actionsContainer}>
        {onNavigate && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.primary }]}
            onPress={onNavigate}
          >
            <Ionicons name="navigate" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>Navigate</Text>
          </TouchableOpacity>
        )}
        {onPlanJourney && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.primary + '20' }]}
            onPress={onPlanJourney}
          >
            <Ionicons name="map" size={20} color={theme.primary} />
            <Text style={[styles.actionButtonText, { color: theme.primary }]}>Plan Journey</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  compactCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  compactAddress: {
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  operator: {
    fontSize: 14,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    fontSize: 16,
    fontWeight: '600',
  },
  address: {
    fontSize: 14,
    marginBottom: 16,
  },
  icrtmContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  icrtmCard: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  icrtmTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  icrtmValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  icrtmSubValue: {
    fontSize: 10,
  },
  portTypesContainer: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  portTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  portTypeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  portsSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  portsList: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  portCard: {
    width: 140,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    marginRight: 12,
    gap: 4,
  },
  portType: {
    fontSize: 12,
    fontWeight: '600',
  },
  portPower: {
    fontSize: 11,
  },
  portStatus: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  portStatusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  portUser: {
    fontSize: 10,
    marginTop: 4,
  },
  pricingSection: {
    marginBottom: 16,
  },
  pricingInfo: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  pricingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pricingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  paymentTypesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  paymentTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  paymentTypeText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  environmentalSection: {
    marginBottom: 16,
  },
  environmentalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  environmentalScoreContainer: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 10,
  },
  environmentalDetails: {
    flex: 1,
    gap: 8,
  },
  environmentalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  environmentalLabel: {
    fontSize: 12,
  },
  environmentalValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  socialSection: {
    marginBottom: 16,
  },
  socialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  userGoingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  userGoingInfo: {
    flex: 1,
    gap: 2,
  },
  userGoingName: {
    fontSize: 14,
    fontWeight: '500',
  },
  userGoingTime: {
    fontSize: 12,
  },
  userGoingVehicle: {
    fontSize: 12,
  },
  qrSection: {
    marginBottom: 16,
  },
  qrContainer: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
  },
  qrText: {
    fontSize: 12,
    marginBottom: 8,
  },
  qrPlaceholder: {
    width: 150,
    height: 150,
    borderWidth: 2,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  qrData: {
    fontSize: 10,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  mintAccessButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 12,
  },
  mintAccessButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  mintAccessSubtext: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default EVChargingPointCard;


