import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import IRLTicketCard from './IRLTicketCard';
import type { OCommerceProduct } from '../../services/OCommerceService';

interface TicketListProps {
  tickets: OCommerceProduct[];
  onPressTicket: (ticket: OCommerceProduct) => void;
  onToggleFavorite?: (ticketId: string) => void;
  favorites?: Set<string>;
  loading?: boolean;
  onRefresh?: () => void;
}

type FilterType = 'all' | 'irl_tickets' | 'nft_tickets';
type SortType = 'date' | 'price_low' | 'price_high' | 'popularity';

const TicketList: React.FC<TicketListProps> = ({
  tickets,
  onPressTicket,
  onToggleFavorite,
  favorites = new Set(),
  loading = false,
  onRefresh
}) => {
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('date');
  const [showFilters, setShowFilters] = useState(false);

  const filteredTickets = tickets.filter(ticket => {
    if (filter === 'all') return true;
    if (filter === 'irl_tickets') return ticket.productType === 'irl_ticket';
    if (filter === 'nft_tickets') return ticket.productType === 'nft';
    return true;
  });

  const sortedTickets = [...filteredTickets].sort((a, b) => {
    switch (sortBy) {
      case 'date':
        if (a.ticketDetails && b.ticketDetails) {
          return new Date(a.ticketDetails.eventDate).getTime() - new Date(b.ticketDetails.eventDate).getTime();
        }
        return 0;
      case 'price_low':
        return a.price - b.price;
      case 'price_high':
        return b.price - a.price;
      case 'popularity':
        return b.salesCount - a.salesCount;
      default:
        return 0;
    }
  });

  const renderTicket = ({ item }: { item: OCommerceProduct }) => {
    if (item.productType === 'irl_ticket') {
      return (
        <IRLTicketCard
          ticket={item}
          onPress={onPressTicket}
          onFavorite={onToggleFavorite}
          isFavorite={favorites.has(item.id)}
        />
      );
    }
    
    // For NFT tickets, you could create a separate NFTTicketCard component
    // For now, we'll use a placeholder
    return (
      <View style={styles.nftPlaceholder}>
        <Text style={styles.nftPlaceholderText}>NFT Ticket Component</Text>
        <Text style={styles.nftPlaceholderSubtext}>{item.title}</Text>
      </View>
    );
  };

  const getFilterCount = (filterType: FilterType) => {
    switch (filterType) {
      case 'all':
        return tickets.length;
      case 'irl_tickets':
        return tickets.filter(t => t.productType === 'irl_ticket').length;
      case 'nft_tickets':
        return tickets.filter(t => t.productType === 'nft').length;
      default:
        return 0;
    }
  };

  const getSortLabel = (sortType: SortType) => {
    switch (sortType) {
      case 'date':
        return 'Date';
      case 'price_low':
        return 'Price: Low to High';
      case 'price_high':
        return 'Price: High to Low';
      case 'popularity':
        return 'Popularity';
      default:
        return 'Date';
    }
  };

  return (
    <View style={styles.container}>
      {/* Filter and Sort Controls */}
      <View style={styles.controlsContainer}>
        {/* Filter Tabs */}
        <View style={styles.filterTabs}>
          {(['all', 'irl_tickets', 'nft_tickets'] as FilterType[]).map((filterType) => (
            <TouchableOpacity
              key={filterType}
              style={[
                styles.filterTab,
                filter === filterType && styles.filterTabActive
              ]}
              onPress={() => setFilter(filterType)}
            >
              <Text style={[
                styles.filterTabText,
                filter === filterType && styles.filterTabTextActive
              ]}>
                {filterType === 'all' ? 'All' : 
                 filterType === 'irl_tickets' ? 'IRL Tickets' : 'NFT Tickets'}
              </Text>
              <View style={[
                styles.filterCount,
                filter === filterType && styles.filterCountActive
              ]}>
                <Text style={[
                  styles.filterCountText,
                  filter === filterType && styles.filterCountTextActive
                ]}>
                  {getFilterCount(filterType)}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sort and Filter Button */}
        <View style={styles.sortContainer}>
          <TouchableOpacity
            style={styles.sortButton}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Ionicons name="funnel-outline" size={16} color="#6B7280" />
            <Text style={styles.sortButtonText}>{getSortLabel(sortBy)}</Text>
            <Ionicons 
              name={showFilters ? "chevron-up" : "chevron-down"} 
              size={16} 
              color="#6B7280" 
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Sort Options Dropdown */}
      {showFilters && (
        <View style={styles.sortDropdown}>
          {(['date', 'price_low', 'price_high', 'popularity'] as SortType[]).map((sortType) => (
            <TouchableOpacity
              key={sortType}
              style={[
                styles.sortOption,
                sortBy === sortType && styles.sortOptionActive
              ]}
              onPress={() => {
                setSortBy(sortType);
                setShowFilters(false);
              }}
            >
              <Text style={[
                styles.sortOptionText,
                sortBy === sortType && styles.sortOptionTextActive
              ]}>
                {getSortLabel(sortType)}
              </Text>
              {sortBy === sortType && (
                <Ionicons name="checkmark" size={16} color="#3154A5" />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Tickets List */}
      <FlatList
        data={sortedTickets}
        renderItem={renderTicket}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        refreshing={loading}
        onRefresh={onRefresh}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="ticket-outline" size={48} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No tickets found</Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'all' 
                ? 'No tickets available at the moment'
                : filter === 'irl_tickets'
                ? 'No IRL tickets available'
                : 'No NFT tickets available'
              }
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterTabs: {
    flexDirection: 'row',
    flex: 1,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterTabActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#3154A5',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  filterCount: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    minWidth: 20,
    alignItems: 'center',
  },
  filterCountActive: {
    backgroundColor: '#3154A5',
  },
  filterCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterCountTextActive: {
    color: '#FFFFFF',
  },
  sortContainer: {
    marginLeft: 12,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  sortButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortDropdown: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sortOptionActive: {
    backgroundColor: '#F8FAFC',
  },
  sortOptionText: {
    fontSize: 14,
    color: '#374151',
  },
  sortOptionTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  nftPlaceholder: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  nftPlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  nftPlaceholderSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default TicketList;
