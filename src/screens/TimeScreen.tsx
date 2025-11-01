import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import RemindersService from '../services/RemindersService';
import type { Reminder } from '../types/reminders';
import { useNavigation } from '@react-navigation/native';

const TimeScreen: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigation = useNavigation<any>();
  const [now, setNow] = useState<Date>(new Date());
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const remindersService = useMemo(() => RemindersService.getInstance(), []);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const list = await remindersService.list(user.userId);
      setReminders(list);
    };
    load();
  }, [user, remindersService]);

  const addReminder = async () => {
    if (!user || !title.trim()) return;
    const created = await remindersService.create(user.userId, { title: title.trim(), notes: notes.trim() || undefined });
    setTitle('');
    setNotes('');
    setReminders(prev => [created, ...prev]);
  };

  const toggleDone = async (reminder: Reminder) => {
    if (!user) return;
    const updated = await remindersService.update(user.userId, reminder.id, {
      status: reminder.status === 'done' ? 'pending' : 'done',
    });
    if (updated) setReminders(prev => prev.map(r => (r.id === reminder.id ? updated : r)));
  };

  const removeReminder = async (reminder: Reminder) => {
    if (!user) return;
    await remindersService.delete(user.userId, reminder.id);
    setReminders(prev => prev.filter(r => r.id !== reminder.id));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}> 
      <AppHeader title="Time" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time" size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Clock</Text>
          </View>
          <Text style={[styles.clockText, { color: theme.colors.text }]}>{now.toLocaleTimeString()}</Text>
          <Text style={[styles.clockSubText, { color: theme.colors.textSecondary }]}>{now.toDateString()}</Text>
        </View>

        <View style={[styles.row, { gap: 12 }]}> 
          <TouchableOpacity
            style={[styles.navCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => navigation.navigate('Calendar')}
          >
            <Ionicons name="calendar" size={24} color={theme.colors.primary} />
            <Text style={[styles.navCardTitle, { color: theme.colors.text }]}>Open Calendar</Text>
            <Text style={[styles.navCardSubtitle, { color: theme.colors.textSecondary }]}>View events and schedules</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="notifications" size={20} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Reminders</Text>
          </View>

          <View style={styles.addRow}>
            <TextInput
              placeholder="Add a reminder"
              placeholderTextColor={theme.colors.textSecondary}
              value={title}
              onChangeText={setTitle}
              style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
            />
            <TouchableOpacity
              onPress={addReminder}
              style={[styles.addButton, { backgroundColor: theme.colors.primary }]}>
              <Ionicons name="add" size={20} color={theme.colors.surface} />
            </TouchableOpacity>
          </View>
          <TextInput
            placeholder="Notes (optional)"
            placeholderTextColor={theme.colors.textSecondary}
            value={notes}
            onChangeText={setNotes}
            style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.text }]}
          />

          {reminders.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="notifications-off" size={48} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>No reminders yet</Text>
            </View>
          ) : (
            reminders.map(r => (
              <View key={r.id} style={[styles.reminderItem, { borderColor: theme.colors.border }]}> 
                <TouchableOpacity onPress={() => toggleDone(r)} style={styles.reminderLeft}>
                  <Ionicons
                    name={r.status === 'done' ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={r.status === 'done' ? theme.colors.primary : theme.colors.textSecondary}
                  />
                  <View style={styles.reminderTextContainer}>
                    <Text style={[styles.reminderTitle, { color: theme.colors.text, textDecorationLine: r.status === 'done' ? 'line-through' : 'none' }]}>
                      {r.title}
                    </Text>
                    {!!r.notes && (
                      <Text style={[styles.reminderNotes, { color: theme.colors.textSecondary }]}>{r.notes}</Text>
                    )}
                  </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => removeReminder(r)}>
                  <Ionicons name="trash" size={20} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  clockText: {
    fontSize: 36,
    fontWeight: '700',
  },
  clockSubText: {
    marginTop: 4,
    fontSize: 14,
  },
  row: { flexDirection: 'row' },
  navCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  navCardTitle: { fontSize: 16, fontWeight: '600', marginTop: 8 },
  navCardSubtitle: { fontSize: 12, marginTop: 4 },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: { alignItems: 'center', paddingVertical: 24 },
  emptyText: { marginTop: 8, fontSize: 14 },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  reminderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 as any, flex: 1 },
  reminderTextContainer: { flex: 1 },
  reminderTitle: { fontSize: 16, fontWeight: '600' },
  reminderNotes: { fontSize: 12, marginTop: 2 },
});

export default TimeScreen;





