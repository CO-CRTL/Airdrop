import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import TrendingStatsCard from '../components/trending/TrendingStatsCard';

interface Server {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  isOfficial: boolean;
  isJoined: boolean;
  iconUrl?: string;
  joinDate?: string;
  newJoinsToday?: number;
}

const ServersScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    setLoading(true);
    try {
      // Mock data for now - replace with real Discord API calls
      const mockServers: Server[] = [
        {
          id: 'snek-official',
          name: 'Snek Official',
          description: 'Official Snek community server',
          memberCount: 15420,
          isOfficial: true,
          isJoined: true,
          newJoinsToday: 127,
        },
        {
          id: 'cardano-traders',
          name: 'Cardano Traders',
          description: 'Trading discussions and market analysis',
          memberCount: 8932,
          isOfficial: false,
          isJoined: false,
          newJoinsToday: 45,
        },
        {
          id: 'defi-cardano',
          name: 'DeFi on Cardano',
          description: 'Decentralized finance projects and discussions',
          memberCount: 5678,
          isOfficial: false,
          isJoined: true,
          newJoinsToday: 23,
        },
      ];

      setServers(mockServers);
    } catch (error) {
      console.error('Error loading servers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinServer = async (serverId: string) => {
    try {
      // Implement Discord OAuth join flow
      console.log('Joining server:', serverId);
      
      // For now, simulate join process
      setServers(prev => prev.map(s => 
        s.id === serverId ? { ...s, isJoined: true } : s
      ));
      
      // TODO: Implement actual Discord invite link opening
      // const inviteLink = await getDiscordInviteLink(serverId);
      // await Linking.openURL(inviteLink);
    } catch (error) {
      console.error('Error joining server:', error);
    }
  };

  const handleLeaveServer = async (serverId: string) => {
    try {
      // Implement Discord leave flow
      console.log('Leaving server:', serverId);
      
      // For now, simulate leave process
      setServers(prev => prev.map(s => 
        s.id === serverId ? { ...s, isJoined: false } : s
      ));
      
      // TODO: Implement actual Discord API leave call
      // await discordService.leaveGuild(serverId);
    } catch (error) {
      console.error('Error leaving server:', error);
    }
  };

  const renderServerCard = (server: Server) => (
    <View key={server.id} style={styles.serverCard}>
      <View style={styles.serverHeader}>
        <View style={styles.serverIcon}>
          {server.iconUrl ? (
            <Text style={styles.serverIconText}>{server.name.charAt(0)}</Text>
          ) : (
            <Ionicons name="server" size={24} color="#3154A5" />
          )}
        </View>
        <View style={styles.serverInfo}>
          <View style={styles.serverNameRow}>
            <Text style={styles.serverName}>{server.name}</Text>
            {server.isOfficial && (
              <View style={styles.officialBadge}>
                <Text style={styles.officialBadgeText}>OFFICIAL</Text>
              </View>
            )}
          </View>
          <Text style={styles.serverDescription}>{server.description}</Text>
          <View style={styles.serverStats}>
            <View style={styles.statItem}>
              <Ionicons name="people" size={14} color="#6B7280" />
              <Text style={styles.statText}>{server.memberCount.toLocaleString()}</Text>
            </View>
            {server.newJoinsToday && server.newJoinsToday > 0 && (
              <View style={styles.statItem}>
                <Ionicons name="trending-up" size={14} color="#10B981" />
                <Text style={[styles.statText, styles.trendingText]}>+{server.newJoinsToday} today</Text>
              </View>
            )}
          </View>
        </View>
      </View>
      
      <View style={styles.serverActions}>
        {server.isJoined ? (
          <TouchableOpacity 
            style={styles.leaveButton}
            onPress={() => handleLeaveServer(server.id)}
          >
            <Ionicons name="exit-outline" size={16} color="#EF4444" />
            <Text style={styles.leaveButtonText}>Leave</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.joinButton}
            onPress={() => handleJoinServer(server.id)}
          >
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={styles.joinButtonText}>Join</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderDefaultCTA = () => (
    <View style={styles.defaultCTA}>
      <View style={styles.ctaIcon}>
        <Ionicons name="server" size={48} color="#3154A5" />
      </View>
      <Text style={styles.ctaTitle}>No Servers Yet</Text>
      <Text style={styles.ctaDescription}>
        Join Discord servers to connect with the community and get the latest updates.
      </Text>
      <TouchableOpacity 
        style={styles.snekCTAButton}
        onPress={() => handleJoinServer('snek-official')}
      >
        <Ionicons name="logo-discord" size={20} color="#fff" />
        <Text style={styles.snekCTAButtonText}>Join Snek Official</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <AppHeader title="Servers" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading servers...</Text>
        </View>
      </View>
    );
  }

  const handleServerPress = (serverId: string, serverName: string) => {
    // Handle server press - could open server details or join flow
    console.log('Server pressed:', serverName, serverId);
  };

  return (
    <View style={styles.container}>
      <AppHeader title="Servers" />
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Trending Stats */}
        <TrendingStatsCard onServerPress={handleServerPress} />

        {/* All Servers */}
          <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Servers</Text>
          {servers.length > 0 ? (
            servers.map(renderServerCard)
          ) : (
            renderDefaultCTA()
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  serverCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  serverHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  serverIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  serverIconText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3154A5',
  },
  serverInfo: {
    flex: 1,
  },
  serverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  serverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 8,
  },
  officialBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  officialBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
  serverDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    lineHeight: 20,
  },
  serverStats: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#6B7280',
  },
  trendingText: {
    color: '#10B981',
    fontWeight: '600',
  },
  serverActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  leaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  leaveButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  defaultCTA: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  ctaIcon: {
    marginBottom: 16,
  },
  ctaTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  ctaDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  snekCTAButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#5865F2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  snekCTAButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ServersScreen;

          <View style={styles.section}>

            <Text style={styles.sectionTitle}>🔥 Trending</Text>

            <Text style={styles.sectionSubtitle}>Top 3 servers by new joins today (resets 00:00 UTC)</Text>

            {trendingServers.map(renderServerCard)}

          </View>

        )}



        {/* All Servers */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>All Servers</Text>

          {servers.length > 0 ? (

            servers.map(renderServerCard)

          ) : (

            renderDefaultCTA()

          )}

        </View>

      </ScrollView>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

  },

  content: {

    flex: 1,

    paddingHorizontal: 16,

  },

  loadingContainer: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    paddingVertical: 60,

  },

  loadingText: {

    marginTop: 12,

    fontSize: 14,

    color: '#6B7280',

  },

  section: {

    marginBottom: 24,

  },

  sectionTitle: {

    fontSize: 20,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 4,

  },

  sectionSubtitle: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 16,

  },

  serverCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    marginBottom: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.05,

    shadowRadius: 4,

    elevation: 2,

  },

  serverHeader: {

    flexDirection: 'row',

    marginBottom: 12,

  },

  serverIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#F3F4F6',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  serverIconText: {

    fontSize: 18,

    fontWeight: '700',

    color: '#3154A5',

  },

  serverInfo: {

    flex: 1,

  },

  serverNameRow: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 4,

  },

  serverName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#111827',

    marginRight: 8,

  },

  officialBadge: {

    backgroundColor: '#FEF3C7',

    paddingHorizontal: 6,

    paddingVertical: 2,

    borderRadius: 4,

  },

  officialBadgeText: {

    fontSize: 10,

    fontWeight: '700',

    color: '#F59E0B',

  },

  serverDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 8,

    lineHeight: 20,

  },

  serverStats: {

    flexDirection: 'row',

    gap: 16,

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

  },

  statText: {

    fontSize: 12,

    color: '#6B7280',

  },

  trendingText: {

    color: '#10B981',

    fontWeight: '600',

  },

  serverActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

  },

  joinButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#3154A5',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  joinButtonText: {

    color: '#fff',

    fontSize: 14,

    fontWeight: '600',

  },

  leaveButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FEF2F2',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  leaveButtonText: {

    color: '#EF4444',

    fontSize: 14,

    fontWeight: '600',

  },

  defaultCTA: {

    alignItems: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,

  },

  ctaIcon: {

    marginBottom: 16,

  },

  ctaTitle: {

    fontSize: 18,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 8,

  },

  ctaDescription: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    marginBottom: 24,

  },

  snekCTAButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#5865F2',

    paddingHorizontal: 24,

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

  },

  snekCTAButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: '600',

  },

});



export default ServersScreen;


          </View>

        )}



        {/* All Servers */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>All Servers</Text>

          {servers.length > 0 ? (

            servers.map(renderServerCard)

          ) : (

            renderDefaultCTA()

          )}

        </View>

      </ScrollView>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

  },

  content: {

    flex: 1,

    paddingHorizontal: 16,

  },

  loadingContainer: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    paddingVertical: 60,

  },

  loadingText: {

    marginTop: 12,

    fontSize: 14,

    color: '#6B7280',

  },

  section: {

    marginBottom: 24,

  },

  sectionTitle: {

    fontSize: 20,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 4,

  },

  sectionSubtitle: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 16,

  },

  serverCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    marginBottom: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.05,

    shadowRadius: 4,

    elevation: 2,

  },

  serverHeader: {

    flexDirection: 'row',

    marginBottom: 12,

  },

  serverIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#F3F4F6',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  serverIconText: {

    fontSize: 18,

    fontWeight: '700',

    color: '#3154A5',

  },

  serverInfo: {

    flex: 1,

  },

  serverNameRow: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 4,

  },

  serverName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#111827',

    marginRight: 8,

  },

  officialBadge: {

    backgroundColor: '#FEF3C7',

    paddingHorizontal: 6,

    paddingVertical: 2,

    borderRadius: 4,

  },

  officialBadgeText: {

    fontSize: 10,

    fontWeight: '700',

    color: '#F59E0B',

  },

  serverDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 8,

    lineHeight: 20,

  },

  serverStats: {

    flexDirection: 'row',

    gap: 16,

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

  },

  statText: {

    fontSize: 12,

    color: '#6B7280',

  },

  trendingText: {

    color: '#10B981',

    fontWeight: '600',

  },

  serverActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

  },

  joinButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#3154A5',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  joinButtonText: {

    color: '#fff',

    fontSize: 14,

    fontWeight: '600',

  },

  leaveButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FEF2F2',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  leaveButtonText: {

    color: '#EF4444',

    fontSize: 14,

    fontWeight: '600',

  },

  defaultCTA: {

    alignItems: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,

  },

  ctaIcon: {

    marginBottom: 16,

  },

  ctaTitle: {

    fontSize: 18,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 8,

  },

  ctaDescription: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    marginBottom: 24,

  },

  snekCTAButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#5865F2',

    paddingHorizontal: 24,

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

  },

  snekCTAButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: '600',

  },

});



export default ServersScreen;




            <Text style={styles.sectionTitle}>🔥 Trending</Text>

            <Text style={styles.sectionSubtitle}>Top 3 servers by new joins today (resets 00:00 UTC)</Text>

            {trendingServers.map(renderServerCard)}

          </View>

        )}



        {/* All Servers */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>All Servers</Text>

          {servers.length > 0 ? (

            servers.map(renderServerCard)

          ) : (

            renderDefaultCTA()

          )}

        </View>

      </ScrollView>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

  },

  content: {

    flex: 1,

    paddingHorizontal: 16,

  },

  loadingContainer: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    paddingVertical: 60,

  },

  loadingText: {

    marginTop: 12,

    fontSize: 14,

    color: '#6B7280',

  },

  section: {

    marginBottom: 24,

  },

  sectionTitle: {

    fontSize: 20,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 4,

  },

  sectionSubtitle: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 16,

  },

  serverCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    marginBottom: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.05,

    shadowRadius: 4,

    elevation: 2,

  },

  serverHeader: {

    flexDirection: 'row',

    marginBottom: 12,

  },

  serverIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#F3F4F6',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  serverIconText: {

    fontSize: 18,

    fontWeight: '700',

    color: '#3154A5',

  },

  serverInfo: {

    flex: 1,

  },

  serverNameRow: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 4,

  },

  serverName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#111827',

    marginRight: 8,

  },

  officialBadge: {

    backgroundColor: '#FEF3C7',

    paddingHorizontal: 6,

    paddingVertical: 2,

    borderRadius: 4,

  },

  officialBadgeText: {

    fontSize: 10,

    fontWeight: '700',

    color: '#F59E0B',

  },

  serverDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 8,

    lineHeight: 20,

  },

  serverStats: {

    flexDirection: 'row',

    gap: 16,

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

  },

  statText: {

    fontSize: 12,

    color: '#6B7280',

  },

  trendingText: {

    color: '#10B981',

    fontWeight: '600',

  },

  serverActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

  },

  joinButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#3154A5',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  joinButtonText: {

    color: '#fff',

    fontSize: 14,

    fontWeight: '600',

  },

  leaveButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FEF2F2',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  leaveButtonText: {

    color: '#EF4444',

    fontSize: 14,

    fontWeight: '600',

  },

  defaultCTA: {

    alignItems: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,

  },

  ctaIcon: {

    marginBottom: 16,

  },

  ctaTitle: {

    fontSize: 18,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 8,

  },

  ctaDescription: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    marginBottom: 24,

  },

  snekCTAButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#5865F2',

    paddingHorizontal: 24,

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

  },

  snekCTAButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: '600',

  },

});



export default ServersScreen;




            <Text style={styles.sectionTitle}>🔥 Trending</Text>

            <Text style={styles.sectionSubtitle}>Top 3 servers by new joins today (resets 00:00 UTC)</Text>

            {trendingServers.map(renderServerCard)}

          </View>

        )}



        {/* All Servers */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>All Servers</Text>

          {servers.length > 0 ? (

            servers.map(renderServerCard)

          ) : (

            renderDefaultCTA()

          )}

        </View>

      </ScrollView>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

  },

  content: {

    flex: 1,

    paddingHorizontal: 16,

  },

  loadingContainer: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    paddingVertical: 60,

  },

  loadingText: {

    marginTop: 12,

    fontSize: 14,

    color: '#6B7280',

  },

  section: {

    marginBottom: 24,

  },

  sectionTitle: {

    fontSize: 20,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 4,

  },

  sectionSubtitle: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 16,

  },

  serverCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    marginBottom: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.05,

    shadowRadius: 4,

    elevation: 2,

  },

  serverHeader: {

    flexDirection: 'row',

    marginBottom: 12,

  },

  serverIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#F3F4F6',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  serverIconText: {

    fontSize: 18,

    fontWeight: '700',

    color: '#3154A5',

  },

  serverInfo: {

    flex: 1,

  },

  serverNameRow: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 4,

  },

  serverName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#111827',

    marginRight: 8,

  },

  officialBadge: {

    backgroundColor: '#FEF3C7',

    paddingHorizontal: 6,

    paddingVertical: 2,

    borderRadius: 4,

  },

  officialBadgeText: {

    fontSize: 10,

    fontWeight: '700',

    color: '#F59E0B',

  },

  serverDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 8,

    lineHeight: 20,

  },

  serverStats: {

    flexDirection: 'row',

    gap: 16,

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

  },

  statText: {

    fontSize: 12,

    color: '#6B7280',

  },

  trendingText: {

    color: '#10B981',

    fontWeight: '600',

  },

  serverActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

  },

  joinButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#3154A5',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  joinButtonText: {

    color: '#fff',

    fontSize: 14,

    fontWeight: '600',

  },

  leaveButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FEF2F2',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  leaveButtonText: {

    color: '#EF4444',

    fontSize: 14,

    fontWeight: '600',

  },

  defaultCTA: {

    alignItems: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,

  },

  ctaIcon: {

    marginBottom: 16,

  },

  ctaTitle: {

    fontSize: 18,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 8,

  },

  ctaDescription: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    marginBottom: 24,

  },

  snekCTAButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#5865F2',

    paddingHorizontal: 24,

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

  },

  snekCTAButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: '600',

  },

});



export default ServersScreen;




            <Text style={styles.sectionTitle}>🔥 Trending</Text>

            <Text style={styles.sectionSubtitle}>Top 3 servers by new joins today (resets 00:00 UTC)</Text>

            {trendingServers.map(renderServerCard)}

          </View>

        )}



        {/* All Servers */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>All Servers</Text>

          {servers.length > 0 ? (

            servers.map(renderServerCard)

          ) : (

            renderDefaultCTA()

          )}

        </View>

      </ScrollView>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

  },

  content: {

    flex: 1,

    paddingHorizontal: 16,

  },

  loadingContainer: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    paddingVertical: 60,

  },

  loadingText: {

    marginTop: 12,

    fontSize: 14,

    color: '#6B7280',

  },

  section: {

    marginBottom: 24,

  },

  sectionTitle: {

    fontSize: 20,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 4,

  },

  sectionSubtitle: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 16,

  },

  serverCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    marginBottom: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.05,

    shadowRadius: 4,

    elevation: 2,

  },

  serverHeader: {

    flexDirection: 'row',

    marginBottom: 12,

  },

  serverIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#F3F4F6',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  serverIconText: {

    fontSize: 18,

    fontWeight: '700',

    color: '#3154A5',

  },

  serverInfo: {

    flex: 1,

  },

  serverNameRow: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 4,

  },

  serverName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#111827',

    marginRight: 8,

  },

  officialBadge: {

    backgroundColor: '#FEF3C7',

    paddingHorizontal: 6,

    paddingVertical: 2,

    borderRadius: 4,

  },

  officialBadgeText: {

    fontSize: 10,

    fontWeight: '700',

    color: '#F59E0B',

  },

  serverDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 8,

    lineHeight: 20,

  },

  serverStats: {

    flexDirection: 'row',

    gap: 16,

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

  },

  statText: {

    fontSize: 12,

    color: '#6B7280',

  },

  trendingText: {

    color: '#10B981',

    fontWeight: '600',

  },

  serverActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

  },

  joinButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#3154A5',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  joinButtonText: {

    color: '#fff',

    fontSize: 14,

    fontWeight: '600',

  },

  leaveButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FEF2F2',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  leaveButtonText: {

    color: '#EF4444',

    fontSize: 14,

    fontWeight: '600',

  },

  defaultCTA: {

    alignItems: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,

  },

  ctaIcon: {

    marginBottom: 16,

  },

  ctaTitle: {

    fontSize: 18,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 8,

  },

  ctaDescription: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    marginBottom: 24,

  },

  snekCTAButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#5865F2',

    paddingHorizontal: 24,

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

  },

  snekCTAButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: '600',

  },

});



export default ServersScreen;
          <View style={styles.section}>

            <Text style={styles.sectionTitle}>🔥 Trending</Text>

            <Text style={styles.sectionSubtitle}>Top 3 servers by new joins today (resets 00:00 UTC)</Text>

            {trendingServers.map(renderServerCard)}

          </View>

        )}



        {/* All Servers */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>All Servers</Text>

          {servers.length > 0 ? (

            servers.map(renderServerCard)

          ) : (

            renderDefaultCTA()

          )}

        </View>

      </ScrollView>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#fff',

  },

  content: {

    flex: 1,

    paddingHorizontal: 16,

  },

  loadingContainer: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    paddingVertical: 60,

  },

  loadingText: {

    marginTop: 12,

    fontSize: 14,

    color: '#6B7280',

  },

  section: {

    marginBottom: 24,

  },

  sectionTitle: {

    fontSize: 20,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 4,

  },

  sectionSubtitle: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 16,

  },

  serverCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    marginBottom: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.05,

    shadowRadius: 4,

    elevation: 2,

  },

  serverHeader: {

    flexDirection: 'row',

    marginBottom: 12,

  },

  serverIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#F3F4F6',

    justifyContent: 'center',

    alignItems: 'center',

    marginRight: 12,

  },

  serverIconText: {

    fontSize: 18,

    fontWeight: '700',

    color: '#3154A5',

  },

  serverInfo: {

    flex: 1,

  },

  serverNameRow: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 4,

  },

  serverName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#111827',

    marginRight: 8,

  },

  officialBadge: {

    backgroundColor: '#FEF3C7',

    paddingHorizontal: 6,

    paddingVertical: 2,

    borderRadius: 4,

  },

  officialBadgeText: {

    fontSize: 10,

    fontWeight: '700',

    color: '#F59E0B',

  },

  serverDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 8,

    lineHeight: 20,

  },

  serverStats: {

    flexDirection: 'row',

    gap: 16,

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

  },

  statText: {

    fontSize: 12,

    color: '#6B7280',

  },

  trendingText: {

    color: '#10B981',

    fontWeight: '600',

  },

  serverActions: {

    flexDirection: 'row',

    justifyContent: 'flex-end',

  },

  joinButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#3154A5',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  joinButtonText: {

    color: '#fff',

    fontSize: 14,

    fontWeight: '600',

  },

  leaveButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FEF2F2',

    paddingHorizontal: 16,

    paddingVertical: 8,

    borderRadius: 6,

    gap: 6,

  },

  leaveButtonText: {

    color: '#EF4444',

    fontSize: 14,

    fontWeight: '600',

  },

  defaultCTA: {

    alignItems: 'center',

    paddingVertical: 40,

    paddingHorizontal: 20,

  },

  ctaIcon: {

    marginBottom: 16,

  },

  ctaTitle: {

    fontSize: 18,

    fontWeight: '700',

    color: '#111827',

    marginBottom: 8,

  },

  ctaDescription: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    marginBottom: 24,

  },

  snekCTAButton: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#5865F2',

    paddingHorizontal: 24,

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

  },

  snekCTAButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: '600',

  },

});



export default ServersScreen;

