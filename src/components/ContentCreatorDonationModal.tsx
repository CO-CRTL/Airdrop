import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import ContentCreatorDonationService, { ContentCreator, DonationStats } from '../services/ContentCreatorDonationService';

interface ContentCreatorDonationModalProps {
  visible: boolean;
  onClose: () => void;
  onDonationComplete?: (donationId: string) => void;
  donorId: string;
  donorName: string;
  selectedCreator?: ContentCreator;
}

const ContentCreatorDonationModal: React.FC<ContentCreatorDonationModalProps> = ({
  visible,
  onClose,
  onDonationComplete,
  donorId,
  donorName,
  selectedCreator
}) => {
  const { theme } = useTheme();
  const [creators, setCreators] = useState<ContentCreator[]>([]);
  const [selectedCreatorId, setSelectedCreatorId] = useState<string>('');
  const [donationAmount, setDonationAmount] = useState<string>('');
  const [donationMessage, setDonationMessage] = useState<string>('');
  const [isDnF, setIsDnF] = useState<boolean>(false);
  const [qualityRating, setQualityRating] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [donationStats, setDonationStats] = useState<DonationStats | null>(null);
  const [canDonate, setCanDonate] = useState<boolean>(true);
  const [donationLimitReason, setDonationLimitReason] = useState<string>('');

  const donationService = ContentCreatorDonationService.getInstance();

  useEffect(() => {
    if (visible) {
      loadData();
    }
  }, [visible]);

  useEffect(() => {
    if (selectedCreator) {
      setSelectedCreatorId(selectedCreator.id);
    }
  }, [selectedCreator]);

  const loadData = async () => {
    try {
      const [creatorsData, stats] = await Promise.all([
        donationService.getContentCreators(),
        donationService.getDonationStats(donorId)
      ]);
      
      setCreators(creatorsData);
      setDonationStats(stats);

      // Check if user can donate this month
      const limitCheck = await donationService.checkMonthlyDonationLimit(donorId);
      setCanDonate(limitCheck.allowed);
      setDonationLimitReason(limitCheck.reason || '');
    } catch (error) {
      console.error('Error loading donation data:', error);
      Alert.alert('Error', 'Failed to load donation data');
    }
  };

  const handleDonation = async () => {
    if (!selectedCreatorId) {
      Alert.alert('Error', 'Please select a content creator');
      return;
    }

    const amount = parseFloat(donationAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid donation amount');
      return;
    }

    if (!canDonate) {
      Alert.alert('Donation Limit Reached', donationLimitReason);
      return;
    }

    setIsProcessing(true);

    try {
      const result = await donationService.processDonation({
        donorId,
        donorName,
        creatorId: selectedCreatorId,
        amount,
        currency: 'ADA',
        message: donationMessage.trim() || undefined,
        isDnF,
        qualityRating: qualityRating > 0 ? qualityRating : undefined
      });

      if (result.success) {
        Alert.alert(
          'Donation Successful!',
          `Thank you for donating ${amount} ADA to ${creators.find(c => c.id === selectedCreatorId)?.name}!`,
          [
            {
              text: 'OK',
              onPress: () => {
                onDonationComplete?.(result.donationId!);
                handleClose();
              }
            }
          ]
        );
      } else {
        Alert.alert('Donation Failed', result.error || 'Something went wrong');
      }
    } catch (error) {
      console.error('Donation error:', error);
      Alert.alert('Error', 'Failed to process donation');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSelectedCreatorId('');
    setDonationAmount('');
    setDonationMessage('');
    setIsDnF(false);
    setQualityRating(0);
    onClose();
  };

  const renderCreatorSelector = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Select Content Creator
      </Text>
      <ScrollView style={styles.creatorList} showsVerticalScrollIndicator={false}>
        {creators.map((creator) => (
          <TouchableOpacity
            key={creator.id}
            style={[
              styles.creatorItem,
              {
                backgroundColor: selectedCreatorId === creator.id ? theme.colors.primary : theme.colors.surface,
                borderColor: selectedCreatorId === creator.id ? theme.colors.primary : theme.colors.border
              }
            ]}
            onPress={() => setSelectedCreatorId(creator.id)}
          >
            <View style={styles.creatorInfo}>
              <Text style={[
                styles.creatorName,
                { color: selectedCreatorId === creator.id ? theme.colors.background : theme.colors.text }
              ]}>
                {creator.name}
              </Text>
              <Text style={[
                styles.creatorStats,
                { color: selectedCreatorId === creator.id ? theme.colors.background : theme.colors.textSecondary }
              ]}>
                {creator.totalDonations.toFixed(2)} ADA • {creator.totalViewers} viewers
              </Text>
              <Text style={[
                styles.creatorQuality,
                { color: selectedCreatorId === creator.id ? theme.colors.background : theme.colors.primary }
              ]}>
                Quality: {creator.qualityScore.toFixed(1)}/5.0
              </Text>
            </View>
            {selectedCreatorId === creator.id && (
              <Ionicons name="checkmark-circle" size={24} color={theme.colors.background} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderDonationAmount = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Donation Amount (ADA)
      </Text>
      <TextInput
        style={[
          styles.amountInput,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={donationAmount}
        onChangeText={setDonationAmount}
        placeholder="Enter amount (0.1 - 1000)"
        placeholderTextColor={theme.colors.textSecondary}
        keyboardType="numeric"
        maxLength={10}
      />
      <View style={styles.quickAmounts}>
        {[1, 5, 10, 25, 50, 100].map((amount) => (
          <TouchableOpacity
            key={amount}
            style={[
              styles.quickAmountButton,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }
            ]}
            onPress={() => setDonationAmount(amount.toString())}
          >
            <Text style={[styles.quickAmountText, { color: theme.colors.text }]}>
              {amount}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderDonationMessage = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Message (Optional)
      </Text>
      <TextInput
        style={[
          styles.messageInput,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={donationMessage}
        onChangeText={setDonationMessage}
        placeholder="Leave a message for the creator..."
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        maxLength={200}
      />
    </View>
  );

  const renderDnFToggle = () => (
    <View style={styles.section}>
      <View style={styles.toggleRow}>
        <View style={styles.toggleInfo}>
          <Text style={[styles.toggleTitle, { color: theme.colors.text }]}>
            Donate & Follow (DnF)
          </Text>
          <Text style={[styles.toggleDescription, { color: theme.colors.textSecondary }]}>
            Automatically follow this creator after donating
          </Text>
        </View>
        <Switch
          value={isDnF}
          onValueChange={setIsDnF}
          trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
          thumbColor={isDnF ? theme.colors.background : theme.colors.textSecondary}
        />
      </View>
    </View>
  );

  const renderQualityRating = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Quality Rating (Optional)
      </Text>
      <View style={styles.ratingContainer}>
        {[1, 2, 3, 4, 5].map((rating) => (
          <TouchableOpacity
            key={rating}
            style={styles.ratingButton}
            onPress={() => setQualityRating(rating)}
          >
            <Ionicons
              name={rating <= qualityRating ? "star" : "star-outline"}
              size={32}
              color={rating <= qualityRating ? "#FFD700" : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        ))}
      </View>
      {qualityRating > 0 && (
        <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
          Rating: {qualityRating}/5 stars
        </Text>
      )}
    </View>
  );

  const renderDonationStats = () => {
    if (!donationStats) return null;

    return (
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Your Donation Stats
        </Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {donationStats.totalDonated.toFixed(2)}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Total Donated
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {donationStats.monthlyDonated.toFixed(2)}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              This Month
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {donationStats.totalDonations}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Total Donations
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderMonthlyLimitWarning = () => {
    if (canDonate) return null;

    return (
      <View style={[styles.warningContainer, { backgroundColor: theme.colors.error + '20' }]}>
        <Ionicons name="warning" size={24} color={theme.colors.error} />
        <Text style={[styles.warningText, { color: theme.colors.error }]}>
          {donationLimitReason}
        </Text>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Donate to Creator
          </Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {renderMonthlyLimitWarning()}
          {renderDonationStats()}
          {renderCreatorSelector()}
          {renderDonationAmount()}
          {renderDonationMessage()}
          {renderDnFToggle()}
          {renderQualityRating()}
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: theme.colors.border }]}>
          <TouchableOpacity
            style={[
              styles.donateButton,
              {
                backgroundColor: canDonate ? theme.colors.primary : theme.colors.textSecondary,
                opacity: canDonate ? 1 : 0.5
              }
            ]}
            onPress={handleDonation}
            disabled={!canDonate || isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color={theme.colors.background} />
            ) : (
              <>
                <Ionicons name="heart" size={20} color={theme.colors.background} />
                <Text style={[styles.donateButtonText, { color: theme.colors.background }]}>
                  Donate {donationAmount ? `${donationAmount} ADA` : ''}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  closeButton: {
    padding: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 34,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  creatorList: {
    maxHeight: 200,
  },
  creatorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  creatorInfo: {
    flex: 1,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  creatorStats: {
    fontSize: 14,
    marginBottom: 2,
  },
  creatorQuality: {
    fontSize: 12,
    fontWeight: '500',
  },
  amountInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    marginBottom: 10,
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickAmountButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: '500',
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleInfo: {
    flex: 1,
    marginRight: 15,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  toggleDescription: {
    fontSize: 14,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 10,
  },
  ratingButton: {
    padding: 5,
    marginHorizontal: 5,
  },
  ratingText: {
    textAlign: 'center',
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  warningText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
  donateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    gap: 10,
  },
  donateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ContentCreatorDonationModal;
