import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BadgesService, { Badge } from '../../services/BadgesService';
import MedalBadge from './MedalBadge';
import { useAuth } from '../../context/UnifiedAuthContext';
import { useTheme } from '../../context/ThemeContext';
import OAuthWalletService from '../../services/OAuthWalletService';

interface BadgeStripProps {
  maxVisible?: number; // defaults to 7
  onOpenManager?: () => void; // open badge manager/equip UI
  onBadgePress?: (badge: Badge) => void; // show metadata modal
  overflowImageUri?: string; // optional Ikigai-style image for "+N"
}

const BadgeStrip: React.FC<BadgeStripProps> = ({ maxVisible = 7, onOpenManager, onBadgePress, overflowImageUri }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [visible, setVisible] = React.useState<Badge[]>([]);
  const [overflowCount, setOverflowCount] = React.useState(0);
  const [adaBalance, setAdaBalance] = React.useState<number>(0);

  const refresh = React.useCallback(() => {
    const svc = BadgesService.getInstance();
    const res = svc.getVisibleAndOverflow(maxVisible);
    setVisible(res.visible);
    setOverflowCount(res.overflow.length);
  }, [maxVisible]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  // Load ADA balance for badge color
  React.useEffect(() => {
    const loadAdaBalance = async () => {
      if (user?.userId) {
        try {
          const walletService = OAuthWalletService.getInstance();
          const wallet = await walletService.getOAuthWallet(user.userId);
          setAdaBalance(wallet.adaBalance || 0);
        } catch (error) {
          console.error('Error loading ADA balance for badge color:', error);
          setAdaBalance(0);
        }
      }
    };
    loadAdaBalance();
    // Refresh balance periodically
    const interval = setInterval(loadAdaBalance, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [user?.userId]);

  /**
   * Get badge color tier based on ADA balance
   */
  const getBadgeColorTier = (ada: number): { color: string; isOutline: boolean; iconColor: string } => {
    if (ada < 1) {
      // Outline - ADA 0-1 (no fill, stroke only)
      return {
        color: 'transparent',
        isOutline: true,
        iconColor: theme.colors.text
      };
    } else if (ada < 10) {
      // Purple - ADA 1-10
      return {
        color: '#9333EA',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 100) {
      // Indigo - ADA 10-100
      return {
        color: '#4F46E5',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 1000) {
      // Blue (Cardano blue) - ADA 100-1000
      return {
        color: '#0047FF',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 10000) {
      // Green - ADA 1,000-10,000
      return {
        color: '#10B981',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 100000) {
      // Yellow - ADA 10,000-100,000
      return {
        color: '#F59E0B',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 1000000) {
      // Orange - ADA 100,000-1,000,000
      return {
        color: '#F97316',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 10000000) {
      // Red - ADA 1,000,000-10,000,000
      return {
        color: '#EF4444',
        isOutline: false,
        iconColor: '#FFFFFF'
      };
    } else if (ada < 100000000) {
      // Gold - ADA 10,000,000-100,000,000
      return {
        color: '#FFD700',
        isOutline: false,
        iconColor: '#000000'
      };
    } else {
      // Diamond - ADA 100,000,000-1,000,000,000
      return {
        color: '#87CEEB',
        isOutline: false,
        iconColor: '#000000'
      };
    }
  };

  const renderBadgeIcon = (badge: Badge, iconColor: string) => {
    // Special rendering for medal badges
    if (badge.kind === 'medal') {
      return <MedalBadge badge={badge} size={22} />;
    }
    
    // If icon string looks like a URL, render Image; otherwise render Ionicons name
    const isUrl = /^https?:\/\//i.test(badge.icon);
    if (isUrl) {
      return <Image source={{ uri: badge.icon }} style={styles.imgIcon} />;
    }
    return <Ionicons name={badge.icon as any} size={14} color={iconColor} />;
  };

  const colorTier = getBadgeColorTier(adaBalance);

  return (
    <View style={styles.row}>
      {visible.map(b => (
        <TouchableOpacity
          key={b.id}
          style={[
            styles.badge,
            {
              backgroundColor: colorTier.color,
              borderWidth: colorTier.isOutline ? 2 : 0,
              borderColor: colorTier.isOutline ? theme.colors.text : 'transparent',
            }
          ]}
          onPress={() => onBadgePress && onBadgePress(b)}
          activeOpacity={0.7}
        >
          {renderBadgeIcon(b, colorTier.iconColor)}
        </TouchableOpacity>
      ))}
      {overflowCount > 0 && (
        <TouchableOpacity 
          style={[
            styles.badge, 
            styles.overflow,
            colorTier.isOutline && {
              borderWidth: 2,
              borderColor: theme.colors.text,
            }
          ]} 
          onPress={onOpenManager}
        >
          {overflowImageUri ? (
            <View style={styles.overflowWrap}>
              <Image source={{ uri: overflowImageUri }} style={styles.overflowImg} />
              <View style={styles.plusOverlay}><Text style={styles.plusText}>+{overflowCount}</Text></View>
            </View>
          ) : (
            <Text style={styles.overflowText}>+{overflowCount}</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  imgIcon: { width: 14, height: 14, borderRadius: 2 },
  overflow: { backgroundColor: '#E5E7EB' },
  overflowText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  overflowWrap: { position: 'relative', width: 22, height: 22, borderRadius: 11, overflow: 'hidden' },
  overflowImg: { width: 22, height: 22 },
  plusOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  plusText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 4 },
});

export default BadgeStrip;


