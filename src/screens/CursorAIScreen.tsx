import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CursorAIService, { CursorAIFeature, CursorAISettings, CursorAIUsage, CursorAICodeRequest } from '../services/CursorAIService';

const CursorAIScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [features, setFeatures] = useState<CursorAIFeature[]>([]);
  const [settings, setSettings] = useState<CursorAISettings | null>(null);
  const [usage, setUsage] = useState<CursorAIUsage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasClaudePlus, setHasClaudePlus] = useState(false);
  const [showCodeGenerator, setShowCodeGenerator] = useState(false);
  const [codePrompt, setCodePrompt] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('typescript');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const cursorAIService = CursorAIService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadData();
    }
  }, [user?.userId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [featuresData, settingsData, usageData, claudePlusStatus] = await Promise.all([
        Promise.resolve(cursorAIService.getAvailableFeatures()),
        Promise.resolve(cursorAIService.getDefaultSettings()),
        cursorAIService.getUsageStats(user?.userId || ''),
        cursorAIService.checkClaudePlusStatus(user?.userId || '')
      ]);

      setFeatures(featuresData);
      setSettings(settingsData);
      setUsage(usageData);
      setHasClaudePlus(claudePlusStatus);
    } catch (error) {
      console.error('Error loading Cursor AI data:', error);
      Alert.alert('Error', 'Failed to load Cursor AI data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFeature = (featureId: string) => {
    if (!hasClaudePlus) {
      Alert.alert(
        'Claude+ Required',
        'You need Claude+ subscription to use Cursor AI features. Upgrade now?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => {/* Navigate to upgrade */} }
        ]
      );
      return;
    }

    setFeatures(prev => prev.map(feature => 
      feature.id === featureId 
        ? { ...feature, isEnabled: !feature.isEnabled }
        : feature
    ));
  };

  const handleGenerateCode = async () => {
    if (!codePrompt.trim()) {
      Alert.alert('Error', 'Please enter a code generation prompt');
      return;
    }

    if (!hasClaudePlus) {
      Alert.alert('Claude+ Required', 'You need Claude+ subscription to generate code');
      return;
    }

    setIsGenerating(true);
    try {
      const request: CursorAICodeRequest = {
        prompt: codePrompt,
        language: selectedLanguage,
        includeComments: true,
        includeTests: true,
        maxTokens: 2000,
        temperature: 0.7,
        style: 'professional'
      };

      const response = await cursorAIService.generateCode(request);
      setGeneratedCode(response.code);
      
      Alert.alert(
        'Code Generated!',
        `Generated ${selectedLanguage} code using ${response.creditsUsed} credits`
      );
    } catch (error) {
      console.error('Error generating code:', error);
      Alert.alert('Error', 'Failed to generate code');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenDesktop = () => {
    const desktopUrl = cursorAIService.getDesktopDownloadLink();
    Linking.openURL(desktopUrl);
  };

  const handleCursorToggle = () => {
    // Show Claude chat with Cursor setup instructions
    Alert.alert(
      'Setup Cursor Integration',
      'This app was made with Cursor! To get the full coding experience:\n\n1. Visit cursor.sh\n2. Download Cursor desktop app\n3. Install the COHW extension\n4. Link your accounts\n\nWould you like to open Cursor now?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Open Cursor', 
          onPress: () => Linking.openURL('https://cursor.sh')
        }
      ]
    );
  };

  const renderHeader = () => (
    <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.headerContent}>
        <View style={styles.cursorLogo}>
          <Ionicons name="code-slash" size={32} color="#00D4AA" />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Code w/ Cursor
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            AI-powered coding assistant
          </Text>
        </View>
      </View>
      <View style={styles.headerStatus}>
        <View style={[
          styles.statusBadge,
          { backgroundColor: hasClaudePlus ? '#10B981' : '#EF4444' }
        ]}>
          <Text style={styles.statusText}>
            {hasClaudePlus ? 'Claude+' : 'Claude+ Required'}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderMobileLimitations = () => (
    <View style={[styles.limitationsCard, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.limitationsHeader}>
        <Ionicons name="phone-portrait" size={24} color="#F59E0B" />
        <Text style={[styles.limitationsTitle, { color: theme.colors.text }]}>
          Mobile Limitations
        </Text>
      </View>
      <Text style={[styles.limitationsText, { color: theme.colors.textSecondary }]}>
        For the full Cursor experience, use the desktop app:
      </Text>
      <View style={styles.limitationsList}>
        {cursorAIService.getMobileLimitations().map((limitation, index) => (
          <Text key={index} style={[styles.limitationItem, { color: theme.colors.textSecondary }]}>
            • {limitation}
          </Text>
        ))}
      </View>
      <TouchableOpacity
        style={[styles.desktopButton, { backgroundColor: theme.colors.primary }]}
        onPress={handleOpenDesktop}
      >
        <Ionicons name="desktop" size={20} color={theme.colors.background} />
        <Text style={[styles.desktopButtonText, { color: theme.colors.background }]}>
          Get Desktop App
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderFeatures = () => (
    <View style={[styles.featuresCard, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
        Available Features
      </Text>
      <View style={styles.featuresGrid}>
        {features.map((feature) => (
          <TouchableOpacity
            key={feature.id}
            style={[
              styles.featureItem,
              {
                backgroundColor: feature.isEnabled ? theme.colors.primary : theme.colors.background,
                borderColor: feature.isEnabled ? theme.colors.primary : theme.colors.border
              }
            ]}
            onPress={() => handleToggleFeature(feature.id)}
            disabled={!hasClaudePlus}
          >
            <View style={styles.featureIcon}>
              <Ionicons
                name={feature.icon as any}
                size={24}
                color={feature.isEnabled ? theme.colors.background : theme.colors.text}
              />
            </View>
            <Text style={[
              styles.featureName,
              { color: feature.isEnabled ? theme.colors.background : theme.colors.text }
            ]}>
              {feature.name}
            </Text>
            <Text style={[
              styles.featureDescription,
              { color: feature.isEnabled ? theme.colors.background : theme.colors.textSecondary }
            ]}>
              {feature.description}
            </Text>
            <View style={styles.featureFooter}>
              <Text style={[
                styles.featureCredits,
                { color: feature.isEnabled ? theme.colors.background : theme.colors.primary }
              ]}>
                {feature.creditsRequired} credit{feature.creditsRequired !== 1 ? 's' : ''}
              </Text>
              <Switch
                value={feature.isEnabled}
                onValueChange={() => handleToggleFeature(feature.id)}
                disabled={!hasClaudePlus}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={feature.isEnabled ? theme.colors.background : theme.colors.textSecondary}
              />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderCodeGenerator = () => (
    <View style={[styles.codeGeneratorCard, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
        Code Generator
      </Text>
      
      <View style={styles.languageSelector}>
        <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Language:</Text>
        <View style={styles.languageButtons}>
          {['typescript', 'javascript', 'python', 'react'].map((lang) => (
            <TouchableOpacity
              key={lang}
              style={[
                styles.languageButton,
                {
                  backgroundColor: selectedLanguage === lang ? theme.colors.primary : theme.colors.background,
                  borderColor: selectedLanguage === lang ? theme.colors.primary : theme.colors.border
                }
              ]}
              onPress={() => setSelectedLanguage(lang)}
            >
              <Text style={[
                styles.languageButtonText,
                { color: selectedLanguage === lang ? theme.colors.background : theme.colors.text }
              ]}>
                {lang.charAt(0).toUpperCase() + lang.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
        Describe what you want to build:
      </Text>
      <TextInput
        style={[
          styles.codePromptInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text
          }
        ]}
        value={codePrompt}
        onChangeText={setCodePrompt}
        placeholder="e.g., Create a function that validates email addresses"
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        maxLength={500}
      />

      <TouchableOpacity
        style={[
          styles.generateButton,
          {
            backgroundColor: hasClaudePlus ? theme.colors.primary : theme.colors.textSecondary,
            opacity: hasClaudePlus ? 1 : 0.5
          }
        ]}
        onPress={handleGenerateCode}
        disabled={!hasClaudePlus || isGenerating}
      >
        {isGenerating ? (
          <ActivityIndicator color={theme.colors.background} />
        ) : (
          <>
            <Ionicons name="code-slash" size={20} color={theme.colors.background} />
            <Text style={[styles.generateButtonText, { color: theme.colors.background }]}>
              Generate Code
            </Text>
          </>
        )}
      </TouchableOpacity>

      {generatedCode && (
        <View style={[styles.generatedCodeContainer, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.generatedCodeTitle, { color: theme.colors.text }]}>
            Generated Code:
          </Text>
          <ScrollView style={styles.generatedCodeScroll}>
            <Text style={[styles.generatedCode, { color: theme.colors.text }]}>
              {generatedCode}
            </Text>
          </ScrollView>
        </View>
      )}
    </View>
  );

  const renderUsageStats = () => {
    if (!usage) return null;

    return (
      <View style={[styles.usageCard, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Usage Statistics
        </Text>
        
        <View style={styles.usageGrid}>
          <View style={styles.usageItem}>
            <Text style={[styles.usageValue, { color: theme.colors.primary }]}>
              {usage.totalRequests}
            </Text>
            <Text style={[styles.usageLabel, { color: theme.colors.textSecondary }]}>
              Total Requests
            </Text>
          </View>
          <View style={styles.usageItem}>
            <Text style={[styles.usageValue, { color: theme.colors.primary }]}>
              {usage.totalCreditsUsed}
            </Text>
            <Text style={[styles.usageLabel, { color: theme.colors.textSecondary }]}>
              Credits Used
            </Text>
          </View>
          <View style={styles.usageItem}>
            <Text style={[styles.usageValue, { color: theme.colors.primary }]}>
              {usage.averageResponseTime}s
            </Text>
            <Text style={[styles.usageLabel, { color: theme.colors.textSecondary }]}>
              Avg Response
            </Text>
          </View>
        </View>

        <View style={styles.favoriteLanguages}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Favorite Languages
          </Text>
          {usage.favoriteLanguages.slice(0, 3).map((lang, index) => (
            <View key={index} style={styles.languageStat}>
              <Text style={[styles.languageName, { color: theme.colors.text }]}>
                {lang.language}
              </Text>
              <Text style={[styles.languageCount, { color: theme.colors.textSecondary }]}>
                {lang.count} uses
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Loading Cursor AI...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {renderHeader()}
      {renderMobileLimitations()}
      {renderFeatures()}
      {renderCodeGenerator()}
      {renderUsageStats()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
  },
  header: {
    padding: 20,
    margin: 15,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cursorLogo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#00D4AA20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
  },
  headerStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  limitationsCard: {
    padding: 20,
    margin: 15,
    borderRadius: 12,
  },
  limitationsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  limitationsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  limitationsText: {
    fontSize: 14,
    marginBottom: 15,
  },
  limitationsList: {
    marginBottom: 20,
  },
  limitationItem: {
    fontSize: 14,
    marginBottom: 5,
  },
  desktopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    gap: 10,
  },
  desktopButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  featuresCard: {
    padding: 20,
    margin: 15,
    borderRadius: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureItem: {
    width: '48%',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  featureIcon: {
    marginBottom: 10,
  },
  featureName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  featureDescription: {
    fontSize: 12,
    marginBottom: 10,
  },
  featureFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featureCredits: {
    fontSize: 12,
    fontWeight: '500',
  },
  codeGeneratorCard: {
    padding: 20,
    margin: 15,
    borderRadius: 12,
  },
  languageSelector: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  languageButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  languageButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  languageButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  codePromptInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 15,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    gap: 10,
    marginBottom: 15,
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  generatedCodeContainer: {
    borderRadius: 8,
    padding: 15,
  },
  generatedCodeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  generatedCodeScroll: {
    maxHeight: 200,
  },
  generatedCode: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  usageCard: {
    padding: 20,
    margin: 15,
    borderRadius: 12,
  },
  usageGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  usageItem: {
    alignItems: 'center',
  },
  usageValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  usageLabel: {
    fontSize: 12,
  },
  favoriteLanguages: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  languageStat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  languageName: {
    fontSize: 14,
    fontWeight: '500',
  },
  languageCount: {
    fontSize: 14,
  },
});

export default CursorAIScreen;
