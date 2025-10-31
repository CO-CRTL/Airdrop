import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { NavigationSlot } from '../../types/customPages';
import CustomPageService from '../../services/CustomPageService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface GridNavigationProps {
  currentScreen: string;
  onNavigate: (screenName: string, customPageId?: string) => void;
  onCustomPagePress?: () => void;
  onAddPress?: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_COLUMNS = 7;
const GRID_ROWS = 4;
const SLOT_SIZE = (SCREEN_WIDTH - 32) / GRID_COLUMNS; // Account for padding
const ANIMATION_DURATION = 300;

const GridNavigation: React.FC<GridNavigationProps> = ({
  currentScreen,
  onNavigate,
  onCustomPagePress,
  onAddPress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [slots, setSlots] = useState<NavigationSlot[]>([]);
  const [currentPage, setCurrentPage] = useState(0); // 0-3 (4 pages)
  const [expanded, setExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const pageAnimations = useRef(
    Array.from({ length: 4 }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    loadNavigationSlots();
  }, [user?.userId]);

  const loadNavigationSlots = async () => {
    if (!user?.userId) return;
    const loadedSlots = await CustomPageService.loadNavigationGrid(user.userId);
    setSlots(loadedSlots);
  };

  const getVisibleSlots = (): NavigationSlot[] => {
    if (!expanded) {
      // Show first row (7 slots) when collapsed
      return slots.slice(0, 7);
    }
    // Show current page (7 slots per page)
    const start = currentPage * 7;
    return slots.slice(start, start + 7);
  };

  const handleSlotPress = (slot: NavigationSlot) => {
    if (slot.id === 'add') {
      onAddPress?.();
      return;
    }
    if (slot.id === 'custom' || slot.isCustomPage) {
      onCustomPagePress?.();
      return;
    }
    if (slot.screenName) {
      onNavigate(slot.screenName, slot.customPageId);
    }
  };

  const handleSwipeLeft = () => {
    if (currentPage < 3) {
      const newPage = currentPage + 1;
      animatePageChange(newPage);
    }
  };

  const handleSwipeRight = () => {
    if (currentPage > 0) {
      const newPage = currentPage - 1;
      animatePageChange(newPage);
    }
  };

  const animatePageChange = (newPage: number) => {
    Animated.parallel([
      Animated.timing(pageAnimations[currentPage], {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(pageAnimations[newPage], {
        toValue: 1,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
    ]).start();
    setCurrentPage(newPage);
  };

  const toggleExpand = () => {
    if (!expanded) {
      setExpanded(true);
    } else {
      // When collapsing, show first row
      setCurrentPage(0);
      setExpanded(false);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => expanded && !isDragging,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return expanded && Math.abs(gestureState.dx) > 10 && !isDragging;
      },
      onPanResponderGrant: () => {
        setIsDragging(true);
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx > 50 && currentPage > 0) {
          handleSwipeRight();
        } else if (gestureState.dx < -50 && currentPage < 3) {
          handleSwipeLeft();
        }
      },
      onPanResponderRelease: () => {
        setIsDragging(false);
      },
    })
  ).current;

  const renderSlot = (slot: NavigationSlot, index: number) => {
    const isActive = currentScreen === slot.screenName || 
                     (slot.isCustomPage && currentScreen === 'Custom');
    const isEmpty = !slot.screenName && slot.id.startsWith('empty');

    if (isEmpty && !expanded) {
      return <View key={slot.id} style={[styles.slot, { width: SLOT_SIZE }]} />;
    }

    return (
      <TouchableOpacity
        key={slot.id}
        style={[
          styles.slot,
          {
            width: SLOT_SIZE,
            backgroundColor: isActive ? slot.color : theme.colors.surface,
            borderColor: isActive ? slot.color : theme.colors.border,
          },
        ]}
        onPress={() => handleSlotPress(slot)}
        activeOpacity={0.7}
      >
        <View style={styles.iconContainer}>
          <Ionicons
            name={slot.icon as any}
            size={expanded ? 28 : 24}
            color={isActive ? theme.colors.background : slot.color}
          />
          {slot.isLocked && (
            <View style={styles.lockBadge}>
              <Ionicons name="lock-closed" size={10} color={theme.colors.text} />
            </View>
          )}
        </View>
        {expanded && slot.label && (
          <Text
            style={[
              styles.label,
              {
                color: isActive ? theme.colors.background : theme.colors.text,
                fontSize: 10,
              },
            ]}
            numberOfLines={1}
          >
            {slot.label}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderExpandedGrid = () => {
    // Get slots for current page (7 slots per page, 4 pages total)
    const startIndex = currentPage * 7;
    const endIndex = Math.min(startIndex + 7, slots.length);
    const currentPageSlots = slots.slice(startIndex, endIndex);

    return (
      <View style={styles.expandedContainer} {...panResponder.panHandlers}>
        <View style={styles.gridRow}>
          {currentPageSlots.map((slot, index) => renderSlot(slot, startIndex + index))}
          {/* Fill remaining slots if less than 7 */}
          {Array.from({ length: Math.max(0, 7 - currentPageSlots.length) }).map((_, i) => (
            <View key={`empty-${i}`} style={[styles.slot, { width: SLOT_SIZE }]} />
          ))}
        </View>

        {/* Page indicators */}
        <View style={styles.pageIndicators}>
          {Array.from({ length: 4 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.indicator,
                {
                  backgroundColor:
                    currentPage === i ? theme.colors.primary : theme.colors.border,
                },
              ]}
            />
          ))}
        </View>
      </View>
    );
  };

  const visibleSlots = getVisibleSlots();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
      ]}
    >
      {expanded ? (
        renderExpandedGrid()
      ) : (
        <View style={styles.collapsedContainer}>
          {visibleSlots.map((slot, index) => renderSlot(slot, index))}
        </View>
      )}

      {/* Expand/Collapse button */}
      <TouchableOpacity
        style={[
          styles.expandButton,
          {
            backgroundColor: theme.colors.primary,
          },
        ]}
        onPress={toggleExpand}
      >
        <Ionicons
          name={expanded ? 'chevron-down' : 'chevron-up'}
          size={20}
          color={theme.colors.background}
        />
      </TouchableOpacity>

      {/* Navigation arrows (when expanded) */}
      {expanded && (
        <>
          {currentPage > 0 && (
            <TouchableOpacity
              style={[styles.navArrow, styles.navArrowLeft]}
              onPress={handleSwipeRight}
            >
              <Ionicons
                name="chevron-back"
                size={24}
                color={theme.colors.primary}
              />
            </TouchableOpacity>
          )}
          {currentPage < 3 && (
            <TouchableOpacity
              style={[styles.navArrow, styles.navArrowRight]}
              onPress={handleSwipeLeft}
            >
              <Ionicons
                name="chevron-forward"
                size={24}
                color={theme.colors.primary}
              />
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    position: 'relative',
  },
  collapsedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    minHeight: 60,
  },
  expandedContainer: {
    minHeight: 200,
  },
  slot: {
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 4,
  },
  iconContainer: {
    position: 'relative',
  },
  lockBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
    padding: 2,
  },
  label: {
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '500',
  },
  expandButton: {
    position: 'absolute',
    top: -15,
    alignSelf: 'center',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  navArrow: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -20 }],
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  navArrowLeft: {
    left: 8,
  },
  navArrowRight: {
    right: 8,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: SCREEN_WIDTH - 32,
    justifyContent: 'center',
  },
  pageIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

export default GridNavigation;

