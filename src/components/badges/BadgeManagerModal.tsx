import React from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BadgesService, { Badge } from '../../services/BadgesService';

interface BadgeManagerModalProps {
  visible: boolean;
  onClose: () => void;
  onShowMetadata?: (badge: Badge) => void;
}

const BadgeManagerModal: React.FC<BadgeManagerModalProps> = ({ visible, onClose, onShowMetadata }) => {
  const [available, setAvailable] = React.useState<Badge[]>([]);
  const [equippedIds, setEquippedIds] = React.useState<string[]>([]);

  const svc = BadgesService.getInstance();

  const refresh = React.useCallback(() => {
    setAvailable(svc.getAvailableBadges());
    setEquippedIds(svc.getEquippedIds());
  }, [svc]);

  React.useEffect(() => {
    if (visible) refresh();
  }, [visible, refresh]);

  const isEquipped = (id: string) => equippedIds.includes(id);

  const toggleEquip = async (id: string) => {
    if (isEquipped(id)) {
      await svc.unequip(id);
    } else {
      await svc.equip(id);
    }
    refresh();
  };

  const moveToFront = async (id: string) => {
    const next = [id, ...equippedIds.filter(x => x !== id)];
    svc.setEquippedIds(next);
    await svc.saveEquipped();
    refresh();
  };

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Manage Badges</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={20} color="#111827" /></TouchableOpacity>
          </View>
          <Text style={styles.sub}>Tap to equip/unequip. Long-press to push to front.</Text>
          <ScrollView style={{ marginTop: 8 }}>
            {available.map(b => (
              <TouchableOpacity
                key={b.id}
                style={[styles.row, isEquipped(b.id) && styles.rowEquipped]}
                onPress={() => toggleEquip(b.id)}
                onLongPress={() => moveToFront(b.id)}
              >
                <View style={styles.rowLeft}>
                  <Ionicons name={(b.icon as any) || 'pricetag-outline'} size={16} color="#111827" />
                  <Text style={styles.rowTitle}>{b.meta?.title || b.id}</Text>
                </View>
                <View style={styles.rowRight}>
                  {onShowMetadata && (
                    <TouchableOpacity style={styles.metaBtn} onPress={() => onShowMetadata(b)}>
                      <Ionicons name="information-circle-outline" size={16} color="#3154A5" />
                      <Text style={styles.metaText}>Meta</Text>
                    </TouchableOpacity>
                  )}
                  {isEquipped(b.id) ? (
                    <Text style={styles.eqText}>Equipped</Text>
                  ) : (
                    <Text style={styles.avText}>Available</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 12, borderTopRightRadius: 12, padding: 16, maxHeight: '80%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  sub: { color: '#6B7280', marginTop: 4 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowEquipped: { backgroundColor: '#F9FAFB' },
  rowLeft: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  rowTitle: { color: '#111827', fontWeight: '600' },
  rowRight: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  metaBtn: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  metaText: { color: '#3154A5', fontWeight: '600' },
  eqText: { color: '#065F46', fontWeight: '700' },
  avText: { color: '#6B7280', fontWeight: '600' },
});

export default BadgeManagerModal;


