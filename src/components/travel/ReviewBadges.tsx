/**
 * ReviewBadges Component
 * Displays TripAdvisor and Trustpilot reviews together for travel places
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { ReviewData } from '../../types/travel';

interface ReviewBadgesProps {
  reviews: ReviewData;
  locationName?: string;
  locationAddress?: string;
  compact?: boolean;
}

const ReviewBadges: React.FC<ReviewBadgesProps> = ({
  reviews,
  locationName,
  locationAddress,
  compact = false,
}) => {
  const { theme } = useTheme();

  const handleOpenUrl = async (url?: string) => {
    if (url) {
      try {
        await Linking.openURL(url);
      } catch (error) {
        console.error('Error opening URL:', error);
      }
    }
  };

  const buildTripAdvisorUrl = () => {
    if (reviews.tripadvisor?.url) return reviews.tripadvisor.url;
    if (locationName || locationAddress) {
      const query = encodeURIComponent(
        locationName && locationAddress
          ? `${locationName} ${locationAddress}`
          : locationName || locationAddress || ''
      );
      return `https://www.tripadvisor.com/Search?q=${query}`;
    }
    return undefined;
  };

  const buildTrustpilotUrl = () => {
    if (reviews.trustpilot?.url) return reviews.trustpilot.url;
    if (locationName || locationAddress) {
      const query = encodeURIComponent(
        locationName && locationAddress
          ? `${locationName} ${locationAddress}`
          : locationName || locationAddress || ''
      );
      return `https://www.trustpilot.com/review/${query}`;
    }
    return undefined;
  };

  if (!reviews.tripadvisor && !reviews.trustpilot) {
    return null;
  }

  const renderRating = (rating: number, reviewCount: number, platform: 'tripadvisor' | 'trustpilot') => {
    const filledStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - filledStars - (hasHalfStar ? 1 : 0);

    return (
      <View style={styles.ratingContainer}>
        <View style={styles.starsContainer}>
          {Array.from({ length: filledStars }, (_, i) => (
            <Ionicons
              key={`filled-${i}`}
              name="star"
              size={compact ? 12 : 14}
              color="#FFD700"
            />
          ))}
          {hasHalfStar && (
            <Ionicons
              name="star-half"
              size={compact ? 12 : 14}
              color="#FFD700"
            />
          )}
          {Array.from({ length: emptyStars }, (_, i) => (
            <Ionicons
              key={`empty-${i}`}
              name="star-outline"
              size={compact ? 12 : 14}
              color="#D1D5DB"
            />
          ))}
        </View>
        <Text style={[styles.ratingText, { color: theme.textSecondary }, compact && styles.compactText]}>
          {rating.toFixed(1)} ({reviewCount.toLocaleString()})
        </Text>
      </View>
    );
  };

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        {reviews.tripadvisor && (
          <TouchableOpacity
            style={[styles.compactBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => handleOpenUrl(buildTripAdvisorUrl())}
            activeOpacity={0.7}
          >
            <Ionicons name="star" size={12} color="#00A680" />
            <Text style={[styles.compactBadgeText, { color: theme.text }]}>
              TA {reviews.tripadvisor.rating.toFixed(1)}
            </Text>
          </TouchableOpacity>
        )}
        {reviews.trustpilot && (
          <TouchableOpacity
            style={[styles.compactBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => handleOpenUrl(buildTrustpilotUrl())}
            activeOpacity={0.7}
          >
            <Ionicons name="shield-checkmark" size={12} color="#00B67A" />
            <Text style={[styles.compactBadgeText, { color: theme.text }]}>
              TP {reviews.trustpilot.rating.toFixed(1)}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.title, { color: theme.text }]}>Reviews</Text>
      <View style={styles.reviewsContainer}>
        {reviews.tripadvisor && (
          <TouchableOpacity
            style={[styles.reviewCard, { backgroundColor: theme.background, borderColor: theme.border }]}
            onPress={() => handleOpenUrl(buildTripAdvisorUrl())}
            activeOpacity={0.7}
          >
            <View style={styles.reviewHeader}>
              <Ionicons name="star" size={20} color="#00A680" />
              <Text style={[styles.platformName, { color: theme.text }]}>TripAdvisor</Text>
            </View>
            {renderRating(reviews.tripadvisor.rating, reviews.tripadvisor.reviewCount, 'tripadvisor')}
            <Text style={[styles.reviewCount, { color: theme.textSecondary }]}>
              {reviews.tripadvisor.reviewCount.toLocaleString()} reviews
            </Text>
          </TouchableOpacity>
        )}

        {reviews.trustpilot && (
          <TouchableOpacity
            style={[styles.reviewCard, { backgroundColor: theme.background, borderColor: theme.border }]}
            onPress={() => handleOpenUrl(buildTrustpilotUrl())}
            activeOpacity={0.7}
          >
            <View style={styles.reviewHeader}>
              <Ionicons name="shield-checkmark" size={20} color="#00B67A" />
              <Text style={[styles.platformName, { color: theme.text }]}>Trustpilot</Text>
            </View>
            {renderRating(reviews.trustpilot.rating, reviews.trustpilot.reviewCount, 'trustpilot')}
            <Text style={[styles.reviewCount, { color: theme.textSecondary }]}>
              {reviews.trustpilot.reviewCount.toLocaleString()} reviews
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginVertical: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  reviewsContainer: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  reviewCard: {
    flex: 1,
    minWidth: 140,
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  platformName: {
    fontSize: 14,
    fontWeight: '600',
  },
  ratingContainer: {
    marginBottom: 4,
  },
  starsContainer: {
    flexDirection: 'row',
    marginBottom: 4,
    gap: 2,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  reviewCount: {
    fontSize: 12,
    marginTop: 4,
  },
  compactContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  compactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  compactBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  compactText: {
    fontSize: 11,
  },
});

export default ReviewBadges;

