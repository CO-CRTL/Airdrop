/**
 * CreatePredictionModal - Create and list predictions
 * Predictions can be listed like NFTs (floor, auction, barter)
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import TMPredictionService from '../../services/TMPredictionService';
import { Picker } from '@react-native-picker/picker';

interface CreatePredictionModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
  userAddress: string;
  onSuccess?: (predictionId: string) => void;
}

const CreatePredictionModal: React.FC<CreatePredictionModalProps> = ({
  visible,
  onClose,
  userId,
  userAddress,
  onSuccess,
}) => {
  const { theme } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'bazaar' | 'raids' | 'platform_stats' | 'analytics' | 'custom'>('platform_stats');
  const [predictionType, setPredictionType] = useState<'numeric' | 'boolean' | 'range' | 'categorical'>('numeric');
  const [targetMetric, setTargetMetric] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [stakeAmount, setStakeAmount] = useState('');
  const [stakeCurrency, setStakeCurrency] = useState('ADA');
  const [terms, setTerms] = useState('');
  
  // Listing options
  const [isListed, setIsListed] = useState(false);
  const [listingType, setListingType] = useState<'none' | 'floor' | 'auction' | 'barter'>('none');
  const [listingPrice, setListingPrice] = useState('');
  const [listingCurrency, setListingCurrency] = useState('ADA');
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!title || !targetMetric || !targetValue || !targetDate || !stakeAmount) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Parse target value based on type
      let parsedValue: any = targetValue;
      if (predictionType === 'numeric') {
        parsedValue = parseFloat(targetValue);
      } else if (predictionType === 'range') {
        parsedValue = targetValue.split(',').map(v => parseFloat(v.trim()));
      } else if (predictionType === 'boolean') {
        parsedValue = targetValue === 'true';
      }

      const result = await TMPredictionService.createPrediction({
        creatorId: userId,
        creatorAddress: userAddress,
        title,
        description,
        category,
        predictionType,
        targetMetric,
        targetValue: parsedValue,
        targetDate: new Date(targetDate).toISOString(),
        stakeAmount: parseFloat(stakeAmount),
        stakeCurrency,
        terms,
        listingType: isListed ? listingType : 'none',
        listingPrice: isListed && listingPrice ? parseFloat(listingPrice) : undefined,
        listingCurrency: isListed ? listingCurrency : undefined,
      });

      if (result.success && result.predictionId) {
        onSuccess?.(result.predictionId);
        onClose();
        // Reset form
        setTitle('');
        setDescription('');
        setTargetMetric('');
        setTargetValue('');
        setStakeAmount('');
      }
    } catch (error) {
      console.error('Error creating prediction:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <ScrollView>
            <Text style={[styles.title, { color: theme.colors.text }]}>Create Prediction</Text>

            <Text style={[styles.label, { color: theme.colors.text }]}>Title</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Bazaar volume will exceed 100k ADA"
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe your prediction..."
              multiline
              numberOfLines={3}
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>Category</Text>
            <View style={[styles.pickerContainer, { backgroundColor: theme.colors.background }]}>
              <Picker
                selectedValue={category}
                onValueChange={(value) => setCategory(value)}
                style={{ color: theme.colors.text }}
              >
                <Picker.Item label="Bazaar" value="bazaar" />
                <Picker.Item label="Raids" value="raids" />
                <Picker.Item label="Platform Stats" value="platform_stats" />
                <Picker.Item label="Analytics" value="analytics" />
                <Picker.Item label="Custom" value="custom" />
              </Picker>
            </View>

            <Text style={[styles.label, { color: theme.colors.text }]}>Prediction Type</Text>
            <View style={[styles.pickerContainer, { backgroundColor: theme.colors.background }]}>
              <Picker
                selectedValue={predictionType}
                onValueChange={(value) => setPredictionType(value)}
                style={{ color: theme.colors.text }}
              >
                <Picker.Item label="Numeric" value="numeric" />
                <Picker.Item label="Boolean" value="boolean" />
                <Picker.Item label="Range" value="range" />
                <Picker.Item label="Categorical" value="categorical" />
              </Picker>
            </View>

            <Text style={[styles.label, { color: theme.colors.text }]}>Target Metric</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={targetMetric}
              onChangeText={setTargetMetric}
              placeholder="e.g., bazaar_volume_24h"
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>Target Value</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={targetValue}
              onChangeText={setTargetValue}
              placeholder={predictionType === 'range' ? 'e.g., 100, 200' : 'e.g., 100000'}
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>Target Date</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="YYYY-MM-DD"
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>Stake Amount</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.flex1, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={stakeAmount}
                onChangeText={setStakeAmount}
                placeholder="100"
                keyboardType="numeric"
              />
              <View style={[styles.pickerContainer, styles.currencyPicker, { backgroundColor: theme.colors.background }]}>
                <Picker
                  selectedValue={stakeCurrency}
                  onValueChange={setStakeCurrency}
                  style={{ color: theme.colors.text }}
                >
                  <Picker.Item label="ADA" value="ADA" />
                  <Picker.Item label="ERG" value="ERG" />
                </Picker>
              </View>
            </View>

            <Text style={[styles.label, { color: theme.colors.text }]}>Terms</Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={terms}
              onChangeText={setTerms}
              placeholder="Custom terms for matching..."
              multiline
              numberOfLines={2}
            />

            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: theme.colors.text }]}>List in Bazaar</Text>
              <Switch value={isListed} onValueChange={setIsListed} />
            </View>

            {isListed && (
              <>
                <Text style={[styles.label, { color: theme.colors.text }]}>Listing Type</Text>
                <View style={[styles.pickerContainer, { backgroundColor: theme.colors.background }]}>
                  <Picker
                    selectedValue={listingType}
                    onValueChange={(value) => setListingType(value)}
                    style={{ color: theme.colors.text }}
                  >
                    <Picker.Item label="Floor Price" value="floor" />
                    <Picker.Item label="Auction" value="auction" />
                    <Picker.Item label="Barter" value="barter" />
                  </Picker>
                </View>

                <Text style={[styles.label, { color: theme.colors.text }]}>Listing Price</Text>
                <View style={styles.row}>
                  <TextInput
                    style={[styles.input, styles.flex1, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                    value={listingPrice}
                    onChangeText={setListingPrice}
                    placeholder="50"
                    keyboardType="numeric"
                  />
                  <View style={[styles.pickerContainer, styles.currencyPicker, { backgroundColor: theme.colors.background }]}>
                    <Picker
                      selectedValue={listingCurrency}
                      onValueChange={setListingCurrency}
                      style={{ color: theme.colors.text }}
                    >
                      <Picker.Item label="ADA" value="ADA" />
                      <Picker.Item label="ERG" value="ERG" />
                    </Picker>
                  </View>
                </View>
              </>
            )}

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton, { backgroundColor: theme.colors.error }]}
                onPress={onClose}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.submitButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleCreate}
                disabled={isSubmitting}
              >
                <Text style={styles.buttonText}>{isSubmitting ? 'Creating...' : 'Create'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '90%',
    borderRadius: 12,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
  currencyPicker: {
    width: 100,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  button: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {},
  submitButton: {},
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CreatePredictionModal;

