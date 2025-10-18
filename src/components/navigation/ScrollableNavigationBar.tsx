import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions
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
}

interface ScrollableNavigationBarProps {
  items: NavigationItem[];
  onItemPress: (item: NavigationItem) => void;
  activeItemId?: string;
}

const { width: screenWidth } = Dimensions.get('window');
const ITEM_WIDTH = 80;
const ITEM_SPACING = 12;

const ScrollableNavigationBar: React.FC<ScrollableNavigationBarProps> = ({
  items,
  onItemPress,
  activeItemId
}) => {
  const { theme } = useTheme();
  const [scrollPosition, setScrollPosition] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleItemPress = (item: NavigationItem) => {
    onItemPress(item);
    
    // Scroll to center the selected item
    const itemIndex = items.findIndex(i => i.id === item.id);
    const scrollToX = itemIndex * (ITEM_WIDTH + ITEM_SPACING) - (screenWidth / 2) + (ITEM_WIDTH / 2);
    
    scrollViewRef.current?.scrollTo({
      x: Math.max(0, scrollToX),
      animated: true
    });
  };

  const handleScroll = (event: any) => {
    const scrollX = event.nativeEvent.contentOffset.x;
    setScrollPosition(scrollX);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
        snapToInterval={ITEM_WIDTH + ITEM_SPACING}
        snapToAlignment="center"
      >
        {items.map((item, index) => (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.navItem,
              {
                backgroundColor: activeItemId === item.id 
                  ? theme.colors.primary 
                  : theme.colors.background,
                borderColor: activeItemId === item.id 
                  ? theme.colors.primary 
                  : theme.colors.border
              }
            ]}
            onPress={() => handleItemPress(item)}
            activeOpacity={0.7}
          >
            {/* Icon */}
            <View style={styles.iconContainer}>
              <Text style={[
                styles.icon,
                {
                  color: activeItemId === item.id 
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
            </View>
            
            {/* Title */}
            <Text style={[
              styles.title,
              {
                color: activeItemId === item.id 
                  ? theme.colors.background 
                  : theme.colors.text
              }
            ]} numberOfLines={1}>
              {item.title}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {/* Scroll indicators */}
      <View style={styles.scrollIndicators}>
        <View style={[
          styles.scrollIndicator,
          {
            backgroundColor: scrollPosition > 0 
              ? theme.colors.primary 
              : theme.colors.border
          }
        ]} />
        <View style={[
          styles.scrollIndicator,
          {
            backgroundColor: scrollPosition < (items.length * (ITEM_WIDTH + ITEM_SPACING) - screenWidth)
              ? theme.colors.primary 
              : theme.colors.border
          }
        ]} />
      </View>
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
  title: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  scrollIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
    gap: 4,
  },
  scrollIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

export default ScrollableNavigationBar;

