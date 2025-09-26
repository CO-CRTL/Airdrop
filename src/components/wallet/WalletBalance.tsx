import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import TrueCOLogo from '../../../assets/BalanceDashboard/trueCOlogo.png';
import TrueCOLogoDark from '../../../assets/BalanceDashboard/trueCOlogo-dark.png';

interface WalletBalanceProps {
  coBalance: number;
  adaBalance: number;
  onRefresh: () => void;
  refreshing: boolean;
}

const WalletBalance: React.FC<WalletBalanceProps> = ({
  coBalance,
  adaBalance,
  onRefresh,
  refreshing,
}) => {
  const { theme } = useTheme();
  
  const formatBalance = (balance: number): string => {
    if (balance >= 1000000) {
      return (balance / 1000000).toFixed(2) + 'M';
    } else if (balance >= 1000) {
      return (balance / 1000).toFixed(2) + 'K';
    }
    return balance.toFixed(2);
  };

  // Theme-aware logo selection
  const getLogoSource = () => {
    if (theme === 'dark') {
      return TrueCOLogoDark;
    }
    return TrueCOLogo;
  };

  const styles = createStyles(theme);

  return (
    <View style={styles.balanceCard}>
      <View style={styles.balanceTextContainer}>
        <Text style={styles.balanceLabel}>Your CO Balance</Text>
        <View style={styles.balanceAmountContainer}>
          <Image 
            source={getLogoSource()}
            style={styles.balanceIcon}
            resizeMode="contain"
          />
          <Text style={styles.balanceAmount}>{formatBalance(coBalance)}</Text>
        </View>
      </View>
      
      <View style={styles.balanceActions}>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={onRefresh}
          disabled={refreshing}
        >
          <Ionicons 
            name="refresh" 
            size={20} 
            color={refreshing ? "#9CA3AF" : (theme === 'dark' ? "#60A5FA" : "#3154A5")} 
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (theme: 'bright' | 'dark') => StyleSheet.create({
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme === 'dark' ? '#1F2937' : '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme === 'dark' ? '#374151' : '#E5E7EB',
    marginBottom: 16,
  },
  balanceTextContainer: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 14,
    color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
    marginBottom: 8,
  },
  balanceAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceIcon: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme === 'dark' ? '#FFFFFF' : '#333333',
  },
  balanceActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: theme === 'dark' ? '#374151' : '#FFFFFF',
    borderWidth: 1,
    borderColor: theme === 'dark' ? '#4B5563' : '#E5E7EB',
  },
});

export default WalletBalance;
