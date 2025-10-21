import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  PanGestureHandler,
  Animated,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface NavigationItem {
  id: string;
  title: string;
  icon: string;
  screen: string;
  isActive?: boolean;
  badge?: number;
  isNew?: boolean;
  isMovable?: boolean; // Can be moved (landing page cannot be moved)
  isDeletable?: boolean; // Can be deleted (set to false for all items)
  order: number;
}

interface CustomizableNavigationBarProps {
  items: NavigationItem[];
  onItemPress: (item: NavigationItem) => void;
  onOrderChange: (newOrder: NavigationItem[]) => void;
  activeItemId?: string;
}

const { width: screenWidth } = Dimensions.get('window');
const ITEM_WIDTH = 80;
const ITEM_SPACING = 12;

const CustomizableNavigationBar: React.FC<CustomizableNavigationBarProps> = ({
  items,
  onItemPress,
  onOrderChange,
  activeItemId
}) => {
  const { theme } = useTheme();
  const [isDragMode, setIsDragMode] = useState(false);
  const [draggedItem, setDraggedItem] = useState<NavigationItem | null>(null);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [reorderedItems, setReorderedItems] = useState<NavigationItem[]>(items);
  const [dragStartTime, setDragStartTime] = useState<number>(0);

  const scrollViewRef = useRef<ScrollView>(null);
  const dragAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setReorderedItems(items);
  }, [items]);

  const handleItemPress = (item: NavigationItem) => {
    if (isDragMode) return;
    
    onItemPress(item);
    
    // Scroll to center the selected item
    const itemIndex = reorderedItems.findIndex(i => i.id === item.id);
    const scrollToX = itemIndex * (ITEM_WIDTH + ITEM_SPACING) - (screenWidth / 2) + (ITEM_WIDTH / 2);
    
    scrollViewRef.current?.scrollTo({
      x: Math.max(0, scrollToX),
      animated: true
    });
  };

  const handleLongPress = (item: NavigationItem) => {
    if (!item.isMovable) {
      Alert.alert(
        'Cannot Move',
        'This item cannot be moved from its position.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Prevent deletion - only allow drag/drop
    if (item.isDeletable === false) {
      Alert.alert(
        'Drag Only',
        'Navigation items can only be reordered, not deleted. Drag to reorder.',
        [{ text: 'OK' }]
      );
    }

    setIsDragMode(true);
    setDraggedItem(item);
    setDragStartTime(Date.now());
    
    // Animate drag start
    Animated.spring(dragAnimation, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handleDragEnd = () => {
    if (!isDragMode || !draggedItem) return;

    const dragDuration = Date.now() - dragStartTime;
    
    // If drag was too short, treat as regular press
    if (dragDuration < 200) {
      handleItemPress(draggedItem);
    }

    setIsDragMode(false);
    setDraggedItem(null);
    
    // Animate drag end
    Animated.spring(dragAnimation, {
      toValue: 0,
      useNativeDriver: true,
    }).start();
  };

  // Prevent deletion attempts
  const preventDeletion = (item: NavigationItem) => {
    Alert.alert(
      'Cannot Delete',
      'Navigation items cannot be deleted. You can only reorder them by dragging.',
      [{ text: 'OK' }]
    );
  };

  const handleDragMove = (event: any) => {
    if (!isDragMode) return;
    
    setDragPosition({
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY
    });
  };

  const handleItemDrop = (targetItem: NavigationItem) => {
    if (!draggedItem || !isDragMode || !targetItem.isMovable) return;

    const draggedIndex = reorderedItems.findIndex(item => item.id === draggedItem.id);
    const targetIndex = reorderedItems.findIndex(item => item.id === targetItem.id);

    if (draggedIndex === targetIndex) return;

    // Create new order
    const newItems = [...reorderedItems];
    const [removed] = newItems.splice(draggedIndex, 1);
    newItems.splice(targetIndex, 0, removed);

    // Update order numbers
    const updatedItems = newItems.map((item, index) => ({
      ...item,
      order: index
    }));

    setReorderedItems(updatedItems);
    onOrderChange(updatedItems);
  };

  const handleBackgroundPress = () => {
    if (isDragMode) {
      setIsDragMode(false);
      setDraggedItem(null);
      
      Animated.spring(dragAnimation, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    }
  };

  const renderNavigationItem = (item: NavigationItem, index: number) => {
    const isDragging = draggedItem?.id === item.id;
    const isActive = activeItemId === item.id;
    const isDisabled = isDragMode && !isDragging;

    return (
      <PanGestureHandler
        key={item.id}
        onGestureEvent={handleDragMove}
        onHandlerStateChange={(event) => {
          if (event.nativeEvent.state === 5) { // END
            handleDragEnd();
          }
        }}
        onActivated={() => handleLongPress(item)}
      >
        <Animated.View
          style={[
            styles.navItem,
            {
              backgroundColor: isActive 
                ? theme.colors.primary 
                : isDragMode 
                  ? theme.colors.background 
                  : theme.colors.surface,
              borderColor: isActive 
                ? theme.colors.primary 
                : isDragMode
                  ? theme.colors.primary
                  : theme.colors.border,
              opacity: isDisabled ? 0.5 : 1,
              transform: isDragging ? [
                { scale: dragAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.1]
                })},
                { rotate: dragAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '5deg']
                })}
              ] : []
            }
          ]}
        >
          <TouchableOpacity
            style={styles.navItemContent}
            onPress={() => handleItemPress(item)}
            onLongPress={() => handleLongPress(item)}
            disabled={isDragMode}
            activeOpacity={0.7}
          >
            {/* Icon */}
            <View style={styles.iconContainer}>
              <Text style={[
                styles.icon,
                {
                  color: isActive 
                    ? theme.colors.background 
                    : theme.colors.text
                }
              ]}>
                {item.icon}
              </Text>
              
              {/* Badge */}
              {item.badge && item.badge > 0 && (
                <View style={[styles.badge, { backgroundColor: theme.colors.error }]}>
                  <Text style={[styles.badgeText, { color: theme.colors.background }]}>
                    {item.badge > 99 ? '99+' : item.badge}
                  </Text>
                </View>
              )}
              
              {/* New indicator */}
              {item.isNew && (
                <View style={[styles.newIndicator, { backgroundColor: theme.colors.success }]}>
                  <Text style={[styles.newText, { color: theme.colors.background }]}>
                    NEW
                  </Text>
                </View>
              )}

              {/* Drag indicator */}
              {isDragMode && item.isMovable && (
                <View style={[styles.dragIndicator, { backgroundColor: theme.colors.primary }]}>
                  <Text style={[styles.dragText, { color: theme.colors.background }]}>
                    ⋮⋮
                  </Text>
                </View>
              )}
            </View>
            
            {/* Title */}
            <Text style={[
              styles.title,
              {
                color: isActive 
                  ? theme.colors.background 
                  : theme.colors.text
              }
            ]} numberOfLines={1}>
              {item.title}
            </Text>

            {/* Lock icon for non-movable items */}
            {!item.isMovable && isDragMode && (
              <View style={styles.lockIcon}>
                <Text style={styles.lockText}>🔒</Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>
      </PanGestureHandler>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {/* Drag mode overlay */}
      {isDragMode && (
        <TouchableOpacity
          style={styles.dragOverlay}
          onPress={handleBackgroundPress}
          activeOpacity={1}
        >
          <View style={styles.dragInstructions}>
            <Text style={[styles.dragInstructionsText, { color: theme.colors.text }]}>
              Drag items to reorder • Tap anywhere to exit
            </Text>
          </View>
        </TouchableOpacity>
      )}

      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={!isDragMode}
      >
        {reorderedItems.map((item, index) => renderNavigationItem(item, index))}
      </ScrollView>
      
      {/* Instructions */}
      {!isDragMode && (
        <View style={styles.instructions}>
          <Text style={[styles.instructionsText, { color: theme.colors.textSecondary }]}>
            Hold and drag to reorder • Items cannot be deleted
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dragOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  dragInstructions: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dragInstructionsText: {
    fontSize: 12,
    fontWeight: '500',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  navItem: {
    width: ITEM_WIDTH,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginHorizontal: ITEM_SPACING / 2,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 70,
    justifyContent: 'center',
  },
  navItemContent: {
    alignItems: 'center',
    width: '100%',
  },
  iconContainer: {
    position: 'relative',
    marginBottom: 4,
  },
  icon: {
    fontSize: 24,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  newIndicator: {
    position: 'absolute',
    top: -12,
    left: -4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  newText: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  dragIndicator: {
    position: 'absolute',
    top: -8,
    left: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragText: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  lockIcon: {
    position: 'absolute',
    top: -4,
    right: -4,
  },
  lockText: {
    fontSize: 12,
  },
  instructions: {
    alignItems: 'center',
    marginTop: 8,
  },
  instructionsText: {
    fontSize: 10,
    textAlign: 'center',
  },
});

export default CustomizableNavigationBar;
