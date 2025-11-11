/**
 * Holiday Icon Display
 * 
 * Displays most celebrated holiday icon next to Play button
 * Hover to see all holidays on the day (like coin stack)
 * Click to open AI research for quick reference
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MostCelebratedHolidayService from '../../services/MostCelebratedHolidayService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface HolidayIconDisplayProps {
  countryCode?: string;
  onAIRearch?: () => void;
}

const HolidayIconDisplay: React.FC<HolidayIconDisplayProps> = ({
  countryCode = 'US',
  onAIRearch,
}) => {
  const { user } = useAuth();
  const [holiday, setHoliday] = useState<any>(null);
  const [showHover, setShowHover] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const holidayService = MostCelebratedHolidayService.getInstance();

  useEffect(() => {
    loadHoliday();
  }, [countryCode]);

  const loadHoliday = async () => {
    setLoading(true);
    try {
      const mostCelebrated = await holidayService.getMostCelebratedHoliday(countryCode);
      setHoliday(mostCelebrated);
    } catch (error) {
      console.error('Error loading holiday:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = () => {
    setShowAIModal(true);
    onAIRearch?.();
  };

  if (!holiday) {
    return null;
  }

  return (
    <>
      <TouchableOpacity
        style={styles.container}
        onPress={handleClick}
        onMouseEnter={() => setShowHover(true)}
        onMouseLeave={() => setShowHover(false)}
      >
        <Text style={styles.emoji}>{holiday.emoji}</Text>
        {showHover && (
          <View style={styles.hoverTooltip}>
            <Text style={styles.hoverTitle}>{holiday.mostCelebrated.name}</Text>
            <Text style={styles.hoverSubtitle}>
              {holiday.allHolidays.length} {holiday.allHolidays.length === 1 ? 'holiday' : 'holidays'} today
            </Text>
            {holiday.allHolidays.length > 1 && (
              <View style={styles.allHolidaysList}>
                {holiday.allHolidays.map((h: any, index: number) => (
                  <Text key={index} style={styles.holidayItem}>
                    • {h.name}
                  </Text>
                ))}
              </View>
            )}
            <Text style={styles.hoverHint}>Click for AI research</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* AI Research Modal */}
      <Modal
        visible={showAIModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAIModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowAIModal(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>AI Research: {holiday.mostCelebrated.name}</Text>
              <TouchableOpacity onPress={() => setShowAIModal(false)}>
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalDescription}>
                {holiday.mostCelebrated.description}
              </Text>
              <Text style={styles.modalInfo}>
                Celebrated in {holiday.celebrationCount} countries
              </Text>
              {holiday.isAnomaly && (
                <View style={styles.anomalyBadge}>
                  <Text style={styles.anomalyText}>Special Holiday (Easter/Xmas)</Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginLeft: 8,
  },
  emoji: {
    fontSize: 24,
  },
  hoverTooltip: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    backgroundColor: '#1F2937',
    padding: 12,
    borderRadius: 8,
    minWidth: 200,
    zIndex: 1000,
  },
  hoverTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  hoverSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    marginBottom: 8,
  },
  allHolidaysList: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#374151',
    paddingTop: 8,
  },
  holidayItem: {
    color: '#D1D5DB',
    fontSize: 11,
    marginBottom: 4,
  },
  hoverHint: {
    color: '#10B981',
    fontSize: 10,
    marginTop: 8,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    maxWidth: '80%',
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalBody: {
    marginTop: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  modalInfo: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  anomalyBadge: {
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  anomalyText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },
});

export default HolidayIconDisplay;

