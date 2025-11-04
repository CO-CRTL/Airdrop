/**
 * Travel Booking Modal
 * Multi-part trip booking with affiliate code management
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import TravelTicketService, { TicketRecipient, MultiPartTrip } from '../services/TravelTicketService';
import ReferralRedirectService from '../services/ReferralRedirectService';
import OAuthService from '../services/OAuthService';

interface TravelBookingModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (ticketIds: string[]) => void;
  purchaserId: string;
}

interface TripPart {
  type: 'train' | 'flight' | 'hotel' | 'event' | 'bus';
  provider: string;
  from: string;
  to: string;
  date: string;
  time?: string;
  price: number;
  currency: string;
  affiliateCode?: string;
}

const TravelBookingModal: React.FC<TravelBookingModalProps> = ({
  visible,
  onClose,
  onSuccess,
  purchaserId,
}) => {
  const { theme } = useTheme();
  const ticketService = TravelTicketService.getInstance();
  const referralService = ReferralRedirectService.getInstance();
  const oauthService = OAuthService.getInstance();

  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [oauthProvider, setOauthProvider] = useState<string>('');
  const [deliveryMethod, setDeliveryMethod] = useState<'oauth_email' | 'oauth_dm' | 'sms' | 'link'>('oauth_email');
  const [parts, setParts] = useState<TripPart[]>([
    {
      type: 'train',
      provider: 'trainline',
      from: '',
      to: '',
      date: '',
      price: 0,
      currency: 'GBP',
    },
  ]);
  const [showAffiliateCodes, setShowAffiliateCodes] = useState(false);

  const availableProviders = [
    { id: 'trainline', name: 'Trainline', icon: '🚆' },
    { id: 'omio', name: 'Omio', icon: '🚂' },
    { id: 'national_rail', name: 'National Rail', icon: '🚄' },
    { id: 'eurostar', name: 'Eurostar', icon: '⚡' },
    { id: 'lner', name: 'LNER', icon: '🚋' },
    { id: 'gwr', name: 'GWR', icon: '🚊' },
  ];

  const oauthProviders = [
    { id: 'google', name: 'Google (Gmail)', icon: 'mail' },
    { id: 'discord', name: 'Discord', icon: 'chatbubbles' },
    { id: 'outlook', name: 'Outlook', icon: 'mail-outline' },
    { id: 'whatsapp', name: 'WhatsApp', icon: 'logo-whatsapp' },
  ];

  const handleAddPart = () => {
    setParts([...parts, {
      type: 'train',
      provider: 'trainline',
      from: '',
      to: '',
      date: '',
      price: 0,
      currency: 'GBP',
    }]);
  };

  const handleRemovePart = (index: number) => {
    const newParts = parts.filter((_, i) => i !== index);
    setParts(newParts);
  };

  const handlePartChange = (index: number, field: keyof TripPart, value: any) => {
    const newParts = [...parts];
    newParts[index] = { ...newParts[index], [field]: value };
    setParts(newParts);
  };

  const getDefaultAffiliateCode = (providerId: string): string => {
    return referralService.getAffiliateCode(providerId) || 'CARDANO_ONLINE';
  };

  const handlePurchase = async () => {
    if (!recipientName.trim()) {
      Alert.alert('Error', 'Please enter recipient name');
      return;
    }

    if (parts.length === 0) {
      Alert.alert('Error', 'Please add at least one trip part');
      return;
    }

    // Validate all parts
    for (const part of parts) {
      if (!part.from || !part.to || !part.date) {
        Alert.alert('Error', 'Please fill in all required fields for each trip part');
        return;
      }
    }

    try {
      const recipient: TicketRecipient = {
        id: `recipient_${Date.now()}`,
        name: recipientName,
        email: recipientEmail || undefined,
        phone: recipientPhone || undefined,
        oauthProvider: oauthProvider || undefined,
        preferredDeliveryMethod: deliveryMethod,
      };

      // Build affiliate codes map (auto-filled, but editable)
      const affiliateCodes: Record<string, string> = {};
      parts.forEach(part => {
        affiliateCodes[part.provider] = part.affiliateCode || getDefaultAffiliateCode(part.provider);
      });

      const trip: MultiPartTrip = {
        id: `trip_${Date.now()}`,
        parts: parts.map(part => ({
          type: part.type,
          provider: part.provider,
          from: part.from,
          to: part.to,
          date: part.date,
          time: part.time,
          price: part.price,
          currency: part.currency,
          affiliateCode: part.affiliateCode || getDefaultAffiliateCode(part.provider),
        })),
        totalPrice: parts.reduce((sum, p) => sum + p.price, 0),
        currency: parts[0]?.currency || 'GBP',
      };

      const result = await ticketService.purchaseMultiPartTrip(
        purchaserId,
        recipient,
        trip,
        affiliateCodes
      );

      if (result.success) {
        Alert.alert('Success', `Tickets purchased! IDs: ${result.ticketIds.join(', ')}`);
        onSuccess?.(result.ticketIds);
        onClose();
        
        // Reset form
        setRecipientName('');
        setRecipientEmail('');
        setRecipientPhone('');
        setParts([{
          type: 'train',
          provider: 'trainline',
          from: '',
          to: '',
          date: '',
          price: 0,
          currency: 'GBP',
        }]);
      } else {
        Alert.alert('Error', result.error || 'Failed to purchase tickets');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to process booking');
    }
  };

  const renderPart = (part: TripPart, index: number) => (
    <View key={index} style={[styles.partContainer, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.partHeader}>
        <Text style={[styles.partTitle, { color: theme.colors.text }]}>
          Part {index + 1}
        </Text>
        {parts.length > 1 && (
          <TouchableOpacity
            onPress={() => handleRemovePart(index)}
            style={styles.removeButton}
          >
            <Ionicons name="close-circle" size={24} color={theme.colors.error || '#EF4444'} />
          </TouchableOpacity>
        )}
      </View>

      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="From"
        placeholderTextColor={theme.colors.textSecondary}
        value={part.from}
        onChangeText={(text) => handlePartChange(index, 'from', text)}
      />

      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="To"
        placeholderTextColor={theme.colors.textSecondary}
        value={part.to}
        onChangeText={(text) => handlePartChange(index, 'to', text)}
      />

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.halfInput, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
          placeholder="Date (YYYY-MM-DD)"
          placeholderTextColor={theme.colors.textSecondary}
          value={part.date}
          onChangeText={(text) => handlePartChange(index, 'date', text)}
        />

        <TextInput
          style={[styles.input, styles.halfInput, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
          placeholder="Time (optional)"
          placeholderTextColor={theme.colors.textSecondary}
          value={part.time || ''}
          onChangeText={(text) => handlePartChange(index, 'time', text)}
        />
      </View>

      <TextInput
        style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
        placeholder="Provider"
        placeholderTextColor={theme.colors.textSecondary}
        value={part.provider}
        onChangeText={(text) => handlePartChange(index, 'provider', text)}
      />

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.halfInput, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
          placeholder="Price"
          placeholderTextColor={theme.colors.textSecondary}
          value={part.price > 0 ? part.price.toString() : ''}
          keyboardType="numeric"
          onChangeText={(text) => handlePartChange(index, 'price', parseFloat(text) || 0)}
        />

        <TextInput
          style={[styles.input, styles.halfInput, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
          placeholder="Currency"
          placeholderTextColor={theme.colors.textSecondary}
          value={part.currency}
          onChangeText={(text) => handlePartChange(index, 'currency', text.toUpperCase())}
        />
      </View>

      {showAffiliateCodes && (
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
          placeholder={`Affiliate Code (default: ${getDefaultAffiliateCode(part.provider)})`}
          placeholderTextColor={theme.colors.textSecondary}
          value={part.affiliateCode || ''}
          onChangeText={(text) => handlePartChange(index, 'affiliateCode', text)}
        />
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                Book Travel for Someone Else
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            {/* Recipient Information */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Recipient Information
              </Text>
              
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
                placeholder="Recipient Name *"
                placeholderTextColor={theme.colors.textSecondary}
                value={recipientName}
                onChangeText={setRecipientName}
              />

              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
                placeholder="Email (optional)"
                placeholderTextColor={theme.colors.textSecondary}
                value={recipientEmail}
                onChangeText={setRecipientEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.card, color: theme.colors.text }]}
                placeholder="Phone (optional)"
                placeholderTextColor={theme.colors.textSecondary}
                value={recipientPhone}
                onChangeText={setRecipientPhone}
                keyboardType="phone-pad"
              />

              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                Delivery Method
              </Text>
              <View style={styles.deliveryOptions}>
                {oauthProviders.map(provider => (
                  <TouchableOpacity
                    key={provider.id}
                    style={[
                      styles.deliveryOption,
                      { backgroundColor: deliveryMethod === 'oauth_email' && oauthProvider === provider.id ? theme.colors.primary : theme.colors.card },
                    ]}
                    onPress={() => {
                      setOauthProvider(provider.id);
                      setDeliveryMethod('oauth_email');
                    }}
                  >
                    <Ionicons name={provider.icon as any} size={20} color={deliveryMethod === 'oauth_email' && oauthProvider === provider.id ? '#FFFFFF' : theme.colors.text} />
                    <Text style={[
                      styles.deliveryOptionText,
                      { color: deliveryMethod === 'oauth_email' && oauthProvider === provider.id ? '#FFFFFF' : theme.colors.text },
                    ]}>
                      {provider.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Trip Parts */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Trip Parts
                </Text>
                <TouchableOpacity onPress={handleAddPart} style={styles.addButton}>
                  <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>

              {parts.map((part, index) => renderPart(part, index))}

              <TouchableOpacity
                onPress={() => setShowAffiliateCodes(!showAffiliateCodes)}
                style={styles.toggleButton}
              >
                <Ionicons
                  name={showAffiliateCodes ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={theme.colors.primary}
                />
                <Text style={[styles.toggleText, { color: theme.colors.primary }]}>
                  {showAffiliateCodes ? 'Hide' : 'Show'} Affiliate Codes
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.totalContainer}>
              <Text style={[styles.totalLabel, { color: theme.colors.text }]}>
                Total: {parts.reduce((sum, p) => sum + p.price, 0).toFixed(2)} {parts[0]?.currency || 'GBP'}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.purchaseButton, { backgroundColor: theme.colors.primary }]}
              onPress={handlePurchase}
            >
              <Text style={styles.purchaseButtonText}>Purchase Tickets</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
  },
  deliveryOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  deliveryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  deliveryOptionText: {
    fontSize: 14,
  },
  partContainer: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  partHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  partTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  removeButton: {
    padding: 4,
  },
  addButton: {
    padding: 4,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginTop: 8,
  },
  toggleText: {
    fontSize: 14,
    marginLeft: 8,
  },
  totalContainer: {
    alignItems: 'flex-end',
    marginTop: 16,
    marginBottom: 24,
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  purchaseButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  purchaseButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default TravelBookingModal;


