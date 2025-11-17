import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

type TransactionType = 'bartering' | 'ai-tasks' | 'certificates' | 'auctions' | 'licenses' | 'all';

interface SmartContract {
  id: string;
  type: TransactionType;
  title: string;
  description: string;
  signedAt: Date;
  status: 'signed' | 'pending' | 'expired';
  icon: keyof typeof Ionicons.glyphMap;
}

const SmartContractsSection: React.FC = () => {
  const { theme } = useTheme();
  const [selectedFilter, setSelectedFilter] = useState<TransactionType>('all');
  const [contracts, setContracts] = useState<SmartContract[]>([]);

  const transactionTypes: { id: TransactionType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: 'all', label: 'All', icon: 'list' },
    { id: 'bartering', label: 'Bartering', icon: 'swap-horizontal' },
    { id: 'ai-tasks', label: 'AI Tasks', icon: 'sparkles' },
    { id: 'certificates', label: 'Certificates', icon: 'school' },
    { id: 'auctions', label: 'Auctions', icon: 'gavel' },
    { id: 'licenses', label: 'Licenses', icon: 'shield-checkmark' },
  ];

  useEffect(() => {
    // Load smart contracts - replace with actual data loading
    const loadContracts = () => {
      const mockContracts: SmartContract[] = [
        {
          id: '1',
          type: 'bartering',
          title: 'Bartering Contract #1',
          description: 'Exchange of services agreement',
          signedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          status: 'signed',
          icon: 'swap-horizontal',
        },
        {
          id: '2',
          type: 'ai-tasks',
          title: 'AI Task Contract #1',
          description: 'Machine learning model training',
          signedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          status: 'signed',
          icon: 'sparkles',
        },
        {
          id: '3',
          type: 'certificates',
          title: 'Certificate #1',
          description: 'Completion certificate',
          signedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          status: 'signed',
          icon: 'school',
        },
        {
          id: '4',
          type: 'auctions',
          title: 'Auction Contract #1',
          description: 'NFT auction agreement',
          signedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          status: 'signed',
          icon: 'gavel',
        },
        {
          id: '5',
          type: 'licenses',
          title: 'License #1',
          description: 'Software usage license',
          signedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          status: 'signed',
          icon: 'shield-checkmark',
        },
      ];
      setContracts(mockContracts);
    };

    loadContracts();
  }, []);

  const filteredContracts = contracts.filter(
    (contract) => selectedFilter === 'all' || contract.type === selectedFilter
  );

  const formatDate = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    return `${Math.floor(days / 30)} months ago`;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        SMART CONTRACTS (Signed)
      </Text>
      <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
        Filtered by transaction type: Bartering, AI tasks, Certificates, Auctions, Licenses
      </Text>

      {/* Filter Buttons */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {transactionTypes.map((type) => (
          <TouchableOpacity
            key={type.id}
            style={[
              styles.filterButton,
              {
                backgroundColor:
                  selectedFilter === type.id ? theme.colors.primary : theme.colors.background,
              },
            ]}
            onPress={() => setSelectedFilter(type.id)}
          >
            <Ionicons
              name={type.icon}
              size={16}
              color={selectedFilter === type.id ? '#fff' : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.filterText,
                {
                  color: selectedFilter === type.id ? '#fff' : theme.colors.textSecondary,
                },
              ]}
            >
              {type.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Contracts List */}
      <View style={styles.contractsContainer}>
        {filteredContracts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No signed contracts found
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredContracts}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.contractCard, { backgroundColor: theme.colors.background }]}
              >
                <View style={styles.contractHeader}>
                  <Ionicons
                    name={item.icon}
                    size={24}
                    color={theme.colors.primary}
                  />
                  <View style={styles.contractInfo}>
                    <Text style={[styles.contractTitle, { color: theme.colors.text }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.contractDescription, { color: theme.colors.textSecondary }]}>
                      {item.description}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: item.status === 'signed' ? '#10B981' : '#F59E0B' }
                  ]}>
                    <Text style={styles.statusText}>
                      {item.status === 'signed' ? 'Signed' : item.status}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.contractDate, { color: theme.colors.textSecondary }]}>
                  Signed {formatDate(item.signedAt)}
                </Text>
              </TouchableOpacity>
            )}
            scrollEnabled={false}
          />
        )}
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
  filterContainer: {
    marginBottom: 16,
  },
  filterContent: {
    gap: 8,
    paddingRight: 16,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  contractsContainer: {
    maxHeight: 400,
  },
  contractCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  contractHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  contractInfo: {
    flex: 1,
  },
  contractTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  contractDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  contractDate: {
    fontSize: 12,
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
  },
});

export default SmartContractsSection;


