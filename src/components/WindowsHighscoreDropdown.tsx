/**
 * Windows Highscore Dropdown
 * Shows player's windows in chronological order
 * 
 * Features:
 * - Chronological window display (no gaps)
 * - Dropdown view of all windows
 * - Highscore information
 * - Player profile integration
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import WindowsHighscoreService, { PlayerWindow, WindowsHighscore } from '../services/WindowsHighscoreService';

interface WindowsHighscoreDropdownProps {
  userId: string;
  isExpanded: boolean;
  onToggle: () => void;
}

const WindowsHighscoreDropdown: React.FC<WindowsHighscoreDropdownProps> = ({
  userId,
  isExpanded,
  onToggle
}) => {
  const [highscore, setHighscore] = useState<WindowsHighscore | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadHighscore();
  }, [userId]);

  const loadHighscore = async () => {
    setIsLoading(true);
    try {
      const windowsService = WindowsHighscoreService.getInstance();
      const playerHighscore = await windowsService.getPlayerHighscore(userId);
      setHighscore(playerHighscore);
    } catch (error) {
      console.error('Error loading highscore:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (start: Date, end: Date) => {
    const duration = end.getTime() - start.getTime();
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  if (!highscore) {
    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.header} onPress={onToggle}>
          <Text style={styles.headerText}>Windows Highscore</Text>
          <Text style={styles.headerIcon}>{isExpanded ? '▼' : '▶'}</Text>
        </TouchableOpacity>
        {isExpanded && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.header} onPress={onToggle}>
        <View style={styles.headerContent}>
          <Text style={styles.headerText}>Windows Highscore</Text>
          <Text style={styles.headerSubtext}>
            {highscore.totalWindows} windows • {highscore.totalPyEarned.toFixed(2)} PY total
          </Text>
        </View>
        <Text style={styles.headerIcon}>{isExpanded ? '▼' : '▶'}</Text>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.dropdownContent}>
          {/* Highscore Summary */}
          <View style={styles.summaryContainer}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Windows:</Text>
              <Text style={styles.summaryValue}>{highscore.totalWindows}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total PY Earned:</Text>
              <Text style={styles.summaryValue}>{highscore.totalPyEarned.toFixed(2)} PY</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Average per Window:</Text>
              <Text style={styles.summaryValue}>{highscore.averagePyPerWindow.toFixed(2)} PY</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Global Rank:</Text>
              <Text style={styles.summaryValue}>#{highscore.rank}</Text>
            </View>
            {highscore.bestWindow && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Best Window:</Text>
                <Text style={styles.summaryValue}>
                  Window #{highscore.bestWindow.windowNumber} ({highscore.bestWindow.pyEarned.toFixed(2)} PY)
                </Text>
              </View>
            )}
          </View>

          {/* Windows List */}
          <View style={styles.windowsContainer}>
            <Text style={styles.windowsTitle}>All Windows (Chronological)</Text>
            <ScrollView style={styles.windowsList} nestedScrollEnabled>
              {highscore.windows.map((window, index) => (
                <View key={window.windowId} style={styles.windowItem}>
                  <View style={styles.windowHeader}>
                    <Text style={styles.windowNumber}>Window #{window.windowNumber}</Text>
                    <Text style={styles.windowStatus}>
                      {window.isCompleted ? '✅ Completed' : '🔄 Active'}
                    </Text>
                  </View>
                  
                  <View style={styles.windowDetails}>
                    <Text style={styles.windowDate}>
                      {formatDate(window.windowStart)} - {formatDate(window.windowEnd)}
                    </Text>
                    <Text style={styles.windowDuration}>
                      Duration: {formatDuration(window.windowStart, window.windowEnd)}
                    </Text>
                  </View>

                  <View style={styles.windowEarnings}>
                    <View style={styles.earningItem}>
                      <Text style={styles.earningLabel}>PY Earned:</Text>
                      <Text style={styles.earningValue}>{window.pyEarned.toFixed(2)} PY</Text>
                    </View>
                    <View style={styles.earningItem}>
                      <Text style={styles.earningLabel}>Airdrops Received:</Text>
                      <Text style={styles.earningValue}>{window.airdropsReceived}</Text>
                    </View>
                    <View style={styles.earningItem}>
                      <Text style={styles.earningLabel}>Queue Position:</Text>
                      <Text style={styles.earningValue}>#{window.queuePosition + 1}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    margin: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  headerContent: {
    flex: 1,
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  headerSubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  headerIcon: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 8,
  },
  dropdownContent: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  summaryContainer: {
    padding: 16,
    backgroundColor: '#F9FAFB',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
  },
  windowsContainer: {
    padding: 16,
  },
  windowsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  windowsList: {
    maxHeight: 300,
  },
  windowItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  windowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  windowNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  windowStatus: {
    fontSize: 12,
    color: '#6B7280',
  },
  windowDetails: {
    marginBottom: 8,
  },
  windowDate: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  windowDuration: {
    fontSize: 12,
    color: '#6B7280',
  },
  windowEarnings: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  earningItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  earningLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 4,
  },
  earningValue: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
  },
});

export default WindowsHighscoreDropdown;
