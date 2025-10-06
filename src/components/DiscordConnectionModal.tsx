import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebBrowser } from 'expo-web-browser';
import DiscordService, { DiscordUser, DiscordGuild } from '../services/DiscordService';

interface DiscordConnectionModalProps {
  isVisible: boolean;
  onClose: () => void;
  onConnected: (user: DiscordUser, guilds: DiscordGuild[]) => void;
}

const DiscordConnectionModal: React.FC<DiscordConnectionModalProps> = ({
  isVisible,
  onClose,
  onConnected,
}) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);
  const [discordGuilds, setDiscordGuilds] = useState<DiscordGuild[]>([]);
  const [selectedGuilds, setSelectedGuilds] = useState<Set<string>>(new Set());

  const discordService = DiscordService.getInstance();

  useEffect(() => {
    if (isVisible) {
      // Check if already connected
      if (discordService.isAuthenticated()) {
        const user = discordService.getCurrentUser();
        const guilds = discordService.getUserGuilds();
        setDiscordUser(user);
        setDiscordGuilds(guilds);
      }
    }
  }, [isVisible]);

  const handleConnectDiscord = async () => {
    try {
      setIsConnecting(true);
      
      // Get OAuth URL
      const oauthUrl = discordService.getOAuthUrl();
      
      // Open browser for OAuth
      const result = await WebBrowser.openAuthSessionAsync(
        oauthUrl,
        'YOUR_REDIRECT_URI', // This should match your Discord app's redirect URI
        {
          showInRecents: true,
        }
      );

      if (result.type === 'success' && result.url) {
        // Extract code and state from URL
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');

        if (code && state) {
          // Exchange code for token
          const success = await discordService.exchangeCodeForToken(code, state);
          
          if (success) {
            const user = discordService.getCurrentUser();
            const guilds = discordService.getUserGuilds();
            
            if (user) {
              setDiscordUser(user);
              setDiscordGuilds(guilds);
              Alert.alert('Success', 'Discord account connected successfully!');
            }
          } else {
            Alert.alert('Error', 'Failed to connect Discord account. Please try again.');
          }
        } else {
          Alert.alert('Error', 'Invalid response from Discord. Please try again.');
        }
      } else if (result.type === 'cancel') {
        // User cancelled
        console.log('Discord OAuth cancelled by user');
      }
    } catch (error) {
      console.error('Error connecting Discord:', error);
      Alert.alert('Error', 'Failed to connect Discord account. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleGuildToggle = (guildId: string) => {
    const newSelected = new Set(selectedGuilds);
    if (newSelected.has(guildId)) {
      newSelected.delete(guildId);
    } else {
      newSelected.add(guildId);
    }
    setSelectedGuilds(newSelected);
  };

  const handleCompleteConnection = () => {
    if (discordUser && selectedGuilds.size > 0) {
      const selectedGuildObjects = discordGuilds.filter(guild => 
        selectedGuilds.has(guild.id)
      );
      onConnected(discordUser, selectedGuildObjects);
      onClose();
    } else {
      Alert.alert('Selection Required', 'Please select at least one Discord server to continue.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await discordService.disconnect();
      setDiscordUser(null);
      setDiscordGuilds([]);
      setSelectedGuilds(new Set());
      Alert.alert('Disconnected', 'Discord account has been disconnected.');
    } catch (error) {
      console.error('Error disconnecting Discord:', error);
      Alert.alert('Error', 'Failed to disconnect Discord account.');
    }
  };

  const formatGuildName = (guild: DiscordGuild) => {
    return guild.name.length > 20 ? `${guild.name.substring(0, 20)}...` : guild.name;
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="logo-discord" size={24} color="#5865F2" />
              <Text style={styles.title}>Connect Discord</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {!discordUser ? (
              // Not connected - show connect button
              <View style={styles.connectSection}>
                <View style={styles.connectIcon}>
                  <Ionicons name="logo-discord" size={64} color="#5865F2" />
                </View>
                <Text style={styles.connectTitle}>Link Your Discord Account</Text>
                <Text style={styles.connectDescription}>
                  Connect your Discord account to join token communities and get verified access to official channels.
                </Text>
                
                <TouchableOpacity
                  style={[styles.connectButton, isConnecting && styles.connectButtonDisabled]}
                  onPress={handleConnectDiscord}
                  disabled={isConnecting}
                >
                  {isConnecting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="logo-discord" size={20} color="#fff" />
                      <Text style={styles.connectButtonText}>Connect Discord</Text>
                    </>
                  )}
                </TouchableOpacity>

                <Text style={styles.privacyNote}>
                  We only access your basic profile and server list. Your messages and private data remain private.
                </Text>
              </View>
            ) : (
              // Connected - show guild selection
              <View style={styles.connectedSection}>
                <View style={styles.userInfo}>
                  <View style={styles.avatarContainer}>
                    {discordUser.avatar ? (
                      <Text style={styles.avatarText}>
                        {discordUser.username.charAt(0).toUpperCase()}
                      </Text>
                    ) : (
                      <Ionicons name="person" size={24} color="#5865F2" />
                    )}
                  </View>
                  <View style={styles.userDetails}>
                    <Text style={styles.username}>{discordUser.username}</Text>
                    <Text style={styles.userId}>#{discordUser.discriminator}</Text>
                  </View>
                  <TouchableOpacity onPress={handleDisconnect} style={styles.disconnectButton}>
                    <Ionicons name="log-out-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.guildsTitle}>Select Discord Servers</Text>
                <Text style={styles.guildsDescription}>
                  Choose which Discord servers you want to connect with this app.
                </Text>

                <View style={styles.guildsList}>
                  {discordGuilds.map((guild) => (
                    <TouchableOpacity
                      key={guild.id}
                      style={[
                        styles.guildItem,
                        selectedGuilds.has(guild.id) && styles.guildItemSelected
                      ]}
                      onPress={() => handleGuildToggle(guild.id)}
                    >
                      <View style={styles.guildLeft}>
                        <View style={styles.guildIcon}>
                          {guild.icon ? (
                            <Text style={styles.guildIconText}>
                              {guild.name.charAt(0).toUpperCase()}
                            </Text>
                          ) : (
                            <Ionicons name="server" size={20} color="#6B7280" />
                          )}
                        </View>
                        <View style={styles.guildInfo}>
                          <Text style={styles.guildName}>{formatGuildName(guild)}</Text>
                          {guild.owner && (
                            <Text style={styles.guildOwner}>Owner</Text>
                          )}
                        </View>
                      </View>
                      <View style={styles.guildRight}>
                        {selectedGuilds.has(guild.id) ? (
                          <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                        ) : (
                          <Ionicons name="ellipse-outline" size={24} color="#D1D5DB" />
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                {discordGuilds.length === 0 && (
                  <View style={styles.noGuilds}>
                    <Ionicons name="server-outline" size={48} color="#D1D5DB" />
                    <Text style={styles.noGuildsText}>No Discord servers found</Text>
                    <Text style={styles.noGuildsSubtext}>
                      Make sure you're a member of at least one Discord server
                    </Text>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          {discordUser && (
            <View style={styles.footer}>
              <TouchableOpacity
                style={[
                  styles.completeButton,
                  selectedGuilds.size === 0 && styles.completeButtonDisabled
                ]}
                onPress={handleCompleteConnection}
                disabled={selectedGuilds.size === 0}
              >
                <Text style={styles.completeButtonText}>
                  Complete Connection ({selectedGuilds.size} servers)
                </Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  connectSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  connectIcon: {
    marginBottom: 20,
  },
  connectTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  connectDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#5865F2',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
  },
  connectButtonDisabled: {
    opacity: 0.6,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  privacyNote: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  connectedSection: {
    flex: 1,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#5865F2',
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  userId: {
    fontSize: 14,
    color: '#6B7280',
  },
  disconnectButton: {
    padding: 8,
  },
  guildsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  guildsDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  guildsList: {
    marginBottom: 20,
  },
  guildItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  guildItemSelected: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  guildLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  guildIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  guildIconText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  guildInfo: {
    flex: 1,
  },
  guildName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  guildOwner: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  guildRight: {
    marginLeft: 12,
  },
  noGuilds: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noGuildsText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 4,
  },
  noGuildsSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  completeButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DiscordConnectionModal;
