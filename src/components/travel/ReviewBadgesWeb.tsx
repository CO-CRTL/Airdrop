/**
 * ReviewBadges Web Component
 * Displays TripAdvisor and Trustpilot reviews together for travel places (Web version)
 */

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ReviewData } from '../../types/travel';

interface ReviewBadgesWebProps {
  reviews: ReviewData;
  locationName?: string;
  locationAddress?: string;
  compact?: boolean;
}

const ReviewBadgesWeb: React.FC<ReviewBadgesWebProps> = ({
  reviews,
  locationName,
  locationAddress,
  compact = false,
}) => {
  const handleOpenUrl = (url?: string) => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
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

  const renderRating = (rating: number, reviewCount: number) => {
    const filledStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - filledStars - (hasHalfStar ? 1 : 0);

    return (
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-0.5">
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
        </div>
        <span className={`text-gray-600 font-medium ${compact ? 'text-xs' : 'text-sm'}`}>
          {rating.toFixed(1)} ({reviewCount.toLocaleString()})
        </span>
      </div>
    );
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {reviews.tripadvisor && (
          <button
            onClick={() => handleOpenUrl(buildTripAdvisorUrl())}
            className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded-md hover:border-green-500 transition-colors text-xs font-semibold"
          >
            <Ionicons name="star" size={12} color="#00A680" />
            <span>TA {reviews.tripadvisor.rating.toFixed(1)}</span>
          </button>
        )}
        {reviews.trustpilot && (
          <button
            onClick={() => handleOpenUrl(buildTrustpilotUrl())}
            className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded-md hover:border-green-500 transition-colors text-xs font-semibold"
          >
            <Ionicons name="shield-checkmark" size={12} color="#00B67A" />
            <span>TP {reviews.trustpilot.rating.toFixed(1)}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2 p-3 bg-white border border-gray-200 rounded-lg">
      <h4 className="text-sm font-semibold text-gray-900 mb-3">Reviews</h4>
      <div className="flex gap-4 flex-wrap">
        {reviews.tripadvisor && (
          <button
            onClick={() => handleOpenUrl(buildTripAdvisorUrl())}
            className="flex-1 min-w-[140px] p-3 bg-gray-50 border border-gray-200 rounded-lg hover:border-green-500 transition-colors text-left"
          >
            <div className="flex items-center gap-2 mb-2">
              <Ionicons name="star" size={18} color="#00A680" />
              <span className="text-sm font-semibold text-gray-900">TripAdvisor</span>
            </div>
            {renderRating(reviews.tripadvisor.rating, reviews.tripadvisor.reviewCount)}
            <p className="text-xs text-gray-500 mt-1">
              {reviews.tripadvisor.reviewCount.toLocaleString()} reviews
            </p>
          </button>
        )}

        {reviews.trustpilot && (
          <button
            onClick={() => handleOpenUrl(buildTrustpilotUrl())}
            className="flex-1 min-w-[140px] p-3 bg-gray-50 border border-gray-200 rounded-lg hover:border-green-500 transition-colors text-left"
          >
            <div className="flex items-center gap-2 mb-2">
              <Ionicons name="shield-checkmark" size={18} color="#00B67A" />
              <span className="text-sm font-semibold text-gray-900">Trustpilot</span>
            </div>
            {renderRating(reviews.trustpilot.rating, reviews.trustpilot.reviewCount)}
            <p className="text-xs text-gray-500 mt-1">
              {reviews.trustpilot.reviewCount.toLocaleString()} reviews
            </p>
          </button>
        )}
      </div>
    </div>
  );
};

export default ReviewBadgesWeb;




