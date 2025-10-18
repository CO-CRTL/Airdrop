import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface KOTLHighlightsProps {
  coinSymbol: string;
  rank: number;
  category: 'ALL' | 'CO' | 'PY' | 'FUN';
  isKOTL: boolean;
  onPress?: () => void;
}

const KOTLHighlights: React.FC<KOTLHighlightsProps> = ({
  coinSymbol,
  rank,
  category,
  isKOTL,
  onPress,
}) => {
  const { theme } = useTheme();

  const getKOTLArt = () => {
    const artOptions = [
      '👑', '🏆', '⭐', '💎', '🔥', '⚡', '🌟', '💫'
    ];
    return artOptions[rank % artOptions.length];
  };

  const getCategoryIcon = () => {
    switch (category) {
      case 'ALL': return 'grid-outline';
      case 'CO': return 'diamond-outline';
      case 'PY': return 'trending-up-outline';
      case 'FUN': return 'game-controller-outline';
      default: return 'star-outline';
    }
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: isKOTL ? '#87CEEB' : theme.colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 8,
      borderWidth: isKOTL ? 2 : 1,
      borderColor: isKOTL ? '#4682B4' : theme.colors.border,
      shadowColor: isKOTL ? '#87CEEB' : theme.colors.shadow,
      shadowOffset: {
        width: 0,
        height: isKOTL ? 4 : 2,
      },
      shadowOpacity: isKOTL ? 0.3 : 0.1,
      shadowRadius: isKOTL ? 8 : 4,
      elevation: isKOTL ? 8 : 2,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    leftSection: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    rankBadge: {
      backgroundColor: isKOTL ? '#4682B4' : theme.colors.primary,
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginRight: 12,
    },
    rankText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    coinInfo: {
      flex: 1,
    },
    coinSymbol: {
      fontSize: 18,
      fontWeight: '700',
      color: isKOTL ? '#2F4F4F' : theme.colors.text,
      marginBottom: 2,
    },
    categoryInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    categoryIcon: {
      marginRight: 4,
    },
    categoryText: {
      fontSize: 12,
      color: isKOTL ? '#2F4F4F' : theme.colors.textSecondary,
      fontWeight: '500',
    },
    rightSection: {
      alignItems: 'center',
    },
    kotlArt: {
      fontSize: 24,
      marginBottom: 4,
    },
    kotlLabel: {
      fontSize: 10,
      fontWeight: '600',
      color: '#2F4F4F',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      fontSize: 14,
      fontWeight: '600',
      color: isKOTL ? '#2F4F4F' : theme.colors.text,
    },
    statLabel: {
      fontSize: 10,
      color: isKOTL ? '#2F4F4F' : theme.colors.textSecondary,
      marginTop: 2,
    },
    kotlGlow: {
      position: 'absolute',
      top: -2,
      left: -2,
      right: -2,
      bottom: -2,
      borderRadius: 14,
      backgroundColor: '#87CEEB',
      opacity: 0.2,
      zIndex: -1,
    },
  });

  if (!isKOTL) {
    return (
      <TouchableOpacity style={styles.container} onPress={onPress}>
        <View style={styles.header}>
          <View style={styles.leftSection}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>#{rank}</Text>
            </View>
            <View style={styles.coinInfo}>
              <Text style={styles.coinSymbol}>{coinSymbol}</Text>
              <View style={styles.categoryInfo}>
                <Ionicons
                  name={getCategoryIcon() as any}
                  size={12}
                  color={theme.colors.textSecondary}
                  style={styles.categoryIcon}
                />
                <Text style={styles.categoryText}>{category}</Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      {isKOTL && <View style={styles.kotlGlow} />}
      
      <View style={styles.header}>
        <View style={styles.leftSection}>
          <View style={styles.rankBadge}>
            <Text style={styles.rankText}>#{rank}</Text>
          </View>
          <View style={styles.coinInfo}>
            <Text style={styles.coinSymbol}>{coinSymbol}</Text>
            <View style={styles.categoryInfo}>
              <Ionicons
                name={getCategoryIcon() as any}
                size={12}
                color="#2F4F4F"
                style={styles.categoryIcon}
              />
              <Text style={styles.categoryText}>{category}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.rightSection}>
          <Text style={styles.kotlArt}>{getKOTLArt()}</Text>
          <Text style={styles.kotlLabel}>KOTL</Text>
        </View>
      </View>
      
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>🔥</Text>
          <Text style={styles.statLabel}>Hot</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>⚡</Text>
          <Text style={styles.statLabel}>Trending</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>💎</Text>
          <Text style={styles.statLabel}>Premium</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>👑</Text>
          <Text style={styles.statLabel}>King</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default KOTLHighlights;

