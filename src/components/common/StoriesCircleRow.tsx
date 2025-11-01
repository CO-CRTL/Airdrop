import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Modal,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface StorySource {
  id: string;
  name: string;
  icon: string;
  color: string;
  avatar?: string;
  hasNewStories?: boolean;
  type: 'live' | 'story';
}

interface StoriesCircleRowProps {
  stories: StorySource[];
  onStoryPress: (story: StorySource) => void;
  circleSize?: number;
}

const StoriesCircleRow: React.FC<StoriesCircleRowProps> = ({
  stories,
  onStoryPress,
  circleSize = 70
}) => {
  const { theme } = useTheme();
  const [expandedStory, setExpandedStory] = useState<StorySource | null>(null);

  const handleCirclePress = (story: StorySource) => {
    setExpandedStory(story);
    onStoryPress(story);
  };

  const closeExpandedView = () => {
    setExpandedStory(null);
  };

  return (
    <>
      <View style={styles.container}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {stories.map((story) => (
            <TouchableOpacity
              key={story.id}
              style={styles.storyCircleContainer}
              onPress={() => handleCirclePress(story)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.storyCircle,
                  {
                    width: circleSize,
                    height: circleSize,
                    borderColor: story.hasNewStories ? story.color : theme.colors.border,
                    borderWidth: story.hasNewStories ? 3 : 2,
                  }
                ]}
              >
                {story.avatar ? (
                  <Image
                    source={{ uri: story.avatar }}
                    style={[styles.storyImage, { width: circleSize - 6, height: circleSize - 6 }]}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.storyIconContainer, { backgroundColor: story.color }]}>
                    <Ionicons
                      name={story.icon as any}
                      size={circleSize * 0.4}
                      color="#FFFFFF"
                    />
                  </View>
                )}
                {story.type === 'live' && (
                  <View style={[styles.liveBadge, { backgroundColor: '#FF0000' }]}>
                    <Text style={styles.liveBadgeText}>LIVE</Text>
                  </View>
                )}
              </View>
              <Text
                style={[styles.storyLabel, { color: theme.colors.text }]}
                numberOfLines={1}
              >
                {story.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Expanded Story Modal */}
      {expandedStory && (
        <Modal
          visible={!!expandedStory}
          animationType="slide"
          transparent={false}
          onRequestClose={closeExpandedView}
        >
          <View style={[styles.expandedContainer, { backgroundColor: theme.colors.background }]}>
            <View style={styles.expandedHeader}>
              <TouchableOpacity onPress={closeExpandedView} style={styles.closeButton}>
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
              <Text style={[styles.expandedTitle, { color: theme.colors.text }]}>
                {expandedStory.name}
              </Text>
            </View>

            {/* Content Area - This would show the actual live/story content */}
            <View style={styles.expandedContent}>
              <Text style={[styles.comingSoonText, { color: theme.colors.textSecondary }]}>
                {expandedStory.type === 'live' ? 'Live content will appear here' : 'Story content will appear here'}
              </Text>
              <Ionicons
                name={expandedStory.icon as any}
                size={64}
                color={expandedStory.color}
                style={styles.expandedIcon}
              />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  storyCircleContainer: {
    alignItems: 'center',
    marginHorizontal: 8,
    width: 80,
  },
  storyCircle: {
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  storyImage: {
    borderRadius: 999,
  },
  storyIconContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999,
  },
  liveBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderBottomLeftRadius: 999,
    borderBottomRightRadius: 999,
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  storyLabel: {
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '500',
  },
  expandedContainer: {
    flex: 1,
  },
  expandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    marginRight: 12,
  },
  expandedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  expandedContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  comingSoonText: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  expandedIcon: {
    marginTop: 20,
  },
});

export default StoriesCircleRow;



