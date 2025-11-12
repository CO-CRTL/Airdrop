/**
 * MatchPredictionModal - Take the other side of a prediction
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import TMPredictionService, { TMPrediction } from '../../services/TMPredictionService';
import { Picker } from '@react-native-picker/picker';

interface MatchPredictionModalProps {
  visible: boolean;
  onClose: () => void;
  prediction: TMPrediction;
  userId: string;
  userAddress: string;
  onSuccess?: () => void;
}

const MatchPredictionModal: React.FC<MatchPredictionModalProps> = ({
  visible,
  onClose,
  prediction,
  userId,
  userAddress,
  onSuccess,
}) => {
  const { theme } = useTheme();
  const [side, setSide] = useState<'for' | 'against'>('against');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMatch = async () => {
    setIsSubmitting(true);
    try {
      const result = await TMPredictionService.matchPrediction({
        predictionId: prediction.id,
        matcherId: userId,
        matcherAddress: userAddress,
        side,
        stakeAmount: prediction.stakeAmount,
        stakeCurrency: prediction.stakeCurrency,
      });

      if (result.success) {
        onSuccess?.();
      }
    } catch (error) {
      console.error('Error matching prediction:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Match Prediction</Text>

          <View style={[styles.predictionCard, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.predictionTitle, { color: theme.colors.text }]}>
              {prediction.title}
            </Text>
            <Text style={[styles.predictionDescription, { color: theme.colors.textSecondary }]}>
              {prediction.description}
            </Text>
            <View style={styles.stakeInfo}>
              <Text style={[styles.stakeText, { color: theme.colors.text }]}>
                Stake: {prediction.stakeAmount} {prediction.stakeCurrency}
              </Text>
            </View>
          </View>

          <Text style={[styles.label, { color: theme.colors.text }]}>Take Side</Text>
          <View style={[styles.pickerContainer, { backgroundColor: theme.colors.background }]}>
            <Picker
              selectedValue={side}
              onValueChange={(value) => setSide(value)}
              style={{ color: theme.colors.text }}
            >
              <Picker.Item label="For (Agree)" value="for" />
              <Picker.Item label="Against (Disagree)" value="against" />
            </Picker>
          </View>

          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            You will stake {prediction.stakeAmount} {prediction.stakeCurrency} to take the {side} side.
            Winner takes all when prediction resolves.
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.submitButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleMatch}
              disabled={isSubmitting}
            >
              <Text style={styles.buttonText}>{isSubmitting ? 'Matching...' : 'Match'}</Text>
            </TouchableOpacity>
          </View>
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
    borderRadius: 12,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  predictionCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  predictionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  predictionDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  stakeInfo: {
    marginTop: 8,
  },
  stakeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 12,
    marginBottom: 20,
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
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

export default MatchPredictionModal;

