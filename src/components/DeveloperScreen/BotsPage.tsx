import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface BotType {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  features: string[];
  revenueSplit: string;
  setupSteps: string[];
  documentationUrl: string;
  isAvailable: boolean;
}

const BotsPage: React.FC = () => {
  const { theme } = useTheme();
  const [selectedBot, setSelectedBot] = useState<string | null>(null);

  const botTypes: BotType[] = [
    {
      id: 'discord',
      name: 'Discord Bot',
      description: 'Integrate reward system into Discord servers with slash commands, user verification, and automated payouts.',
      icon: 'logo-discord',
      color: '#5865F2',
      features: [
        'Slash commands for user management',
        'OAuth 2.0 integration',
        'Real-time reward calculations',
        'Automated daily payouts',
        'Server statistics tracking',
        'Multi-server support'
      ],
      revenueSplit: '80% Developer, 20% Reward System',
      setupSteps: [
        'Create Discord application in Discord Developer Portal',
        'Configure OAuth 2.0 settings',
        'Set up bot permissions and scopes',
        'Deploy bot to your server',
        'Configure reward parameters',
        'Test integration with platform'
      ],
      documentationUrl: 'https://docs.example.com/discord-bot',
      isAvailable: true,
    },
    {
      id: 'telegram',
      name: 'Telegram Bot',
      description: 'Create Telegram bots for user engagement, reward distribution, and community management.',
      icon: 'chatbubbles',
      color: '#0088CC',
      features: [
        'Inline keyboard interactions',
        'User registration and verification',
        'Daily reward claims',
        'Group management tools',
        'Custom command system',
        'Multi-language support'
      ],
      revenueSplit: '80% Developer, 20% Reward System',
      setupSteps: [
        'Create bot with @BotFather',
        'Configure webhook endpoints',
        'Set up user authentication',
        'Implement reward logic',
        'Deploy to hosting platform',
        'Configure monitoring and logging'
      ],
      documentationUrl: 'https://docs.example.com/telegram-bot',
      isAvailable: true,
    },
    {
      id: 'slack',
      name: 'Slack Bot',
      description: 'Build Slack workspace integrations for team rewards, project tracking, and productivity incentives.',
      icon: 'logo-slack',
      color: '#4A154B',
      features: [
        'Workspace integration',
        'Channel-based rewards',
        'Team leaderboards',
        'Project milestone tracking',
        'Custom app home dashboard',
        'Enterprise security compliance'
      ],
      revenueSplit: '80% Developer, 20% Reward System',
      setupSteps: [
        'Create Slack app in API dashboard',
        'Configure OAuth and permissions',
        'Set up event subscriptions',
        'Implement bot logic',
        'Deploy to cloud platform',
        'Configure workspace settings'
      ],
      documentationUrl: 'https://docs.example.com/slack-bot',
      isAvailable: true,
    },
  ];

  const handleBotSelect = (botId: string) => {
    setSelectedBot(selectedBot === botId ? null : botId);
  };

  const handleGetStarted = (bot: BotType) => {
    Alert.alert(
      'Get Started',
      `Ready to build your ${bot.name}? This will open the documentation and setup guide.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Docs',
          onPress: () => Linking.openURL(bot.documentationUrl),
        },
      ]
    );
  };

  const renderBotCard = (bot: BotType) => (
    <View
      key={bot.id}
      style={[
        styles.botCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: selectedBot === bot.id ? bot.color : theme.colors.border,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.botHeader}
        onPress={() => handleBotSelect(bot.id)}
      >
        <View style={styles.botInfo}>
          <View style={[styles.botIcon, { backgroundColor: bot.color }]}>
            <Ionicons name={bot.icon as any} size={24} color="white" />
          </View>
          <View style={styles.botDetails}>
            <Text style={[styles.botName, { color: theme.colors.text }]}>
              {bot.name}
            </Text>
            <Text style={[styles.botDescription, { color: theme.colors.textSecondary }]}>
              {bot.description}
            </Text>
          </View>
        </View>
        <Ionicons
          name={selectedBot === bot.id ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.textSecondary}
        />
      </TouchableOpacity>

      {selectedBot === bot.id && (
        <View style={styles.botExpanded}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Key Features
            </Text>
            {bot.features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  {feature}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Revenue Split
            </Text>
            <Text style={[styles.revenueText, { color: theme.colors.primary }]}>
              {bot.revenueSplit}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Setup Steps
            </Text>
            {bot.setupSteps.map((step, index) => (
              <View key={index} style={styles.stepItem}>
                <View style={[styles.stepNumber, { backgroundColor: theme.colors.primary }]}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <Text style={[styles.stepText, { color: theme.colors.textSecondary }]}>
                  {step}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.getStartedButton, { backgroundColor: bot.color }]}
            onPress={() => handleGetStarted(bot)}
          >
            <Ionicons name="rocket" size={20} color="white" />
            <Text style={styles.getStartedText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Bot Development
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Build and deploy bots that integrate with our reward system. Earn 80% of generated revenue.
        </Text>
      </View>

      <View style={styles.formulaBox}>
        <View style={styles.formulaHeader}>
          <Ionicons name="calculator" size={20} color={theme.colors.primary} />
          <Text style={[styles.formulaTitle, { color: theme.colors.text }]}>
            Reward Formula
          </Text>
        </View>
        <Text style={[styles.formulaText, { color: theme.colors.textSecondary }]}>
          BASE × BUFFS × BENEFITS = Py/day
        </Text>
        <View style={styles.formulaBreakdown}>
          <Text style={[styles.formulaItem, { color: theme.colors.text }]}>
            <Text style={styles.formulaLabel}>BASE:</Text> Connect (10) + Active (10) + Guild (100) = 120 Py
          </Text>
          <Text style={[styles.formulaItem, { color: theme.colors.text }]}>
            <Text style={styles.formulaLabel}>BUFFS:</Text> Party (100%) + Stake (100%) = 3.0x multiplier
          </Text>
          <Text style={[styles.formulaItem, { color: theme.colors.text }]}>
            <Text style={styles.formulaLabel}>BENEFITS:</Text> Friends (100%) + Chain (100%) = 3.0x multiplier
          </Text>
          <Text style={[styles.formulaResult, { color: theme.colors.primary }]}>
            <Text style={styles.formulaLabel}>RESULT:</Text> 120 × 3.0 × 3.0 = 1,080 Py/day
          </Text>
        </View>
      </View>

      <View style={styles.botsList}>
        {botTypes.map(renderBotCard)}
      </View>

      <View style={[styles.infoBox, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
        <View style={styles.infoContent}>
          <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
            Bot Development Guidelines
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • All bots must require Active (on-chain) transactions for BUFFS and BENEFITS multipliers{'\n'}
            • Guild rewards are included in BASE calculation and affected by all multipliers{'\n'}
            • Revenue split: 80% to Developer, 20% to Reward System{'\n'}
            • Bots must implement proper user verification and security measures{'\n'}
            • Documentation and support available for all bot types
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
  },
  formulaBox: {
    margin: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  formulaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  formulaTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  formulaText: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  formulaBreakdown: {
    gap: 4,
  },
  formulaItem: {
    fontSize: 14,
    lineHeight: 20,
  },
  formulaResult: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(59, 130, 246, 0.3)',
  },
  formulaLabel: {
    fontWeight: '600',
  },
  botsList: {
    paddingHorizontal: 20,
    gap: 16,
  },
  botCard: {
    borderRadius: 12,
    borderWidth: 2,
    overflow: 'hidden',
  },
  botHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  botInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  botIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  botDetails: {
    flex: 1,
  },
  botName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  botDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  botExpanded: {
    padding: 16,
    paddingTop: 0,
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  revenueText: {
    fontSize: 16,
    fontWeight: '600',
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepNumberText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  stepText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  getStartedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  getStartedText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    margin: 20,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default BotsPage;
