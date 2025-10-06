import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProfileHighlightsProps {
  biggestWinAda: number;
  totalAdaReward: number;
  profileViews: number;
  joinDateIso: string;
  timeOnline: number; // minutes online today
}

const formatAda = (n: number) => `${n.toFixed(2)} ADA`;
const formatPy = (n: number) => `${n.toFixed(2)} Py`;
const formatDate = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  const deviceLocale = (typeof Intl !== 'undefined' && typeof (Intl as any).DateTimeFormat === 'function')
    ? (Intl as any).DateTimeFormat().resolvedOptions().locale
    : 'en-GB';
  return d.toLocaleDateString(deviceLocale || 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
};
const formatTimeOnline = (minutes: number) => {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

const Item = ({ icon, color, label, value }: { icon: keyof typeof Ionicons.glyphMap; color: string; label: string; value: string }) => (
  <View style={styles.item}>
    <View style={[styles.iconBubble, { backgroundColor: `${color}20` }]}>
      <Ionicons name={icon as any} size={18} color={color} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  </View>
);

const ProfileHighlights: React.FC<ProfileHighlightsProps> = ({ biggestWinAda, totalAdaReward, profileViews, joinDateIso, timeOnline }) => {
  return (
    <View style={styles.container}>
      <Item icon="trophy-outline" color="#F59E0B" label="Biggest Win" value={formatAda(biggestWinAda)} />
      <Item icon="wallet-outline" color="#3154A5" label="Total ADA reward" value={formatAda(totalAdaReward)} />
      <Item icon="eye-outline" color="#10B981" label="Profile Views" value={String(profileViews)} />
      <Item icon="time-outline" color="#8B5CF6" label="Time Online" value={formatTimeOnline(timeOnline)} />
      <Item icon="calendar-outline" color="#6B7280" label="Join Date" value={formatDate(joinDateIso)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  item: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  value: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    color: '#6B7280',
  },
});

export default ProfileHighlights;


