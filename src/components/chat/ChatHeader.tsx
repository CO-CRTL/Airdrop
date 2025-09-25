import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnlineIndicator from './OnlineIndicator';
import LanguageSelector from '../LanguageSelector';

interface ChatHeaderProps {
  selectedChat?: any;
  onBackToList: () => void;
  onGroupInfo: () => void;
  onSearch: () => void;
  onBondsToggle: () => void;
  onSettings: () => void;
  showBonds: boolean;
  onlineBondsCount: number;
  totalBondsCount: number;
  onlineCount: number;
  pulseAnimation: any;
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  selectedChat,
  onBackToList,
  onGroupInfo,
  onSearch,
  onBondsToggle,
  onSettings,
  showBonds,
  onlineBondsCount,
  totalBondsCount,
  onlineCount,
  pulseAnimation,
  selectedLanguage,
  onLanguageChange,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {selectedChat ? (
          <View style={styles.headerWithBack}>
            <TouchableOpacity onPress={onBackToList} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#333333" />
            </TouchableOpacity>
            <Text style={styles.title}>{selectedChat.name}</Text>
            <TouchableOpacity 
              style={styles.groupInfoButton}
              onPress={onGroupInfo}
            >
              <Ionicons name="information-circle-outline" size={24} color="#333333" />
            </TouchableOpacity>
          </View>
        ) : (
          <OnlineIndicator
            showBonds={showBonds}
            onlineBondsCount={onlineBondsCount}
            totalBondsCount={totalBondsCount}
            onlineCount={onlineCount}
            pulseAnimation={pulseAnimation}
          />
        )}
        
        <View style={styles.actions}>
          {!selectedChat && (
            <>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onSearch}
              >
                <Ionicons name="search" size={24} color="#6B7280" />
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onBondsToggle}
              >
                <Ionicons 
                  name={showBonds ? "git-merge" : "git-merge-outline"} 
                  size={36} 
                  color={showBonds ? '#3154A5' : '#6B7280'}
                />
              </TouchableOpacity>
            </>
          )}
          
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onLanguageChange={onLanguageChange}
          />
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onSettings}
          >
            <Ionicons name="settings" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    flex: 1,
  },
  groupInfoButton: {
    padding: 4,
    marginLeft: 16,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionButton: {
    padding: 8,
  },
});

export default ChatHeader;
