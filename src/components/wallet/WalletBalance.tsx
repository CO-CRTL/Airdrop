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
  coBalance?: number;
  ergBalance?: number;
  adaBalance?: number;
  ergAdaBalance?: number; // ERG equivalent
  onRefresh: () => void;
  refreshing: boolean;
}

const WalletBalance: React.FC<WalletBalanceProps> = ({
  coBalance = 0,
  ergBalance = 0,
  adaBalance = 0,
  ergAdaBalance = 0,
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

  const adaTotal = coBalance + adaBalance;
  const ergTotal = ergBalance + ergAdaBalance;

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
        
        {/* Split Display */}
        <View style={styles.dualChainContainer}>
          {/* ADA CO */}
          <View style={styles.chainBalance}>
            <View style={[styles.chainIndicator, { backgroundColor: '#0047FF' }]}>
              <Text style={styles.chainLabel}>ADA</Text>
            </View>
            <View style={styles.balanceAmountContainer}>
              <Image 
                source={getLogoSource()}
                style={styles.balanceIcon}
                resizeMode="contain"
              />
              <Text style={styles.balanceAmount}>{formatBalance(adaTotal)}</Text>
            </View>
          </View>
          
          {/* ERG CO */}
          <View style={styles.chainBalance}>
            <View style={[styles.chainIndicator, { backgroundColor: '#FF6B35' }]}>
              <Text style={styles.chainLabel}>ERG</Text>
            </View>
            <View style={styles.balanceAmountContainer}>
              <Image 
                source={getLogoSource()}
                style={styles.balanceIcon}
                resizeMode="contain"
              />
              <Text style={styles.balanceAmount}>{formatBalance(ergTotal)}</Text>
            </View>
          </View>
        </View>

        {/* Total */}
        <Text style={styles.totalBalance}>
          Total: {formatBalance(adaTotal + ergTotal)} CO
        </Text>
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
  dualChainContainer: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 12,
  },
  chainBalance: {
    flex: 1,
  },
  chainIndicator: {
    width: 40,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 4,
    marginBottom: 4,
    alignItems: 'center',
  },
  chainLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  totalBalance: {
    fontSize: 12,
    color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '600',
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
