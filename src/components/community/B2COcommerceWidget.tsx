import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Image,
  Modal,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface B2COcommerceWidgetProps {
  visible: boolean;
  onClose: () => void;
  creatorWalletAddress?: string;
  contentId?: string;
}

interface Product {
  id: string;
  name: string;
  description: string;
  priceADA: number;
  priceBTC: number;
  imageUrl: string;
  category: string;
  creatorEarnings: number;
  protocolEarnings: number;
}

interface EcommerceTransaction {
  id: string;
  productId: string;
  buyerAddress: string;
  creatorAddress: string;
  amountADA: number;
  amountBTC: number;
  creatorEarnings: number;
  protocolEarnings: number;
  timestamp: string;
  status: 'pending' | 'confirmed' | 'failed';
}

const { width } = Dimensions.get('window');

const B2COcommerceWidget: React.FC<B2COcommerceWidgetProps> = ({
  visible,
  onClose,
  creatorWalletAddress,
  contentId
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'sell' | 'earnings'>('browse');
  const [products, setProducts] = useState<Product[]>([]);
  const [userEarnings, setUserEarnings] = useState({
    totalADA: 0,
    totalBTC: 0,
    creatorEarnings: 0,
    protocolEarnings: 0
  });
  const [loading, setLoading] = useState(false);

  // Product creation form
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    priceADA: 0,
    priceBTC: 0,
    imageUrl: '',
    category: 'general'
  });

  useEffect(() => {
    if (visible) {
      loadProducts();
      loadUserEarnings();
    }
  }, [visible]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      // Mock data - replace with actual API call
      const mockProducts: Product[] = [
        {
          id: '1',
          name: 'Premium NFT Collection',
          description: 'Exclusive digital art collection',
          priceADA: 100,
          priceBTC: 0.002,
          imageUrl: 'https://via.placeholder.com/200x200',
          category: 'digital_art',
          creatorEarnings: 0.5, // 1% of sale
          protocolEarnings: 0.5
        },
        {
          id: '2',
          name: 'Gaming Accessories',
          description: 'High-quality gaming peripherals',
          priceADA: 50,
          priceBTC: 0.001,
          imageUrl: 'https://via.placeholder.com/200x200',
          category: 'gaming',
          creatorEarnings: 0.5,
          protocolEarnings: 0.5
        }
      ];
      setProducts(mockProducts);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserEarnings = async () => {
    try {
      // Mock data - replace with actual API call
      setUserEarnings({
        totalADA: 250.75,
        totalBTC: 0.005,
        creatorEarnings: 125.375,
        protocolEarnings: 125.375
      });
    } catch (error) {
      console.error('Error loading earnings:', error);
    }
  };

  const handlePurchaseProduct = async (product: Product) => {
    Alert.alert(
      'Purchase Product',
      `Buy "${product.name}" for ${product.priceADA} ADA or ${product.priceBTC} BTC?\n\nCreator earns: ${product.creatorEarnings} ADA\nProtocol earns: ${product.protocolEarnings} ADA`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Pay with ADA', onPress: () => processPayment(product, 'ADA') },
        { text: 'Pay with BTC', onPress: () => processPayment(product, 'BTC') }
      ]
    );
  };

  const processPayment = async (product: Product, currency: 'ADA' | 'BTC') => {
    try {
      setLoading(true);
      
      // Mock payment processing
      const transaction: EcommerceTransaction = {
        id: `tx_${Date.now()}`,
        productId: product.id,
        buyerAddress: 'mock_buyer_address',
        creatorAddress: creatorWalletAddress || 'mock_creator_address',
        amountADA: currency === 'ADA' ? product.priceADA : 0,
        amountBTC: currency === 'BTC' ? product.priceBTC : 0,
        creatorEarnings: product.creatorEarnings,
        protocolEarnings: product.protocolEarnings,
        timestamp: new Date().toISOString(),
        status: 'confirmed'
      };

      // Process on-chain settlement
      await processOnChainSettlement(transaction);
      
      Alert.alert('Success', 'Product purchased successfully!');
      await loadUserEarnings();
    } catch (error) {
      console.error('Error processing payment:', error);
      Alert.alert('Error', 'Failed to process payment');
    } finally {
      setLoading(false);
    }
  };

  const processOnChainSettlement = async (transaction: EcommerceTransaction) => {
    // Mock on-chain settlement
    console.log('Processing on-chain settlement:', transaction);
    
    // In real implementation:
    // 1. Send creatorEarnings directly to creator's wallet (peer-to-peer)
    // 2. Send protocolEarnings to platform ops wallet (NOT to dispenser)
    // 3. Cover on-chain fees from customer payment
    // 4. Update creator's account instantly
    // NOTE: Dispenser is separate (pure donations only, 0% platform fees)
  };

  const handleCreateProduct = async () => {
    if (!newProduct.name || !newProduct.description || newProduct.priceADA <= 0) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      
      const product: Product = {
        id: `product_${Date.now()}`,
        name: newProduct.name,
        description: newProduct.description,
        priceADA: newProduct.priceADA,
        priceBTC: newProduct.priceADA * 0.00002, // Mock BTC conversion
        imageUrl: newProduct.imageUrl || 'https://via.placeholder.com/200x200',
        category: newProduct.category,
        creatorEarnings: newProduct.priceADA, // 100% to creator (Pure P2P)
        protocolEarnings: 0  // 0% fees - Pure P2P
      };

      setProducts(prev => [product, ...prev]);
      setShowCreateProduct(false);
      setNewProduct({
        name: '',
        description: '',
        priceADA: 0,
        priceBTC: 0,
        imageUrl: '',
        category: 'general'
      });
      
      Alert.alert('Success', 'Product created successfully!');
    } catch (error) {
      console.error('Error creating product:', error);
      Alert.alert('Error', 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  const renderBrowseTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.headerSection}>
        <Text style={styles.sectionTitle}>B2C Ocommerce</Text>
        <Text style={styles.sectionSubtitle}>
          Buy products with BTC+ and ADA. Peer-to-peer settlement: creators earn 1% directly; protocol 1% goes to the platform ops wallet. Dispenser is separate (pure donations, 0% platform fees).
        </Text>
      </View>

      <View style={styles.productsGrid}>
        {products.map(product => (
          <View key={product.id} style={styles.productCard}>
            <Image source={{ uri: product.imageUrl }} style={styles.productImage} />
            <View style={styles.productInfo}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.productDescription} numberOfLines={2}>
                {product.description}
              </Text>
              <View style={styles.productPricing}>
                <Text style={styles.priceADA}>{product.priceADA} ADA</Text>
                <Text style={styles.priceBTC}>{product.priceBTC} BTC</Text>
              </View>
              <TouchableOpacity
                style={styles.buyButton}
                onPress={() => handlePurchaseProduct(product)}
              >
                <Ionicons name="cart" size={16} color="#fff" />
                <Text style={styles.buyButtonText}>Buy Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderSellTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.headerSection}>
        <Text style={styles.sectionTitle}>Sell Products</Text>
        <Text style={styles.sectionSubtitle}>
          Create products and earn 1% of each sale in BTC+ and ADA.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.createProductButton}
        onPress={() => setShowCreateProduct(true)}
      >
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.createProductButtonText}>Create Product</Text>
      </TouchableOpacity>

      <View style={styles.myProducts}>
        <Text style={styles.subsectionTitle}>My Products</Text>
        {products.filter(p => p.id.startsWith('product_')).map(product => (
          <View key={product.id} style={styles.myProductCard}>
            <Image source={{ uri: product.imageUrl }} style={styles.myProductImage} />
            <View style={styles.myProductInfo}>
              <Text style={styles.myProductName}>{product.name}</Text>
              <Text style={styles.myProductPrice}>{product.priceADA} ADA</Text>
              <Text style={styles.myProductEarnings}>
                Earns: {product.creatorEarnings} ADA per sale
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderEarningsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.headerSection}>
        <Text style={styles.sectionTitle}>Earnings Overview</Text>
        <Text style={styles.sectionSubtitle}>
          Track your B2C Ocommerce earnings and protocol rewards.
        </Text>
      </View>

      <View style={styles.earningsCard}>
        <Text style={styles.earningsTitle}>Total Earnings</Text>
        <View style={styles.earningsRow}>
          <View style={styles.earningsItem}>
            <Ionicons name="logo-bitcoin" size={20} color="#F7931A" />
            <Text style={styles.earningsAmount}>{userEarnings.totalBTC} BTC</Text>
          </View>
          <View style={styles.earningsItem}>
            <Ionicons name="diamond" size={20} color="#0033AD" />
            <Text style={styles.earningsAmount}>{userEarnings.totalADA} ADA</Text>
          </View>
        </View>
      </View>

      <View style={styles.breakdownCard}>
        <Text style={styles.breakdownTitle}>Earnings Breakdown</Text>
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>Creator Earnings (1%)</Text>
          <Text style={styles.breakdownValue}>{userEarnings.creatorEarnings} ADA</Text>
        </View>
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>Protocol Earnings (1%)</Text>
          <Text style={styles.breakdownValue}>{userEarnings.protocolEarnings} ADA</Text>
        </View>
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>Total to Dispenser</Text>
          <Text style={styles.breakdownValue}>{userEarnings.protocolEarnings} ADA</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Ionicons name="information-circle" size={20} color="#007AFF" />
        <Text style={styles.infoText}>
          Earnings are P2P and settle on-chain: creator earnings go directly to creators; protocol fees go to the platform ops wallet. The donation dispenser is separate and takes 0% platform fees.
        </Text>
      </View>
    </ScrollView>
  );

  const renderCreateProductModal = () => (
    <Modal visible={showCreateProduct} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowCreateProduct(false)}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Create Product</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.modalContent}>
          <TextInput
            style={styles.input}
            placeholder="Product Name"
            value={newProduct.name}
            onChangeText={(text) => setNewProduct(prev => ({ ...prev, name: text }))}
          />
          
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Product Description"
            value={newProduct.description}
            onChangeText={(text) => setNewProduct(prev => ({ ...prev, description: text }))}
            multiline
            numberOfLines={3}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Price in ADA"
            value={newProduct.priceADA.toString()}
            onChangeText={(text) => setNewProduct(prev => ({ ...prev, priceADA: parseFloat(text) || 0 }))}
            keyboardType="numeric"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Image URL (optional)"
            value={newProduct.imageUrl}
            onChangeText={(text) => setNewProduct(prev => ({ ...prev, imageUrl: text }))}
          />

          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateProduct}
            disabled={loading}
          >
            <Text style={styles.createButtonText}>
              {loading ? 'Creating...' : 'Create Product'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>B2C Ocommerce</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'browse' && styles.tabActive]}
            onPress={() => setActiveTab('browse')}
          >
            <Ionicons name="storefront" size={20} color={activeTab === 'browse' ? '#007AFF' : '#666'} />
            <Text style={[styles.tabText, activeTab === 'browse' && styles.tabTextActive]}>
              Browse
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'sell' && styles.tabActive]}
            onPress={() => setActiveTab('sell')}
          >
            <Ionicons name="add-circle" size={20} color={activeTab === 'sell' ? '#007AFF' : '#666'} />
            <Text style={[styles.tabText, activeTab === 'sell' && styles.tabTextActive]}>
              Sell
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'earnings' && styles.tabActive]}
            onPress={() => setActiveTab('earnings')}
          >
            <Ionicons name="trending-up" size={20} color={activeTab === 'earnings' ? '#007AFF' : '#666'} />
            <Text style={[styles.tabText, activeTab === 'earnings' && styles.tabTextActive]}>
              Earnings
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'browse' && renderBrowseTab()}
        {activeTab === 'sell' && renderSellTab()}
        {activeTab === 'earnings' && renderEarningsTab()}

        {renderCreateProductModal()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#007AFF',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  headerSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
  },
  productsGrid: {
    gap: 16,
  },
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  productInfo: {
    gap: 8,
  },
  productName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  productDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  productPricing: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 8,
  },
  priceADA: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0033AD',
  },
  priceBTC: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F7931A',
  },
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  buyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  createProductButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 24,
  },
  createProductButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  myProducts: {
    gap: 12,
  },
  subsectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  myProductCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  myProductImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  myProductInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  myProductName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  myProductPrice: {
    fontSize: 14,
    color: '#0033AD',
    fontWeight: '500',
    marginBottom: 4,
  },
  myProductEarnings: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '500',
  },
  earningsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  earningsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  earningsRow: {
    flexDirection: 'row',
    gap: 24,
  },
  earningsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  earningsAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  breakdownCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#666',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  createButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default B2COcommerceWidget;

          <TouchableOpacity

            style={styles.createButton}

            onPress={handleCreateProduct}

            disabled={loading}

          >

            <Text style={styles.createButtonText}>

              {loading ? 'Creating...' : 'Create Product'}

            </Text>

          </TouchableOpacity>

        </ScrollView>

      </View>

    </Modal>

  );



  return (

    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">

      <View style={styles.container}>

        <View style={styles.header}>

          <TouchableOpacity onPress={onClose} style={styles.closeButton}>

            <Ionicons name="close" size={24} color="#666" />

          </TouchableOpacity>

          <Text style={styles.headerTitle}>B2C Ocommerce</Text>

          <View style={styles.placeholder} />

        </View>



        <View style={styles.tabBar}>

          <TouchableOpacity

            style={[styles.tab, activeTab === 'browse' && styles.tabActive]}

            onPress={() => setActiveTab('browse')}

          >

            <Ionicons name="storefront" size={20} color={activeTab === 'browse' ? '#007AFF' : '#666'} />

            <Text style={[styles.tabText, activeTab === 'browse' && styles.tabTextActive]}>

              Browse

            </Text>

          </TouchableOpacity>

          <TouchableOpacity

            style={[styles.tab, activeTab === 'sell' && styles.tabActive]}

            onPress={() => setActiveTab('sell')}

          >

            <Ionicons name="add-circle" size={20} color={activeTab === 'sell' ? '#007AFF' : '#666'} />

            <Text style={[styles.tabText, activeTab === 'sell' && styles.tabTextActive]}>

              Sell

            </Text>

          </TouchableOpacity>

          <TouchableOpacity

            style={[styles.tab, activeTab === 'earnings' && styles.tabActive]}

            onPress={() => setActiveTab('earnings')}

          >

            <Ionicons name="trending-up" size={20} color={activeTab === 'earnings' ? '#007AFF' : '#666'} />

            <Text style={[styles.tabText, activeTab === 'earnings' && styles.tabTextActive]}>

              Earnings

            </Text>

          </TouchableOpacity>

        </View>



        {activeTab === 'browse' && renderBrowseTab()}

        {activeTab === 'sell' && renderSellTab()}

        {activeTab === 'earnings' && renderEarningsTab()}



        {renderCreateProductModal()}

      </View>

    </Modal>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#f5f5f5',

  },

  header: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-between',

    paddingHorizontal: 20,

    paddingVertical: 16,

    backgroundColor: '#fff',

    borderBottomWidth: 1,

    borderBottomColor: '#e0e0e0',

  },

  closeButton: {

    padding: 8,

  },

  headerTitle: {

    fontSize: 18,

    fontWeight: '600',

    color: '#333',

  },

  placeholder: {

    width: 40,

  },

  tabBar: {

    flexDirection: 'row',

    backgroundColor: '#fff',

    borderBottomWidth: 1,

    borderBottomColor: '#e0e0e0',

  },

  tab: {

    flex: 1,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    paddingVertical: 16,

    gap: 8,

  },

  tabActive: {

    borderBottomWidth: 2,

    borderBottomColor: '#007AFF',

  },

  tabText: {

    fontSize: 14,

    color: '#666',

    fontWeight: '500',

  },

  tabTextActive: {

    color: '#007AFF',

  },

  tabContent: {

    flex: 1,

    padding: 20,

  },

  headerSection: {

    marginBottom: 20,

  },

  sectionTitle: {

    fontSize: 24,

    fontWeight: '700',

    color: '#333',

    marginBottom: 8,

  },

  sectionSubtitle: {

    fontSize: 16,

    color: '#666',

    lineHeight: 22,

  },

  productsGrid: {

    gap: 16,

  },

  productCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.1,

    shadowRadius: 4,

    elevation: 3,

  },

  productImage: {

    width: '100%',

    height: 200,

    borderRadius: 8,

    marginBottom: 12,

  },

  productInfo: {

    gap: 8,

  },

  productName: {

    fontSize: 18,

    fontWeight: '600',

    color: '#333',

  },

  productDescription: {

    fontSize: 14,

    color: '#666',

    lineHeight: 20,

  },

  productPricing: {

    flexDirection: 'row',

    gap: 16,

    marginVertical: 8,

  },

  priceADA: {

    fontSize: 16,

    fontWeight: '600',

    color: '#0033AD',

  },

  priceBTC: {

    fontSize: 16,

    fontWeight: '600',

    color: '#F7931A',

  },

  buyButton: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#007AFF',

    paddingVertical: 12,

    borderRadius: 8,

    gap: 8,

    marginTop: 8,

  },

  buyButtonText: {

    fontSize: 16,

    fontWeight: '600',

    color: '#fff',

  },

  createProductButton: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#4CAF50',

    paddingVertical: 16,

    borderRadius: 12,

    gap: 8,

    marginBottom: 24,

  },

  createProductButtonText: {

    fontSize: 16,

    fontWeight: '600',

    color: '#fff',

  },

  myProducts: {

    gap: 12,

  },

  subsectionTitle: {

    fontSize: 18,

    fontWeight: '600',

    color: '#333',

    marginBottom: 12,

  },

  myProductCard: {

    flexDirection: 'row',

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 16,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.1,

    shadowRadius: 4,

    elevation: 3,

  },

  myProductImage: {

    width: 80,

    height: 80,

    borderRadius: 8,

    marginRight: 12,

  },

  myProductInfo: {

    flex: 1,

    justifyContent: 'center',

  },

  myProductName: {

    fontSize: 16,

    fontWeight: '600',

    color: '#333',

    marginBottom: 4,

  },

  myProductPrice: {

    fontSize: 14,

    color: '#0033AD',

    fontWeight: '500',

    marginBottom: 4,

  },

  myProductEarnings: {

    fontSize: 12,

    color: '#4CAF50',

    fontWeight: '500',

  },

  earningsCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 20,

    marginBottom: 16,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.1,

    shadowRadius: 4,

    elevation: 3,

  },

  earningsTitle: {

    fontSize: 18,

    fontWeight: '600',

    color: '#333',

    marginBottom: 16,

  },

  earningsRow: {

    flexDirection: 'row',

    gap: 24,

  },

  earningsItem: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 8,

  },

  earningsAmount: {

    fontSize: 20,

    fontWeight: '700',

    color: '#333',

  },

  breakdownCard: {

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 20,

    marginBottom: 16,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.1,

    shadowRadius: 4,

    elevation: 3,

  },

  breakdownTitle: {

    fontSize: 16,

    fontWeight: '600',

    color: '#333',

    marginBottom: 16,

  },

  breakdownRow: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    paddingVertical: 8,

    borderBottomWidth: 1,

    borderBottomColor: '#f0f0f0',

  },

  breakdownLabel: {

    fontSize: 14,

    color: '#666',

  },

  breakdownValue: {

    fontSize: 14,

    fontWeight: '600',

    color: '#333',

  },

  infoCard: {

    flexDirection: 'row',

    backgroundColor: '#E3F2FD',

    borderRadius: 12,

    padding: 16,

    gap: 12,

  },

  infoText: {

    flex: 1,

    fontSize: 14,

    color: '#1976D2',

    lineHeight: 20,

  },

  modalContainer: {

    flex: 1,

    backgroundColor: '#f5f5f5',

  },

  modalHeader: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-between',

    paddingHorizontal: 20,

    paddingVertical: 16,

    backgroundColor: '#fff',

    borderBottomWidth: 1,

    borderBottomColor: '#e0e0e0',

  },

  modalTitle: {

    fontSize: 18,

    fontWeight: '600',

    color: '#333',

  },

  modalContent: {

    flex: 1,

    padding: 20,

  },

  input: {

    backgroundColor: '#fff',

    borderWidth: 1,

    borderColor: '#e0e0e0',

    borderRadius: 8,

    padding: 12,

    fontSize: 16,

    marginBottom: 16,

  },

  textArea: {

    height: 80,

    textAlignVertical: 'top',

  },

  createButton: {

    backgroundColor: '#4CAF50',

    paddingVertical: 16,

    borderRadius: 8,

    alignItems: 'center',

    marginTop: 20,

  },

  createButtonText: {

    fontSize: 16,

    fontWeight: '600',

    color: '#fff',

  },

});



export default B2COcommerceWidget;


