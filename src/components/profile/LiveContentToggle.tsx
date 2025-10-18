import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import CrossScreenLivestreamService, { LiveContentToggle } from '../../services/CrossScreenLivestreamService';

interface LiveContentToggleProps {
  userId: string;
  onToggleUpdate?: (toggle: LiveContentToggle) => void;
}

const LiveContentToggleComponent: React.FC<LiveContentToggleProps> = ({
  userId,
  onToggleUpdate
}) => {
  const { theme } = useTheme();
  const [toggle, setToggle] = useState<LiveContentToggle>({
    userId,
    allowLiveContent: true,
    allowRadioChannels: true,
    allowUserStreams: true,
    preferredCategories: [],
    blockedUsers: []
  });
  const [isLoading, setIsLoading] = useState(false);

  const crossScreenService = CrossScreenLivestreamService.getInstance();

  const categories = [
    { id: 'music', name: 'Music', icon: '🎵' },
    { id: 'talk', name: 'Talk Shows', icon: '💬' },
    { id: 'gaming', name: 'Gaming', icon: '🎮' },
    { id: 'education', name: 'Education', icon: '📚' },
    { id: 'entertainment', name: 'Entertainment', icon: '🎭' },
    { id: 'news', name: 'News', icon: '📰' },
    { id: 'sports', name: 'Sports', icon: '⚽' }
  ];

  useEffect(() => {
    loadUserToggle();
  }, [userId]);

  const loadUserToggle = async () => {
    try {
      setIsLoading(true);
      // This would load user's current toggle settings
      // For now, using default values
    } catch (error) {
      console.error('Error loading user toggle:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateToggle = async (updates: Partial<LiveContentToggle>) => {
    try {
      setIsLoading(true);
      const updatedToggle = { ...toggle, ...updates };
      setToggle(updatedToggle);

      const result = await crossScreenService.updateLiveContentToggle(userId, updates);
      if (result.success) {
        onToggleUpdate?.(updatedToggle);
      } else {
        Alert.alert('Error', result.error || 'Failed to update settings');
        // Revert changes
        setToggle(toggle);
      }
    } catch (error) {
      console.error('Error updating toggle:', error);
      Alert.alert('Error', 'Failed to update settings');
      // Revert changes
      setToggle(toggle);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCategory = (categoryId: string) => {
    const newCategories = toggle.preferredCategories.includes(categoryId)
      ? toggle.preferredCategories.filter(id => id !== categoryId)
      : [...toggle.preferredCategories, categoryId];
    
    updateToggle({ preferredCategories: newCategories });
  };

  const toggleMainSwitch = (key: keyof LiveContentToggle, value: boolean) => {
    updateToggle({ [key]: value });
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Live Content Settings
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Control what live content you see across Feed, Watch, and Listen screens
      </Text>

      {/* Main Toggles */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={[styles.toggleTitle, { color: theme.colors.text }]}>
              Allow Live Content
            </Text>
            <Text style={[styles.toggleDescription, { color: theme.colors.textSecondary }]}>
              Show live streams and radio channels
            </Text>
          </View>
          <Switch
            value={toggle.allowLiveContent}
            onValueChange={(value) => toggleMainSwitch('allowLiveContent', value)}
            disabled={isLoading}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            thumbColor={toggle.allowLiveContent ? theme.colors.background : theme.colors.textSecondary}
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={[styles.toggleTitle, { color: theme.colors.text }]}>
              Radio Channels
            </Text>
            <Text style={[styles.toggleDescription, { color: theme.colors.textSecondary }]}>
              Show free radio channels on Listen screen
            </Text>
          </View>
          <Switch
            value={toggle.allowRadioChannels}
            onValueChange={(value) => toggleMainSwitch('allowRadioChannels', value)}
            disabled={isLoading || !toggle.allowLiveContent}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            thumbColor={toggle.allowRadioChannels ? theme.colors.background : theme.colors.textSecondary}
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={[styles.toggleTitle, { color: theme.colors.text }]}>
              User Streams
            </Text>
            <Text style={[styles.toggleDescription, { color: theme.colors.textSecondary }]}>
              Show live streams from other users
            </Text>
          </View>
          <Switch
            value={toggle.allowUserStreams}
            onValueChange={(value) => toggleMainSwitch('allowUserStreams', value)}
            disabled={isLoading || !toggle.allowLiveContent}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            thumbColor={toggle.allowUserStreams ? theme.colors.background : theme.colors.textSecondary}
          />
        </View>
      </View>

      {/* Preferred Categories */}
      {toggle.allowLiveContent && (
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Preferred Categories
          </Text>
          <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
            Choose which types of content you want to see more of
          </Text>
          
          <View style={styles.categoriesGrid}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  {
                    backgroundColor: toggle.preferredCategories.includes(category.id)
                      ? theme.colors.primary
                      : theme.colors.background,
                    borderColor: toggle.preferredCategories.includes(category.id)
                      ? theme.colors.primary
                      : theme.colors.border
                  }
                ]}
                onPress={() => toggleCategory(category.id)}
                disabled={isLoading}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>
                <Text style={[
                  styles.categoryName,
                  {
                    color: toggle.preferredCategories.includes(category.id)
                      ? theme.colors.background
                      : theme.colors.text
                  }
                ]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Cross-Screen Info */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Cross-Screen Streaming
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Live streams appear across Feed, Watch, and Listen screens. You can join any stream from any screen.
        </Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>📱</Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Feed: Shows all live content in your feed
          </Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>👀</Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Watch: Dedicated video streaming screen
          </Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>🎧</Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Listen: Audio-focused with radio channels
          </Text>
        </View>
      </View>

      {/* Listen Algorithm Info */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Listen Algorithm
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          The Listen screen uses smart algorithms based on your phone usage patterns
        </Text>
        
        <View style={styles.algorithmInfo}>
          <Text style={[styles.algorithmText, { color: theme.colors.textSecondary }]}>
            • Phone closed 30+ min: Personalized content
          </Text>
          <Text style={[styles.algorithmText, { color: theme.colors.textSecondary }]}>
            • Phone closed 60+ min: Trending content
          </Text>
          <Text style={[styles.algorithmText, { color: theme.colors.textSecondary }]}>
            • Active usage: Live and interactive content
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
  },
  section: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  toggleInfo: {
    flex: 1,
    marginRight: 16,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  toggleDescription: {
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryButton: {
    width: '48%',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoIcon: {
    fontSize: 16,
    marginRight: 12,
  },
  infoText: {
    fontSize: 14,
    flex: 1,
  },
  algorithmInfo: {
    marginTop: 8,
  },
  algorithmText: {
    fontSize: 14,
    marginBottom: 4,
  },
});

export default LiveContentToggleComponent;

