import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { DiscordGuild, DiscordUser } from '../../services/DiscordService';

interface DiscordSectionProps {
  discordUser: DiscordUser | null;
  discordGuilds: DiscordGuild[];
  onConnect: () => void;
  onDisconnect: () => void;
}

const DiscordSection: React.FC<DiscordSectionProps> = ({
  discordUser,
  onConnect,
  onDisconnect,
}) => (
  <View style={styles.container}>
    <Text style={styles.title}>Discord</Text>
    {discordUser ? (
      <TouchableOpacity onPress={onDisconnect}>
        <Text style={styles.action}>Disconnect</Text>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity onPress={onConnect}>
        <Text style={styles.action}>Connect</Text>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  action: { color: '#5865F2', fontWeight: '600' },
});

export default DiscordSection;
