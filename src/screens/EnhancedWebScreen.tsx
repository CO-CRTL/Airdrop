import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import ContextAwareClaudeService from '../services/ContextAwareClaudeService';
import OAuthService from '../services/OAuthService';
import SmartWebIntegration from '../components/SmartWebIntegration';

const { width } = Dimensions.get('window');

interface Browser {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  description: string;
  urlScheme: string;
  downloadUrl?: string;
  requiresOAuth?: boolean;
  aiModels?: string[];
}

interface DualAIResearchResult {
  claudeResponse: string;
  browserAIResponse?: string;
  crossReferencedInsights: string[];
  confidence: number;
  sources: string[];
  recommendations: string[];
}

const EnhancedWebScreen: React.FC = () => {
  const { isDark: isThemeDark } = useTheme();
  const { user } = useAuth();
  const [claudeQuery, setClaudeQuery] = useState('');
  const [browserQuery, setBrowserQuery] = useState('');
  const [selectedBrowser, setSelectedBrowser] = useState('firefox');
  const [isClaudeSearching, setIsClaudeSearching] = useState(false);
  const [isBrowserSearching, setIsBrowserSearching] = useState(false);
  const [dualAIResult, setDualAIResult] = useState<DualAIResearchResult | null>(null);
  const [unlockedAIModels, setUnlockedAIModels] = useState<string[]>([]);
  const [showAppleIntegration, setShowAppleIntegration] = useState(false);

  const contextAwareClaude = ContextAwareClaudeService.getInstance();
  const oauthService = OAuthService.getInstance();

  // Available browsers with OAuth integration
  const browsers: Browser[] = [
    {
      id: 'in-app',
      name: 'In-App Browser',
      icon: 'globe',
      color: '#3154A5',
      description: 'Stay in app with AI integration',
      urlScheme: 'in-app://',
    },
    {
      id: 'chrome',
      name: 'Chrome + Gemini',
      icon: 'logo-chrome',
      color: '#4285F4',
      description: 'Google AI integration (requires Google OAuth)',
      urlScheme: 'googlechrome://',
      downloadUrl: 'https://www.google.com/chrome/',
      requiresOAuth: true,
      aiModels: ['gemini', 'bard', 'google_ai'],
    },
    {
      id: 'edge',
      name: 'Edge + Copilot',
      icon: 'logo-edge',
      color: '#0078D4',
      description: 'Microsoft AI integration (requires Microsoft OAuth)',
      urlScheme: 'microsoft-edge://',
      downloadUrl: 'https://www.microsoft.com/edge',
      requiresOAuth: true,
      aiModels: ['copilot', 'bing_ai', 'azure_openai'],
    },
    {
      id: 'safari',
      name: 'Safari + Apple Intelligence',
      icon: 'logo-safari',
      color: '#007AFF',
      description: 'Apple AI integration (requires Apple OAuth)',
      urlScheme: 'x-web-search://',
      downloadUrl: 'https://www.apple.com/safari/',
      requiresOAuth: true,
      aiModels: ['apple_intelligence', 'siri_ai'],
    },
    {
      id: 'firefox',
      name: 'Firefox',
      icon: 'logo-firefox',
      color: '#FF7139',
      description: 'Privacy-focused browsing (Default)',
      urlScheme: 'firefox://',
      downloadUrl: 'https://www.mozilla.org/firefox/',
      requiresOAuth: false,
      aiModels: [],
    },
    {
      id: 'brave',
      name: 'Brave Browser',
      icon: 'shield',
      color: '#FB542B',
      description: 'Privacy-first with AI features',
      urlScheme: 'brave://',
      downloadUrl: 'https://brave.com/',
    },
  ];

  useEffect(() => {
    if (user?.userId) {
      registerScreenContext();
      loadUnlockedAIModels();
    }
  }, [user?.userId]);

  const registerScreenContext = async () => {
    if (user?.userId) {
      await contextAwareClaude.registerScreenContext(
        user.userId,
        'Web',
        'Dual AI Research'
      );
    }
  };

  const loadUnlockedAIModels = async () => {
    if (user?.userId) {
      try {
        // Get OAuth providers from user
        const oauthProviders = await getOAuthProviders(user.userId);
        const models = [];
        
        if (oauthProviders.includes('google')) {
          models.push(...['gemini', 'bard', 'google_ai']);
        }
        if (oauthProviders.includes('microsoft')) {
          models.push(...['copilot', 'bing_ai', 'azure_openai']);
        }
        if (oauthProviders.includes('apple')) {
          models.push(...['apple_intelligence', 'siri_ai']);
        }
        if (oauthProviders.includes('openai')) {
          models.push(...['gpt4', 'gpt3.5', 'dall_e']);
        }
        
        setUnlockedAIModels(models);
      } catch (error) {
        console.error('Error loading unlocked AI models:', error);
      }
    }
  };

  const getOAuthProviders = async (userId: string): Promise<string[]> => {
    // This would get from AsyncStorage or your auth system
    return ['google', 'microsoft']; // Placeholder
  };

  const handleClaudeResearch = async () => {
    if (!claudeQuery.trim() || !user?.userId) return;

    try {
      setIsClaudeSearching(true);
      
      const result = await contextAwareClaude.getContextAwareResponse(
        user.userId,
        claudeQuery,
        true // Use OAuth models if available
      );

      if (result.success && result.response) {
        // Show Claude response
        Alert.alert(
          'Claude Research',
          result.response,
          [
            { text: 'Cross-Reference', onPress: () => performDualAIResearch() },
            { text: 'OK' }
          ]
        );
      } else {
        Alert.alert('Research Error', result.error || 'Failed to get Claude response');
      }
    } catch (error) {
      console.error('Error with Claude research:', error);
      Alert.alert('Error', 'Claude research failed. Please try again.');
    } finally {
      setIsClaudeSearching(false);
    }
  };

  const handleBrowserSearch = async () => {
    if (!browserQuery.trim()) return;

    const browser = browsers.find(b => b.id === selectedBrowser);
    if (!browser) return;

    // Check OAuth requirements
    if (browser.requiresOAuth && browser.aiModels) {
      const hasRequiredOAuth = browser.aiModels.some(model => 
        unlockedAIModels.includes(model)
      );
      
      if (!hasRequiredOAuth) {
        Alert.alert(
          'OAuth Required',
          `This browser requires OAuth authentication to access ${browser.aiModels.join(', ')}. Would you like to sign in?`,
          [
            { text: 'Cancel' },
            { text: 'Sign In', onPress: () => handleOAuthSignIn(browser.id) }
          ]
        );
        return;
      }
    }

    try {
      setIsBrowserSearching(true);
      
      let formattedUrl = browserQuery;
      if (!browserQuery.startsWith('http://') && !browserQuery.startsWith('https://')) {
        formattedUrl = `https://${browserQuery}`;
      }

      if (browser.id === 'in-app') {
        // Use in-app browser with AI integration
        await Linking.openURL(formattedUrl);
      } else {
        // Open in external browser
        const browserUrl = `${browser.urlScheme}${formattedUrl}`;
        const canOpen = await Linking.canOpenURL(browserUrl);
        
        if (canOpen) {
          await Linking.openURL(browserUrl);
        } else {
          await Linking.openURL(formattedUrl);
          Alert.alert(
            'Browser Not Found',
            `${browser.name} is not installed. Opening in default browser.`,
            [
              { text: 'Download', onPress: () => Linking.openURL(browser.downloadUrl || '') },
              { text: 'OK' }
            ]
          );
        }
      }
    } catch (error) {
      console.error('Error opening browser:', error);
      Alert.alert('Error', 'Failed to open browser');
    } finally {
      setIsBrowserSearching(false);
    }
  };

  const performDualAIResearch = async () => {
    if (!claudeQuery.trim() || !user?.userId) return;

    try {
      const browser = browsers.find(b => b.id === selectedBrowser);
      const browserAIProvider = browser?.aiModels?.[0];

      const result = await contextAwareClaude.performDualAIResearch(
        user.userId,
        claudeQuery,
        browserAIProvider
      );

      if (result.success && result.result) {
        setDualAIResult(result.result);
        
        Alert.alert(
          'Dual AI Research Complete',
          `Confidence: ${Math.round(result.result.confidence * 100)}%\n\nCross-referenced insights available.`,
          [{ text: 'View Results', onPress: () => setShowAppleIntegration(true) }]
        );
      } else {
        Alert.alert('Research Error', result.error || 'Dual AI research failed');
      }
    } catch (error) {
      console.error('Error with dual AI research:', error);
      Alert.alert('Error', 'Dual AI research failed. Please try again.');
    }
  };

  const handleOAuthSignIn = async (browserId: string) => {
    try {
      let provider = '';
      let result;
      
      switch (browserId) {
        case 'chrome':
          provider = 'google';
          result = await oauthService.signInWithGoogle();
          break;
        case 'edge':
          provider = 'microsoft';
          result = await oauthService.signInWithMicrosoft();
          break;
        case 'safari':
          provider = 'apple';
          // Apple sign-in would be implemented separately
          result = await oauthService.signInWithGoogle(); // Placeholder
          break;
        case 'firefox':
          // Firefox doesn't require OAuth - it's a browser, not an OAuth provider
          Alert.alert('Info', 'Firefox is a privacy-focused browser that works with all standard OAuth providers. Connect your OAuth providers in Settings to access AI models.');
          return;
        case 'brave':
          // Brave also doesn't require specific OAuth
          Alert.alert('Info', 'Brave Browser works with all standard OAuth providers. Connect your OAuth providers in Settings.');
          return;
        default:
          Alert.alert('Info', 'This browser doesn\'t require specific OAuth. Connect providers in Settings.');
          return;
      }

      if (provider && result) {
        if (result.success) {
          await loadUnlockedAIModels();
          Alert.alert('Success', `OAuth authentication successful! You now have access to ${browserId} AI models.`);
        } else {
          Alert.alert('Authentication Failed', result.error || 'OAuth authentication failed');
        }
      }
    } catch (error) {
      console.error('OAuth sign-in error:', error);
      Alert.alert('Error', 'OAuth authentication failed');
    }
  };

  const isDark = isThemeDark;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5',
    },
    header: {
      padding: 20,
      paddingTop: 60,
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      color: isDark ? '#B0B0B0' : '#666666',
    },
    searchContainer: {
      margin: 20,
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    searchTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    inputContainer: {
      marginBottom: 12,
    },
    input: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#444' : '#DDD',
      paddingBottom: 8,
      marginBottom: 8,
    },
    button: {
      backgroundColor: '#3154A5',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    browserContainer: {
      padding: 20,
    },
    browserTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 16,
    },
    browserCard: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      flexDirection: 'row',
      alignItems: 'center',
    },
    browserIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: isDark ? '#333' : '#F0F0F0',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    browserInfo: {
      flex: 1,
    },
    browserName: {
      fontSize: 18,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
    },
    browserDescription: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 8,
    },
    oauthBadge: {
      backgroundColor: '#4CAF50',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
      alignSelf: 'flex-start',
    },
    oauthBadgeText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '500',
    },
    dualAIResult: {
      margin: 20,
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    resultTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    insightItem: {
      backgroundColor: isDark ? '#333' : '#F0F0F0',
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
    },
    insightText: {
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      fontSize: 14,
    },
  });

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dual AI Research</Text>
        <Text style={styles.subtitle}>Claude + Browser AI for comprehensive research</Text>
      </View>

      {/* Claude Research Section */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchTitle}>🤖 Claude Deep Research</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Ask Claude to research anything..."
            placeholderTextColor={isDark ? '#666' : '#999'}
            value={claudeQuery}
            onChangeText={setClaudeQuery}
            multiline
          />
        </View>
        <TouchableOpacity 
          style={styles.button} 
          onPress={handleClaudeResearch}
          disabled={isClaudeSearching}
        >
          <Ionicons name="search" size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>
            {isClaudeSearching ? 'Researching...' : 'Start Claude Research'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Smart Web Integration */}
      <SmartWebIntegration
        screenName="Web"
        tabName="Dual AI Research"
        onSearchResult={(results) => {
          console.log('Web search results:', results);
        }}
      />

      {/* Browser Selection */}
      <View style={styles.browserContainer}>
        <Text style={styles.browserTitle}>Select Browser</Text>
        {browsers.map((browser) => (
          <TouchableOpacity
            key={browser.id}
            style={[
              styles.browserCard,
              selectedBrowser === browser.id && { borderColor: '#3154A5', borderWidth: 2 }
            ]}
            onPress={() => setSelectedBrowser(browser.id)}
          >
            <View style={[styles.browserIcon, { backgroundColor: browser.color }]}>
              <Ionicons name={browser.icon} size={24} color="#FFFFFF" />
            </View>
            <View style={styles.browserInfo}>
              <Text style={styles.browserName}>{browser.name}</Text>
              <Text style={styles.browserDescription}>{browser.description}</Text>
              {browser.requiresOAuth && (
                <View style={styles.oauthBadge}>
                  <Text style={styles.oauthBadgeText}>OAuth Required</Text>
                </View>
              )}
            </View>
            {selectedBrowser === browser.id && (
              <Ionicons name="checkmark-circle" size={24} color="#3154A5" />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* OAuth Provider Button - Add OAuth to enable AI models */}
      {selectedBrowser !== 'firefox' && selectedBrowser !== 'brave' && (
        <View style={styles.searchContainer}>
          <TouchableOpacity 
            style={styles.button} 
            onPress={() => handleOAuthSignIn(selectedBrowser)}
          >
            <Ionicons name="lock-open" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>Connect OAuth Provider</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Dual AI Research Results */}
      {dualAIResult && (
        <View style={styles.dualAIResult}>
          <Text style={styles.resultTitle}>🔬 Cross-Referenced Insights</Text>
          {dualAIResult.crossReferencedInsights.map((insight, index) => (
            <View key={index} style={styles.insightItem}>
              <Text style={styles.insightText}>{insight}</Text>
            </View>
          ))}
          <Text style={[styles.insightText, { marginTop: 8, fontWeight: 'bold' }]}>
            Confidence: {Math.round(dualAIResult.confidence * 100)}%
          </Text>
        </View>
      )}

      {/* Apple Integration Welcome */}
      {showAppleIntegration && (
        <View style={styles.dualAIResult}>
          <Text style={styles.resultTitle}>🍎 Apple Ecosystem Welcome</Text>
          <Text style={styles.insightText}>
            Welcome to the Apple ecosystem! Your OAuth integration provides access to:
          </Text>
          <Text style={styles.insightText}>• Apple Intelligence AI models</Text>
          <Text style={styles.insightText}>• Siri AI integration</Text>
          <Text style={styles.insightText}>• Seamless iCloud sync</Text>
          <Text style={styles.insightText}>• Apple Workspace collaboration</Text>
        </View>
      )}
    </ScrollView>
  );
};

export default EnhancedWebScreen;
