/**
 * Key Input Section
 * For entering API keys and passkeys for various services
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface KeyInputSectionProps {
  onSave?: (service: string, key: string) => void;
}

const KEY_SERVICES = {
  'PASSKEY': [
    'ANTHROPIC', 'OPENAI', 'COPILOT', 'BEDROCK', 'GEMINI', 'AWS', 'GCP', 'AZURE', 'SUPABASE',
    'PERPLEXITY', 'GROQ CLOUD', 'UNITY CLOUD', 'COREWEAVE', 'BING AI', 'WINDSURF', 'QWEN', 'LAMA',
    'KIMI', 'MONGODB', 'NETLIFY', 'ALIBABA', 'PALANTIR', 'ASI', 'CLOUDFLARE', 'EIGEN'
  ],
  'AI/ML': [
    'CODEIUM', 'TABNINE', 'PHIND', 'CHARACTER_AI', 'QWEN', 'LAMA', 'KIMI', 'TALOS', 'IAGON',
    'DEEPSEEK'
  ],
  'VPN': [
    'SURFSHARK', 'NORDVPN', 'EXPRESS', 'MULLVAD', 'CYBERGHOST', 'EXPRESSVPN', 'PROTON'
  ],
  'PARTNERS': [
    'GOOGLE', 'DISCORD', 'UNITY', 'MICROSOFT', 'APPLE', 'FACEBOOK', 'TWITTER', 'BRAVE', 'PRIVY',
    'PHANTOM', 'REVOLUT', 'PAYPAL', 'NETLIFY', 'SUPABASE'
  ],
  'PARENTS': [
    'GROQ', 'AIRTABLE', 'ICLOUD', 'CLAUDE', 'YAHOO', 'TRADING VIEW', 'ROBINHOOD', 'SHOPIFY',
    'TWITCH', 'EPICGAMES', 'GITLAB', 'SLACK', 'UBER', 'ZOOM', 'NOTION', 'ITCH.IO', 'SAGE',
    'LINKEDIN', 'SNAPCHAT', 'APPLE', 'EDGE', 'BING', 'CHROME', 'FIREFOX', 'SAFARI', 'BRAVE',
    'OPERA', 'VIVALDI', 'OUTLOOK', 'GMAIL', 'YOUTUBE', 'STRIPE', 'AIRBNB', 'SQUARE', 'INDEED',
    'STRAVA', 'OURA', 'MONZO', 'STARLING', 'WISE', 'VENMO', 'QUICKBOOKS', 'TELEGRAM', 'MEDIUM',
    'PINTEREST', 'REDDIT', 'ZILLOW', 'DOCUSIGN', 'LYFT', 'ALIEXPRESS', 'SONOS', 'SPOTIFY',
    'BESTBUY', 'GIPHY', 'SOUNDCLOUD', 'CURSOR.AI', 'PROTON', 'VINTED', 'DEPOP', 'TRUST PILOT',
    'STOCKX', 'ROYAL MAIL', 'UPS', 'FEDEX', 'DHL', 'DPD', 'HERMES', 'GITBOOK', 'FANDOM', 'DC',
    'MARVEL', 'POSTMAN', 'WIX', 'COINBASE', 'BINANCE', 'MEXC', 'PETCO', 'PET SMART', 'REDDOT',
    'YALE', 'HUAWEI', 'ZORA', 'FETCH.AI', 'LEGO', 'MONETA', 'ANOTE', 'LOFTY', 'DRIBBBLE',
    'JOBFLEX', 'UPWORK', 'FIVERR', 'ZIPRECRUITER', 'GLASSDOOR', 'SNAGAJOB', 'DUCKDUCKGO',
    'AUTOTRADER', 'ORACLE', 'CLOUDFLARE', 'FRIVE', 'GATE.IO', 'AXIOM', 'ETHENA', 'LIVEPEER',
    'YUGA LABS', 'PEAQ', 'BIT2ME', 'COINLEDGER', 'SHIPT', 'ECOSIA', 'KICK', 'BLIZZARD',
    'AMAZON', 'TOOLBIT', 'TIDAL', 'DISPLATE', 'ARTSY', 'SAMSUNG', 'POKEMONGO', 'DROPBOX', 'WAZE'
  ]
};

const KeyInputSection: React.FC<KeyInputSectionProps> = ({ onSave }) => {
  const { theme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>('PASSKEY');
  const [selectedService, setSelectedService] = useState<string>('');
  const [keyValue, setKeyValue] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const categories = Object.keys(KEY_SERVICES);
  const services = KEY_SERVICES[selectedCategory as keyof typeof KEY_SERVICES] || [];

  const handleSave = () => {
    if (selectedService && keyValue) {
      onSave?.(selectedService, keyValue);
      setKeyValue('');
      setShowKeyInput(false);
      setSelectedService('');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.colors.text }]}>Key Input</Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Enter API keys and passkeys for services
      </Text>

      {/* Category Selection */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryButton,
              selectedCategory === category && [styles.categoryButtonActive, { backgroundColor: theme.colors.primary }],
            ]}
            onPress={() => {
              setSelectedCategory(category);
              setSelectedService('');
              setShowKeyInput(false);
            }}
          >
            <Text
              style={[
                styles.categoryText,
                { color: selectedCategory === category ? '#FFFFFF' : theme.colors.textSecondary },
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Service Selection */}
      <ScrollView style={styles.servicesContainer}>
        {services.map((service) => (
          <TouchableOpacity
            key={service}
            style={[styles.serviceButton, { backgroundColor: theme.colors.surface }]}
            onPress={() => {
              setSelectedService(service);
              setShowKeyInput(true);
            }}
          >
            <Text style={[styles.serviceText, { color: theme.colors.text }]}>{service}</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Key Input Modal */}
      {showKeyInput && selectedService && (
        <View style={[styles.keyInputModal, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.keyInputHeader}>
            <Text style={[styles.keyInputTitle, { color: theme.colors.text }]}>
              Enter Key for {selectedService}
            </Text>
            <TouchableOpacity onPress={() => setShowKeyInput(false)}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          <TextInput
            style={[styles.keyInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
            placeholder="Enter API key or passkey"
            placeholderTextColor={theme.colors.textSecondary}
            value={keyValue}
            onChangeText={setKeyValue}
            secureTextEntry
            multiline
          />
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleSave}
          >
            <Text style={styles.saveButtonText}>Save Key</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  categoryScroll: {
    marginBottom: 16,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  categoryButtonActive: {
    // backgroundColor set dynamically
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  servicesContainer: {
    flex: 1,
  },
  serviceButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  serviceText: {
    fontSize: 14,
    fontWeight: '500',
  },
  keyInputModal: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  keyInputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  keyInputTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  keyInput: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 12,
    minHeight: 60,
  },
  saveButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default KeyInputSection;


