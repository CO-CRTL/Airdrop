import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal
} from 'react-native';
import DonationAdFreeService from '../services/DonationAdFreeService';

interface DonationAdFreePanelProps {
  userId: string;
  onDonationComplete?: (donationId: string) => void;
}

interface ContentCreator {
  id: string;
  name: string;
  isAdFree: boolean;
}

const DonationAdFreePanel: React.FC<DonationAdFreePanelProps> = ({
  userId,
  onDonationComplete
}) => {
  const [isAdFree, setIsAdFree] = useState(false);
  const [creators, setCreators] = useState<ContentCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [donating, setDonating] = useState(false);
  const [showCreatorModal, setShowCreatorModal] = useState(false);
  const [selectedCreators, setSelectedCreators] = useState<string[]>([]);

  const donationService = DonationAdFreeService.getInstance();

  useEffect(() => {
    loadAdFreeStatus();
    loadCreators();
  }, []);

  const loadAdFreeStatus = async () => {
    try {
      const status = await donationService.isUserAdFree(userId);
      setIsAdFree(status);
    } catch (error) {
      console.error('Error loading ad-free status:', error);
    }
  };

  const loadCreators = async () => {
    try {
      const creatorList = await donationService.getAvailableContentCreators();
      setCreators(creatorList);
    } catch (error) {
      console.error('Error loading creators:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDonation = async () => {
    setDonating(true);
    try {
      const result = await donationService.processBulkCreatorDonation({
        donorId: userId,
        donorName: `User ${userId}`,
        serverId: 'app',
        serverName: 'Coins Online App',
        contentCreatorIds: creators.slice(0, 10).map(c => c.id),
        currency: 'USD'
      });

      if (result.success) {
        setIsAdFree(true);
        Alert.alert(
          'Donation Successful!',
          'Thank you for supporting 10 content creators! You now have 30 days of ad-free access.',
          [{ text: 'OK', onPress: () => onDonationComplete?.(result.donationId!) }]
        );
      } else {
        Alert.alert('Donation Failed', result.error || 'Please try again.');
      }
    } catch (error) {
      console.error('Error processing bulk donation:', error);
      Alert.alert('Error', 'Failed to process donation. Please try again.');
    } finally {
      setDonating(false);
    }
  };

  const handleIndividualDonation = async (creatorId: string) => {
    setDonating(true);
    try {
      const creator = creators.find(c => c.id === creatorId);
      const result = await donationService.processIndividualCreatorDonation({
        donorId: userId,
        donorName: `User ${userId}`,
        creatorId,
        creatorName: creator?.name || 'Unknown Creator',
        serverId: 'app',
        serverName: 'Coins Online App',
        currency: 'USD'
      });

      if (result.success) {
        setIsAdFree(true);
        Alert.alert(
          'Donation Successful!',
          `Thank you for supporting ${creator?.name}! You now have 30 days of ad-free access for this creator's content.`,
          [{ text: 'OK', onPress: () => onDonationComplete?.(result.donationId!) }]
        );
        loadCreators(); // Refresh creator list
      } else {
        Alert.alert('Donation Failed', result.error || 'Please try again.');
      }
    } catch (error) {
      console.error('Error processing individual donation:', error);
      Alert.alert('Error', 'Failed to process donation. Please try again.');
    } finally {
      setDonating(false);
    }
  };

  const handleCustomDonation = async () => {
    setDonating(true);
    try {
      const result = await donationService.processBulkCreatorDonation({
        donorId: userId,
        donorName: `User ${userId}`,
        serverId: 'app',
        serverName: 'Coins Online App',
        contentCreatorIds: selectedCreators,
        currency: 'USD'
      });

      if (result.success) {
        setIsAdFree(true);
        Alert.alert(
          'Donation Successful!',
          `Thank you for supporting ${selectedCreators.length} content creators! You now have 30 days of ad-free access.`,
          [{ text: 'OK', onPress: () => onDonationComplete?.(result.donationId!) }]
        );
        setShowCreatorModal(false);
        setSelectedCreators([]);
        loadCreators(); // Refresh creator list
      } else {
        Alert.alert('Donation Failed', result.error || 'Please try again.');
      }
    } catch (error) {
      console.error('Error processing custom donation:', error);
      Alert.alert('Error', 'Failed to process donation. Please try again.');
    } finally {
      setDonating(false);
    }
  };

  const toggleCreatorSelection = (creatorId: string) => {
    setSelectedCreators(prev => 
      prev.includes(creatorId) 
        ? prev.filter(id => id !== creatorId)
        : [...prev, creatorId]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3154A5" />
        <Text style={styles.loadingText}>Loading donation options...</Text>
      </View>
    );
  }

  if (isAdFree) {
    return (
      <View style={styles.adFreeContainer}>
        <Text style={styles.adFreeTitle}>🎉 Ad-Free Active!</Text>
        <Text style={styles.adFreeText}>
          You have ad-free access for 30 days. Thank you for supporting content creators!
        </Text>
        <View style={styles.benefitsContainer}>
          <Text style={styles.benefitsTitle}>Your Benefits:</Text>
          <Text style={styles.benefit}>✅ No ads on any content</Text>
          <Text style={styles.benefit}>✅ Full app access</Text>
          <Text style={styles.benefit}>✅ Premium experience</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Support Content Creators</Text>
      <Text style={styles.subtitle}>
        Remove ads and support content creators with donations
      </Text>

      <View style={styles.donationOptions}>
        <TouchableOpacity
          style={styles.bulkDonationButton}
          onPress={handleBulkDonation}
          disabled={donating}
        >
          <Text style={styles.bulkDonationTitle}>$10 - Support 10 Creators</Text>
          <Text style={styles.bulkDonationSubtitle}>
            $1 to each of 10 content creators
          </Text>
          <Text style={styles.bulkDonationDuration}>30 days ad-free</Text>
          {donating && <ActivityIndicator size="small" color="#fff" style={styles.loadingIcon} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.customDonationButton}
          onPress={() => setShowCreatorModal(true)}
          disabled={donating}
        >
          <Text style={styles.customDonationTitle}>Custom Donation</Text>
          <Text style={styles.customDonationSubtitle}>
            Choose specific creators to support
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.individualCreators}>
        <Text style={styles.creatorsTitle}>Support Individual Creators ($1 each)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {creators.map((creator) => (
            <TouchableOpacity
              key={creator.id}
              style={[
                styles.creatorCard,
                creator.isAdFree && styles.creatorCardAdFree
              ]}
              onPress={() => handleIndividualDonation(creator.id)}
              disabled={donating || creator.isAdFree}
            >
              <Text style={styles.creatorName}>{creator.name}</Text>
              <Text style={styles.creatorStatus}>
                {creator.isAdFree ? '✅ Ad-Free' : '$1 to support'}
              </Text>
              {donating && <ActivityIndicator size="small" color="#3154A5" />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <Modal
        visible={showCreatorModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Creators to Support</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowCreatorModal(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {creators.map((creator) => (
              <TouchableOpacity
                key={creator.id}
                style={[
                  styles.modalCreatorCard,
                  selectedCreators.includes(creator.id) && styles.modalCreatorCardSelected
                ]}
                onPress={() => toggleCreatorSelection(creator.id)}
              >
                <Text style={styles.modalCreatorName}>{creator.name}</Text>
                <Text style={styles.modalCreatorStatus}>
                  {creator.isAdFree ? '✅ Ad-Free' : '❌ Has Ads'}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.modalFooter}>
            <Text style={styles.selectedCount}>
              {selectedCreators.length} creators selected
            </Text>
            <TouchableOpacity
              style={[
                styles.donateButton,
                selectedCreators.length === 0 && styles.donateButtonDisabled
              ]}
              onPress={handleCustomDonation}
              disabled={donating || selectedCreators.length === 0}
            >
              <Text style={styles.donateButtonText}>
                Donate ${selectedCreators.length} ({selectedCreators.length} creators)
              </Text>
              {donating && <ActivityIndicator size="small" color="#fff" />}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 8,
    color: '#666',
  },
  adFreeContainer: {
    backgroundColor: '#E8F5E8',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  adFreeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 8,
  },
  adFreeText: {
    fontSize: 14,
    color: '#2E7D32',
    marginBottom: 12,
  },
  benefitsContainer: {
    backgroundColor: '#F1F8E9',
    borderRadius: 8,
    padding: 12,
  },
  benefitsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 4,
  },
  benefit: {
    fontSize: 12,
    color: '#2E7D32',
    marginBottom: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  donationOptions: {
    marginBottom: 20,
  },
  bulkDonationButton: {
    backgroundColor: '#3154A5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  bulkDonationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  bulkDonationSubtitle: {
    fontSize: 14,
    color: '#E3F2FD',
    marginBottom: 4,
  },
  bulkDonationDuration: {
    fontSize: 12,
    color: '#BBDEFB',
  },
  customDonationButton: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  customDonationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  customDonationSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  individualCreators: {
    marginBottom: 16,
  },
  creatorsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  creatorCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    minWidth: 120,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  creatorCardAdFree: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
  },
  creatorName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  creatorStatus: {
    fontSize: 12,
    color: '#666',
  },
  loadingIcon: {
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  modalCreatorCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  modalCreatorCardSelected: {
    backgroundColor: '#E3F2FD',
    borderColor: '#3154A5',
  },
  modalCreatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  modalCreatorStatus: {
    fontSize: 12,
    color: '#666',
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  selectedCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    textAlign: 'center',
  },
  donateButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  donateButtonDisabled: {
    backgroundColor: '#BDBDBD',
  },
  donateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginRight: 8,
  },
});

export default DonationAdFreePanel;
