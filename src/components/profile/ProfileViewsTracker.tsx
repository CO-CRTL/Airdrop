/**
 * Profile Views Tracker
 * 
 * Tracks total views and section-specific views
 * Shows eye icon for total views
 * Pixel art cursor showing click expansions on each part
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProfileViewsTrackerProps {
  totalViews: number;
  sectionViews: Map<string, number>; // 'coins', 'nfts', 'credentials', etc.
  onSectionClick?: (sectionId: string) => void;
}

interface ClickPosition {
  x: number;
  y: number;
  sectionId: string;
  timestamp: number;
}

const ProfileViewsTracker: React.FC<ProfileViewsTrackerProps> = ({
  totalViews,
  sectionViews,
  onSectionClick,
}) => {
  const [clickPositions, setClickPositions] = useState<ClickPosition[]>([]);
  const [showCursor, setShowCursor] = useState(false);
  const cursorAnimations = useRef<Map<string, Animated.Value>>(new Map());

  const handleSectionClick = (sectionId: string, event: any) => {
    // Get click position
    const { pageX, pageY } = event.nativeEvent || { pageX: 0, pageY: 0 };
    
    const clickPos: ClickPosition = {
      x: pageX,
      y: pageY,
      sectionId,
      timestamp: Date.now(),
    };

    setClickPositions(prev => [...prev.slice(-4), clickPos]); // Keep last 5 clicks
    setShowCursor(true);

    // Create expansion animation
    const expandAnim = new Animated.Value(0);
    cursorAnimations.current.set(`${sectionId}_${clickPos.timestamp}`, expandAnim);

    Animated.sequence([
      Animated.timing(expandAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(expandAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Clean up after animation
      cursorAnimations.current.delete(`${sectionId}_${clickPos.timestamp}`);
      setClickPositions(prev => prev.filter(p => p.timestamp !== clickPos.timestamp));
    });

    // Track view
    onSectionClick?.(sectionId);
  };

  // Pixel art cursor component
  const PixelCursor: React.FC<{ position: ClickPosition }> = ({ position }) => {
    const animKey = `${position.sectionId}_${position.timestamp}`;
    const scaleAnim = cursorAnimations.current.get(animKey) || new Animated.Value(0);

    return (
      <Animated.View
        style={[
          styles.pixelCursor,
          {
            left: position.x - 8,
            top: position.y - 8,
            transform: [
              {
                scale: scaleAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 3],
                }),
              },
            ],
            opacity: scaleAnim.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [1, 1, 0],
            }),
          },
        ]}
      >
        {/* Pixel art cursor - 16x16 pixels */}
        <View style={styles.cursorPixel}>
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#FFFFFF' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#FFFFFF' }]} />
          <View style={[styles.pixel, { backgroundColor: '#FFFFFF' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
          <View style={[styles.pixel, { backgroundColor: '#000000' }]} />
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Total Views Header */}
      <View style={styles.viewsHeader}>
        <Ionicons name="eye" size={20} color="#6B7280" />
        <Text style={styles.viewsText}>Total Views: {totalViews}</Text>
      </View>

      {/* Section Views */}
      {Array.from(sectionViews.entries()).length > 0 && (
        <View style={styles.sectionViews}>
          {Array.from(sectionViews.entries()).map(([sectionId, count]) => (
            <TouchableOpacity
              key={sectionId}
              style={styles.sectionViewItem}
              onPress={(e) => handleSectionClick(sectionId, e)}
            >
              <Text style={styles.sectionName}>{sectionId}</Text>
              <Text style={styles.sectionCount}>{count}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Pixel Art Cursors */}
      {showCursor && clickPositions.map(position => (
        <PixelCursor key={position.timestamp} position={position} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
  },
  viewsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  viewsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  sectionViews: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  sectionViewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionName: {
    fontSize: 12,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
  },
  pixelCursor: {
    position: 'absolute',
    width: 16,
    height: 16,
    zIndex: 9999,
    pointerEvents: 'none',
  },
  cursorPixel: {
    width: 16,
    height: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  pixel: {
    width: 4,
    height: 4,
  },
});

export default ProfileViewsTracker;

