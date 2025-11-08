import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { UnifiedTicket, UnifiedService } from '../../services/TicketProviderService';
import type { MarketplaceItem } from '../../services/UnifiedMarketplaceService';

interface UnifiedMarketplaceCardProps {
  item: MarketplaceItem;
  onPress: (item: MarketplaceItem) => void;
  onFavorite?: (itemId: string) => void;
  isFavorite?: boolean;
}

const UnifiedMarketplaceCard: React.FC<UnifiedMarketplaceCardProps> = ({
  item,
  onPress,
  onFavorite,
  isFavorite = false,
  isCheapest = false,
  onShowAIGuide
}) => {
  const isTicket = 'provider' in item && 'event' in item;
  const isService = 'platform' in item && 'technical' in item;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatPrice = (price: number, currency: string) => {
    if (price === 0) return 'Free';
    return `${currency} ${price.toFixed(2)}`;
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'concerts':
      case 'music':
        return 'musical-notes';
      case 'sports':
        return 'football';
      case 'theater':
        return 'theater-masks';
      case 'comedy':
        return 'happy';
      case 'conferences':
        return 'business';
      case 'workshops':
        return 'school';
      case 'repositories':
        return 'code-slash';
      case 'packages':
        return 'cube';
      case 'containers':
        return 'layers';
      case 'saas':
        return 'cloud';
      case 'infrastructure':
        return 'server';
      default:
        return 'ticket';
    }
  };

  const getProviderColor = (provider: string) => {
    const colors: { [key: string]: string } = {
      'ticketmaster': '#FF6900',
      'stubhub': '#00A651',
      'eventbrite': '#FF8000',
      'seatgeek': '#19D3C5',
      'vividseats': '#FF6B35',
      'gametime': '#00D4AA',
      'github': '#181717',
      'gitlab': '#FC6D26',
      'bitbucket': '#0052CC',
      'npm': '#CB3837',
      'pypi': '#3776AB',
      'dockerhub': '#2496ED',
      'aws_marketplace': '#FF9900',
      'azure_marketplace': '#0078D4',
      'gcp_marketplace': '#4285F4'
    };
    return colors[provider] || '#3154A5';
  };

  const getProviderName = (provider: string) => {
    const names: { [key: string]: string } = {
      'ticketmaster': 'Ticketmaster',
      'stubhub': 'StubHub',
      'eventbrite': 'Eventbrite',
      'seatgeek': 'SeatGeek',
      'vividseats': 'Vivid Seats',
      'gametime': 'Gametime',
      'github': 'GitHub',
      'gitlab': 'GitLab',
      'bitbucket': 'Bitbucket',
      'npm': 'NPM',
      'pypi': 'PyPI',
      'dockerhub': 'Docker Hub',
      'aws_marketplace': 'AWS Marketplace',
      'azure_marketplace': 'Azure Marketplace',
      'gcp_marketplace': 'Google Cloud Marketplace'
    };
    return names[provider] || provider;
  };

  const renderTicketContent = (ticket: UnifiedTicket) => (
    <>
      {/* Event Image */}
      <View style={styles.imageContainer}>
        {ticket.images && ticket.images.length > 0 ? (
          <Image source={{ uri: ticket.images[0] }} style={styles.itemImage} />
        ) : (
          <View style={styles.placeholderImage}>
            <Ionicons name="calendar" size={32} color="#6B7280" />
          </View>
        )}
        
        {/* Provider Badge */}
        <View style={[styles.providerBadge, { backgroundColor: getProviderColor(ticket.provider) }]}>
          <Text style={styles.providerText}>{getProviderName(ticket.provider)}</Text>
        </View>

        {/* Category Icon */}
        <View style={styles.categoryIcon}>
          <Ionicons 
            name={getCategoryIcon(ticket.category) as any} 
            size={16} 
            color="#FFFFFF" 
          />
        </View>

        {/* Favorite Button */}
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

      {/* Event Details */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {ticket.title}
        </Text>
        
        <View style={styles.dateLocationContainer}>
          <Ionicons name="calendar-outline" size={16} color="#6B7280" />
          <Text style={styles.dateText}>
            {formatDate(ticket.event.date)}
          </Text>
          <Ionicons name="time-outline" size={16} color="#6B7280" style={styles.timeIcon} />
          <Text style={styles.timeText}>
            {ticket.event.time}
          </Text>
        </View>

        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={16} color="#6B7280" />
          <Text style={styles.locationText} numberOfLines={1}>
            {ticket.venue.name}, {ticket.venue.city}
          </Text>
        </View>

        {/* Price and Availability */}
        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>From</Text>
            <Text style={styles.price}>
              {formatPrice(ticket.price, ticket.currency)}
            </Text>
            {ticket.originalPrice && ticket.originalPrice > ticket.price && (
              <Text style={styles.originalPrice}>
                {formatPrice(ticket.originalPrice, ticket.currency)}
              </Text>
            )}
          </View>
          
          <View style={styles.availabilityContainer}>
            <View style={[styles.availabilityDot, { backgroundColor: ticket.ticket.available > 0 ? '#10B981' : '#EF4444' }]} />
            <Text style={styles.availabilityText}>
              {ticket.ticket.available > 0 ? 'Available' : 'Sold Out'}
            </Text>
          </View>
        </View>
      </View>
    </>
  );

  const renderServiceContent = (service: UnifiedService) => (
    <>
      {/* Service Image */}
      <View style={styles.imageContainer}>
        {service.images && service.images.length > 0 ? (
          <Image source={{ uri: service.images[0] }} style={styles.itemImage} />
        ) : (
          <View style={styles.placeholderImage}>
            <Ionicons name="code-slash" size={32} color="#6B7280" />
          </View>
        )}
        
        {/* Platform Badge */}
        <View style={[styles.providerBadge, { backgroundColor: getProviderColor(service.platform) }]}>
          <Text style={styles.providerText}>{getProviderName(service.platform)}</Text>
        </View>

        {/* Category Icon */}
        <View style={styles.categoryIcon}>
          <Ionicons 
            name={getCategoryIcon(service.category) as any} 
            size={16} 
            color="#FFFFFF" 
          />
        </View>

        {/* Favorite Button */}
        {onFavorite && (
          <TouchableOpacity 
            style={styles.favoriteButton}
            onPress={() => onFavorite(service.id)}
          >
            <Ionicons 
              name={isFavorite ? "heart" : "heart-outline"} 
              size={20} 
              color={isFavorite ? "#EF4444" : "#FFFFFF"} 
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Service Details */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {service.title}
        </Text>
        
        <Text style={styles.description} numberOfLines={2}>
          {service.description}
        </Text>

        {/* Technical Details */}
        <View style={styles.technicalContainer}>
          {service.technical.language && (
            <View style={styles.techBadge}>
              <Text style={styles.techText}>{service.technical.language}</Text>
            </View>
          )}
          {service.technical.framework && (
            <View style={styles.techBadge}>
              <Text style={styles.techText}>{service.technical.framework}</Text>
            </View>
          )}
          {service.technical.api && (
            <View style={styles.techBadge}>
              <Text style={styles.techText}>API</Text>
            </View>
          )}
        </View>

        {/* Provider Info */}
        <View style={styles.providerContainer}>
          <Image 
            source={{ uri: service.provider.avatar }} 
            style={styles.providerAvatar} 
          />
          <View style={styles.providerInfo}>
            <Text style={styles.providerName}>{service.provider.name}</Text>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.ratingText}>{service.provider.rating.toFixed(1)}</Text>
              <Text style={styles.reviewsText}>({service.provider.reviews})</Text>
            </View>
          </View>
        </View>

        {/* Price and Availability */}
        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>
              {service.pricingModel === 'freemium' ? 'Free' : 'From'}
            </Text>
            <Text style={styles.price}>
              {formatPrice(service.price, service.currency)}
            </Text>
          </View>
          
          <View style={styles.availabilityContainer}>
            <View style={[styles.availabilityDot, { backgroundColor: service.availability.available ? '#10B981' : '#EF4444' }]} />
            <Text style={styles.availabilityText}>
              {service.availability.available ? 'Available' : 'Unavailable'}
            </Text>
          </View>
        </View>

        {/* Features */}
        {service.features && service.features.length > 0 && (
          <View style={styles.featuresContainer}>
            {service.features.slice(0, 3).map((feature, index) => (
              <Text key={index} style={styles.featureText}>
                • {feature.replace(/_/g, ' ')}
              </Text>
            ))}
          </View>
        )}
      </View>
    </>
  );

  return (
    <TouchableOpacity 
      style={[
        styles.container,
        isCheapest && styles.cheapestContainer
      ]} 
      onPress={() => onPress(item)}
      activeOpacity={0.7}
    >
      {isCheapest && (
        <View style={styles.cheapestBadge}>
          <Ionicons name="trophy" size={16} color="#FFD700" />
          <Text style={styles.cheapestBadgeText}>CHEAPEST</Text>
        </View>
      )}
      {isTicket ? renderTicketContent(item as UnifiedTicket) : renderServiceContent(item as UnifiedService)}
      {onShowAIGuide && (
        <TouchableOpacity 
          style={styles.aiGuideButton}
          onPress={(e) => {
            e.stopPropagation();
            onShowAIGuide();
          }}
        >
          <Ionicons name="chatbubble-ellipses" size={18} color="#00D4AA" />
          <Text style={styles.aiGuideButtonText}>AI Guide</Text>
        </TouchableOpacity>
      )}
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
  imageContainer: {
    position: 'relative',
    height: 160,
  },
  itemImage: {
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
  providerBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  providerText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  categoryIcon: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 16,
    padding: 8,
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
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 24,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  dateLocationContainer: {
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
    marginBottom: 12,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
  },
  technicalContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  techBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  techText: {
    fontSize: 12,
    color: '#3154A5',
    fontWeight: '500',
  },
  providerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
    fontWeight: '500',
  },
  reviewsText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginLeft: 4,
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
  originalPrice: {
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  availabilityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  availabilityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  availabilityText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  featuresContainer: {
    marginTop: 8,
  },
  featureText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  cheapestContainer: {
    borderWidth: 3,
    borderColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  cheapestBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFD700',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 10,
  },
  cheapestBadgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 4,
  },
  aiGuideButton: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(0, 212, 170, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  aiGuideButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});

export default UnifiedMarketplaceCard;
