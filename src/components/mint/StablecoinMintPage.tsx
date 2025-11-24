/**
 * Stablecoin Mint Page
 * 
 * Allows users to create their own stablecoins
 * - 200% minimum backing to mint 100% of stablecoin
 * - 500% default backing
 * - Users choose backing coins (can be an index)
 * - Can name the coin, set fees, or start with own holdings
 * - Works with soulbound, co-signing, royalties, channeling, babel fees, discount and card
 * - Built in mint buttons on custom widget screens, QRs on wallet display
 * 
 * DJED site and Moneta are on the mint page
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import StablecoinCreationService, { BackingAsset } from '../../services/StablecoinCreationService';
import * as Linking from 'expo-linking';

const StablecoinMintPage: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const stablecoinService = StablecoinCreationService.getInstance();

  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [initialSupply, setInitialSupply] = useState('');
  const [backingRatio, setBackingRatio] = useState('5.0'); // Default 500%
  const [backingAssets, setBackingAssets] = useState<BackingAsset[]>([]);
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [fees, setFees] = useState('');

  const handleAddBackingAsset = () => {
    // Add backing asset dialog
    Alert.prompt(
      'Add Backing Asset',
      'Enter token symbol and percentage',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (tokenSymbol) => {
            if (tokenSymbol) {
              const newAsset: BackingAsset = {
                tokenSymbol: tokenSymbol.toUpperCase(),
                chain: 'cardano',
                amount: 0,
                percentage: 0
              };
              setBackingAssets([...backingAssets, newAsset]);
            }
          }
        }
      ]
    );
  };

  const handleMint = async () => {
    if (!user?.walletAddress) {
      Alert.alert('Wallet Required', 'Please connect your wallet to mint a stablecoin');
      return;
    }

    if (!name || !symbol || !initialSupply) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }

    if (backingAssets.length === 0) {
      Alert.alert('Backing Required', 'Please add at least one backing asset');
      return;
    }

    // Calculate percentages if not set
    const assetsWithPercentages = backingAssets.map((asset, index) => ({
      ...asset,
      percentage: asset.percentage || (100 / backingAssets.length)
    }));

    try {
      const result = await stablecoinService.createStablecoin({
        name,
        symbol,
        walletAddress: user.walletAddress,
        backingAssets: assetsWithPercentages,
        initialSupply: parseFloat(initialSupply),
        backingRatio: parseFloat(backingRatio),
        pegCurrency: 'USD',
        metadata: {
          description,
          website: website || undefined,
          fees: fees ? parseFloat(fees) : undefined
        }
      });

      if (result.success) {
        Alert.alert(
          'Success!',
          `Stablecoin ${symbol} created successfully!\n\nTransaction: ${result.transactionHash?.substring(0, 20)}...`,
          [{ text: 'OK' }]
        );
        // Reset form
        setName('');
        setSymbol('');
        setInitialSupply('');
        setBackingRatio('5.0');
        setBackingAssets([]);
        setDescription('');
        setWebsite('');
        setFees('');
      } else {
        Alert.alert('Error', result.error || 'Failed to create stablecoin');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create stablecoin');
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Create Stablecoin</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Mint your own stablecoin backed by assets. Minimum 200% backing, default 500%.
        </Text>
      </View>

      {/* DJED and Moneta Links */}
      <View style={styles.externalLinks}>
        <TouchableOpacity
          style={[styles.externalLink, { backgroundColor: theme.colors.surface }]}
          onPress={() => Linking.openURL('https://djed.xyz')}
        >
          <Ionicons name="link" size={20} color={theme.colors.primary} />
          <Text style={[styles.externalLinkText, { color: theme.colors.text }]}>DJED Site</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.externalLink, { backgroundColor: theme.colors.surface }]}
          onPress={() => Linking.openURL('https://moneta.io')}
        >
          <Ionicons name="link" size={20} color={theme.colors.primary} />
          <Text style={[styles.externalLinkText, { color: theme.colors.text }]}>Moneta</Text>
        </TouchableOpacity>
      </View>

      {/* Form */}
      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Name *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={name}
            onChangeText={setName}
            placeholder="My Stablecoin"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Symbol *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={symbol}
            onChangeText={setSymbol}
            placeholder="MSC"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="characters"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Initial Supply *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={initialSupply}
            onChangeText={setInitialSupply}
            placeholder="1000000"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Backing Ratio (default 500%)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={backingRatio}
            onChangeText={setBackingRatio}
            placeholder="5.0"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
          />
          <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>
            Minimum: 200% (2.0). Default: 500% (5.0)
          </Text>
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Backing Assets *</Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleAddBackingAsset}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          {backingAssets.length === 0 ? (
            <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>
              Add assets to back your stablecoin (e.g., ADA, BTC, ETH, or an index)
            </Text>
          ) : (
            backingAssets.map((asset, index) => (
              <View key={index} style={[styles.assetItem, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.assetText, { color: theme.colors.text }]}>
                  {asset.tokenSymbol} ({asset.chain})
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    const newAssets = backingAssets.filter((_, i) => i !== index);
                    setBackingAssets(newAssets);
                  }}
                >
                  <Ionicons name="close-circle" size={20} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your stablecoin"
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Website</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={website}
            onChangeText={setWebsite}
            placeholder="https://example.com"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="url"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Fees (%)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
            value={fees}
            onChangeText={setFees}
            placeholder="0.3"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
          />
          <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>
            Optional: Set platform fees for your stablecoin
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.mintButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleMint}
        >
          <Ionicons name="create" size={24} color="#FFFFFF" />
          <Text style={styles.mintButtonText}>Mint Stablecoin</Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • Each token can have its own stablecoin{'\n'}
            • Multiple stablecoins per brand (pegged to USD and other currencies){'\n'}
            • Pools scale automatically - when price goes up, fills pool with infinite % and liquidates to reserve the peg{'\n'}
            • Can mint more stablecoins whenever but must start with 200%{'\n'}
            • Works with soulbound, co-signing, royalties, channeling, babel fees, discount and card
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
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  externalLinks: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  externalLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  externalLinkText: {
    fontSize: 14,
    fontWeight: '500',
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: 12,
    marginTop: 4,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  assetItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  assetText: {
    fontSize: 14,
  },
  mintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    gap: 8,
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    gap: 12,
    backgroundColor: '#F3F4F6',
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});

export default StablecoinMintPage;

