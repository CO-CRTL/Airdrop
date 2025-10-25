import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import ContextAwareClaudeService from '../services/ContextAwareClaudeService';
import EnhancedClaudeSearchBar from './EnhancedClaudeSearchBar';

interface GlobalClaudeSearchBarProps {
  screenName: string;
  tabName?: string;
  onSearchResult?: (result: string) => void;
  placeholder?: string;
  showCredits?: boolean;
}

const GlobalClaudeSearchBar: React.FC<GlobalClaudeSearchBarProps> = ({
  screenName,
  tabName,
  onSearchResult,
  placeholder = "Ask Claude anything...",
  showCredits = true
}) => {
  const { user } = useAuth();
  
  if (!user?.userId) {
    return null; // Don't render if user is not authenticated
  }

  const handleSearchResult = (result: string) => {
    onSearchResult?.(result);
  };

  return (
    <EnhancedClaudeSearchBar
      userId={user.userId}
      onSearchResult={handleSearchResult}
      placeholder={placeholder}
      showCredits={showCredits}
      currentScreen={screenName}
    />
  );
};

export default GlobalClaudeSearchBar;
