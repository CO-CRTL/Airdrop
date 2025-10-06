import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DiscordUser, DiscordGuild } from '../../services/DiscordService';

interface DiscordSectionProps {
  discordUser: DiscordUser | null;
  discordGuilds: DiscordGuild[];
  onConnect: () => void;
  onDisconnect: () => void;
}

const DiscordSection: React.FC<DiscordSectionProps> = ({
  discordUser,
  discordGuilds,
  onConnect,
  onDisconnect,
}) => {
  const formatGuildName = (guild: DiscordGuild) => {
    return guild.name.length > 20 ? `${guild.name.substring(0, 20)}...` : guild.name;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="logo-discord" size={20} color="#5865F2" />
          <Text style={styles.title}>Discord</Text>
        </View>
        {discordUser ? (
          <TouchableOpacity onPress={onDisconnect} style={styles.disconnectButton}>
            <Ionicons name="log-out-outline" size={16} color="#EF4444" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={onConnect} style={styles.connectButton}>
            <Text style={styles.connectButtonText}>Connect</Text>
          </TouchableOpacity>
        )}
      </View>

      {discordUser ? (
        <View style={styles.connectedContent}>
          <View style={styles.userInfo}>
            <View style={styles.avatarContainer}>
              {discordUser.avatar ? (
                <Text style={styles.avatarText}>
                  {discordUser.username.charAt(0).toUpperCase()}
                </Text>
              ) : (
                <Ionicons name="person" size={16} color="#5865F2" />
              )}
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.username}>{discordUser.username}</Text>
              <Text style={styles.userId}>#{discordUser.discriminator}</Text>
            </View>
          </View>

          {discordGuilds.length > 0 && (
            <View style={styles.guildsSection}>
              <Text style={styles.guildsTitle}>Connected Servers ({discordGuilds.length})</Text>
              <View style={styles.guildsList}>
                {discordGuilds.slice(0, 3).map((guild) => (
                  <View key={guild.id} style={styles.guildItem}>
                    <View style={styles.guildIcon}>
                      {guild.icon ? (
                        <Text style={styles.guildIconText}>
                          {guild.name.charAt(0).toUpperCase()}
                        </Text>
                      ) : (
                        <Ionicons name="server" size={14} color="#6B7280" />
                      )}
                    </View>
                    <Text style={styles.guildName}>{formatGuildName(guild)}</Text>
                    {guild.owner && (
                      <Ionicons name="crown" size={12} color="#F59E0B" />
                    )}
                  </View>
                ))}
                {discordGuilds.length > 3 && (
                  <Text style={styles.moreGuilds}>
                    +{discordGuilds.length - 3} more
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.notConnectedContent}>
          <Ionicons name="logo-discord" size={32} color="#D1D5DB" />
          <Text style={styles.notConnectedTitle}>Connect Discord</Text>
          <Text style={styles.notConnectedDescription}>
            Link your Discord account to join token communities and get verified access to official channels.
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  connectButton: {
    backgroundColor: '#5865F2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  disconnectButton: {
    padding: 4,
  },
  connectedContent: {
    padding: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5865F2',
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  userId: {
    fontSize: 12,
    color: '#6B7280',
  },
  guildsSection: {
    marginTop: 8,
  },
  guildsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  guildsList: {
    gap: 6,
  },
  guildItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  guildIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  guildIconText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
  },
  guildName: {
    fontSize: 12,
    color: '#111827',
    flex: 1,
  },
  moreGuilds: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 4,
  },
  notConnectedContent: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  notConnectedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 8,
    marginBottom: 4,
  },
  notConnectedDescription: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default DiscordSection;
