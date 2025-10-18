import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import ProModeService, { ProModeStatus, ProModeFeature } from '../services/ProModeService';

interface ProModeModalProps {
  visible: boolean;
  onClose: () => void;
}

const ProModeModal: React.FC<ProModeModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [proStatus, setProStatus] = useState<ProModeStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (visible && user?.userId) {
      loadProStatus();
    }
  }, [visible, user?.userId]);

  const loadProStatus = async () => {
    try {
      setIsLoading(true);
      const proModeService = ProModeService.getInstance();
      const status = await proModeService.checkProModeStatus(user!.userId);
      setProStatus(status);
    } catch (error) {
      console.error('Error loading Pro mode status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getFeatureIcon = (iconName: string) => {
    const iconMap: { [key: string]: string } = {
      analytics: 'analytics',
      headset: 'headset',
      trending_up: 'trending-up',
      school: 'school',
      people: 'people',
      color_palette: 'color-palette',
      code: 'code',
      rocket: 'rocket',
    };
    return iconMap[iconName] || 'star';
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      analytics: '#3B82F6',
      trading: '#10B981',
      education: '#8B5CF6',
      social: '#F59E0B',
      premium: '#EF4444',
    };
    return colors[category] || theme.colors.primary;
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    statusCard: {
      backgroundColor: proStatus?.isPro ? '#10B981' : theme.colors.background,
      borderRadius: 12,
      padding: 20,
      marginBottom: 20,
      alignItems: 'center',
    },
    statusIcon: {
      marginBottom: 12,
    },
    statusTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: proStatus?.isPro ? '#FFFFFF' : theme.colors.text,
      marginBottom: 8,
    },
    statusDescription: {
      fontSize: 14,
      color: proStatus?.isPro ? '#FFFFFF' : theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    progressSection: {
      marginBottom: 24,
    },
    progressTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    progressBar: {
      height: 8,
      backgroundColor: theme.colors.background,
      borderRadius: 4,
      overflow: 'hidden',
      marginBottom: 8,
    },
    progressFill: {
      height: '100%',
      backgroundColor: theme.colors.primary,
      borderRadius: 4,
    },
    progressText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    featuresSection: {
      marginBottom: 20,
    },
    featuresTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 16,
    },
    featureGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    featureCard: {
      width: '48%',
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    featureHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    featureIcon: {
      marginRight: 8,
    },
    featureName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      flex: 1,
    },
    featureDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      lineHeight: 16,
    },
    unlockedBadge: {
      backgroundColor: '#10B981',
      borderRadius: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
      marginLeft: 8,
    },
    unlockedText: {
      fontSize: 10,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    lockedBadge: {
      backgroundColor: theme.colors.textSecondary,
      borderRadius: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
      marginLeft: 8,
    },
    lockedText: {
      fontSize: 10,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading Pro mode status...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  if (!proStatus) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Pro Mode</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.statusCard}>
              <Ionicons
                name={proStatus.isPro ? 'checkmark-circle' : 'lock-closed'}
                size={48}
                color={proStatus.isPro ? '#FFFFFF' : theme.colors.textSecondary}
                style={styles.statusIcon}
              />
              <Text style={styles.statusTitle}>
                {proStatus.isPro ? 'Pro Mode Active' : 'Pro Mode Locked'}
              </Text>
              <Text style={styles.statusDescription}>
                {proStatus.isPro
                  ? 'You have access to all Pro features!'
                  : `Reach Education Rank ${proStatus.requiredRank} to unlock Pro mode`}
              </Text>
            </View>

            {!proStatus.isPro && (
              <View style={styles.progressSection}>
                <Text style={styles.progressTitle}>Progress to Pro Mode</Text>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${(proStatus.educationRank / proStatus.requiredRank) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  Rank {proStatus.educationRank} / {proStatus.requiredRank}
                </Text>
              </View>
            )}

            <View style={styles.featuresSection}>
              <Text style={styles.featuresTitle}>Pro Features</Text>
              <View style={styles.featureGrid}>
                {proStatus.features.map((feature) => (
                  <View key={feature.id} style={styles.featureCard}>
                    <View style={styles.featureHeader}>
                      <Ionicons
                        name={getFeatureIcon(feature.icon) as any}
                        size={20}
                        color={getCategoryColor(feature.category)}
                        style={styles.featureIcon}
                      />
                      <Text style={styles.featureName}>{feature.name}</Text>
                      <View
                        style={
                          feature.isUnlocked ? styles.unlockedBadge : styles.lockedBadge
                        }
                      >
                        <Text
                          style={
                            feature.isUnlocked ? styles.unlockedText : styles.lockedText
                          }
                        >
                          {feature.isUnlocked ? 'UNLOCKED' : 'LOCKED'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.featureDescription}>
                      {feature.description}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Close</Text>
            </TouchableOpacity>
            {!proStatus.isPro && (
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={() => {
                  onClose();
                  // Navigate to education screen
                }}
              >
                <Text style={styles.buttonText}>Start Learning</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ProModeModal;

