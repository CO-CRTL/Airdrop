/**
 * IMDb API Service
 * Movie and TV show information using IMDb API
 */

export interface IMDbMovie {
  id: string;
  title: string;
  year?: string;
  type: 'movie' | 'series' | 'episode';
  poster?: string;
  plot?: string;
  rating?: string;
  imdbRating?: string;
  runtime?: string;
  genre?: string[];
  director?: string[];
  writer?: string[];
  actors?: string[];
  awards?: string;
  boxOffice?: string;
  production?: string;
  website?: string;
}

export interface IMDbSearchResult {
  Search: Array<{
    Title: string;
    Year: string;
    imdbID: string;
    Type: string;
    Poster: string;
  }>;
  totalResults: string;
  Response: string;
}

class IMDbService {
  private static instance: IMDbService;
  private readonly API_KEY: string | undefined;
  private readonly BASE_URL = 'https://www.omdbapi.com';

  private constructor() {
    // IMDb API key from environment (OMDb API is the official way to access IMDb data)
    this.API_KEY = process.env.IMDB_API_KEY || process.env.OMDB_API_KEY;
  }

  static getInstance(): IMDbService {
    if (!IMDbService.instance) {
      IMDbService.instance = new IMDbService();
    }
    return IMDbService.instance;
  }

  /**
   * Search for movies/TV shows
   */
  async searchMovies(query: string, type?: 'movie' | 'series' | 'episode', year?: string): Promise<IMDbMovie[]> {
    if (!this.API_KEY) {
      throw new Error('IMDb API key not configured');
    }

    try {
      const params = new URLSearchParams({
        apikey: this.API_KEY,
        s: query,
        type: type || 'movie',
        ...(year && { y: year }),
      });

      const response = await fetch(`${this.BASE_URL}/?${params.toString()}`);
      const data: IMDbSearchResult = await response.json();

      if (data.Response === 'False') {
        return [];
      }

      // Fetch detailed info for each result
      const detailedResults = await Promise.all(
        data.Search.map(item => this.getMovieDetails(item.imdbID))
      );

      return detailedResults.filter((movie): movie is IMDbMovie => movie !== null);
    } catch (error) {
      console.error('Error searching IMDb:', error);
      throw error;
    }
  }

  /**
   * Get movie/TV show details by IMDb ID
   */
  async getMovieDetails(imdbId: string): Promise<IMDbMovie | null> {
    if (!this.API_KEY) {
      throw new Error('IMDb API key not configured');
    }

    try {
      const params = new URLSearchParams({
        apikey: this.API_KEY,
        i: imdbId,
        plot: 'full',
      });

      const response = await fetch(`${this.BASE_URL}/?${params.toString()}`);
      const data: any = await response.json();

      if (data.Response === 'False') {
        return null;
      }

      return {
        id: data.imdbID,
        title: data.Title,
        year: data.Year,
        type: data.Type as 'movie' | 'series' | 'episode',
        poster: data.Poster !== 'N/A' ? data.Poster : undefined,
        plot: data.Plot !== 'N/A' ? data.Plot : undefined,
        rating: data.Rated,
        imdbRating: data.imdbRating !== 'N/A' ? data.imdbRating : undefined,
        runtime: data.Runtime !== 'N/A' ? data.Runtime : undefined,
        genre: data.Genre !== 'N/A' ? data.Genre.split(', ').map((g: string) => g.trim()) : undefined,
        director: data.Director !== 'N/A' ? data.Director.split(', ').map((d: string) => d.trim()) : undefined,
        writer: data.Writer !== 'N/A' ? data.Writer.split(', ').map((w: string) => w.trim()) : undefined,
        actors: data.Actors !== 'N/A' ? data.Actors.split(', ').map((a: string) => a.trim()) : undefined,
        awards: data.Awards !== 'N/A' ? data.Awards : undefined,
        boxOffice: data.BoxOffice !== 'N/A' ? data.BoxOffice : undefined,
        production: data.Production !== 'N/A' ? data.Production : undefined,
        website: data.Website !== 'N/A' ? data.Website : undefined,
      };
    } catch (error) {
      console.error('Error fetching IMDb details:', error);
      return null;
    }
  }

  /**
   * Get movie reviews and ratings from multiple platforms
   */
  async getMovieReviews(movieId: string): Promise<{
    imdb: { rating?: string; votes?: string };
    platforms?: Array<{ name: string; price?: string; url: string }>;
  }> {
    const movie = await this.getMovieDetails(movieId);
    
    if (!movie) {
      return { imdb: {} };
    }

    return {
      imdb: {
        rating: movie.imdbRating,
      },
      platforms: [
        { name: 'Netflix', url: `https://www.netflix.com/search?q=${encodeURIComponent(movie.title)}` },
        { name: 'Hulu', url: `https://www.hulu.com/search?q=${encodeURIComponent(movie.title)}` },
        { name: 'Amazon Prime', url: `https://www.primevideo.com/search/ref=atv_sr_sug?phrase=${encodeURIComponent(movie.title)}` },
        { name: 'Disney+', url: `https://www.disneyplus.com/search?q=${encodeURIComponent(movie.title)}` },
        { name: 'Peacock', url: `https://www.peacocktv.com/search?q=${encodeURIComponent(movie.title)}` },
      ],
    };
  }
}

export default IMDbService.getInstance();

