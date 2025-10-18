import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanGestureHandler,
  State,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface StarRatingSystemProps {
  contentId: string;
  currentRating?: number;
  averageRating?: number;
  totalRatings?: number;
  onRatingChange?: (rating: number) => void;
  isInteractive?: boolean;
  showAverage?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const StarRatingSystem: React.FC<StarRatingSystemProps> = ({
  contentId,
  currentRating = 0,
  averageRating = 0,
  totalRatings = 0,
  onRatingChange,
  isInteractive = true,
  showAverage = true,
  size = 'medium'
}) => {
  const { theme } = useTheme();
  const [rating, setRating] = useState(currentRating);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState(0);
  const [showRating, setShowRating] = useState(false);
  
  const panRef = useRef();
  const starSize = size === 'small' ? 20 : size === 'large' ? 40 : 30;
  const starSpacing = starSize + 8;
  const totalWidth = (starSize + 8) * 5;

  const handleRatingChange = (newRating: number) => {
    if (!isInteractive) return;
    
    setRating(newRating);
    onRatingChange?.(newRating);
    
    // Show rating feedback
    setShowRating(true);
    setTimeout(() => setShowRating(false), 2000);
  };

  const handlePanGesture = (event: any) => {
    if (!isInteractive) return;
    
    const { translationX } = event.nativeEvent;
    const newPosition = Math.max(0, Math.min(totalWidth, translationX));
    setDragPosition(newPosition);
    
    const newRating = Math.round((newPosition / totalWidth) * 5);
    setRating(Math.max(1, Math.min(5, newRating)));
  };

  const handlePanStateChange = (event: any) => {
    if (event.nativeEvent.state === State.BEGAN) {
      setIsDragging(true);
    } else if (event.nativeEvent.state === State.END) {
      setIsDragging(false);
      handleRatingChange(rating);
    }
  };

  const renderStars = () => {
    const stars = [];
    const displayRating = isDragging ? rating : (showAverage ? averageRating : rating);
    
    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= displayRating;
      const isHalfFilled = i === Math.ceil(displayRating) && displayRating % 1 !== 0;
      
      stars.push(
        <View key={i} style={styles.starContainer}>
          <Ionicons
            name="star"
            size={starSize}
            color={isFilled ? "#FFD700" : theme.colors.textSecondary}
            style={[
              styles.star,
              isHalfFilled && styles.halfStar
            ]}
          />
          {isHalfFilled && (
            <View style={[styles.halfStarOverlay, { width: starSize / 2 }]}>
              <Ionicons
                name="star"
                size={starSize}
                color="#FFD700"
              />
            </View>
          )}
        </View>
      );
    }
    
    return stars;
  };

  const renderDragArea = () => {
    if (!isInteractive) return null;
    
    return (
      <PanGestureHandler
        ref={panRef}
        onGestureEvent={handlePanGesture}
        onHandlerStateChange={handlePanStateChange}
      >
        <Animated.View style={[styles.dragArea, { width: totalWidth, height: starSize + 20 }]}>
          <View style={styles.dragIndicator}>
            <Ionicons name="drag" size={16} color={theme.colors.textSecondary} />
          </View>
        </Animated.View>
      </PanGestureHandler>
    );
  };

  const renderRatingFeedback = () => {
    if (!showRating || !isInteractive) return null;
    
    return (
      <Animated.View style={[styles.ratingFeedback, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.ratingText, { color: theme.colors.text }]}>
          {rating} Star{rating !== 1 ? 's' : ''}
        </Text>
      </Animated.View>
    );
  };

  const renderAverageRating = () => {
    if (!showAverage || totalRatings === 0) return null;
    
    return (
      <View style={styles.averageContainer}>
        <View style={styles.averageStars}>
          {Array.from({ length: 5 }, (_, i) => (
            <Ionicons
              key={i}
              name="star"
              size={starSize * 0.8}
              color={i < Math.floor(averageRating) ? "#FFD700" : theme.colors.textSecondary}
            />
          ))}
        </View>
        <Text style={[styles.averageText, { color: theme.colors.textSecondary }]}>
          {averageRating.toFixed(1)} ({totalRatings} rating{totalRatings !== 1 ? 's' : ''})
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {isInteractive && (
        <View style={styles.interactiveContainer}>
          <Text style={[styles.dragInstruction, { color: theme.colors.textSecondary }]}>
            Drag to rate:
          </Text>
          <View style={styles.starsContainer}>
            {renderStars()}
            {renderDragArea()}
          </View>
          {renderRatingFeedback()}
        </View>
      )}
      
      {!isInteractive && (
        <View style={styles.displayContainer}>
          {renderStars()}
          {renderAverageRating()}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  interactiveContainer: {
    alignItems: 'center',
    padding: 20,
  },
  displayContainer: {
    alignItems: 'center',
  },
  dragInstruction: {
    fontSize: 14,
    marginBottom: 10,
    textAlign: 'center',
  },
  starsContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  starContainer: {
    position: 'relative',
    marginHorizontal: 4,
  },
  star: {
    // Star styling handled by Ionicons
  },
  halfStar: {
    // Half star styling
  },
  halfStarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  dragArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 10,
  },
  dragIndicator: {
    position: 'absolute',
    top: -20,
    left: '50%',
    transform: [{ translateX: -8 }],
  },
  ratingFeedback: {
    position: 'absolute',
    top: -40,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  averageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  averageStars: {
    flexDirection: 'row',
    marginRight: 8,
  },
  averageText: {
    fontSize: 12,
  },
});

export default StarRatingSystem;
