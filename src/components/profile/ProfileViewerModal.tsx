import React from 'react';
import { Modal, View, Text, TouchableOpacity, Image, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BadgesService, { Badge } from '../../services/BadgesService';

interface ProfileViewerModalProps {
  visible: boolean;
  onClose: () => void;
  currentProfileImage?: string;
  walletAddress?: string;
}

const ProfileViewerModal: React.FC<ProfileViewerModalProps> = ({
  visible,
  onClose,
  currentProfileImage,
  walletAddress,
}) => {
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  // Get equipped NFT badges
  const nftBadges = React.useMemo(() => {
    const svc = BadgesService.getInstance();
    const ids = svc.getEquippedIds();
    const badges = ids.map(id => svc.getBadge(id)).filter(Boolean) as Badge[];
    return badges.filter(b => b.kind === 'nft' && b.meta?.imageUrl);
  }, [walletAddress]);

  // 3s cycling
  React.useEffect(() => {
    if (!visible || nftBadges.length === 0) return;
    const t = setInterval(() => {
      setSelectedIndex(prev => (prev + 1) % nftBadges.length);
    }, 3000);
    return () => clearInterval(t);
  }, [visible, nftBadges.length]);

  // Current image source
  const currentImage = React.useMemo(() => {
    if (nftBadges.length === 0) return currentProfileImage || '';
    return nftBadges[selectedIndex]?.meta?.imageUrl || currentProfileImage || '';
  }, [selectedIndex, nftBadges, currentProfileImage]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Profile</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>

          {/* Large profile image at top */}
          <View style={styles.imageContainer}>
            {currentImage ? (
              <Image source={{ uri: currentImage }} style={styles.largeImage} resizeMode="contain" />
            ) : (
              <View style={styles.placeholderImage}>
                <Ionicons name="person" size={64} color="#9CA3AF" />
              </View>
            )}
          </View>

          {/* NFT list below */}
          {nftBadges.length > 0 && (
            <View style={styles.listContainer}>
              <Text style={styles.listTitle}>Equipped Collectibles ({nftBadges.length})</Text>
              <ScrollView style={styles.list} horizontal showsHorizontalScrollIndicator={false}>
                {nftBadges.map((badge, idx) => (
                  <TouchableOpacity
                    key={badge.id}
                    style={[styles.nftItem, idx === selectedIndex && styles.nftItemSelected]}
                    onPress={() => setSelectedIndex(idx)}
                  >
                    <Image source={{ uri: badge.meta?.imageUrl || '' }} style={styles.nftThumb} />
                    {idx === selectedIndex && (
                      <View style={styles.selectedIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {nftBadges[selectedIndex] && (
                <View style={styles.metaPreview}>
                  <Text style={styles.metaTitle}>{nftBadges[selectedIndex].meta?.title || 'Untitled'}</Text>
                  {nftBadges[selectedIndex].meta?.policyId && (
                    <Text style={styles.metaSub}>Policy: {nftBadges[selectedIndex].meta.policyId.slice(0, 16)}...</Text>
                  )}
                </View>
              )}
            </View>
          )}

          {nftBadges.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No equipped NFTs</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  container: { backgroundColor: '#fff', borderRadius: 16, width: '90%', maxWidth: 400, maxHeight: '85%', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  imageContainer: { width: '100%', aspectRatio: 1, marginBottom: 20, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F3F4F6' },
  largeImage: { width: '100%', height: '100%' },
  placeholderImage: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  listContainer: { marginTop: 8 },
  listTitle: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 },
  list: { marginBottom: 12 },
  nftItem: { width: 80, height: 80, borderRadius: 8, marginRight: 12, position: 'relative', borderWidth: 2, borderColor: 'transparent' },
  nftItemSelected: { borderColor: '#10B981' },
  nftThumb: { width: '100%', height: '100%', borderRadius: 6 },
  selectedIndicator: { position: 'absolute', top: -4, right: -4, backgroundColor: '#fff', borderRadius: 10 },
  metaPreview: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  metaTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  metaSub: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  empty: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { color: '#6B7280' },
});

export default ProfileViewerModal;
