import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type PortfolioFilterType = 'CO' | 'PY' | 'FUN';

interface PortfolioFilterProps {
  activeFilter: PortfolioFilterType;
  onFilterChange: (filter: PortfolioFilterType) => void;
}

const PortfolioFilter: React.FC<PortfolioFilterProps> = ({
  activeFilter,
  onFilterChange,
}) => {
  const filters: Array<{ type: PortfolioFilterType; label: string; icon: string; description: string }> = [
    {
      type: 'CO',
      label: 'CO',
      icon: 'wallet-outline',
      description: 'Cardano Native Assets'
    },
    {
      type: 'PY',
      label: 'PY',
      icon: 'gift-outline',
      description: 'Airdropped Tokens'
    },
    {
      type: 'FUN',
      label: 'FUN',
      icon: 'rocket-outline',
      description: 'snek.fun Tokens'
    }
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Portfolio Filter</Text>
      <View style={styles.filterRow}>
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter.type}
            style={[
              styles.filterButton,
              activeFilter === filter.type && styles.filterButtonActive
            ]}
            onPress={() => onFilterChange(filter.type)}
          >
            <Ionicons 
              name={filter.icon as any} 
              size={16} 
              color={activeFilter === filter.type ? '#fff' : '#6B7280'} 
            />
            <Text style={[
              styles.filterLabel,
              activeFilter === filter.type && styles.filterLabelActive
            ]}>
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.description}>
        {filters.find(f => f.type === activeFilter)?.description}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  filterButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterLabelActive: {
    color: '#fff',
  },
  description: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default PortfolioFilter;
