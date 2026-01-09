import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Ideas page - replaces Apps
// Contains: Collab, Custom, Realms, Idea prompts, Creative screens, Apps, OAuth, 
// Displays/texturepacks, Combos, Project showcases, Graphic models, Vouchers, 
// API keys, Web games, Bundles

type IdeaCategory = 
  | 'all' 
  | 'collab' 
  | 'custom' 
  | 'realms' 
  | 'prompts' 
  | 'creative' 
  | 'apps' 
  | 'oauth' 
  | 'displays' 
  | 'combos' 
  | 'projects' 
  | 'graphics' 
  | 'vouchers' 
  | 'api' 
  | 'games' 
  | 'bundles';

interface IdeaItem {
  id: string;
  category: IdeaCategory;
  title: string;
  description: string;
  stars: number;
  creator?: string;
  prompt?: string;
  isFree?: boolean;
  price?: number;
  currency?: string;
}

const POPULAR_PROMPTS = [
  "Create a personalised realm that evolves with my wallet movements?",
  "Set up a website with x402 fees for the operator in all the coins I currently hold?",
  "How do I add 2 factor and secure my wallet more?",
  "Is it free to create a queue with Cardano and CQ?",
  "Show me how to create a Quest on the most clicked component",
  "Should I start sharing threads for rewards?",
  "How do I earn from my appliances energy?",
  "How do I skip queue?",
  "Create a cool gadget",
  "Explain how this platform helps with privacy",
  "What is CQ-chain?",
  "How much of this platform is free?",
  "How do I recover the account and back it up",
  "Save data with cloud",
  "What is PLAY, ANY, REAL, CQ, ALL?",
  "Does Oauth allow me to post to all platforms",
  "How do I optimise earning from my browser for free?",
  "Create a menu for my catering business connecting Threads and Orders through a QR",
];

const IdeasScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState<IdeaCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<IdeaItem[]>([]);
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');

  useEffect(() => {
    loadIdeas();
  }, [activeCategory]);

  const loadIdeas = async () => {
    // Load ideas based on category
    const mockItems: IdeaItem[] = [
      {
        id: '1',
        category: 'realms',
        title: 'Coin Realm Starter Pack',
        description: 'Everything you need to get started in Coin Realm',
        stars: 245,
        isFree: true,
      },
      {
        id: '2',
        category: 'graphics',
        title: 'Neon Gadget Collection',
        description: 'Cyberpunk-style gadgets for your character',
        stars: 189,
        price: 5,
        currency: 'ADA',
      },
      {
        id: '3',
        category: 'prompts',
        title: 'AI Shop Generator',
        description: 'Generate a complete shop from a single prompt',
        stars: 156,
        prompt: 'Create a shop with my products...',
        isFree: true,
      },
      {
        id: '4',
        category: 'combos',
        title: 'PVP Arena Combo',
        description: 'Optimized settings for competitive play',
        stars: 134,
        isFree: true,
      },
    ];

    const filtered = activeCategory === 'all' 
      ? mockItems 
      : mockItems.filter(item => item.category === activeCategory);

    setItems(filtered);
  };

  const handlePromptSubmit = async () => {
    if (!customPrompt.trim()) {
      Alert.alert('Error', 'Please enter a prompt');
      return;
    }

    // Process the prompt with AI
    Alert.alert('Processing', 'Your idea is being generated...');
    setCustomPrompt('');
    setShowPromptInput(false);
  };

  const categories: { key: IdeaCategory; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'all', label: 'All', icon: 'apps' },
    { key: 'realms', label: 'Realms', icon: 'planet' },
    { key: 'graphics', label: 'Graphics', icon: 'cube' },
    { key: 'prompts', label: 'Prompts', icon: 'bulb' },
    { key: 'combos', label: 'Combos', icon: 'settings' },
    { key: 'apps', label: 'Apps', icon: 'grid' },
    { key: 'games', label: 'Games', icon: 'game-controller' },
    { key: 'bundles', label: 'Bundles', icon: 'layers' },
  ];

  const renderCategoryTabs = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.categoryContainer}
    >
      {categories.map(cat => (
        <TouchableOpacity
          key={cat.key}
          style={[
            styles.categoryTab,
            { backgroundColor: activeCategory === cat.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveCategory(cat.key)}
        >
          <Ionicons
            name={cat.icon}
            size={16}
            color={activeCategory === cat.key ? '#fff' : theme.colors.text}
          />
          <Text
            style={[
              styles.categoryText,
              { color: activeCategory === cat.key ? '#fff' : theme.colors.text },
            ]}
          >
            {cat.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderIdeaCard = (item: IdeaItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.ideaCard, { backgroundColor: theme.colors.surface }]}
    >
      <View style={styles.ideaHeader}>
        <Text style={[styles.ideaTitle, { color: theme.colors.text }]}>{item.title}</Text>
        <View style={styles.starsContainer}>
          <Ionicons name="star" size={14} color="#FBBF24" />
          <Text style={[styles.starsText, { color: theme.colors.textSecondary }]}>
            {item.stars}
          </Text>
        </View>
      </View>
      <Text style={[styles.ideaDescription, { color: theme.colors.textSecondary }]}>
        {item.description}
      </Text>
      <View style={styles.ideaFooter}>
        {item.isFree ? (
          <View style={[styles.freeBadge, { backgroundColor: '#10B981' + '20' }]}>
            <Text style={[styles.freeText, { color: '#10B981' }]}>Free</Text>
          </View>
        ) : (
          <Text style={[styles.priceText, { color: theme.colors.primary }]}>
            {item.price} {item.currency}
          </Text>
        )}
        <TouchableOpacity style={[styles.getButton, { backgroundColor: theme.colors.primary }]}>
          <Text style={styles.getButtonText}>Get</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Ideas" userPYBalance={0} />

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search ideas, prompts, bundles..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity onPress={() => setShowPromptInput(!showPromptInput)}>
          <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Prompt Input */}
      {showPromptInput && (
        <View style={[styles.promptContainer, { backgroundColor: theme.colors.surface }]}>
          <TextInput
            style={[styles.promptInput, { color: theme.colors.text, borderColor: theme.colors.primary }]}
            placeholder="Enter your idea prompt..."
            placeholderTextColor={theme.colors.textSecondary}
            value={customPrompt}
            onChangeText={setCustomPrompt}
            multiline
          />
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
            onPress={handlePromptSubmit}
          >
            <Text style={styles.submitButtonText}>Generate</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Category Tabs */}
      {renderCategoryTabs()}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Popular Prompts Section */}
        {activeCategory === 'all' || activeCategory === 'prompts' ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Popular Prompts
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {POPULAR_PROMPTS.slice(0, 5).map((prompt, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.promptCard, { backgroundColor: theme.colors.surface }]}
                  onPress={() => {
                    setCustomPrompt(prompt);
                    setShowPromptInput(true);
                  }}
                >
                  <Ionicons name="bulb" size={20} color={theme.colors.primary} />
                  <Text 
                    style={[styles.promptText, { color: theme.colors.text }]}
                    numberOfLines={2}
                  >
                    {prompt}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Ideas Grid */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            {activeCategory === 'all' ? 'Featured Ideas' : categories.find(c => c.key === activeCategory)?.label}
          </Text>
          {items.map(renderIdeaCard)}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  promptContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  promptInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  submitButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  promptCard: {
    width: 200,
    padding: 16,
    borderRadius: 12,
    marginRight: 12,
    gap: 8,
  },
  promptText: {
    fontSize: 14,
    lineHeight: 20,
  },
  ideaCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  ideaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ideaTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starsText: {
    fontSize: 14,
  },
  ideaDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  ideaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  freeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  freeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  priceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  getButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 16,
  },
  getButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default IdeasScreen;

