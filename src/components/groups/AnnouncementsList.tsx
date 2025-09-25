import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';

interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high';
  isRead: boolean;
  category: string;
}

interface AnnouncementsListProps {
  announcements: Announcement[];
  onAnnouncementPress: (announcement: Announcement) => void;
  onMarkAsRead: (announcementId: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

const AnnouncementsList: React.FC<AnnouncementsListProps> = ({
  announcements,
  onAnnouncementPress,
  onMarkAsRead,
  onRefresh,
  refreshing,
}) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return 'alert-circle';
      case 'medium': return 'information-circle';
      case 'low': return 'checkmark-circle';
      default: return 'ellipse';
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - timestamp.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now.getTime() - timestamp.getTime()) / (1000 * 60));
      return `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const unreadCount = announcements.filter(a => !a.isRead).length;

  return (
    <Card title={`Announcements ${unreadCount > 0 ? `(${unreadCount})` : ''}`}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {announcements.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="megaphone-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyTitle}>No Announcements</Text>
            <Text style={styles.emptyDescription}>
              Check back later for updates and important information.
            </Text>
          </View>
        ) : (
          announcements.map((announcement) => (
            <TouchableOpacity
              key={announcement.id}
              style={[
                styles.announcementItem,
                !announcement.isRead && styles.unreadItem
              ]}
              onPress={() => onAnnouncementPress(announcement)}
            >
              <View style={styles.announcementHeader}>
                <View style={styles.priorityContainer}>
                  <Ionicons
                    name={getPriorityIcon(announcement.priority)}
                    size={16}
                    color={getPriorityColor(announcement.priority)}
                  />
                  <Text style={[
                    styles.priorityText,
                    { color: getPriorityColor(announcement.priority) }
                  ]}>
                    {announcement.priority.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.timestamp}>
                  {formatTimestamp(announcement.timestamp)}
                </Text>
              </View>

              <Text style={[
                styles.announcementTitle,
                !announcement.isRead && styles.unreadTitle
              ]}>
                {announcement.title}
              </Text>

              <Text style={styles.announcementContent} numberOfLines={2}>
                {announcement.content}
              </Text>

              <View style={styles.announcementFooter}>
                <View style={styles.authorContainer}>
                  <Ionicons name="person" size={14} color="#6B7280" />
                  <Text style={styles.authorText}>{announcement.author}</Text>
                </View>
                <View style={styles.categoryContainer}>
                  <Text style={styles.categoryText}>{announcement.category}</Text>
                </View>
              </View>

              {!announcement.isRead && (
                <View style={styles.unreadIndicator} />
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 400,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  announcementItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    position: 'relative',
  },
  unreadItem: {
    backgroundColor: '#F8FAFC',
  },
  announcementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priorityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  unreadTitle: {
    fontWeight: '700',
  },
  announcementContent: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  announcementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  categoryContainer: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  categoryText: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  unreadIndicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#3154A5',
  },
});

export default AnnouncementsList;
