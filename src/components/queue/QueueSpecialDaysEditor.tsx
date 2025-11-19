/**
 * Queue Special Days Editor
 * 
 * Allows queue creators to set up special days for their queues using a calendar
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { QueueSpecialDay } from '../../services/CustomQueueService';
import HolidayService from '../../services/HolidayService';

interface QueueSpecialDaysEditorProps {
  visible: boolean;
  onClose: () => void;
  onSave: (specialDays: QueueSpecialDay[]) => void;
  initialSpecialDays?: QueueSpecialDay[];
  userCountryCode?: string;
}

const QueueSpecialDaysEditor: React.FC<QueueSpecialDaysEditorProps> = ({
  visible,
  onClose,
  onSave,
  initialSpecialDays = [],
  userCountryCode = 'US',
}) => {
  const { theme } = useTheme();
  const [specialDays, setSpecialDays] = useState<QueueSpecialDay[]>(initialSpecialDays);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [editingDay, setEditingDay] = useState<QueueSpecialDay | null>(null);
  const [availableHolidays, setAvailableHolidays] = useState<any[]>([]);

  const holidayService = HolidayService.getInstance();

  useEffect(() => {
    if (visible) {
      loadAvailableHolidays();
    }
  }, [visible, userCountryCode]);

  const loadAvailableHolidays = async () => {
    try {
      const holidays = await holidayService.getHolidaysForCountry(userCountryCode);
      setAvailableHolidays(holidays);
    } catch (error) {
      console.error('Error loading holidays:', error);
    }
  };

  const handleAddDay = () => {
    setEditingDay(null);
    setShowAddDayModal(true);
  };

  const handleEditDay = (day: QueueSpecialDay) => {
    setEditingDay(day);
    setShowAddDayModal(true);
  };

  const handleDeleteDay = (dayId: string) => {
    Alert.alert(
      'Delete Special Day',
      'Are you sure you want to delete this special day?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setSpecialDays(specialDays.filter((d) => d.dayId !== dayId));
          },
        },
      ]
    );
  };

  const handleSaveDay = (day: QueueSpecialDay) => {
    if (editingDay) {
      // Update existing day
      setSpecialDays(
        specialDays.map((d) => (d.dayId === editingDay.dayId ? day : d))
      );
    } else {
      // Add new day
      setSpecialDays([...specialDays, day]);
    }
    setShowAddDayModal(false);
    setEditingDay(null);
  };

  const handleSave = () => {
    onSave(specialDays);
    onClose();
  };

  const handleAddHoliday = (holiday: any) => {
    const newDay: QueueSpecialDay = {
      dayId: `holiday_${Date.now()}`,
      name: holiday.name,
      date: holiday.date,
      isRecurring: true,
      recurrenceType: 'yearly',
      isGlobal: holiday.global || false,
      regionCodes: holiday.countryCode ? [holiday.countryCode] : undefined,
      icon: holiday.icon,
      color: holiday.color,
      description: holiday.description,
    };
    setSpecialDays([...specialDays, newDay]);
  };

  const styles = createStyles(theme);

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent={false}
        onRequestClose={onClose}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Special Days</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Add Day Button */}
            <TouchableOpacity style={styles.addButton} onPress={handleAddDay}>
              <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
              <Text style={styles.addButtonText}>Add Special Day</Text>
            </TouchableOpacity>

            {/* Available Holidays */}
            {availableHolidays.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Available Holidays</Text>
                <Text style={styles.sectionSubtitle}>
                  Tap to add to your queue's special days
                </Text>
                {availableHolidays.slice(0, 10).map((holiday) => (
                  <TouchableOpacity
                    key={holiday.id}
                    style={styles.holidayItem}
                    onPress={() => handleAddHoliday(holiday)}
                  >
                    <View style={styles.holidayLeft}>
                      {holiday.icon && (
                        <Ionicons
                          name={holiday.icon as any}
                          size={20}
                          color={holiday.color || theme.colors.primary}
                        />
                      )}
                      <View style={styles.holidayInfo}>
                        <Text style={styles.holidayName}>{holiday.name}</Text>
                        <Text style={styles.holidayDate}>
                          {holiday.date.toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                    <Ionicons name="add" size={20} color={theme.colors.primary} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Custom Special Days */}
            {specialDays.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Your Special Days</Text>
                {specialDays.map((day) => (
                  <View key={day.dayId} style={styles.dayItem}>
                    <View style={styles.dayLeft}>
                      {day.icon && (
                        <Ionicons
                          name={day.icon as any}
                          size={20}
                          color={day.color || theme.colors.primary}
                        />
                      )}
                      <View style={styles.dayInfo}>
                        <Text style={styles.dayName}>{day.name}</Text>
                        <Text style={styles.dayDate}>
                          {day.date.toLocaleDateString()}
                          {day.isRecurring && ` (${day.recurrenceType})`}
                        </Text>
                        {day.isGlobal && (
                          <Text style={styles.globalTag}>Global</Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.dayActions}>
                      <TouchableOpacity
                        onPress={() => handleEditDay(day)}
                        style={styles.actionButton}
                      >
                        <Ionicons name="create" size={20} color={theme.colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteDay(day.dayId)}
                        style={styles.actionButton}
                      >
                        <Ionicons name="trash" size={20} color={theme.colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Add/Edit Day Modal */}
      {showAddDayModal && (
        <SpecialDayFormModal
          visible={showAddDayModal}
          onClose={() => {
            setShowAddDayModal(false);
            setEditingDay(null);
          }}
          onSave={handleSaveDay}
          initialDay={editingDay}
          theme={theme}
        />
      )}
    </>
  );
};

// Special Day Form Modal Component
interface SpecialDayFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (day: QueueSpecialDay) => void;
  initialDay?: QueueSpecialDay | null;
  theme: any;
}

const SpecialDayFormModal: React.FC<SpecialDayFormModalProps> = ({
  visible,
  onClose,
  onSave,
  initialDay,
  theme,
}) => {
  const [name, setName] = useState(initialDay?.name || '');
  const [date, setDate] = useState(
    initialDay?.date ? initialDay.date.toISOString().split('T')[0] : ''
  );
  const [isRecurring, setIsRecurring] = useState(initialDay?.isRecurring || false);
  const [recurrenceType, setRecurrenceType] = useState<
    'yearly' | 'monthly' | 'weekly'
  >(initialDay?.recurrenceType || 'yearly');
  const [isGlobal, setIsGlobal] = useState(initialDay?.isGlobal || false);
  const [regionCodes, setRegionCodes] = useState(
    initialDay?.regionCodes?.join(', ') || ''
  );
  const [icon, setIcon] = useState(initialDay?.icon || '');
  const [color, setColor] = useState(initialDay?.color || '#0047FF');
  const [description, setDescription] = useState(initialDay?.description || '');
  const [customButtonText, setCustomButtonText] = useState(
    initialDay?.customButtonText || ''
  );
  const [customButtonIcon, setCustomButtonIcon] = useState(
    initialDay?.customButtonIcon || ''
  );
  const [customButtonColor, setCustomButtonColor] = useState(
    initialDay?.customButtonColor || ''
  );

  const handleSave = () => {
    if (!name || !date) {
      Alert.alert('Error', 'Please fill in name and date');
      return;
    }

    const newDay: QueueSpecialDay = {
      dayId: initialDay?.dayId || `day_${Date.now()}`,
      name,
      date: new Date(date),
      isRecurring,
      recurrenceType: isRecurring ? recurrenceType : undefined,
      isGlobal,
      regionCodes: regionCodes ? regionCodes.split(',').map((r) => r.trim()) : undefined,
      icon: icon || undefined,
      color: color || undefined,
      description: description || undefined,
      customButtonText: customButtonText || undefined,
      customButtonIcon: customButtonIcon || undefined,
      customButtonColor: customButtonColor || undefined,
    };

    onSave(newDay);
  };

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {initialDay ? 'Edit Special Day' : 'Add Special Day'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g., Community Day"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date *</Text>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setIsRecurring(!isRecurring)}
            >
              <Text style={styles.label}>Recurring</Text>
              <Ionicons
                name={isRecurring ? 'checkbox' : 'square-outline'}
                size={24}
                color={theme.colors.primary}
              />
            </TouchableOpacity>

            {isRecurring && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Recurrence Type</Text>
                <View style={styles.optionRow}>
                  {['yearly', 'monthly', 'weekly'].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.optionButton,
                        recurrenceType === type && styles.optionButtonSelected,
                      ]}
                      onPress={() => setRecurrenceType(type as any)}
                    >
                      <Text
                        style={[
                          styles.optionButtonText,
                          recurrenceType === type && styles.optionButtonTextSelected,
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setIsGlobal(!isGlobal)}
            >
              <Text style={styles.label}>Global Day</Text>
              <Ionicons
                name={isGlobal ? 'checkbox' : 'square-outline'}
                size={24}
                color={theme.colors.primary}
              />
            </TouchableOpacity>

            {!isGlobal && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Region Codes (comma-separated)</Text>
                <TextInput
                  style={styles.input}
                  value={regionCodes}
                  onChangeText={setRegionCodes}
                  placeholder="US, CA, GB"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Icon (Ionicons name)</Text>
              <TextInput
                style={styles.input}
                value={icon}
                onChangeText={setIcon}
                placeholder="calendar"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Color</Text>
              <TextInput
                style={styles.input}
                value={color}
                onChangeText={setColor}
                placeholder="#0047FF"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholder="Optional description"
                placeholderTextColor={theme.colors.textSecondary}
                multiline
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Button Override (Optional)</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Custom Button Text</Text>
                <TextInput
                  style={styles.input}
                  value={customButtonText}
                  onChangeText={setCustomButtonText}
                  placeholder="Override button text for this day"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Custom Button Icon</Text>
                <TextInput
                  style={styles.input}
                  value={customButtonIcon}
                  onChangeText={setCustomButtonIcon}
                  placeholder="Override button icon"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Custom Button Color</Text>
                <TextInput
                  style={styles.input}
                  value={customButtonColor}
                  onChangeText={setCustomButtonColor}
                  placeholder="#FF0000"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Save Day</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    saveButton: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    content: {
      flex: 1,
      padding: 16,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 16,
      backgroundColor: theme.colors.primary,
      borderRadius: 8,
      marginBottom: 24,
    },
    addButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 8,
    },
    sectionSubtitle: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginBottom: 12,
    },
    holidayItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: 8,
      marginBottom: 8,
    },
    holidayLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    holidayInfo: {
      flex: 1,
    },
    holidayName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    holidayDate: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    dayItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: 8,
      marginBottom: 8,
    },
    dayLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    dayInfo: {
      flex: 1,
    },
    dayName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    dayDate: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    globalTag: {
      fontSize: 10,
      color: theme.colors.primary,
      marginTop: 4,
      fontWeight: '600',
    },
    dayActions: {
      flexDirection: 'row',
      gap: 8,
    },
    actionButton: {
      padding: 8,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      width: '90%',
      maxHeight: '80%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    modalBody: {
      padding: 16,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    input: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 14,
      color: theme.colors.text,
    },
    toggleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      marginBottom: 16,
    },
    optionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    optionButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    optionButtonSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    optionButtonText: {
      fontSize: 14,
      color: theme.colors.text,
    },
    optionButtonTextSelected: {
      color: '#FFFFFF',
    },
    saveButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
  });

export default QueueSpecialDaysEditor;

