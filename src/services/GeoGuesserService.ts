import LocationAirdropService, { TouristLocation, POICategory } from './LocationAirdropService';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

export interface GeoGuesserGame {
  id: string;
  location: TouristLocation;
  options: TouristLocation[];
  correctAnswer: number;
  difficulty: 'easy' | 'medium' | 'hard';
  wager?: {
    amount: number;
    currency: string;
    pool: number; // Total wager pool
    participants: number;
  };
  reward?: {
    type: 'crypto' | 'non_crypto';
    value: number;
    currency: string;
  };
  createdAt: string;
  expiresAt: string;
}

export interface GeoGuesserSubmission {
  gameId: string;
  userId: string;
  answerIndex: number;
  wagerAmount?: number;
  submittedAt: string;
}

class GeoGuesserService {
  private static instance: GeoGuesserService;
  private airdropService = LocationAirdropService.getInstance();
  private readonly STORAGE_KEY = 'geoguesser_games';
  private readonly SUBMISSIONS_KEY = 'geoguesser_submissions';

  public static getInstance(): GeoGuesserService {
    if (!GeoGuesserService.instance) {
      GeoGuesserService.instance = new GeoGuesserService();
    }
    return GeoGuesserService.instance;
  }

  /**
   * Create a GeoGuesser game with optional wagering
   */
  async createGame(params: {
    categories?: POICategory[];
    difficulty?: 'easy' | 'medium' | 'hard';
    location?: { lat: number; lng: number };
    wagerAmount?: number;
    wagerCurrency?: string;
  }): Promise<GeoGuesserGame> {
    try {
      // Load tourist locations
      const userLocation = params.location || { lat: 0, lng: 0 };
      const locations = await this.airdropService.loadTouristLocations({
        location: userLocation,
        radius: 50000, // 50km radius for variety
        categories: params.categories,
      });

      if (locations.length < 4) {
        throw new Error('Not enough tourist locations found. Try expanding search radius.');
      }

      // Select random location as answer
      const randomLocation = locations[Math.floor(Math.random() * locations.length)];
      
      // Generate wrong answers (similar locations)
      const wrongAnswers = locations
        .filter(l => l.id !== randomLocation.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

      const options = [randomLocation, ...wrongAnswers].sort(() => Math.random() - 0.5);
      const correctAnswer = options.findIndex(l => l.id === randomLocation.id);

      const game: GeoGuesserGame = {
        id: `geoguesser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        location: randomLocation,
        options,
        correctAnswer,
        difficulty: params.difficulty || 'medium',
        wager: params.wagerAmount ? {
          amount: params.wagerAmount,
          currency: params.wagerCurrency || 'ADA',
          pool: params.wagerAmount, // Initial pool
          participants: 1, // Creator
        } : undefined,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      };

      await this.saveGame(game);
      
      // Save to database if available
      try {
        await client.models.GeoGuesserGame.create({
          locationName: randomLocation.name,
          locationAddress: randomLocation.address || '',
          locationLat: randomLocation.coordinates.lat,
          locationLng: randomLocation.coordinates.lng,
          category: randomLocation.category,
          difficulty: params.difficulty || 'medium',
          wagerAmount: params.wagerAmount,
          wagerCurrency: params.wagerCurrency || 'ADA',
          wagerPool: params.wagerAmount || 0,
          createdAt: game.createdAt,
          expiresAt: game.expiresAt,
        });
      } catch (dbError) {
        console.warn('Could not save to database, using local storage only:', dbError);
      }

      return game;
    } catch (error) {
      console.error('Error creating GeoGuesser game:', error);
      throw error;
    }
  }

  /**
   * Submit answer with optional wager
   */
  async submitAnswer(
    params: {
      gameId: string;
      userId: string;
      answerIndex: number;
      wagerAmount?: number;
      wagerCurrency?: string;
    }
  ): Promise<{ correct: boolean; reward?: any; error?: string }> {
    try {
      const game = await this.getGame(params.gameId);
      if (!game) {
        return { correct: false, error: 'Game not found' };
      }

      // Check if game expired
      if (new Date(game.expiresAt) < new Date()) {
        return { correct: false, error: 'Game has expired' };
      }

      // Check if already submitted
      const existingSubmission = await this.getSubmission(params.gameId, params.userId);
      if (existingSubmission) {
        return { correct: false, error: 'Already submitted answer' };
      }

      const isCorrect = params.answerIndex === game.correctAnswer;

      // Record submission
      const submission: GeoGuesserSubmission = {
        gameId: params.gameId,
        userId: params.userId,
        answerIndex: params.answerIndex,
        wagerAmount: params.wagerAmount,
        submittedAt: new Date().toISOString(),
      };
      await this.saveSubmission(submission);

      // Handle wager if provided
      if (params.wagerAmount && game.wager) {
        // Add to wager pool
        game.wager.pool += params.wagerAmount;
        game.wager.participants++;
        await this.saveGame(game);
      }

      // Calculate reward if correct
      let reward;
      if (isCorrect) {
        if (game.wager && game.wager.pool > 0) {
          // Winner takes portion of pool (or all if last participant)
          reward = {
            type: 'crypto' as const,
            value: game.wager.pool * 0.8, // 80% to winner, 20% platform fee
            currency: game.wager.currency,
          };
        } else if (game.reward) {
          reward = game.reward;
        } else {
          // Default reward for correct answer
          reward = {
            type: 'crypto' as const,
            value: this.getDifficultyReward(game.difficulty),
            currency: 'CO',
          };
        }
      } else if (params.wagerAmount) {
        // Lost wager - no refund
        return { 
          correct: false, 
          error: 'Incorrect answer. Wager lost.',
        };
      }

      return { correct: isCorrect, reward };
    } catch (error) {
      console.error('Error submitting GeoGuesser answer:', error);
      return { correct: false, error: 'Failed to submit answer' };
    }
  }

  /**
   * Get active games
   */
  async getActiveGames(params?: {
    difficulty?: 'easy' | 'medium' | 'hard';
    hasWager?: boolean;
  }): Promise<GeoGuesserGame[]> {
    try {
      const games = await this.getAllGames();
      const now = new Date();
      
      return games.filter(game => {
        const notExpired = new Date(game.expiresAt) > now;
        const difficultyMatch = !params?.difficulty || game.difficulty === params.difficulty;
        const wagerMatch = params?.hasWager === undefined || 
          (params.hasWager ? !!game.wager : !game.wager);
        
        return notExpired && difficultyMatch && wagerMatch;
      });
    } catch (error) {
      console.error('Error getting active games:', error);
      return [];
    }
  }

  /**
   * Get game by ID
   */
  async getGame(gameId: string): Promise<GeoGuesserGame | null> {
    try {
      const games = await this.getAllGames();
      return games.find(g => g.id === gameId) || null;
    } catch (error) {
      console.error('Error getting game:', error);
      return null;
    }
  }

  /**
   * Get user's submissions
   */
  async getUserSubmissions(userId: string): Promise<GeoGuesserSubmission[]> {
    try {
      const submissions = await this.getAllSubmissions();
      return submissions.filter(s => s.userId === userId);
    } catch (error) {
      console.error('Error getting user submissions:', error);
      return [];
    }
  }

  // Helper methods
  private getDifficultyReward(difficulty: 'easy' | 'medium' | 'hard'): number {
    switch (difficulty) {
      case 'easy': return 0.1;
      case 'medium': return 0.5;
      case 'hard': return 1.0;
      default: return 0.5;
    }
  }

  private async saveGame(game: GeoGuesserGame): Promise<void> {
    const games = await this.getAllGames();
    games.push(game);
    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(games));
  }

  private async getAllGames(): Promise<GeoGuesserGame[]> {
    const data = await AsyncStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  private async saveSubmission(submission: GeoGuesserSubmission): Promise<void> {
    const submissions = await this.getAllSubmissions();
    submissions.push(submission);
    await AsyncStorage.setItem(this.SUBMISSIONS_KEY, JSON.stringify(submissions));
  }

  private async getAllSubmissions(): Promise<GeoGuesserSubmission[]> {
    const data = await AsyncStorage.getItem(this.SUBMISSIONS_KEY);
    return data ? JSON.parse(data) : [];
  }

  private async getSubmission(gameId: string, userId: string): Promise<GeoGuesserSubmission | null> {
    const submissions = await this.getAllSubmissions();
    return submissions.find(s => s.gameId === gameId && s.userId === userId) || null;
  }
}

export default GeoGuesserService;

