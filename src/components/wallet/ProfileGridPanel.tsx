import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import { OAUTH_PROVIDERS } from '../../config/OAuthProviderConfig';

type AutoLockPreset = 'off' | '5m' | '15m' | '1h';

interface ProfileGridPanelProps {
  onSelectProvider: (providerId: string) => void;
}

const ProfileGridPanel: React.FC<ProfileGridPanelProps> = ({ onSelectProvider }) => {
  const { getAutoSignOutConfig, configureAutoSignOut } = useAuth();
  const [autoLock, setAutoLock] = useState<AutoLockPreset>('off');

  useEffect(() => {
    const cfg = getAutoSignOutConfig?.();
    if (cfg?.enabled) {
      if (cfg.timeoutMs <= 0) setAutoLock('off');
      else if (cfg.timeoutMs <= 5 * 60 * 1000) setAutoLock('5m');
      else if (cfg.timeoutMs <= 15 * 60 * 1000) setAutoLock('15m');
      else setAutoLock('1h');
    } else {
      setAutoLock('off');
    }
  }, [getAutoSignOutConfig]);

  const cycleAutoLock = () => {
    const order: AutoLockPreset[] = ['off', '5m', '15m', '1h'];
    const idx = order.indexOf(autoLock);
    const next = order[(idx + 1) % order.length];
    setAutoLock(next);
    const mapping: Record<AutoLockPreset, { enabled: boolean; timeoutMs: number }> = {
      off: { enabled: false, timeoutMs: 0 },
      '5m': { enabled: true, timeoutMs: 5 * 60 * 1000 },
      '15m': { enabled: true, timeoutMs: 15 * 60 * 1000 },
      '1h': { enabled: true, timeoutMs: 60 * 60 * 1000 },
    };
    configureAutoSignOut?.(mapping[next]);
  };

  // 3x7 grid tiles: Profile, Watchlist, Bio, OAuth providers (subset), plus placeholders
  const oauthTiles = useMemo(() => OAUTH_PROVIDERS.slice(0, 8), []); // fit grid with a few

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <TouchableOpacity style={[styles.controlBtn, { backgroundColor: '#3154A5' }]} onPress={() => Alert.alert('Post', 'Post to all allowed platforms')}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.controlBtnText}>Post</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.controlBtn, { backgroundColor: '#10B981' }]} onPress={() => Alert.alert('Gift', 'Airdrop flow coming soon')}>
          <Ionicons name="gift" size={18} color="#fff" />
          <Text style={styles.controlBtnText}>Gift</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.controlBtn, { backgroundColor: '#6B7280' }]} onPress={cycleAutoLock}>
          <Ionicons name="time" size={18} color="#fff" />
          <Text style={styles.controlBtnText}>{autoLock.toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.grid}>
        {/* Display Tile */}
        <View style={[styles.tile, styles.profileTile]}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={28} color="#fff" />
          </View>
          <Text style={styles.tileTitle}>Display Picture</Text>
          <Text style={styles.tileSub}>NFT-ready avatar</Text>
        </View>

        {/* Watchlist Tile */}
        <View style={styles.tile}>
          <Ionicons name="eye" size={20} color="#3154A5" />
          <Text style={styles.tileTitle}>Watchlist</Text>
          <Text style={styles.tileSub}>Track assets</Text>
        </View>

        {/* Bio Tile */}
        <View style={styles.tile}>
          <Ionicons name="create" size={20} color="#3154A5" />
          <Text style={styles.tileTitle}>Bio</Text>
          <Text style={styles.tileSub}>Tell your story</Text>
        </View>

        {/* OAuth Tiles */}
        {oauthTiles.map((p) => (
          <TouchableOpacity key={p.id} style={styles.tile} onPress={() => onSelectProvider(p.id)}>
            <Ionicons name={p.icon as any} size={20} color={p.color} />
            <Text style={styles.tileTitle}>{p.displayName}</Text>
            <Text style={styles.tileSub}>Settings</Text>
          </TouchableOpacity>
        ))}

        {/* Fill remaining to approach 3x7 look */}
        {Array.from({ length: Math.max(0, 21 - (3 + oauthTiles.length)) }).map((_, idx) => (
          <View key={`pad_${idx}`} style={styles.tile}>
            <Ionicons name="grid" size={20} color="#9CA3AF" />
            <Text style={styles.tileTitle}>Slot</Text>
            <Text style={styles.tileSub}>Coming soon</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  topControls: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  controlBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    width: '31%',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  profileTile: {
    alignItems: 'center',
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  tileSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
});

export default ProfileGridPanel;


