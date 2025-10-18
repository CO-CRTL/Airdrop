import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface ChildAccountLockedScreenProps {
  visible: boolean;
  onClose: () => void;
  onAddParentGuardian: () => void;
  screenName: string;
  timeRemaining?: string;
}

const ChildAccountLockedScreen: React.FC<ChildAccountLockedScreenProps> = ({
  visible,
  onClose,
  onAddParentGuardian,
  screenName,
  timeRemaining,
}) => {
  const { theme } = useTheme();

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '90%',
      maxWidth: 400,
      alignItems: 'center',
    },
    lockIcon: {
      marginBottom: 16,
    },
    title: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
      textAlign: 'center',
      marginBottom: 12,
    },
    subtitle: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginBottom: 20,
      lineHeight: 22,
    },
    screenName: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.primary,
      marginBottom: 16,
    },
    timeWarning: {
      backgroundColor: theme.colors.warning + '20',
      borderRadius: 8,
      padding: 12,
      marginBottom: 20,
      borderLeftWidth: 4,
      borderLeftColor: theme.colors.warning,
    },
    timeWarningText: {
      fontSize: 14,
      color: theme.colors.warning,
      textAlign: 'center',
    },
    button: {
      backgroundColor: theme.colors.primary,
      paddingVertical: 16,
      paddingHorizontal: 32,
      borderRadius: 12,
      marginBottom: 12,
      minWidth: 200,
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      textAlign: 'center',
    },
    closeButton: {
      paddingVertical: 12,
      paddingHorizontal: 24,
    },
    closeButtonText: {
      color: theme.colors.textSecondary,
      fontSize: 14,
    },
    featuresList: {
      marginTop: 16,
      alignSelf: 'stretch',
    },
    featureItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    featureIcon: {
      marginRight: 8,
    },
    featureText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Ionicons 
            name="lock-closed" 
            size={48} 
            color={theme.colors.primary} 
            style={styles.lockIcon}
          />
          
          <Text style={styles.title}>Screen Locked</Text>
          <Text style={styles.subtitle}>
            This screen requires parental/guardian verification
          </Text>
          
          <Text style={styles.screenName}>{screenName}</Text>
          
          {timeRemaining && (
            <View style={styles.timeWarning}>
              <Text style={styles.timeWarningText}>
                Add P&G to not get locked out after {timeRemaining}
              </Text>
            </View>
          )}
          
          <TouchableOpacity 
            style={styles.button}
            onPress={onAddParentGuardian}
          >
            <Text style={styles.buttonText}>Add Parent/Guardian</Text>
          </TouchableOpacity>
          
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Ionicons 
                name="checkmark-circle" 
                size={16} 
                color={theme.colors.success} 
                style={styles.featureIcon}
              />
              <Text style={styles.featureText}>Access to educational content</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons 
                name="checkmark-circle" 
                size={16} 
                color={theme.colors.success} 
                style={styles.featureIcon}
              />
              <Text style={styles.featureText}>Course lessons and homework</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons 
                name="checkmark-circle" 
                size={16} 
                color={theme.colors.success} 
                style={styles.featureIcon}
              />
              <Text style={styles.featureText}>Claude AI help (child context)</Text>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.closeButton}
            onPress={onClose}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ChildAccountLockedScreen;




