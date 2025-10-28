import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import WeatherService, { WeatherData } from '../services/WeatherService';
import LocationFactsAIService, { LocationFacts } from '../services/LocationFactsAIService';
import WeatherContentService, { WeatherVideo, WeatherArticle } from '../services/WeatherContentService';
import { useTheme } from '../context/ThemeContext';

const WeatherScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [locationFacts, setLocationFacts] = useState<LocationFacts | null>(null);
  const [weatherVideos, setWeatherVideos] = useState<WeatherVideo[]>([]);
  const [weatherArticles, setWeatherArticles] = useState<WeatherArticle[]>([]);
  const [activeTab, setActiveTab] = useState<'weather' | 'videos' | 'articles'>('weather');
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [usePaidModel, setUsePaidModel] = useState(false);

  const weatherService = WeatherService.getInstance();
  const factsService = LocationFactsAIService.getInstance();
  const contentService = WeatherContentService.getInstance();

  useEffect(() => {
    getUserLocation();
  }, []);

  useEffect(() => {
    if (currentLocation) {
      loadWeatherData();
    }
  }, [currentLocation, usePaidModel]);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Geolocation error:', error);
          Alert.alert(
            'Location Access',
            'Please enable location access to get weather for your area.',
            [{ text: 'OK' }]
          );
        }
      );
    } else {
      Alert.alert('Not Supported', 'Geolocation is not supported by your browser.');
    }
  };

  const loadWeatherData = async () => {
    if (!currentLocation) return;

    setIsLoading(true);
    try {
      const weather = await weatherService.getWeather(
        currentLocation.lat, 
        currentLocation.lng
      );
      setWeatherData(weather);

      // Generate location facts with AI
      const facts = await factsService.generateLocationFacts(
        weather.location.name,
        weather.location.country,
        currentLocation.lat,
        currentLocation.lng,
        weather.current.temperature,
        usePaidModel
      );
      setLocationFacts(facts);

      // Load weather content (videos and articles)
      const content = await contentService.getWeatherContent(
        `${weather.location.name}, ${weather.location.country}`,
        weather.current.condition
      );
      setWeatherVideos(content.videos);
      setWeatherArticles(content.articles);
    } catch (error) {
      console.error('Error loading weather:', error);
      Alert.alert('Error', 'Failed to load weather data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWeatherData();
    setRefreshing(false);
  };

  const renderWeatherCard = () => {
    if (!weatherData) return null;

    const { current, location } = weatherData;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.background }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="location" size={24} color={theme.colors.primary} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={[styles.locationName, { color: theme.colors.text }]}>
              {location.name}
            </Text>
            <Text style={[styles.countryName, { color: theme.colors.textSecondary }]}>
              {location.country}
            </Text>
          </View>
          <Ionicons name="sync" size={24} color={theme.colors.primary} />
        </View>

        <View style={styles.temperatureContainer}>
          <Text style={[styles.temperature, { color: theme.colors.text }]}>
            {Math.round(current.temperature)}°
          </Text>
          <View style={{ marginLeft: 16 }}>
            <Text style={[styles.condition, { color: theme.colors.text }]}>
              {current.condition}
            </Text>
            <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
              {current.description}
            </Text>
            <Text style={[styles.feelsLike, { color: theme.colors.textSecondary }]}>
              Feels like {Math.round(current.feelsLike)}°
            </Text>
          </View>
        </View>

        <View style={styles.weatherDetails}>
          <View style={styles.detailItem}>
            <Ionicons name="water" size={20} color="#3B82F6" />
            <Text style={[styles.detailText, { color: theme.colors.text }]}>
              Humidity: {current.humidity}%
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="speedometer" size={20} color="#EF4444" />
            <Text style={[styles.detailText, { color: theme.colors.text }]}>
              Pressure: {current.pressure} hPa
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="leaf" size={20} color="#10B981" />
            <Text style={[styles.detailText, { color: theme.colors.text }]}>
              Wind: {Math.round(current.windSpeed)} km/h
            </Text>
          </View>
          {current.uvIndex !== undefined && (
            <View style={styles.detailItem}>
              <Ionicons name="sunny" size={20} color="#F59E0B" />
              <Text style={[styles.detailText, { color: theme.colors.text }]}>
                UV Index: {current.uvIndex}
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.providerText, { color: theme.colors.textSecondary }]}>
          Data from {weatherData.provider}
        </Text>
      </View>
    );
  };

  const renderVideos = () => {
    if (weatherVideos.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="videocam-outline" size={64} color="#9CA3AF" />
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            No videos available
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.contentSection}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          📺 Weather Videos
        </Text>
        {weatherVideos.map((video) => (
          <TouchableOpacity
            key={video.id}
            style={[styles.card, { backgroundColor: theme.colors.surface }]}
            onPress={() => Linking.openURL(video.url)}
          >
            <View style={styles.videoCard}>
              <Image source={{ uri: video.thumbnail }} style={styles.videoThumbnail} />
              <View style={styles.videoInfo}>
                <Text style={[styles.videoTitle, { color: theme.colors.text }]} numberOfLines={2}>
                  {video.title}
                </Text>
                <Text style={[styles.videoChannel, { color: theme.colors.textSecondary }]}>
                  {video.channelTitle}
                </Text>
                <Text style={[styles.videoDuration, { color: theme.colors.textSecondary }]}>
                  {video.duration}
                </Text>
              </View>
              <Ionicons name="play-circle" size={32} color={theme.colors.primary} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderArticles = () => {
    if (weatherArticles.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="newspaper-outline" size={64} color="#9CA3AF" />
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            No articles available
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.contentSection}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          📰 Weather Articles
        </Text>
        {weatherArticles.map((article) => (
          <TouchableOpacity
            key={article.id}
            style={[styles.card, { backgroundColor: theme.colors.surface }]}
            onPress={() => Linking.openURL(article.url)}
          >
            <View style={styles.articleCard}>
              {article.imageUrl && (
                <Image source={{ uri: article.imageUrl }} style={styles.articleImage} />
              )}
              <View style={styles.articleInfo}>
                <Text style={[styles.articleTitle, { color: theme.colors.text }]} numberOfLines={2}>
                  {article.title}
                </Text>
                <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={3}>
                  {article.description}
                </Text>
                <View style={styles.articleMeta}>
                  <Text style={[styles.articleSource, { color: theme.colors.textSecondary }]}>
                    {article.source}
                  </Text>
                  <Text style={[styles.articleDate, { color: theme.colors.textSecondary }]}>
                    {new Date(article.publishedAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderLocationFacts = () => {
    if (!locationFacts) return null;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          📍 Location Facts
        </Text>

        <View style={styles.factGrid}>
          <View style={styles.factCard}>
            <Ionicons name="people" size={24} color="#3B82F6" />
            <Text style={[styles.factLabel, { color: theme.colors.textSecondary }]}>
              Population
            </Text>
            <Text style={[styles.factValue, { color: theme.colors.text }]}>
              {locationFacts.population.toLocaleString()}
            </Text>
          </View>

          <View style={styles.factCard}>
            <Ionicons name="logo-bitcoin" size={24} color="#F59E0B" />
            <Text style={[styles.factLabel, { color: theme.colors.textSecondary }]}>
              Crypto Holders
            </Text>
            <Text style={[styles.factValue, { color: theme.colors.text }]}>
              {locationFacts.estimatedCryptoHolders.toLocaleString()} ({locationFacts.cryptoAdoptionRate}%)
            </Text>
          </View>

          <View style={styles.factCard}>
            <Ionicons name="thermometer" size={24} color="#EF4444" />
            <Text style={[styles.factLabel, { color: theme.colors.textSecondary }]}>
              Temperature
            </Text>
            <Text style={[styles.factValue, { color: theme.colors.text }]}>
              {locationFacts.temperatureThisTime}
            </Text>
          </View>
        </View>

        {locationFacts.traditionalFood.length > 0 && (
          <View style={styles.factsSection}>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.text }]}>
              🍜 Traditional Food
            </Text>
            {locationFacts.traditionalFood.map((food, index) => (
              <Text key={index} style={[styles.factItem, { color: theme.colors.text }]}>
                • {food}
              </Text>
            ))}
          </View>
        )}

        {locationFacts.musicGenres.length > 0 && (
          <View style={styles.factsSection}>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.text }]}>
              🎵 Popular Music
            </Text>
            {locationFacts.musicGenres.map((genre, index) => (
              <Text key={index} style={[styles.factItem, { color: theme.colors.text }]}>
                • {genre}
              </Text>
            ))}
          </View>
        )}

        {locationFacts.culturalFacts.length > 0 && (
          <View style={styles.factsSection}>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.text }]}>
              🌍 Cultural Facts
            </Text>
            {locationFacts.culturalFacts.map((fact, index) => (
              <Text key={index} style={[styles.factItem, { color: theme.colors.text }]}>
                • {fact}
              </Text>
            ))}
          </View>
        )}

        {locationFacts.mustTryFood && locationFacts.mustTryFood.length > 0 && (
          <View style={styles.factsSection}>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.text }]}>
              🍽️ Must Try Foods
            </Text>
            {locationFacts.mustTryFood.map((food, index) => (
              <Text key={index} style={[styles.factItem, { color: theme.colors.text }]}>
                • {food}
              </Text>
            ))}
          </View>
        )}

        {locationFacts.localCustoms && locationFacts.localCustoms.length > 0 && (
          <View style={styles.factsSection}>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.text }]}>
              🎭 Local Customs
            </Text>
            {locationFacts.localCustoms.map((custom, index) => (
              <Text key={index} style={[styles.factItem, { color: theme.colors.text }]}>
                • {custom}
              </Text>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Weather & Location Facts
        </Text>
        
        <View style={styles.headerActions}>
          <TouchableOpacity 
            onPress={() => setUsePaidModel(!usePaidModel)}
            style={[styles.modelToggle, { 
              backgroundColor: usePaidModel ? '#3154A5' : '#6B7280' 
            }]}
          >
            <Text style={styles.modelToggleText}>
              {usePaidModel ? 'Claude Haiku' : 'Gemini Flash'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'weather' && { borderBottomWidth: 2, borderBottomColor: theme.colors.primary }
            ]}
            onPress={() => setActiveTab('weather')}
          >
            <Ionicons 
              name={activeTab === 'weather' ? 'cloud' : 'cloud-outline'} 
              size={20} 
              color={activeTab === 'weather' ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Text 
              style={[
                styles.tabText, 
                { color: activeTab === 'weather' ? theme.colors.primary : theme.colors.textSecondary }
              ]}
            >
              Weather
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'videos' && { borderBottomWidth: 2, borderBottomColor: theme.colors.primary }
            ]}
            onPress={() => setActiveTab('videos')}
          >
            <Ionicons 
              name={activeTab === 'videos' ? 'play-circle' : 'play-circle-outline'} 
              size={20} 
              color={activeTab === 'videos' ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Text 
              style={[
                styles.tabText, 
                { color: activeTab === 'videos' ? theme.colors.primary : theme.colors.textSecondary }
              ]}
            >
              Videos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'articles' && { borderBottomWidth: 2, borderBottomColor: theme.colors.primary }
            ]}
            onPress={() => setActiveTab('articles')}
          >
            <Ionicons 
              name={activeTab === 'articles' ? 'newspaper' : 'newspaper-outline'} 
              size={20} 
              color={activeTab === 'articles' ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Text 
              style={[
                styles.tabText, 
                { color: activeTab === 'articles' ? theme.colors.primary : theme.colors.textSecondary }
              ]}
            >
              Articles
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.content}
      >
        {isLoading && !weatherData && (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.colors.text }]}>
              Loading weather data...
            </Text>
          </View>
        )}

        {activeTab === 'weather' && (
          <>
            {renderWeatherCard()}
            {renderLocationFacts()}
          </>
        )}

        {activeTab === 'videos' && renderVideos()}

        {activeTab === 'articles' && renderArticles()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingTop: Platform.OS === 'ios' ? 60 : 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modelToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  modelToggleText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  locationName: {
    fontSize: 20,
    fontWeight: '600',
  },
  countryName: {
    fontSize: 14,
  },
  temperatureContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  temperature: {
    fontSize: 72,
    fontWeight: 'bold',
  },
  condition: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  feelsLike: {
    fontSize: 12,
  },
  weatherDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
  },
  providerText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  factGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  factCard: {
    width: '48%',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  factLabel: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  factValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
    textAlign: 'center',
  },
  factsSection: {
    marginBottom: 12,
  },
  factItem: {
    fontSize: 14,
    marginBottom: 4,
    lineHeight: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  tabText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '500',
  },
  contentSection: {
    marginBottom: 16,
  },
  videoCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  videoThumbnail: {
    width: 120,
    height: 68,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  videoInfo: {
    flex: 1,
    marginLeft: 12,
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  videoChannel: {
    fontSize: 12,
    marginBottom: 2,
  },
  videoDuration: {
    fontSize: 11,
  },
  articleCard: {
    flexDirection: 'row',
  },
  articleImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  articleInfo: {
    flex: 1,
    marginLeft: 12,
  },
  articleTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  articleDescription: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
  articleMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  articleSource: {
    fontSize: 12,
  },
  articleDate: {
    fontSize: 12,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
});

export default WeatherScreen;

