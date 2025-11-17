import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface ImmutableItem {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  status: 'online' | 'expired';
  timer: string;
  expiresAt?: Date;
}

const ImmutableSection: React.FC = () => {
  const { theme } = useTheme();
  const [items, setItems] = useState<ImmutableItem[]>([]);

  useEffect(() => {
    // Load immutable items (contracts, certificates, etc.)
    const loadItems = () => {
      // Mock data - replace with actual data loading
      const mockItems: ImmutableItem[] = [
        {
          id: '1',
          name: 'Smart Contract #1',
          icon: 'document-text',
          status: 'online',
          timer: '2d 14h',
          expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        },
        {
          id: '2',
          name: 'Certificate #1',
          icon: 'school',
          status: 'expired',
          timer: 'Expired',
        },
        {
          id: '3',
          name: 'License #1',
          icon: 'shield-checkmark',
          status: 'online',
          timer: '30d',
        },
        {
          id: '4',
          name: 'Auction #1',
          icon: 'gavel',
          status: 'online',
          timer: '5h',
        },
        {
          id: '5',
          name: 'Bartering #1',
          icon: 'swap-horizontal',
          status: 'expired',
          timer: 'Expired',
        },
        {
          id: '6',
          name: 'AI Task #1',
          icon: 'sparkles',
          status: 'online',
          timer: '1d 3h',
        },
      ];
      setItems(mockItems);
    };

    loadItems();
    // Update timers every minute
    const interval = setInterval(() => {
      loadItems();
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const formatTimer = (item: ImmutableItem): string => {
    if (item.status === 'expired') return 'Expired';
    if (item.expiresAt) {
      const now = new Date();
      const diff = item.expiresAt.getTime() - now.getTime();
      if (diff <= 0) return 'Expired';
      
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      if (days > 0) return `${days}d ${hours}h`;
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    }
    return item.timer;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        IMMUTIBLE
      </Text>
      <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
        Shows 2 (Online/Expired) x 6 icons and timers
      </Text>

      {/* Online Row */}
      <View style={styles.rowContainer}>
        <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Online</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
          <View style={styles.itemsContainer}>
            {items.filter(item => item.status === 'online').map((item) => (
              <View
                key={item.id}
                style={[
                  styles.itemCard,
                  { backgroundColor: theme.colors.background },
                ]}
              >
                <View
                  style={[
                    styles.statusIndicator,
                    { backgroundColor: '#10B981' },
                  ]}
                />
                <Ionicons
                  name={item.icon}
                  size={32}
                  color={theme.colors.primary}
                />
                <Text
                  style={[styles.itemName, { color: theme.colors.text }]}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>
                <Text style={[styles.timer, { color: '#10B981' }]}>
                  {formatTimer(item)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Expired Row */}
      <View style={styles.rowContainer}>
        <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Expired</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
          <View style={styles.itemsContainer}>
            {items.filter(item => item.status === 'expired').map((item) => (
              <View
                key={item.id}
                style={[
                  styles.itemCard,
                  { backgroundColor: theme.colors.background },
                  styles.expiredCard,
                ]}
              >
                <View
                  style={[
                    styles.statusIndicator,
                    { backgroundColor: '#EF4444' },
                  ]}
                />
                <Ionicons
                  name={item.icon}
                  size={32}
                  color={theme.colors.textSecondary}
                />
                <Text
                  style={[
                    styles.itemName,
                    { color: theme.colors.text },
                    styles.expiredText,
                  ]}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>
                <Text style={[styles.timer, { color: '#EF4444' }]}>
                  {formatTimer(item)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  rowContainer: {
    marginBottom: 16,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 16,
  },
  scrollView: {
    marginHorizontal: -16,
  },
  itemsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  itemCard: {
    width: 120,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  expiredCard: {
    opacity: 0.6,
    borderColor: '#EF4444',
  },
  statusIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  itemName: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  expiredText: {
    opacity: 0.7,
  },
  timer: {
    fontSize: 11,
    fontWeight: '600',
  },
});

export default ImmutableSection;

