import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import DiscordWidgetService from '../services/DiscordWidgetService';
import DiscordAnalyticsService from '../services/DiscordAnalyticsService';
import BotsPage from '../components/DeveloperScreen/BotsPage';

interface DeveloperScreenProps {
  navigation: any;
}

const DeveloperScreen: React.FC<DeveloperScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState<'custom' | 'widget' | 'data' | 'dashboard'>('custom');
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [licensingAccepted, setLicensingAccepted] = useState(false);
  const [widgetConfig, setWidgetConfig] = useState({
    theme: 'snek-blue',
    size: 'medium',
    showWatermark: false
  });
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [timeframe, setTimeframe] = useState<'1d' | '7d' | '1m' | 'all'>('1d');

  useEffect(() => {
    checkVerificationStatus();
  }, []);

  const checkVerificationStatus = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const currentUser = await oauthService.getCurrentUser();
      
      if (!currentUser) {
        setIsVerified(false);
        return;
      }

      // Check if user has Active status and spending password
      const apiSubscriptionService = (await import('../services/APISubscriptionService')).default.getInstance();
      const accessCheck = await apiSubscriptionService.canAccessDeveloperFeatures();
      
      setIsVerified(accessCheck.allowed);
      
      if (!accessCheck.allowed) {
        Alert.alert(
          'Developer Access Required',
          `You need Active status and spending password to access developer features.\n\nReason: ${accessCheck.reason}`,
          [
            { text: 'Get Active Status', onPress: () => navigation.navigate('Playrate' as any) },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      }
    } catch (error) {
      console.error('Error checking verification:', error);
      setIsVerified(false);
    }
  };

  const handlePlayButton = () => {
    if (!isVerified) {
      Alert.alert(
        'Developer Access Required',
        'You need Active status and spending password to access developer features!\n\n• Complete Connect step (+10 Py)\n• Complete Active step (+10 Py)\n• Set up spending password',
        [
          { text: 'Get Active Status', onPress: () => navigation.navigate('Playrate' as any) },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    }
  };

  const handleConfirmCustom = () => {
    if (!projectName.trim()) {
      Alert.alert('Error', 'Please enter a project name');
      return;
    }
    if (!privacyAccepted || !licensingAccepted) {
      Alert.alert('Error', 'Please accept both privacy policy and licensing agreement');
      return;
    }
    
    Alert.alert(
      'Custom Configuration Complete!',
      'Your project has been configured. You can now access Widget, Data, and Dashboard tabs.',
      [{ text: 'OK', onPress: () => setActiveTab('widget') }]
    );
  };

  const generateWidgetCode = () => {
    const widgetService = DiscordWidgetService.getInstance();
    const config = {
      projectName,
      theme: widgetConfig.theme,
      size: widgetConfig.size,
      showWatermark: widgetConfig.showWatermark,
      userId: 'current_user' // Would be actual user ID
    };
    
    return widgetService.generateWidgetCode(config);
  };

  const renderCustomTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Project Configuration</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Project Name</Text>
        <TextInput
          style={styles.textInput}
          value={projectName}
          onChangeText={setProjectName}
          placeholder="Enter your project name"
          placeholderTextColor="#8E8E93"
        />
      </View>

      <Text style={styles.sectionTitle}>Partner Projects</Text>
      <View style={styles.partnerList}>
        <View style={styles.partnerItem}>
          <Ionicons name="logo-github" size={24} color="#333" />
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>GitHub Integration</Text>
            <Text style={styles.partnerStatus}>Widget • Data</Text>
          </View>
        </View>
        <View style={styles.partnerItem}>
          <Ionicons name="logo-discord" size={24} color="#5865F2" />
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>Discord Bot</Text>
            <Text style={styles.partnerStatus}>Widget • Data</Text>
          </View>
        </View>
        <View style={styles.partnerItem}>
          <Ionicons name="logo-twitter" size={24} color="#1DA1F2" />
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>Twitter Integration</Text>
            <Text style={styles.partnerStatus}>Widget • Data</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>Existing Partnerships</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>1,247</Text>
          <Text style={styles.statLabel}>Total Widgets</Text>
        </View>
      </View>

      <View style={styles.checkboxContainer}>
        <TouchableOpacity 
          style={styles.checkboxRow}
          onPress={() => setPrivacyAccepted(!privacyAccepted)}
        >
          <Ionicons 
            name={privacyAccepted ? "checkbox" : "square-outline"} 
            size={24} 
            color={privacyAccepted ? "#007AFF" : "#8E8E93"} 
          />
          <Text style={styles.checkboxText}>
            I agree to the Privacy Policy and data handling terms
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.checkboxRow}
          onPress={() => setLicensingAccepted(!licensingAccepted)}
        >
          <Ionicons 
            name={licensingAccepted ? "checkbox" : "square-outline"} 
            size={24} 
            color={licensingAccepted ? "#007AFF" : "#8E8E93"} 
          />
          <Text style={styles.checkboxText}>
            I accept the Licensing Agreement for API usage
          </Text>
        </TouchableOpacity>
      </View>

      {privacyAccepted && licensingAccepted && (
        <View style={styles.snekTicketContainer}>
          <Text style={styles.snekTicketText}>
            🐍 Reach out in a SNEK Discord ticket to get listed here!
          </Text>
        </View>
      )}

      <TouchableOpacity 
        style={[
          styles.confirmButton,
          (!projectName.trim() || !privacyAccepted || !licensingAccepted) && styles.confirmButtonDisabled
        ]}
        onPress={handleConfirmCustom}
        disabled={!projectName.trim() || !privacyAccepted || !licensingAccepted}
      >
        <Text style={styles.confirmButtonText}>Confirm Configuration</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderWidgetTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Widget Customization</Text>
      
      <View style={styles.widgetPreview}>
        <Text style={styles.previewTitle}>Live Preview</Text>
        <View style={[styles.widgetPreviewBox, { backgroundColor: getThemeColor(widgetConfig.theme) }]}>
          <Text style={styles.widgetPreviewText}>SNEK Widget Preview</Text>
          <Text style={styles.widgetPreviewSubtext}>Real-time data • Interactive</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Theme Options</Text>
      <View style={styles.themeGrid}>
        {[
          { id: 'snek-blue', name: 'SNEK Blue', color: '#007DFF' },
          { id: 'rainbow-1', name: 'Rainbow 1', color: '#FF6B6B' },
          { id: 'rainbow-2', name: 'Rainbow 2', color: '#4ECDC4' },
          { id: 'rainbow-3', name: 'Rainbow 3', color: '#45B7D1' },
          { id: 'rainbow-4', name: 'Rainbow 4', color: '#96CEB4' },
          { id: 'rainbow-5', name: 'Rainbow 5', color: '#FFEAA7' },
          { id: 'rainbow-6', name: 'Rainbow 6', color: '#DDA0DD' },
          { id: 'rainbow-7', name: 'Rainbow 7', color: '#98D8C8' }
        ].map((theme) => (
          <TouchableOpacity
            key={theme.id}
            style={[
              styles.themeOption,
              widgetConfig.theme === theme.id && styles.themeOptionSelected
            ]}
            onPress={() => setWidgetConfig({...widgetConfig, theme: theme.id})}
          >
            <View style={[styles.themeColor, { backgroundColor: theme.color }]} />
            <Text style={styles.themeName}>{theme.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.switchContainer}>
        <Text style={styles.switchLabel}>Show Watermark</Text>
        <Switch
          value={widgetConfig.showWatermark}
          onValueChange={(value) => setWidgetConfig({...widgetConfig, showWatermark: value})}
        />
      </View>

      <Text style={styles.sectionTitle}>Generated Code</Text>
      <View style={styles.codeContainer}>
        <Text style={styles.codeTitle}>HTML Code</Text>
        <Text style={styles.codeText}>{generateWidgetCode().html}</Text>
        <TouchableOpacity style={styles.copyButton}>
          <Ionicons name="copy" size={16} color="#007AFF" />
          <Text style={styles.copyButtonText}>Copy HTML</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.codeContainer}>
        <Text style={styles.codeTitle}>React Component</Text>
        <Text style={styles.codeText}>{generateWidgetCode().react}</Text>
        <TouchableOpacity style={styles.copyButton}>
          <Ionicons name="copy" size={16} color="#007AFF" />
          <Text style={styles.copyButtonText}>Copy React</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.cleanButton}>
        <Ionicons name="refresh" size={16} color="#007AFF" />
        <Text style={styles.cleanButtonText}>Clean & Reset</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderDataTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Data Analytics API</Text>
      
      <View style={styles.apiInfoCard}>
        <Text style={styles.apiTitle}>Free Tier Available</Text>
        <Text style={styles.apiDescription}>
          Access all platform analytics for your own platform via API
        </Text>
        <Text style={styles.apiCost}>
          💰 Pay-as-you-go with transparent costs
        </Text>
        <Text style={styles.apiCost}>
          📊 Competitive rates with no extra charges
        </Text>
      </View>

      <Text style={styles.sectionTitle}>API Endpoints</Text>
      <View style={styles.endpointList}>
        <View style={styles.endpointItem}>
          <Text style={styles.endpointMethod}>GET</Text>
          <Text style={styles.endpointUrl}>/api/analytics/players</Text>
          <Text style={styles.endpointDesc}>Player connection data</Text>
        </View>
        <View style={styles.endpointItem}>
          <Text style={styles.endpointMethod}>GET</Text>
          <Text style={styles.endpointUrl}>/api/analytics/activity</Text>
          <Text style={styles.endpointDesc}>Activity metrics</Text>
        </View>
        <View style={styles.endpointItem}>
          <Text style={styles.endpointMethod}>GET</Text>
          <Text style={styles.endpointUrl}>/api/analytics/widgets</Text>
          <Text style={styles.endpointDesc}>Widget usage stats</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Cost Structure</Text>
      <View style={styles.costTable}>
        <View style={styles.costRow}>
          <Text style={styles.costLabel}>API Calls</Text>
          <Text style={styles.costValue}>$0.001 per 1000 calls</Text>
        </View>
        <View style={styles.costRow}>
          <Text style={styles.costLabel}>Data Storage</Text>
          <Text style={styles.costValue}>$0.01 per GB/month</Text>
        </View>
        <View style={styles.costRow}>
          <Text style={styles.costLabel}>Real-time Updates</Text>
          <Text style={styles.costValue}>$0.005 per update</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.apiKeyButton}>
        <Ionicons name="key" size={16} color="#007AFF" />
        <Text style={styles.apiKeyButtonText}>Generate API Key</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderDashboardTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Analytics Dashboard</Text>
      
      <View style={styles.timeframeContainer}>
        {['1d', '7d', '1m', 'all'].map((period) => (
          <TouchableOpacity
            key={period}
            style={[
              styles.timeframeButton,
              timeframe === period && styles.timeframeButtonActive
            ]}
            onPress={() => setTimeframe(period as any)}
          >
            <Text style={[
              styles.timeframeText,
              timeframe === period && styles.timeframeTextActive
            ]}>
              {period.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.updateNote}>
        📅 Updates once a day at 00:00 UTC
      </Text>

      <View style={styles.metricsContainer}>
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Players Connected</Text>
          <Text style={styles.metricValue}>1,247</Text>
          <Text style={styles.metricChange}>+12% from last period</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Players Active</Text>
          <Text style={styles.metricValue}>892</Text>
          <Text style={styles.metricChange}>+8% from last period</Text>
        </View>
      </View>

      <View style={styles.apiKeySection}>
        <Text style={styles.apiKeyTitle}>Your API Key</Text>
        <View style={styles.apiKeyContainer}>
          <Text style={styles.apiKeyText}>sk_live_1234567890abcdef...</Text>
          <TouchableOpacity style={styles.apiKeyCopy}>
            <Ionicons name="copy" size={16} color="#007AFF" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.returnNote}>
        <Ionicons name="information-circle" size={16} color="#FF9500" />
        <Text style={styles.returnNoteText}>
          Remember: Players must return to the application to receive Buffs and Benefits
        </Text>
      </View>
    </ScrollView>
  );

  const getThemeColor = (theme: string) => {
    const colors: { [key: string]: string } = {
      'snek-blue': '#007DFF',
      'rainbow-1': '#FF6B6B',
      'rainbow-2': '#4ECDC4',
      'rainbow-3': '#45B7D1',
      'rainbow-4': '#96CEB4',
      'rainbow-5': '#FFEAA7',
      'rainbow-6': '#DDA0DD',
      'rainbow-7': '#98D8C8'
    };
    return colors[theme] || '#007DFF';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Developer</Text>
        <View style={styles.headerSpacer} />
      </View>

      {!isVerified ? (
        <View style={styles.playContainer}>
          <TouchableOpacity style={styles.playButton} onPress={handlePlayButton}>
            <Ionicons name="play" size={32} color="#FFF" />
            <Text style={styles.playButtonText}>Play to Unlock Developer Features</Text>
          </TouchableOpacity>
          <Text style={styles.playDescription}>
            Complete the Connect step to earn +10 Py and access developer tools
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.tabContainer}>
            {[
              { id: 'custom', label: 'Custom', icon: 'settings' },
              { id: 'widget', label: 'Widget', icon: 'grid' },
              { id: 'data', label: 'Data', icon: 'analytics' },
              { id: 'bots', label: 'Bots', icon: 'chatbubbles' },
              { id: 'dashboard', label: 'Dashboard', icon: 'bar-chart' }
            ].map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  activeTab === tab.id && styles.tabActive
                ]}
                onPress={() => setActiveTab(tab.id as any)}
              >
                <Ionicons 
                  name={tab.icon as any} 
                  size={20} 
                  color={activeTab === tab.id ? '#007AFF' : '#8E8E93'} 
                />
                <Text style={[
                  styles.tabLabel,
                  activeTab === tab.id && styles.tabLabelActive
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'custom' && renderCustomTab()}
          {activeTab === 'widget' && renderWidgetTab()}
          {activeTab === 'data' && renderDataTab()}
          {activeTab === 'bots' && <BotsPage />}
          {activeTab === 'dashboard' && renderDashboardTab()}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  headerSpacer: {
    flex: 1,
  },
  playContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  playButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  playButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  playDescription: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  tabLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginLeft: 4,
  },
  tabLabelActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#FFF',
  },
  partnerList: {
    marginBottom: 24,
  },
  partnerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  partnerInfo: {
    marginLeft: 12,
    flex: 1,
  },
  partnerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  partnerStatus: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
  },
  checkboxContainer: {
    marginBottom: 24,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  checkboxText: {
    fontSize: 14,
    color: '#000',
    marginLeft: 12,
    flex: 1,
  },
  snekTicketContainer: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  snekTicketText: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
  },
  confirmButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#8E8E93',
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  widgetPreview: {
    marginBottom: 24,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 12,
  },
  widgetPreviewBox: {
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  widgetPreviewText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  widgetPreviewSubtext: {
    color: '#FFF',
    fontSize: 12,
    opacity: 0.8,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
  },
  themeOption: {
    width: '23%',
    alignItems: 'center',
    marginBottom: 16,
    marginHorizontal: '1%',
  },
  themeOptionSelected: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 8,
  },
  themeColor: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 8,
  },
  themeName: {
    fontSize: 12,
    color: '#000',
    textAlign: 'center',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 12,
  },
  switchLabel: {
    fontSize: 16,
    color: '#000',
  },
  codeContainer: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  codeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  codeText: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  copyButtonText: {
    color: '#007AFF',
    fontSize: 14,
    marginLeft: 4,
  },
  cleanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  cleanButtonText: {
    color: '#007AFF',
    fontSize: 14,
    marginLeft: 4,
  },
  apiInfoCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  apiTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  apiDescription: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 8,
  },
  apiCost: {
    fontSize: 14,
    color: '#007AFF',
    marginBottom: 4,
  },
  endpointList: {
    marginBottom: 24,
  },
  endpointItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  endpointMethod: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 12,
  },
  endpointUrl: {
    fontSize: 14,
    color: '#000',
    flex: 1,
  },
  endpointDesc: {
    fontSize: 12,
    color: '#8E8E93',
  },
  costTable: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  costLabel: {
    fontSize: 14,
    color: '#000',
  },
  costValue: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  apiKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  apiKeyButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  timeframeContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timeframeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginHorizontal: 2,
    backgroundColor: '#FFF',
    alignItems: 'center',
  },
  timeframeButtonActive: {
    backgroundColor: '#007AFF',
  },
  timeframeText: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  timeframeTextActive: {
    color: '#FFF',
  },
  updateNote: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 24,
  },
  metricsContainer: {
    marginBottom: 24,
  },
  metricCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  metricTitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  metricChange: {
    fontSize: 12,
    color: '#34C759',
  },
  apiKeySection: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  apiKeyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  apiKeyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 6,
    padding: 12,
  },
  apiKeyText: {
    flex: 1,
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'monospace',
  },
  apiKeyCopy: {
    padding: 4,
  },
  returnNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  returnNoteText: {
    fontSize: 12,
    color: '#E65100',
    marginLeft: 8,
    flex: 1,
  },
});

export default DeveloperScreen;
