import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, FlatList, Alert, Modal } from 'react-native';
import { Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import TicketList from '../components/market/TicketList';
import OCommerceService, { type OCommerceProduct } from '../services/OCommerceService';
import ViewOnlyMarketplaceService, { type ViewOnlyProduct, type ViewOnlySearchFilters } from '../services/ViewOnlyMarketplaceService';
import ExternalRedirectService from '../services/ExternalRedirectService';
import UnifiedMarketplaceCard from '../components/market/UnifiedMarketplaceCard';
import ProductAISalesGuideService, { type ProductInsight } from '../services/ProductAISalesGuideService';
import UnifiedLoyaltyPointsMinting from '../components/shop/UnifiedLoyaltyPointsMinting';
import DomainShopService from '../services/DomainShopService';
import RobotService from '../services/RobotService';
import SoftwareShopService from '../services/SoftwareShopService';
import { getCurrentUser } from 'aws-amplify/auth';

type ProductTab = 'all' | 'tickets' | 'electronics' | 'clothing' | 'home' | 'sports' | 'books' | 'toys' | 'loyalty' | 'domains' | 'robots' | 'software' | 'outdoors' | 'materials';

const OCommerceScreen: React.FC = () => {
  const navigation = useNavigation();
  const [tickets, setTickets] = useState<OCommerceProduct[]>([]);
  const [products, setProducts] = useState<ViewOnlyProduct[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<ProductTab>('all');
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<'price' | 'date' | 'popularity' | 'rating'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Provider toggles
  const [enabledProviders, setEnabledProviders] = useState<Set<string>>(
    new Set(['amazon', 'aliexpress', 'ebay', 'walmart', 'target', 'bestbuy'])
  );
  
  // Recycled materials toggle
  const [recycledMaterialsOnly, setRecycledMaterialsOnly] = useState(false);
  
  // Bulk deals toggle
  const [bulkDealsOnly, setBulkDealsOnly] = useState(false);
  
  // AI Sales Guide
  const [selectedProduct, setSelectedProduct] = useState<ViewOnlyProduct | null>(null);
  const [productInsights, setProductInsights] = useState<ProductInsight | null>(null);
  const [showAIGuide, setShowAIGuide] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(false);
  
  // Loyalty Points
  const [userId, setUserId] = useState<string>('');
  
  // View-only marketplace services
  const viewOnlyService = ViewOnlyMarketplaceService.getInstance();
  const redirectService = ExternalRedirectService.getInstance();
  const aiSalesGuideService = ProductAISalesGuideService.getInstance();
  const softwareShopService = SoftwareShopService.getInstance();
  
  // Load user ID
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const user = await getCurrentUser();
        if (user?.userId) {
          setUserId(user.userId);
        }
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };
    loadUserData();
  }, []);

  const ITEMS_PER_PAGE = 20;

  useEffect(() => {
    if (activeTab === 'tickets') {
      loadTickets();
    } else {
      loadProducts();
    }
  }, [activeTab, sortBy, sortOrder, searchQuery, enabledProviders, bulkDealsOnly, recycledMaterialsOnly]);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const oCommerceService = OCommerceService.getInstance();
      
      // Load tickets based on active tab
      let allTickets: OCommerceProduct[] = [];
      
      if (activeTab === 'all' || activeTab === 'irl') {
        const irlTickets = await oCommerceService.getIRLTicketsByDateRange(
          new Date(),
          new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // Next year
        );
        allTickets = [...allTickets, ...irlTickets];
      }
      
      if (activeTab === 'all' || activeTab === 'nft') {
        const nftTickets = await oCommerceService.getProductsByType('nft');
        allTickets = [...allTickets, ...nftTickets];
      }

      // Apply search filter
      if (searchQuery) {
        allTickets = allTickets.filter(ticket => 
          ticket.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          ticket.description?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }

      // Apply sorting
      allTickets.sort((a, b) => {
        let comparison = 0;
        
        switch (sortBy) {
          case 'price':
            comparison = (a.price || 0) - (b.price || 0);
            break;
          case 'date':
            comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            break;
          case 'popularity':
            comparison = (a.metadata?.popularity || 0) - (b.metadata?.popularity || 0);
            break;
        }
        
        return sortOrder === 'asc' ? comparison : -comparison;
      });

      setTickets(allTickets);
    } catch (error) {
      console.error('Error loading tickets:', error);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      
      const filters: ViewOnlySearchFilters = {
        query: searchQuery || undefined,
        category: activeTab !== 'all' ? activeTab : undefined,
        sortBy: sortBy === 'date' ? 'newest' : sortBy === 'price' ? 'price' : sortBy,
        sortOrder: sortBy === 'price' ? 'asc' : sortOrder, // Default to asc for price to find cheapest
        limit: ITEMS_PER_PAGE,
        offset: (currentPage - 1) * ITEMS_PER_PAGE,
        providers: Array.from(enabledProviders), // Filter by enabled providers
        bulkDealsOnly: bulkDealsOnly || undefined
      };
      
      // If bulk deals only, filter products after fetching
      let result = await viewOnlyService.searchProducts(filters);
      if (bulkDealsOnly) {
        result.products = result.products.filter(p => p.hasBulkDeal || (p.bulkPricing && p.bulkPricing.length > 0));
      }

      setProducts(result.products);
    } catch (error) {
      console.error('Error loading products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // Toggle provider on/off
  const toggleProvider = (provider: string) => {
    setEnabledProviders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(provider)) {
        newSet.delete(provider);
      } else {
        newSet.add(provider);
      }
      return newSet;
    });
  };

  // Get cheapest product (for gold outline)
  const getCheapestProduct = (): ViewOnlyProduct | null => {
    if (products.length === 0) return null;
    return products.reduce((cheapest, current) => 
      current.price < cheapest.price ? current : cheapest
    );
  };

  // Show AI Sales Guide
  const handleShowAIGuide = async (product: ViewOnlyProduct) => {
    setSelectedProduct(product);
    setShowAIGuide(true);
    setLoadingInsights(true);
    
    try {
      const insights = await aiSalesGuideService.getProductInsights(product, products);
      setProductInsights(insights);
    } catch (error) {
      console.error('Error loading AI insights:', error);
      Alert.alert('Error', 'Failed to load AI insights');
    } finally {
      setLoadingInsights(false);
    }
  };

  const handlePressTicket = (ticket: OCommerceProduct) => {
    // Navigate to ticket details or purchase flow
    console.log('Pressed ticket:', ticket);
  };

  const handlePressProduct = async (product: ViewOnlyProduct) => {
    try {
      // Show external redirect confirmation
      Alert.alert(
        'External Store',
        `This will open ${product.provider.toUpperCase()} in your browser. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Store', 
            onPress: async () => {
              const result = await redirectService.handleProductClick({
                productId: product.id,
                provider: product.provider,
                externalUrl: product.externalUrl,
                checkoutUrl: product.checkoutUrl,
                productTitle: product.title,
                price: product.price,
                currency: product.currency
              });
              
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to open external store');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error handling product press:', error);
      Alert.alert('Error', 'Failed to open external store');
    }
  };

  const handleToggleFavorite = (itemId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(itemId)) {
        newFavorites.delete(itemId);
      } else {
        newFavorites.add(itemId);
      }
      return newFavorites;
    });
  };

  const renderTicket = ({ item }: { item: OCommerceProduct }) => (
    <TicketList
      tickets={[item]}
      onPressTicket={handlePressTicket}
      onToggleFavorite={handleToggleFavorite}
      favorites={favorites}
    />
  );

  const cheapestProduct = getCheapestProduct();
  
  const renderProduct = ({ item }: { item: ViewOnlyProduct }) => (
    <UnifiedMarketplaceCard
      item={item}
      onPress={handlePressProduct}
      onFavorite={handleToggleFavorite}
      isFavorite={favorites.has(item.id)}
      isCheapest={item.id === cheapestProduct?.id}
      onShowAIGuide={() => handleShowAIGuide(item)}
    />
  );

  const renderTabFilter = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.filterContainer}
      contentContainerStyle={styles.filterContent}
    >
      {[
        { id: 'all', name: 'All Products', icon: 'grid' },
        { id: 'tickets', name: 'Tickets', icon: 'ticket' },
        { id: 'electronics', name: 'Electronics', icon: 'phone-portrait' },
        { id: 'clothing', name: 'Clothing', icon: 'shirt' },
        { id: 'home', name: 'Home & Garden', icon: 'home' },
        { id: 'outdoors', name: 'Outdoors & Garden', icon: 'leaf' },
        { id: 'materials', name: 'Materials', icon: 'cube' },
        { id: 'sports', name: 'Sports', icon: 'football' },
        { id: 'books', name: 'Books', icon: 'book' },
        { id: 'toys', name: 'Toys', icon: 'game-controller' },
        { id: 'software', name: 'Software', icon: 'apps' },
        { id: 'domains', name: 'Domains', icon: 'globe' },
        { id: 'robots', name: 'Robots', icon: 'construct' }
      ].map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={[
            styles.filterButton,
            activeTab === tab.id && styles.filterButtonActive
          ]}
          onPress={() => setActiveTab(tab.id as ProductTab)}
        >
          <Ionicons 
            name={tab.icon as any} 
            size={16} 
            color={activeTab === tab.id ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.filterButtonText,
            activeTab === tab.id && styles.filterButtonTextActive
          ]}>
            {tab.name}
          </Text>
        </TouchableOpacity>
      ))}
      {/* Loyalty Points Tab */}
      <TouchableOpacity
        style={[
          styles.filterButton,
          activeTab === 'loyalty' && styles.filterButtonActive
        ]}
        onPress={() => setActiveTab('loyalty')}
      >
        <Ionicons 
          name="airplane" 
          size={16} 
          color={activeTab === 'loyalty' ? '#FFFFFF' : '#6B7280'} 
        />
        <Text style={[
          styles.filterButtonText,
          activeTab === 'loyalty' && styles.filterButtonTextActive
        ]}>
          Loyalty Points
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderProviderToggles = () => (
    <View style={styles.providerTogglesContainer}>
      <Text style={styles.providerTogglesLabel}>Providers:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.providerTogglesScroll}>
        {['amazon', 'aliexpress', 'ebay', 'walmart', 'target', 'bestbuy', 'homedepot', 'lowes', 'pinterest'].map((provider) => (
          <TouchableOpacity
            key={provider}
            style={[
              styles.providerToggle,
              enabledProviders.has(provider) && styles.providerToggleActive
            ]}
            onPress={() => toggleProvider(provider)}
          >
            <Text style={[
              styles.providerToggleText,
              enabledProviders.has(provider) && styles.providerToggleTextActive
            ]}>
              {provider.charAt(0).toUpperCase() + provider.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {/* Recycled Materials Toggle */}
      <View style={styles.recycledToggleContainer}>
        <TouchableOpacity
          style={[
            styles.recycledToggle,
            recycledMaterialsOnly && styles.recycledToggleActive
          ]}
          onPress={() => setRecycledMaterialsOnly(!recycledMaterialsOnly)}
        >
          <Ionicons 
            name={recycledMaterialsOnly ? "leaf" : "leaf-outline"} 
            size={18} 
            color={recycledMaterialsOnly ? "#10B981" : "#6B7280"} 
          />
          <Text style={[
            styles.recycledToggleText,
            recycledMaterialsOnly && styles.recycledToggleTextActive
          ]}>
            Recycled Materials Only
          </Text>
        </TouchableOpacity>
      </View>
      {/* Bulk Deals Toggle */}
      <View style={styles.recycledToggleContainer}>
        <TouchableOpacity
          style={[
            styles.recycledToggle,
            bulkDealsOnly && styles.recycledToggleActive
          ]}
          onPress={() => setBulkDealsOnly(!bulkDealsOnly)}
        >
          <Ionicons 
            name={bulkDealsOnly ? "cube" : "cube-outline"} 
            size={18} 
            color={bulkDealsOnly ? "#3154A5" : "#6B7280"} 
          />
          <Text style={[
            styles.recycledToggleText,
            bulkDealsOnly && styles.recycledToggleTextActive
          ]}>
            Bulk Deals Only
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSortOptions = () => (
    <View style={styles.sortContainer}>
      <Text style={styles.sortLabel}>Sort by:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {[
          { key: 'date', label: 'Date' },
          { key: 'price', label: 'Price' },
          { key: 'popularity', label: 'Popularity' },
          { key: 'rating', label: 'Rating' }
        ].map((option) => (
          <TouchableOpacity
            key={option.key}
            style={[
              styles.sortButton,
              sortBy === option.key && styles.sortButtonActive
            ]}
            onPress={() => setSortBy(option.key as any)}
          >
            <Text style={[
              styles.sortButtonText,
              sortBy === option.key && styles.sortButtonTextActive
            ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TouchableOpacity
        style={styles.sortOrderButton}
        onPress={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
      >
        <Ionicons 
          name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} 
          size={16} 
          color="#6B7280" 
        />
      </TouchableOpacity>
    </View>
  );

  const renderAISalesGuideModal = () => (
    <Modal
      visible={showAIGuide}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowAIGuide(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>AI Sales Guide</Text>
            <TouchableOpacity onPress={() => setShowAIGuide(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          
          {loadingInsights ? (
            <ActivityIndicator size="large" color="#3154A5" style={{ marginVertical: 40 }} />
          ) : productInsights && selectedProduct ? (
            <ScrollView style={styles.insightsContent}>
              {/* Product Info */}
              <Text style={styles.insightSectionTitle}>{selectedProduct.title}</Text>
              <Text style={styles.insightPrice}>{selectedProduct.currency} {selectedProduct.price.toFixed(2)}</Text>
              
              {/* AI Recommendation */}
              <View style={styles.recommendationBox}>
                <Text style={styles.recommendationTitle}>
                  {productInsights.aiRecommendation.shouldBuy ? '✅ Recommended' : '⚠️ Not Recommended'}
                </Text>
                <Text style={styles.recommendationText}>{productInsights.aiRecommendation.reasoning}</Text>
                <Text style={styles.confidenceText}>Confidence: {productInsights.aiRecommendation.confidence}%</Text>
              </View>
              
              {/* Price Analysis */}
              <View style={styles.insightSection}>
                <Text style={styles.insightSectionTitle}>Price Analysis</Text>
                <Text style={styles.insightText}>
                  Market Average: {selectedProduct.currency} {productInsights.priceAnalysis.marketAverage.toFixed(2)}
                </Text>
                <Text style={styles.insightText}>
                  {productInsights.priceAnalysis.priceDifference >= 0 ? '+' : ''}
                  {productInsights.priceAnalysis.priceDifferencePercent.toFixed(1)}% vs market
                </Text>
                <Text style={[
                  styles.insightText,
                  { color: productInsights.priceAnalysis.recommendation === 'good_deal' ? '#10B981' : 
                           productInsights.priceAnalysis.recommendation === 'suspicious' ? '#EF4444' : '#6B7280' }
                ]}>
                  {productInsights.priceAnalysis.reasoning}
                </Text>
              </View>
              
              {/* Alternatives */}
              {productInsights.alternatives.length > 0 && (
                <View style={styles.insightSection}>
                  <Text style={styles.insightSectionTitle}>
                    Alternatives ({productInsights.alternatives.length} found)
                  </Text>
                  {productInsights.alternatives.map((alt, index) => (
                    <View key={index} style={styles.alternativeItem}>
                      <Text style={styles.alternativeProvider}>{alt.provider}</Text>
                      <Text style={styles.alternativeTitle}>{alt.title}</Text>
                      <Text style={styles.alternativePrice}>
                        {selectedProduct.currency} {alt.price.toFixed(2)}
                        {alt.savings > 0 && (
                          <Text style={styles.savingsText}> (Save {selectedProduct.currency} {alt.savings.toFixed(2)})</Text>
                        )}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              
              {/* Reviews */}
              <View style={styles.insightSection}>
                <Text style={styles.insightSectionTitle}>Reviews</Text>
                <Text style={styles.insightText}>
                  {productInsights.reviewOverview.averageRating}/5 ({productInsights.reviewOverview.totalReviews} reviews)
                </Text>
                <Text style={styles.insightText}>
                  {productInsights.reviewOverview.positivePercentage}% positive
                </Text>
              </View>
              
              {/* Seller Analysis */}
              <View style={styles.insightSection}>
                <Text style={styles.insightSectionTitle}>Seller Trust</Text>
                <Text style={styles.insightText}>
                  Trust Score: {productInsights.sellerAnalysis.trustScore}/10
                </Text>
                <Text style={styles.insightText}>
                  {productInsights.sellerAnalysis.verified ? '✅ Verified' : '❌ Not Verified'}
                </Text>
                <Text style={styles.insightText}>{productInsights.sellerAnalysis.reasoning}</Text>
              </View>
              
              {/* Tips */}
              {productInsights.aiRecommendation.tips.length > 0 && (
                <View style={styles.insightSection}>
                  <Text style={styles.insightSectionTitle}>Tips</Text>
                  {productInsights.aiRecommendation.tips.map((tip, index) => (
                    <Text key={index} style={styles.tipText}>• {tip}</Text>
                  ))}
                </View>
              )}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );

  const renderBookIoPromo = () => (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <Ionicons name="book" size={18} color="#3154A5" />
        <Text style={{ marginLeft: 8, fontSize: 16, fontWeight: '700', color: '#3154A5' }}>Book.io (Cardano eBooks & Audiobooks)</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TouchableOpacity style={[styles.vpnButton, { backgroundColor: '#111827' }]} onPress={() => openExternal('https://book.io/')}>
          <Ionicons name="link" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>Visit Book.io</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.vpnButton, { backgroundColor: '#3154A5' }]} onPress={() => openExternal('https://book.io/collections')}>
          <Ionicons name="albums" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>Collections</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.vpnButton, { backgroundColor: '#4B5563' }]} onPress={() => openExternal('https://book.io/marketplace')}>
          <Ionicons name="cart" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>Marketplace</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const openExternal = async (url: string) => {
    try {
      const can = await Linking.canOpenURL(url);
      if (!can) {
        Alert.alert('Unavailable', 'Cannot open this link on your device.');
        return;
      }
      await Linking.openURL(url);
    } catch (e) {
      Alert.alert('Error', 'Failed to open link.');
    }
  };

  const renderVPNSection = () => (
    <View style={styles.vpnContainer}>
      <View style={styles.vpnHeader}>
        <Ionicons name="shield-checkmark" size={18} color="#3154A5" />
        <Text style={styles.vpnTitle}>Remove Your Data Online</Text>
      </View>
      <Text style={styles.vpnSubtitle}>Protect your privacy & remove personal data from the internet</Text>
      
      {/* Featured VPNs with data removal */}
      <View style={styles.featuredVpnContainer}>
        <TouchableOpacity style={[styles.featuredVpnButton, { backgroundColor: '#4680FF' }]} onPress={() => openExternal('https://nordvpn.com/')}>
          <View style={styles.vpnButtonContent}>
            <Ionicons name="shield-half" size={20} color="#fff" />
            <View style={styles.vpnButtonTextContainer}>
              <Text style={styles.featuredVpnTitle}>NordVPN</Text>
              <Text style={styles.featuredVpnSubtitle}>Data removal service + VPN</Text>
            </View>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.featuredVpnButton, { backgroundColor: '#00D4AA' }]} onPress={() => openExternal('https://surfshark.com/')}>
          <View style={styles.vpnButtonContent}>
            <Ionicons name="water" size={20} color="#fff" />
            <View style={styles.vpnButtonTextContainer}>
              <Text style={styles.featuredVpnTitle}>Surfshark</Text>
              <Text style={styles.featuredVpnSubtitle}>Incogni data removal + VPN</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
      
      {/* Other privacy tools */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vpnButtons}>
        <TouchableOpacity style={styles.vpnButton} onPress={() => openExternal('https://mullvad.net/')}>
          <Ionicons name="lock-closed" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>Mullvad</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.vpnButton} onPress={() => openExternal('https://protonvpn.com/')}>
          <Ionicons name="key" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>Proton VPN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.vpnButton} onPress={() => openExternal('https://www.ivpn.net/')}>
          <Ionicons name="shield" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>IVPN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.vpnButton} onPress={() => openExternal('https://1.1.1.1/')}>
          <Ionicons name="cloud" size={16} color="#fff" />
          <Text style={styles.vpnButtonText}>WARP</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  const getFilteredTickets = () => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return tickets.slice(startIndex, endIndex);
  };

  const getTotalPages = () => {
    const dataLength = activeTab === 'tickets' ? tickets.length : products.length;
    return Math.ceil(dataLength / ITEMS_PER_PAGE);
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="O-Commerce" />
      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color="#6B7280" />
          <Text style={styles.searchInput}>
            {searchQuery || (activeTab === 'tickets' 
              ? 'Search events, concerts, sports...' 
              : 'Search products, brands, categories...')}
          </Text>
        </View>
        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* VPN Promo - Only show when not on software tab */}
      {activeTab !== 'software' && renderVPNSection()}

      {/* Tab Filter */}
      {renderTabFilter()}
      {renderProviderToggles()}
      {/* Sort Options */}
      {renderSortOptions()}
      {renderAISalesGuideModal()}

      {/* Book.io Promo when on Books tab */}
      {activeTab === 'books' && renderBookIoPromo()}

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {activeTab === 'tickets' ? tickets.length : products.length}
          </Text>
          <Text style={styles.statLabel}>
            {activeTab === 'tickets' ? 'Total Tickets' : 'Total Products'}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {activeTab === 'tickets' 
              ? tickets.filter(t => t.productType === 'irl_ticket').length
              : products.filter(p => p.category === 'Electronics').length}
          </Text>
          <Text style={styles.statLabel}>
            {activeTab === 'tickets' ? 'IRL Events' : 'Electronics'}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {activeTab === 'tickets' 
              ? tickets.filter(t => t.productType === 'nft').length
              : products.filter(p => p.metadata.featured).length}
          </Text>
          <Text style={styles.statLabel}>
            {activeTab === 'tickets' ? 'NFT Tickets' : 'Featured'}
          </Text>
        </View>
      </View>

      {/* Loyalty Points Section */}
      {activeTab === 'loyalty' ? (
        <View style={styles.loyaltyContainer}>
          {userId ? (
            <UnifiedLoyaltyPointsMinting userId={userId} />
          ) : (
            <View style={styles.loyaltyLoadingContainer}>
              <ActivityIndicator size="large" color="#00D4AA" />
              <Text style={styles.loyaltyLoadingText}>Loading...</Text>
            </View>
          )}
        </View>
      ) : activeTab === 'domains' ? (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>GoDaddy Domains</Text>
          <Text style={styles.sectionDescription}>
            Search and purchase domains. OAuth required for purchase.
          </Text>
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: '#3154A5' }]}
            onPress={() => Alert.alert('Domains', 'Domain search coming soon. GoDaddy OAuth required.')}
          >
            <Ionicons name="search" size={20} color="#FFF" />
            <Text style={styles.searchButtonText}>Search Domains</Text>
          </TouchableOpacity>
        </View>
      ) : activeTab === 'software' ? (
        <View style={styles.tabContent}>
          <View style={styles.softwareHeader}>
            <View>
          <Text style={styles.sectionTitle}>Software</Text>
          <Text style={styles.sectionDescription}>
            Free software products - VPN, Password Managers, Authenticators, and more
          </Text>
            </View>
            <TouchableOpacity
              style={styles.viewAllAppsButton}
              onPress={() => {
                navigation.navigate('Apps' as never);
              }}
            >
              <Ionicons name="apps" size={20} color="#FFFFFF" />
              <Text style={styles.viewAllAppsButtonText}>View All Apps</Text>
            </TouchableOpacity>
          </View>
          
          {/* VPN Section */}
          <View style={styles.softwareCategory}>
            <Text style={styles.categoryTitle}>VPN</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.softwareGrid}>
              {softwareShopService.getVPNProducts().map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.softwareCard}
                  onPress={() => openExternal(product.url)}
                >
                  <Ionicons name={product.icon as any} size={32} color="#3154A5" />
                  <Text style={styles.softwareName}>{product.name}</Text>
                  <Text style={styles.softwareDescription}>{product.description}</Text>
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>FREE</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Password Managers Section */}
          <View style={styles.softwareCategory}>
            <Text style={styles.categoryTitle}>Password Managers</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.softwareGrid}>
              {softwareShopService.getPasswordManagerProducts().map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.softwareCard}
                  onPress={() => openExternal(product.url)}
                >
                  <Ionicons name={product.icon as any} size={32} color="#3154A5" />
                  <Text style={styles.softwareName}>{product.name}</Text>
                  <Text style={styles.softwareDescription}>{product.description}</Text>
                  {product.oauthProvider && (
                    <Text style={styles.oauthHint}>Requires {product.oauthProvider} OAuth</Text>
                  )}
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>FREE</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Authenticators Section */}
          <View style={styles.softwareCategory}>
            <Text style={styles.categoryTitle}>Authenticators</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.softwareGrid}>
              {softwareShopService.getAuthenticatorProducts().map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.softwareCard}
                  onPress={() => openExternal(product.url)}
                >
                  <Ionicons name={product.icon as any} size={32} color="#3154A5" />
                  <Text style={styles.softwareName}>{product.name}</Text>
                  <Text style={styles.softwareDescription}>{product.description}</Text>
                  {product.oauthProvider && (
                    <Text style={styles.oauthHint}>Requires {product.oauthProvider} OAuth</Text>
                  )}
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>FREE</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Other Software */}
          <View style={styles.softwareCategory}>
            <Text style={styles.categoryTitle}>Security & Other Software</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.softwareGrid}>
              {softwareShopService.getProductsByType('security').concat(softwareShopService.getProductsByType('software')).map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.softwareCard}
                  onPress={() => openExternal(product.url)}
                >
                  <Ionicons name={product.icon as any} size={32} color="#3154A5" />
                  <Text style={styles.softwareName}>{product.name}</Text>
                  <Text style={styles.softwareDescription}>{product.description}</Text>
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>FREE</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      ) : activeTab === 'robots' ? (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>Robots</Text>
          <Text style={styles.sectionDescription}>
            Robot Vacuums, Humanoids, Alexas, Google Nest, Dog Robots
          </Text>
          {RobotService.getInstance().getRobotTypes().map((robotType) => (
            <TouchableOpacity
              key={robotType.type}
              style={[styles.robotCard, { backgroundColor: '#FFFFFF' }]}
              onPress={() => Alert.alert(robotType.name, robotType.description)}
            >
              <Text style={styles.robotIcon}>{robotType.icon}</Text>
              <View style={styles.robotInfo}>
                <Text style={styles.robotName}>{robotType.name}</Text>
                <Text style={styles.robotDescription}>{robotType.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        /* Products/Tickets List */
        loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3154A5" />
            <Text style={styles.loadingText}>
              Loading {activeTab === 'tickets' ? 'tickets' : 'products'}...
            </Text>
          </View>
        ) : (activeTab === 'tickets' ? tickets : products).length > 0 ? (
          <FlatList
            data={activeTab === 'tickets' ? getFilteredTickets() : products}
            renderItem={activeTab === 'tickets' ? renderTicket : renderProduct}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            refreshing={loading}
            onRefresh={activeTab === 'tickets' ? loadTickets : loadProducts}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons 
              name={activeTab === 'tickets' ? 'ticket' : 'storefront'} 
              size={64} 
              color="#D1D5DB" 
            />
            <Text style={styles.emptyTitle}>
              No {activeTab === 'tickets' ? 'tickets' : 'products'} found
            </Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your filters or search terms
            </Text>
            <TouchableOpacity 
              style={styles.retryButton} 
              onPress={activeTab === 'tickets' ? loadTickets : loadProducts}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )
      )}

      {/* Pagination */}
      {getTotalPages() > 1 && (
        <View style={styles.paginationContainer}>
          <TouchableOpacity
            style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled]}
            onPress={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            <Ionicons name="chevron-back" size={20} color={currentPage === 1 ? '#D1D5DB' : '#6B7280'} />
          </TouchableOpacity>
          
          <Text style={styles.paginationText}>
            Page {currentPage} of {getTotalPages()}
          </Text>
          
          <TouchableOpacity
            style={[styles.paginationButton, currentPage === getTotalPages() && styles.paginationButtonDisabled]}
            onPress={() => setCurrentPage(prev => Math.min(getTotalPages(), prev + 1))}
            disabled={currentPage === getTotalPages()}
          >
            <Ionicons name="chevron-forward" size={20} color={currentPage === getTotalPages() ? '#D1D5DB' : '#6B7280'} />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 8,
  },
  searchButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 6,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginRight: 12,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  sortButtonActive: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortButtonTextActive: {
    color: '#3154A5',
  },
  sortOrderButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginLeft: 8,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  providerTogglesContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  providerTogglesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  providerTogglesScroll: {
    flexDirection: 'row',
  },
  providerToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginRight: 8,
  },
  providerToggleActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  providerToggleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  providerToggleTextActive: {
    color: '#FFFFFF',
  },
  recycledToggleContainer: {
    marginTop: 12,
    paddingHorizontal: 16,
  },
  recycledToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  recycledToggleActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  recycledToggleText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  recycledToggleTextActive: {
    color: '#10B981',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  insightsContent: {
    padding: 20,
  },
  insightSection: {
    marginBottom: 20,
  },
  insightSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  insightPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3154A5',
    marginBottom: 16,
  },
  recommendationBox: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    lineHeight: 20,
  },
  confidenceText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  insightText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
    lineHeight: 20,
  },
  alternativeItem: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  alternativeProvider: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 4,
  },
  alternativeTitle: {
    fontSize: 14,
    color: '#111827',
    marginBottom: 4,
  },
  alternativePrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  savingsText: {
    fontSize: 12,
    color: '#059669',
  },
  tipText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
    lineHeight: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3154A5',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  paginationButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  paginationButtonDisabled: {
    backgroundColor: '#F9FAFB',
  },
  paginationText: {
    fontSize: 14,
    color: '#6B7280',
    marginHorizontal: 16,
  },
  vpnContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  vpnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  vpnTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3154A5',
    marginLeft: 6,
  },
  vpnSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  vpnButtons: {
    gap: 8,
    paddingBottom: 8,
  },
  vpnButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3154A5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  vpnButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  featuredVpnContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  featuredVpnButton: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
  },
  vpnButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vpnButtonTextContainer: {
    flex: 1,
  },
  featuredVpnTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  featuredVpnSubtitle: {
    color: '#FFFFFF',
    fontSize: 11,
    opacity: 0.9,
  },
  softwareCategory: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  softwareGrid: {
    paddingHorizontal: 16,
    gap: 12,
  },
  softwareCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: 160,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 12,
  },
  softwareName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  softwareDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 16,
  },
  oauthHint: {
    fontSize: 10,
    color: '#3154A5',
    fontStyle: 'italic',
    marginBottom: 8,
    textAlign: 'center',
  },
  freeBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 4,
  },
  freeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  loyaltyContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loyaltyLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loyaltyLoadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  softwareHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  viewAllAppsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
  },
  viewAllAppsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default OCommerceScreen;
