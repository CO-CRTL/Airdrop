import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BadgesService, { Badge } from '../../services/BadgesService';

interface BadgeStripProps {
  maxVisible?: number; // defaults to 7
  onOpenManager?: () => void; // open badge manager/equip UI
  onBadgePress?: (badge: Badge) => void; // show metadata modal
  overflowImageUri?: string; // optional Ikigai-style image for "+N"
}

const BadgeStrip: React.FC<BadgeStripProps> = ({ maxVisible = 7, onOpenManager, onBadgePress, overflowImageUri }) => {
  const [visible, setVisible] = React.useState<Badge[]>([]);
  const [overflowCount, setOverflowCount] = React.useState(0);

  const refresh = React.useCallback(() => {
    const svc = BadgesService.getInstance();
    const res = svc.getVisibleAndOverflow(maxVisible);
    setVisible(res.visible);
    setOverflowCount(res.overflow.length);
  }, [maxVisible]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const renderBadgeIcon = (badge: Badge) => {
    // If icon string looks like a URL, render Image; otherwise render Ionicons name
    const isUrl = /^https?:\/\//i.test(badge.icon);
    if (isUrl) {
      return <Image source={{ uri: badge.icon }} style={styles.imgIcon} />;
    }
    return <Ionicons name={badge.icon as any} size={14} color="#111827" />;
  };

  return (
    <View style={styles.row}>
      {visible.map(b => (
        <TouchableOpacity
          key={b.id}
          style={styles.badge}
          onPress={() => onBadgePress && onBadgePress(b)}
          activeOpacity={0.7}
        >
          {renderBadgeIcon(b)}
        </TouchableOpacity>
      ))}
      {overflowCount > 0 && (
        <TouchableOpacity style={[styles.badge, styles.overflow]} onPress={onOpenManager}>
          {overflowImageUri ? (
            <View style={styles.overflowWrap}>
              <Image source={{ uri: overflowImageUri }} style={styles.overflowImg} />
              <View style={styles.plusOverlay}><Text style={styles.plusText}>+{overflowCount}</Text></View>
            </View>
          ) : (
            <Text style={styles.overflowText}>+{overflowCount}</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  imgIcon: { width: 14, height: 14, borderRadius: 2 },
  overflow: { backgroundColor: '#E5E7EB' },
  overflowText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  overflowWrap: { position: 'relative', width: 22, height: 22, borderRadius: 11, overflow: 'hidden' },
  overflowImg: { width: 22, height: 22 },
  plusOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  plusText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 4 },
});

export default BadgeStrip;


