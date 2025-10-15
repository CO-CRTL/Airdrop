import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AITokenService from '../services/AITokenService';

interface AITokenDisplayProps {
  showDetails?: boolean;
  onClaimPress?: () => void;
  onPurchasePress?: () => void;
}

const AITokenDisplay: React.FC<AITokenDisplayProps> = ({
  showDetails = false,
  onClaimPress,
  onPurchasePress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [balance, setBalance] = useState({
    unclaimedAi: 0,
    claimedAi: 0,
    totalAi: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);

  useEffect(() => {
    if (user?.userId) {
      loadBalance();
    }
  }, [user?.userId]);

  const loadBalance = async () => {
    try {
      setIsLoading(true);
      const aiTokenService = AITokenService.getInstance();
      const balanceData = await aiTokenService.getAITokenBalanceSummary(user!.userId);
      setBalance(balanceData);
    } catch (error) {
      console.error('Error loading AI token balance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClaim = async () => {
    try {
      const aiTokenService = AITokenService.getInstance();
      const result = await aiTokenService.claimAi(user!.userId);
      
      if (result.success) {
        Alert.alert('Success', `Claimed ${result.claimedAmount} AI tokens!`);
        await loadBalance();
        onClaimPress?.();
      } else {
        Alert.alert('Error', 'No AI tokens to claim');
      }
    } catch (error) {
      console.error('Error claiming AI tokens:', error);
      Alert.alert('Error', 'Failed to claim AI tokens');
    }
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    title: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
    },
    infoButton: {
      padding: 4,
    },
    balanceContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    balanceLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginRight: 8,
    },
    balanceValue: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    balanceSubtext: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginLeft: 4,
    },
    eyeletButton: {
      padding: 4,
      marginLeft: 8,
    },
    detailsContainer: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    detailLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    detailValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    actionButtons: {
      flexDirection: 'row',
      marginTop: 16,
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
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
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading AI tokens...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>AI Tokens</Text>
        {showDetails && (
          <TouchableOpacity style={styles.infoButton}>
            <Ionicons name="information-circle-outline" size={20} color={theme.colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.balanceContainer}>
        <Text style={styles.balanceLabel}>Total AI:</Text>
        <Text style={styles.balanceValue}>
          {isBalanceHidden ? '****.****' : balance.totalAi.toFixed(2)}
        </Text>
        <Text style={styles.balanceSubtext}>AI</Text>
        <TouchableOpacity
          onPress={() => setIsBalanceHidden(!isBalanceHidden)}
          style={styles.eyeletButton}
        >
          <Ionicons
            name={isBalanceHidden ? 'eye-off' : 'eye'}
            size={20}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {showDetails && (
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Unclaimed:</Text>
            <Text style={styles.detailValue}>
              {isBalanceHidden ? '****.****' : balance.unclaimedAi.toFixed(2)} AI
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Claimed:</Text>
            <Text style={styles.detailValue}>
              {isBalanceHidden ? '****.****' : balance.claimedAi.toFixed(2)} AI
            </Text>
          </View>
        </View>
      )}

      {(balance.unclaimedAi > 0 || balance.claimedAi > 0) && (
        <View style={styles.actionButtons}>
          {balance.unclaimedAi > 0 && (
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={handleClaim}
            >
              <Text style={styles.buttonText}>Claim AI</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={onPurchasePress}
          >
            <Text style={styles.buttonText}>Buy AI</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default AITokenDisplay;

