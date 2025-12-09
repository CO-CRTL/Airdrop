import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';
import OutlookEmailService, { OutlookEmail, OutlookFolder, OutlookContact } from '../services/OutlookEmailService';
import YahooEmailService, { YahooEmail, YahooFolder, YahooContact } from '../services/YahooEmailService';
import ZoomMessagingService, { ZoomMessage, ZoomChannel } from '../services/ZoomMessagingService';
import NotionMessagingService, { NotionMessage, NotionPage, NotionDatabase } from '../services/NotionMessagingService';
import AirtableMessagingService, { AirtableMessage, AirtableBase, AirtableTable } from '../services/AirtableMessagingService';
import SkypeMessagingService, { SkypeMessage, SkypeChat } from '../services/SkypeMessagingService';
import UnifiedMessagingService, { UnifiedMessage } from '../services/UnifiedMessagingService';
import TopAirdroppedCoinsService from '../services/TopAirdroppedCoinsService';
import ChatLeaderboardService from '../services/ChatLeaderboardService';

interface EnhancedMessageScreenProps {}

type MessageTab = 'all' | 'discord' | 'telegram' | 'email' | 'slack' | 'twitter' | 'yahoo' | 'zoom' | 'notion' | 'airtable' | 'skype';

const EnhancedMessageScreen: React.FC<EnhancedMessageScreenProps> = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<MessageTab>('all');
  const [messages, setMessages] = useState<UnifiedMessage[]>([]);
  const [emails, setEmails] = useState<OutlookEmail[]>([]);
  const [folders, setFolders] = useState<OutlookFolder[]>([]);
  const [contacts, setContacts] = useState<OutlookContact[]>([]);
  
  // Yahoo Email state
  const [yahooEmails, setYahooEmails] = useState<YahooEmail[]>([]);
  const [yahooFolders, setYahooFolders] = useState<YahooFolder[]>([]);
  const [yahooContacts, setYahooContacts] = useState<YahooContact[]>([]);
  
  // Zoom Messaging state
  const [zoomMessages, setZoomMessages] = useState<ZoomMessage[]>([]);
  const [zoomChannels, setZoomChannels] = useState<ZoomChannel[]>([]);
  
  // Notion Messaging state
  const [notionMessages, setNotionMessages] = useState<NotionMessage[]>([]);
  const [notionPages, setNotionPages] = useState<NotionPage[]>([]);
  const [notionDatabases, setNotionDatabases] = useState<NotionDatabase[]>([]);
  
  // Airtable Messaging state
  const [airtableMessages, setAirtableMessages] = useState<AirtableMessage[]>([]);
  const [airtableBases, setAirtableBases] = useState<AirtableBase[]>([]);
  const [airtableTables, setAirtableTables] = useState<AirtableTable[]>([]);
  
  // Skype Messaging state
  const [skypeMessages, setSkypeMessages] = useState<SkypeMessage[]>([]);
  const [skypeChats, setSkypeChats] = useState<SkypeChat[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('inbox');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEmailComposer, setShowEmailComposer] = useState(false);
  const [showFolderSelector, setShowFolderSelector] = useState(false);
  const [showContactSelector, setShowContactSelector] = useState(false);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [composeEmail, setComposeEmail] = useState({
    to: '',
    subject: '',
    body: ''
  });
  const [topAirdroppedCoins, setTopAirdroppedCoins] = useState<any[]>([]);
  const [chatLeaderboard, setChatLeaderboard] = useState<any[]>([]);

  const outlookService = OutlookEmailService.getInstance();
  const yahooService = YahooEmailService.getInstance();
  const zoomService = ZoomMessagingService.getInstance();
  const notionService = NotionMessagingService.getInstance();
  const airtableService = AirtableMessagingService.getInstance();
  const skypeService = SkypeMessagingService.getInstance();
  const messagingService = UnifiedMessagingService.getInstance();

  useEffect(() => {
    loadData();
    loadTopAirdroppedCoins();
    loadChatLeaderboard();
  }, [activeTab, selectedFolder]);

  const loadTopAirdroppedCoins = async () => {
    try {
      const topCoinsService = TopAirdroppedCoinsService.getInstance();
      const topCoins = await topCoinsService.getTop3AirdroppedCoins();
      setTopAirdroppedCoins(topCoins);
    } catch (error) {
      console.error('Error loading top airdropped coins:', error);
    }
  };

  const loadChatLeaderboard = async () => {
    try {
      const leaderboardService = ChatLeaderboardService.getInstance();
      const leaderboard = await leaderboardService.getChatLeaderboard(10);
      setChatLeaderboard(leaderboard);
    } catch (error) {
      console.error('Error loading chat leaderboard:', error);
    }
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'email' || activeTab === 'all') {
        await loadEmails();
        await loadFolders();
        await loadContacts();
      }
      
      if (activeTab === 'yahoo' || activeTab === 'all') {
        await loadYahooData();
      }
      
      if (activeTab === 'zoom' || activeTab === 'all') {
        await loadZoomData();
      }
      
      if (activeTab === 'notion' || activeTab === 'all') {
        await loadNotionData();
      }
      
      if (activeTab === 'airtable' || activeTab === 'all') {
        await loadAirtableData();
      }
      
      if (activeTab === 'skype' || activeTab === 'all') {
        await loadSkypeData();
      }
      
      if (activeTab !== 'email' && activeTab !== 'yahoo' && activeTab !== 'zoom' && activeTab !== 'notion' && activeTab !== 'airtable' && activeTab !== 'skype') {
        await loadMessages();
      }
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load messages');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, selectedFolder]);

  const loadEmails = async () => {
    try {
      const emailData = await outlookService.getEmails(selectedFolder, 50, 0);
      setEmails(emailData);
    } catch (error) {
      console.error('Error loading emails:', error);
    }
  };

  const loadFolders = async () => {
    try {
      const folderData = await outlookService.getFolders();
      setFolders(folderData);
    } catch (error) {
      console.error('Error loading folders:', error);
    }
  };

  const loadContacts = async () => {
    try {
      const contactData = await outlookService.getContacts(50, 0);
      setContacts(contactData);
    } catch (error) {
      console.error('Error loading contacts:', error);
    }
  };

  const loadMessages = async () => {
    try {
      // Load unified messages from all platforms
      const messageData = await messagingService.getMessages(activeTab === 'all' ? undefined : activeTab);
      setMessages(messageData);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const loadYahooData = async () => {
    try {
      const [emailData, folderData, contactData] = await Promise.all([
        yahooService.getEmails('inbox', 50, 0),
        yahooService.getFolders(),
        yahooService.getContacts()
      ]);
      setYahooEmails(emailData);
      setYahooFolders(folderData);
      setYahooContacts(contactData);
    } catch (error) {
      console.error('Error loading Yahoo data:', error);
    }
  };

  const loadZoomData = async () => {
    try {
      const [messageData, channelData] = await Promise.all([
        zoomService.getChannelMessages('general', 50),
        zoomService.getChannels()
      ]);
      setZoomMessages(messageData);
      setZoomChannels(channelData);
    } catch (error) {
      console.error('Error loading Zoom data:', error);
    }
  };

  const loadNotionData = async () => {
    try {
      const [pageData, databaseData] = await Promise.all([
        notionService.getPages(),
        notionService.getDatabases()
      ]);
      setNotionPages(pageData);
      setNotionDatabases(databaseData);
      
      // Convert pages to messages
      const messageData = pageData.map(page => ({
        id: page.id,
        content: page.title,
        author: {
          id: page.created_by.id,
          name: page.created_by.name,
          email: 'notion@notion.so'
        },
        timestamp: page.created_time,
        pageId: page.id,
        pageTitle: page.title,
        databaseId: page.parent.database_id,
        databaseTitle: 'Notion Page',
        blocks: [],
        comments: []
      }));
      setNotionMessages(messageData);
    } catch (error) {
      console.error('Error loading Notion data:', error);
    }
  };

  const loadAirtableData = async () => {
    try {
      const [baseData, activityData] = await Promise.all([
        airtableService.getBases(),
        airtableService.getRecentActivity(undefined, 50)
      ]);
      setAirtableBases(baseData);
      setAirtableMessages(activityData);
    } catch (error) {
      console.error('Error loading Airtable data:', error);
    }
  };

  const loadSkypeData = async () => {
    try {
      const [chatData, messageData] = await Promise.all([
        skypeService.getChats(),
        skypeService.getChatMessages('general', 50)
      ]);
      setSkypeChats(chatData);
      setSkypeMessages(messageData);
    } catch (error) {
      console.error('Error loading Skype data:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  }, [loadData]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsLoading(true);
    try {
      if (activeTab === 'email') {
        const searchResults = await outlookService.searchEmails(searchQuery, selectedFolder);
        setEmails(searchResults);
      } else {
        // Search in unified messages
        const searchResults = await messagingService.searchMessages(searchQuery, activeTab === 'all' ? undefined : activeTab);
        setMessages(searchResults);
      }
    } catch (error) {
      console.error('Error searching:', error);
      Alert.alert('Error', 'Search failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!composeEmail.to.trim() || !composeEmail.subject.trim()) {
      Alert.alert('Error', 'Please fill in recipient and subject');
      return;
    }

    try {
      const success = await outlookService.sendEmail({
        to: [composeEmail.to],
        subject: composeEmail.subject,
        body: composeEmail.body,
        bodyType: 'text'
      });

      if (success) {
        Alert.alert('Success', 'Email sent successfully');
        setShowEmailComposer(false);
        setComposeEmail({ to: '', subject: '', body: '' });
        loadEmails();
      } else {
        Alert.alert('Error', 'Failed to send email');
      }
    } catch (error) {
      console.error('Error sending email:', error);
      Alert.alert('Error', 'Failed to send email');
    }
  };

  const handleMarkAsRead = async (emailId: string, isRead: boolean) => {
    try {
      await outlookService.markEmailAsRead(emailId, isRead);
      loadEmails();
    } catch (error) {
      console.error('Error marking email as read:', error);
    }
  };

  const handleDeleteEmail = async (emailId: string) => {
    try {
      const success = await outlookService.deleteEmail(emailId);
      if (success) {
        loadEmails();
      } else {
        Alert.alert('Error', 'Failed to delete email');
      }
    } catch (error) {
      console.error('Error deleting email:', error);
      Alert.alert('Error', 'Failed to delete email');
    }
  };

  const renderEmailItem = ({ item }: { item: OutlookEmail }) => (
    <TouchableOpacity
      style={[
        styles.messageItem,
        { backgroundColor: theme.colors.surface },
        !item.isRead && { backgroundColor: theme.colors.primary + '20' }
      ]}
      onPress={() => handleMarkAsRead(item.id, true)}
    >
      <View style={styles.messageHeader}>
        <View style={styles.senderInfo}>
          <Text style={[styles.senderName, { color: theme.colors.text }]}>
            {item.from.name}
          </Text>
          <Text style={[styles.senderEmail, { color: theme.colors.textSecondary }]}>
            {item.from.email}
          </Text>
        </View>
        <View style={styles.messageActions}>
          <TouchableOpacity
            onPress={() => handleMarkAsRead(item.id, !item.isRead)}
            style={styles.actionButton}
          >
            <Ionicons
              name={item.isRead ? 'mail-unread' : 'mail'}
              size={20}
              color={theme.colors.primary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDeleteEmail(item.id)}
            style={styles.actionButton}
          >
            <Ionicons
              name="trash"
              size={20}
              color={theme.colors.error}
            />
          </TouchableOpacity>
        </View>
      </View>
      
      <Text style={[styles.messageSubject, { color: theme.colors.text }]}>
        {item.subject}
      </Text>
      
      <Text
        style={[styles.messagePreview, { color: theme.colors.textSecondary }]}
        numberOfLines={2}
      >
        {item.body.content}
      </Text>
      
      <View style={styles.messageFooter}>
        <Text style={[styles.messageTime, { color: theme.colors.textSecondary }]}>
          {new Date(item.receivedDateTime).toLocaleDateString()}
        </Text>
        {item.hasAttachments && (
          <Ionicons name="attach" size={16} color={theme.colors.primary} />
        )}
      </View>
    </TouchableOpacity>
  );

  const renderUnifiedMessage = ({ item }: { item: UnifiedMessage }) => (
    <TouchableOpacity
      style={[
        styles.messageItem,
        { backgroundColor: theme.colors.surface }
      ]}
    >
      <View style={styles.messageHeader}>
        <View style={styles.senderInfo}>
          <Text style={[styles.senderName, { color: theme.colors.text }]}>
            {item.sender.name}
          </Text>
          <Text style={[styles.senderEmail, { color: theme.colors.textSecondary }]}>
            {item.sender.platform}
          </Text>
        </View>
        <View style={styles.messageActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons
              name="star"
              size={20}
              color={item.isStarred ? theme.colors.warning : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>
      
      <Text style={[styles.messageSubject, { color: theme.colors.text }]}>
        {item.channelName}
      </Text>
      
      <Text
        style={[styles.messagePreview, { color: theme.colors.textSecondary }]}
        numberOfLines={2}
      >
        {item.content.text}
      </Text>
      
      <View style={styles.messageFooter}>
        <Text style={[styles.messageTime, { color: theme.colors.textSecondary }]}>
          {new Date(item.timestamp).toLocaleDateString()}
        </Text>
        <View style={styles.platformBadge}>
          <Text style={[styles.platformText, { color: theme.colors.primary }]}>
            {item.platform.toUpperCase()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderTabButton = (tab: MessageTab, label: string, icon: string) => (
    <TouchableOpacity
      style={[
        styles.tabButton,
        { backgroundColor: activeTab === tab ? theme.colors.primary : 'transparent' }
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons
        name={icon as any}
        size={20}
        color={activeTab === tab ? theme.colors.surface : theme.colors.text}
      />
      <Text
        style={[
          styles.tabButtonText,
          { color: activeTab === tab ? theme.colors.surface : theme.colors.text }
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderFolderSelector = () => (
    <Modal
      visible={showFolderSelector}
      animationType="slide"
      onRequestClose={() => setShowFolderSelector(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
        <View style={styles.modalHeader}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            Select Folder
          </Text>
          <TouchableOpacity onPress={() => setShowFolderSelector(false)}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
        
        <FlatList
          data={folders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.folderItem,
                { backgroundColor: theme.colors.surface },
                selectedFolder === item.id && { backgroundColor: theme.colors.primary + '20' }
              ]}
              onPress={() => {
                setSelectedFolder(item.id);
                setShowFolderSelector(false);
              }}
            >
              <Text style={[styles.folderName, { color: theme.colors.text }]}>
                {item.displayName}
              </Text>
              <Text style={[styles.folderCount, { color: theme.colors.textSecondary }]}>
                {item.unreadItemCount} unread
              </Text>
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );

  const renderEmailComposer = () => (
    <Modal
      visible={showEmailComposer}
      animationType="slide"
      onRequestClose={() => setShowEmailComposer(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowEmailComposer(false)}>
            <Text style={[styles.cancelButton, { color: theme.colors.primary }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            New Email
          </Text>
          <TouchableOpacity onPress={handleSendEmail}>
            <Text style={[styles.sendButton, { color: theme.colors.primary }]}>Send</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.composerContent}>
          <View style={styles.composerField}>
            <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>To:</Text>
            <TextInput
              style={[styles.composerInput, { 
                backgroundColor: theme.colors.surface,
                color: theme.colors.text,
                borderColor: theme.colors.border
              }]}
              value={composeEmail.to}
              onChangeText={(text) => setComposeEmail({ ...composeEmail, to: text })}
              placeholder="recipient@example.com"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="email-address"
            />
          </View>
          
          <View style={styles.composerField}>
            <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>Subject:</Text>
            <TextInput
              style={[styles.composerInput, { 
                backgroundColor: theme.colors.surface,
                color: theme.colors.text,
                borderColor: theme.colors.border
              }]}
              value={composeEmail.subject}
              onChangeText={(text) => setComposeEmail({ ...composeEmail, subject: text })}
              placeholder="Email subject"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>
          
          <View style={styles.composerField}>
            <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>Message:</Text>
            <TextInput
              style={[styles.composerTextArea, { 
                backgroundColor: theme.colors.surface,
                color: theme.colors.text,
                borderColor: theme.colors.border
              }]}
              value={composeEmail.body}
              onChangeText={(text) => setComposeEmail({ ...composeEmail, body: text })}
              placeholder="Type your message here..."
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const getCurrentData = () => {
    if (activeTab === 'email') {
      return emails;
    } else if (activeTab === 'all') {
      return [...emails.map(email => ({
        id: email.id,
        platform: 'email' as const,
        channelId: selectedFolder,
        channelName: email.from.name,
        channelType: 'email' as const,
        sender: {
          id: email.from.email,
          name: email.from.name,
          avatar: '',
          platform: 'outlook',
          verified: true,
          isBot: false
        },
        content: {
          text: email.body.content,
          attachments: email.attachments?.map(att => ({
            id: att.id,
            name: att.name,
            url: att.downloadUrl || '',
            type: att.contentType,
            size: att.size
          }))
        },
        timestamp: email.receivedDateTime,
        isRead: email.isRead,
        isStarred: false,
        isPinned: false,
        platformRank: 'platinum' as const,
        trustScore: 95,
        metadata: {
          platformMessageId: email.id,
          platformChannelId: selectedFolder,
          platformUserId: email.from.email,
          platformUsername: email.from.name,
          platformDisplayName: email.from.name,
          platformAvatarUrl: '',
          platformVerified: true,
          platformBot: false,
          platformPremium: false,
          platformNitro: false,
          platformBooster: false,
          platformModerator: false,
          platformAdmin: false,
          platformOwner: false
        }
      })), ...messages];
    } else {
      return messages;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Messages" />
      
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search messages..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface }]}>
        {renderTabButton('all', 'All', 'chatbubbles')}
        {renderTabButton('discord', 'Discord', 'logo-discord')}
        {renderTabButton('telegram', 'Telegram', 'send')}
        {renderTabButton('email', 'Email', 'mail')}
        {renderTabButton('yahoo', 'Yahoo', 'logo-yahoo')}
        {renderTabButton('zoom', 'Zoom', 'videocam')}
        {renderTabButton('notion', 'Notion', 'document-text')}
        {renderTabButton('airtable', 'Airtable', 'grid')}
        {renderTabButton('skype', 'Skype', 'logo-skype')}
        {renderTabButton('slack', 'Slack', 'logo-slack')}
        {renderTabButton('twitter', 'Twitter', 'logo-twitter')}
      </View>

      {/* Gold, Silver, Bronze Trophy Slots - Top 3 Airdropped Coins Chats */}
      {topAirdroppedCoins.length > 0 && (
        <View style={styles.trophySlotsContainer}>
          {topAirdroppedCoins.map((coin) => (
            <TouchableOpacity
              key={coin.coinId}
              style={[
                styles.trophySlot,
                {
                  backgroundColor: coin.trophySlot === 'gold' ? '#FFD700' :
                                   coin.trophySlot === 'silver' ? '#C0C0C0' : '#CD7F32',
                }
              ]}
              onPress={() => {
                // Navigate to coin chat
                console.log(`Opening chat for ${coin.coinName}`);
              }}
            >
              <View style={styles.trophySlotContent}>
                <Ionicons 
                  name="trophy" 
                  size={24} 
                  color={coin.trophySlot === 'gold' ? '#FFA500' : '#FFFFFF'} 
                />
                <View style={styles.trophySlotInfo}>
                  <Text style={styles.trophySlotRank}>
                    {coin.trophySlot === 'gold' ? '🥇' : coin.trophySlot === 'silver' ? '🥈' : '🥉'}
                  </Text>
                  <Text style={styles.trophySlotName} numberOfLines={1}>
                    {coin.coinName}
                  </Text>
                  <Text style={styles.trophySlotSymbol} numberOfLines={1}>
                    {coin.coinSymbol}
                  </Text>
                  <Text style={styles.trophySlotAda}>
                    ₳{coin.adaValueAirdropped.toFixed(2)}
                  </Text>
                </View>
                <Ionicons name="chatbubble" size={20} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Folder Selector for Email */}
      {activeTab === 'email' && (
        <View style={styles.folderSelector}>
          <TouchableOpacity
            style={[styles.folderButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setShowFolderSelector(true)}
          >
            <Text style={[styles.folderButtonText, { color: theme.colors.surface }]}>
              {folders.find(f => f.id === selectedFolder)?.displayName || 'Inbox'}
            </Text>
            <Ionicons name="chevron-down" size={16} color={theme.colors.surface} />
          </TouchableOpacity>
        </View>
      )}

      {/* Messages List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={getCurrentData()}
          keyExtractor={(item) => item.id}
          renderItem={activeTab === 'email' ? renderEmailItem : renderUnifiedMessage}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
            />
          }
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Floating Action Button */}
      {activeTab === 'email' && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowEmailComposer(true)}
        >
          <Ionicons name="add" size={24} color={theme.colors.surface} />
        </TouchableOpacity>
      )}

      {/* Modals */}
      {renderFolderSelector()}
      {renderEmailComposer()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  trophySlotsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  trophySlot: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 100,
  },
  trophySlotContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trophySlotInfo: {
    flex: 1,
    gap: 4,
  },
  trophySlotRank: {
    fontSize: 20,
  },
  trophySlotName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  trophySlotSymbol: {
    fontSize: 10,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  trophySlotAda: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  folderSelector: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  folderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  folderButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  listContainer: {
    padding: 16,
  },
  messageItem: {
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  senderInfo: {
    flex: 1,
  },
  senderName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  senderEmail: {
    fontSize: 14,
  },
  messageActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 4,
  },
  messageSubject: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  messagePreview: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  messageTime: {
    fontSize: 12,
  },
  platformBadge: {
    backgroundColor: 'rgba(0, 120, 212, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  platformText: {
    fontSize: 10,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    fontSize: 16,
  },
  sendButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  folderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
  },
  folderName: {
    fontSize: 16,
    fontWeight: '500',
  },
  folderCount: {
    fontSize: 14,
  },
  composerContent: {
    flex: 1,
    padding: 16,
  },
  composerField: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  composerInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  composerTextArea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    height: 200,
  },
});

export default EnhancedMessageScreen;
