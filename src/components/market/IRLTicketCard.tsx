import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { OCommerceProduct, IRLTicketDetails } from '../../services/OCommerceService';

interface IRLTicketCardProps {
  ticket: OCommerceProduct;
  onPress: (ticket: OCommerceProduct) => void;
  onFavorite?: (ticketId: string) => void;
  isFavorite?: boolean;
}

const IRLTicketCard: React.FC<IRLTicketCardProps> = ({
  ticket,
  onPress,
  onFavorite,
  isFavorite = false
}) => {
  const ticketDetails = ticket.ticketDetails!;
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    return timeString;
  };

  const getTicketTypeColor = (ticketType: string) => {
    switch (ticketType) {
      case 'vip':
        return '#FFD700';
      case 'premium':
        return '#8B5CF6';
      case 'backstage':
        return '#EF4444';
      case 'meet_greet':
        return '#10B981';
      default:
        return '#3154A5';
    }
  };

  const getTicketTypeIcon = (ticketType: string) => {
    switch (ticketType) {
      case 'vip':
        return 'star';
      case 'premium':
        return 'diamond';
      case 'backstage':
        return 'musical-notes';
      case 'meet_greet':
        return 'people';
      default:
        return 'ticket';
    }
  };

  const isEventSoon = () => {
    const eventDate = new Date(ticketDetails.eventDate);
    const now = new Date();
    const diffDays = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 7 && diffDays >= 0;
  };

  const isEventToday = () => {
    const eventDate = new Date(ticketDetails.eventDate);
    const today = new Date();
    return eventDate.toDateString() === today.toDateString();
  };

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={() => onPress(ticket)}
      activeOpacity={0.7}
    >
      {/* Header with event image and ticket type */}
      <View style={styles.header}>
        <View style={styles.imageContainer}>
          {ticket.images && ticket.images.length > 0 ? (
            <Image source={{ uri: ticket.images[0] }} style={styles.eventImage} />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="calendar" size={32} color="#6B7280" />
            </View>
          )}
          
          {/* Ticket type badge */}
          <View style={[
            styles.ticketTypeBadge,
            { backgroundColor: getTicketTypeColor(ticketDetails.ticketType) }
          ]}>
            <Ionicons 
              name={getTicketTypeIcon(ticketDetails.ticketType) as any} 
              size={12} 
              color="#FFFFFF" 
            />
            <Text style={styles.ticketTypeText}>
              {ticketDetails.ticketType.toUpperCase()}
            </Text>
          </View>

          {/* Urgency indicator */}
          {isEventToday() && (
            <View style={styles.urgencyBadge}>
              <Text style={styles.urgencyText}>TODAY</Text>
            </View>
          )}
          {isEventSoon() && !isEventToday() && (
            <View style={styles.soonBadge}>
              <Text style={styles.soonText}>SOON</Text>
            </View>
          )}

          {/* Favorite button */}
          {onFavorite && (
            <TouchableOpacity 
              style={styles.favoriteButton}
              onPress={() => onFavorite(ticket.id)}
            >
              <Ionicons 
                name={isFavorite ? "heart" : "heart-outline"} 
                size={20} 
                color={isFavorite ? "#EF4444" : "#FFFFFF"} 
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Event details */}
      <View style={styles.content}>
        <Text style={styles.eventName} numberOfLines={2}>
          {ticketDetails.eventName}
        </Text>
        
        <View style={styles.dateTimeContainer}>
          <Ionicons name="calendar-outline" size={16} color="#6B7280" />
          <Text style={styles.dateText}>
            {formatDate(ticketDetails.eventDate)}
          </Text>
          <Ionicons name="time-outline" size={16} color="#6B7280" style={styles.timeIcon} />
          <Text style={styles.timeText}>
            {formatTime(ticketDetails.eventTime)}
          </Text>
        </View>

        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={16} color="#6B7280" />
          <Text style={styles.locationText} numberOfLines={1}>
            {ticketDetails.venue}, {ticketDetails.city}
          </Text>
        </View>

        {/* Seat information */}
        {(ticketDetails.seatSection || ticketDetails.seatNumber) && (
          <View style={styles.seatContainer}>
            <Ionicons name="grid-outline" size={16} color="#6B7280" />
            <Text style={styles.seatText}>
              {ticketDetails.seatSection && ticketDetails.seatNumber 
                ? `${ticketDetails.seatSection} - ${ticketDetails.seatNumber}`
                : ticketDetails.seatSection || ticketDetails.seatNumber
              }
            </Text>
          </View>
        )}

        {/* Age restriction */}
        {ticketDetails.ageRestriction && (
          <View style={styles.ageContainer}>
            <Ionicons name="person-outline" size={16} color="#6B7280" />
            <Text style={styles.ageText}>
              {ticketDetails.ageRestriction}+ only
            </Text>
          </View>
        )}

        {/* Price and availability */}
        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>From</Text>
            <Text style={styles.price}>${ticket.price.toFixed(2)}</Text>
          </View>
          
          <View style={styles.availabilityContainer}>
            <View style={styles.availabilityDot} />
            <Text style={styles.availabilityText}>
              {ticket.isActive ? 'Available' : 'Sold Out'}
            </Text>
          </View>
        </View>

        {/* Transferable indicator */}
        {ticketDetails.transferable && (
          <View style={styles.transferableContainer}>
            <Ionicons name="swap-horizontal" size={14} color="#10B981" />
            <Text style={styles.transferableText}>Transferable</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  header: {
    position: 'relative',
  },
  imageContainer: {
    position: 'relative',
    height: 160,
  },
  eventImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ticketTypeBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  ticketTypeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  urgencyBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  urgencyText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  soonBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  soonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  favoriteButton: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
  content: {
    padding: 16,
  },
  eventName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 24,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dateText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 6,
    fontWeight: '500',
  },
  timeIcon: {
    marginLeft: 16,
  },
  timeText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 6,
    fontWeight: '500',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
  },
  seatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  seatText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    fontWeight: '500',
  },
  ageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ageText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 4,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: '#3154A5',
  },
  availabilityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  availabilityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  availabilityText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  transferableContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  transferableText: {
    fontSize: 12,
    color: '#10B981',
    marginLeft: 4,
    fontWeight: '500',
  },
});

export default IRLTicketCard;
